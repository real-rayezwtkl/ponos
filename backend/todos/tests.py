import os
import tempfile
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from buddies.models import BuddyRequest
from groups.models import Group, Membership
from todos.models import Tag, Task

User = get_user_model()


def at(days):
    """Local noon, `days` from today, as ISO — safely mid-day so timezone edges don't matter."""
    base = timezone.localtime().replace(hour=12, minute=0, second=0, microsecond=0)
    return (base + timedelta(days=days)).isoformat()


def buddies(a, b):
    BuddyRequest.objects.create(from_user=a, to_user=b, status=BuddyRequest.Status.ACCEPTED)


def group_with(owner, *members, role="member"):
    g = Group.objects.create(name="Crew", created_by=owner)
    Membership.objects.create(group=g, user=owner, role="owner")
    for m in members:
        Membership.objects.create(group=g, user=m, role=role)
    return g


class Base(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user("alice", "a@x.com", "pw")
        self.bob = User.objects.create_user("bob", "b@x.com", "pw")
        self.carol = User.objects.create_user("carol", "c@x.com", "pw")

    def as_(self, user):
        self.client.force_authenticate(user)

    def titles(self, **params):
        res = self.client.get("/api/tasks/", params)
        self.assertEqual(res.status_code, 200, res.content)
        return [t["title"] for t in res.data["results"]]

    def make(self, title, **extra):
        res = self.client.post("/api/tasks/", {"title": title, **extra})
        self.assertEqual(res.status_code, 201, res.content)
        return res.data


class TagTests(Base):
    def test_tags_deduplicate_and_are_returned(self):
        self.as_(self.alice)
        t = self.make("Report", tag_names=["Work", "work", "  Urgent  "])
        self.assertEqual(sorted(x["name"] for x in t["tags"]), ["Urgent", "Work"])
        self.assertEqual(Tag.objects.filter(owner=self.alice).count(), 2)

    def test_patch_replaces_tags(self):
        self.as_(self.alice)
        t = self.make("Report", tag_names=["Work"])
        res = self.client.patch(f"/api/tasks/{t['id']}/", {"tag_names": ["Home"]})
        self.assertEqual([x["name"] for x in res.data["tags"]], ["Home"])
        self.assertEqual(self.client.patch(f"/api/tasks/{t['id']}/", {"tag_names": []}).data["tags"], [])

    def test_tags_are_personal_on_shared_tasks(self):
        buddies(self.alice, self.bob)
        self.as_(self.alice)
        t = self.make("Shared", assignee_id=self.bob.id, tag_names=["Work"])
        self.as_(self.bob)
        self.assertEqual(self.client.get(f"/api/tasks/{t['id']}/").data["tags"], [])  # can't see Alice's
        res = self.client.patch(f"/api/tasks/{t['id']}/", {"tag_names": ["Mine"]})  # allowed: limited field
        self.assertEqual([x["name"] for x in res.data["tags"]], ["Mine"])
        self.as_(self.alice)
        self.assertEqual([x["name"] for x in self.client.get(f"/api/tasks/{t['id']}/").data["tags"]], ["Work"])

    def test_filter_by_tags_any_and_all(self):
        self.as_(self.alice)
        self.make("both", tag_names=["a", "b"])
        self.make("only-a", tag_names=["a"])
        self.make("none")
        ids = {t["name"]: t["id"] for t in self.client.get("/api/tags/").data}
        a, b = ids["a"], ids["b"]
        self.assertEqual(sorted(self.titles(tag=a)), ["both", "only-a"])
        self.assertEqual(sorted(self.titles(tag=f"{a},{b}", tag_match="any")), ["both", "only-a"])
        self.assertEqual(self.titles(tag=f"{a},{b}", tag_match="all"), ["both"])
        self.as_(self.bob)  # someone else's tag ids match nothing
        self.assertEqual(self.titles(tag=a), [])

    def test_tag_crud_and_cascade(self):
        self.as_(self.alice)
        t = self.make("x", tag_names=["Gym"])
        tag_id = t["tags"][0]["id"]
        self.assertEqual(self.client.post("/api/tags/", {"name": "gym"}).status_code, 400)  # duplicate
        self.assertEqual(self.client.post("/api/tags/", {"name": "Study", "color": "nope"}).status_code, 400)
        res = self.client.patch(f"/api/tags/{tag_id}/", {"name": "Fitness", "color": "#112233"})
        self.assertEqual((res.data["name"], res.data["color"]), ("Fitness", "#112233"))
        self.assertEqual(self.client.get("/api/tags/").data[0]["task_count"], 1)
        self.assertEqual(self.client.delete(f"/api/tags/{tag_id}/").status_code, 204)
        self.assertEqual(self.client.get(f"/api/tasks/{t['id']}/").data["tags"], [])
        self.as_(self.bob)
        self.assertEqual(self.client.delete(f"/api/tags/{tag_id}/").status_code, 404)

    def test_too_many_tags_rejected(self):
        self.as_(self.alice)
        res = self.client.post("/api/tasks/", {"title": "x", "tag_names": [f"t{i}" for i in range(11)]})
        self.assertEqual(res.status_code, 400)


class FilterTests(Base):
    def setUp(self):
        super().setUp()
        self.as_(self.alice)
        self.make("overdue", due_date=at(-1), priority="low")
        self.make("today", due_date=at(0), priority="high")
        self.make("week", due_date=at(3), priority="medium")
        self.make("later", due_date=at(20), priority="high")
        self.make("nodate", priority="low")

    def test_deadline_buckets(self):
        self.assertEqual(self.titles(due="overdue"), ["overdue"])
        self.assertEqual(self.titles(due="today"), ["today"])
        self.assertEqual(self.titles(due="week"), ["week"])
        self.assertEqual(self.titles(due="later"), ["later"])
        self.assertEqual(self.titles(due="none"), ["nodate"])
        self.assertEqual(sorted(self.titles(due="overdue,today")), ["overdue", "today"])

    def test_done_tasks_are_not_overdue(self):
        tid = next(t["id"] for t in self.client.get("/api/tasks/").data["results"] if t["title"] == "overdue")
        self.client.patch(f"/api/tasks/{tid}/", {"status": "done"})
        self.assertEqual(self.titles(due="overdue"), [])

    def test_priority_status_and_search(self):
        self.assertEqual(sorted(self.titles(priority="high")), ["later", "today"])
        self.assertEqual(sorted(self.titles(priority="high,low")), ["later", "nodate", "overdue", "today"])
        self.assertEqual(self.titles(q="WEE"), ["week"])
        tid = next(t["id"] for t in self.client.get("/api/tasks/").data["results"] if t["title"] == "today")
        self.client.patch(f"/api/tasks/{tid}/", {"status": "done"})
        self.assertEqual(self.titles(status="done"), ["today"])
        self.assertNotIn("today", self.titles(status="open"))

    def test_ordering_and_page_size(self):
        self.assertEqual(self.titles(ordering="due"), ["overdue", "today", "week", "later", "nodate"])
        by_priority = self.titles(ordering="priority")
        self.assertEqual(set(by_priority[:2]), {"today", "later"})
        self.assertEqual(by_priority[2], "week")
        self.assertEqual(len(self.client.get("/api/tasks/", {"page_size": 2}).data["results"]), 2)


class DeletePermissionTests(Base):
    def test_only_owner_can_delete_a_task(self):
        buddies(self.alice, self.bob)
        self.as_(self.alice)
        t = self.make("Mine", assignee_id=self.bob.id)
        self.as_(self.bob)
        self.assertEqual(self.client.delete(f"/api/tasks/{t['id']}/").status_code, 403)
        self.as_(self.carol)
        self.assertEqual(self.client.delete(f"/api/tasks/{t['id']}/").status_code, 404)
        self.as_(self.alice)
        self.assertEqual(self.client.delete(f"/api/tasks/{t['id']}/").status_code, 204)
        self.assertFalse(Task.objects.filter(pk=t["id"]).exists())

    def test_assignee_can_only_change_status_priority_tags(self):
        buddies(self.alice, self.bob)
        self.as_(self.alice)
        t = self.make("Report", assignee_id=self.bob.id)
        self.as_(self.bob)
        self.assertEqual(self.client.patch(f"/api/tasks/{t['id']}/", {"title": "Hacked"}).status_code, 403)
        self.assertEqual(self.client.patch(f"/api/tasks/{t['id']}/", {"status": "done"}).status_code, 200)

    def test_group_admin_can_delete_member_task_but_members_cannot_delete_each_others(self):
        g = group_with(self.alice, self.bob, self.carol)  # alice owner; bob, carol members
        self.as_(self.bob)
        t = self.make("Bob's", group=g.id)
        self.as_(self.carol)
        self.assertEqual(self.client.delete(f"/api/tasks/{t['id']}/").status_code, 403)
        self.as_(self.alice)
        self.assertEqual(self.client.delete(f"/api/tasks/{t['id']}/").status_code, 204)

    def test_hide_unhide_roundtrip(self):
        buddies(self.alice, self.bob)
        self.as_(self.alice)
        t = self.make("From Alice", assignee_id=self.bob.id)
        self.as_(self.bob)
        self.assertEqual(self.titles(), ["From Alice"])
        self.assertEqual(self.client.post(f"/api/tasks/{t['id']}/hide/").status_code, 204)
        self.assertEqual(self.titles(), [])
        shown = self.client.get("/api/tasks/", {"include_hidden": "true"}).data["results"]
        self.assertTrue(shown[0]["is_hidden"])
        self.assertEqual(self.client.post(f"/api/tasks/{t['id']}/unhide/").status_code, 204)  # hidden tasks stay reachable
        self.assertEqual(self.titles(), ["From Alice"])
        self.as_(self.alice)
        self.client.post(f"/api/tasks/{t['id']}/hide/")  # owners always see their own
        self.assertEqual(self.titles(), ["From Alice"])

    def test_cannot_use_groups_you_are_not_in(self):
        g = group_with(self.alice, self.bob)
        self.as_(self.carol)
        self.assertEqual(self.client.post("/api/tasks/", {"title": "x", "group": g.id}).status_code, 400)
        self.as_(self.alice)
        res = self.client.post("/api/tasks/", {"title": "x", "group": g.id, "assignee_id": self.carol.id})
        self.assertEqual(res.status_code, 400)  # carol isn't in the group

    def test_group_delete_leave_and_remove(self):
        g = group_with(self.alice, self.bob, self.carol)
        self.as_(self.alice)
        t = self.make("Group task", group=g.id)
        mem = {m.user.username: m.id for m in g.memberships.all()}

        self.as_(self.bob)
        self.assertEqual(self.client.delete(f"/api/groups/{g.id}/").status_code, 403)  # not the owner
        self.assertEqual(self.client.delete(f"/api/memberships/{mem['carol']}/").status_code, 403)  # plain member
        self.assertEqual(self.client.delete(f"/api/memberships/{mem['bob']}/").status_code, 204)  # leave

        self.as_(self.alice)
        self.assertEqual(self.client.delete(f"/api/memberships/{mem['alice']}/").status_code, 403)  # owner can't leave
        self.assertEqual(self.client.delete(f"/api/memberships/{mem['carol']}/").status_code, 204)  # owner removes
        self.assertEqual(self.client.delete(f"/api/groups/{g.id}/").status_code, 204)
        self.assertFalse(Task.objects.filter(pk=t["id"]).exists())  # tasks go with the group

    def test_admin_can_remove_members_but_not_admins(self):
        g = group_with(self.alice, self.bob)
        Membership.objects.filter(group=g, user=self.bob).update(role="admin")
        Membership.objects.create(group=g, user=self.carol, role="member")
        mem = {m.user.username: m.id for m in g.memberships.all()}
        self.as_(self.bob)
        self.assertEqual(self.client.delete(f"/api/memberships/{mem['alice']}/").status_code, 403)
        self.assertEqual(self.client.delete(f"/api/memberships/{mem['carol']}/").status_code, 204)

    def test_remove_buddy(self):
        BuddyRequest.objects.create(from_user=self.alice, to_user=self.bob, status="accepted")
        bid = BuddyRequest.objects.get().id
        self.as_(self.carol)
        self.assertEqual(self.client.delete(f"/api/buddies/requests/{bid}/").status_code, 404)
        self.as_(self.bob)  # the recipient can remove too
        self.assertEqual(self.client.delete(f"/api/buddies/requests/{bid}/").status_code, 204)
        # ...and they can reconnect afterwards
        self.as_(self.alice)
        self.assertEqual(self.client.post("/api/buddies/requests/", {"to_username": "bob"}).status_code, 201)

    def test_pending_request_only_sender_can_cancel(self):
        self.as_(self.alice)
        rid = self.client.post("/api/buddies/requests/", {"to_username": "bob"}).data["id"]
        self.as_(self.bob)
        self.assertEqual(self.client.delete(f"/api/buddies/requests/{rid}/").status_code, 403)
        self.as_(self.alice)
        self.assertEqual(self.client.delete(f"/api/buddies/requests/{rid}/").status_code, 204)

    def test_notes_only_author_edits(self):
        g = group_with(self.alice, self.bob)
        self.as_(self.alice)
        nid = self.client.post("/api/notes/", {"group": g.id, "content": "hi", "is_shared": True}).data["id"]
        self.as_(self.bob)
        self.assertEqual(self.client.patch(f"/api/notes/{nid}/", {"content": "x"}).status_code, 403)
        self.assertEqual(self.client.delete(f"/api/notes/{nid}/").status_code, 403)
        self.as_(self.carol)
        self.assertEqual(self.client.post("/api/notes/", {"group": g.id, "content": "spam"}).status_code, 400)

    def test_attachments_need_visible_task_and_files_are_removed_with_task(self):
        with tempfile.TemporaryDirectory() as tmp, override_settings(MEDIA_ROOT=tmp):
            self.as_(self.alice)
            t = self.make("With file")
            res = self.client.post(
                "/api/attachments/", {"task": t["id"], "file": SimpleUploadedFile("a.txt", b"hello")}, format="multipart"
            )
            self.assertEqual(res.status_code, 201, res.content)
            path = os.path.join(tmp, "attachments", str(t["id"]), "a.txt")
            self.assertTrue(os.path.exists(path))

            self.as_(self.carol)  # a stranger can't attach to Alice's task
            bad = self.client.post(
                "/api/attachments/", {"task": t["id"], "file": SimpleUploadedFile("b.txt", b"x")}, format="multipart"
            )
            self.assertEqual(bad.status_code, 400)

            self.as_(self.alice)
            self.client.delete(f"/api/tasks/{t['id']}/")
            self.assertFalse(os.path.exists(path))  # no orphaned file left in storage
