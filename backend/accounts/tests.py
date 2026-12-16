"""End-to-end API tests covering the main user journeys."""

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from notifications.models import Notification

User = get_user_model()


class PonosApiFlowTests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user("alice", "alice@example.com", "pw")
        self.bob = User.objects.create_user("bob", "bob@example.com", "pw")

    def test_unauthenticated_is_rejected_and_csrf_endpoint_is_public(self):
        self.assertIn(self.client.get("/api/accounts/me/").status_code, (401, 403))
        self.assertEqual(self.client.get("/api/accounts/csrf/").status_code, 200)

    def test_theme_preferences_persist(self):
        self.client.force_authenticate(self.alice)
        res = self.client.patch("/api/accounts/me/", {"theme_mode": "dark", "accent_color": "#4C6B8A"})
        self.assertEqual(res.status_code, 200)
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.accent_color, "#4C6B8A")
        bad = self.client.patch("/api/accounts/me/", {"accent_color": "red"})
        self.assertEqual(bad.status_code, 400)

    def test_buddy_flow_and_task_accept(self):
        self.client.force_authenticate(self.alice)
        # Can't assign to a non-buddy
        res = self.client.post("/api/tasks/", {"title": "Nope", "assignee_id": self.bob.id})
        self.assertEqual(res.status_code, 400)

        res = self.client.post("/api/buddies/requests/", {"to_username": "bob"})
        self.assertEqual(res.status_code, 201)
        req_id = res.data["id"]

        self.client.force_authenticate(self.bob)
        self.assertEqual(self.client.post(f"/api/buddies/requests/{req_id}/accept/").status_code, 200)

        self.client.force_authenticate(self.alice)
        res = self.client.post("/api/tasks/", {"title": "Read ch.4", "assignee_id": self.bob.id})
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["assignment_status"], "pending")
        task_id = res.data["id"]

        self.client.force_authenticate(self.bob)
        listing = self.client.get("/api/tasks/", {"scope": "self"})
        self.assertEqual([t["id"] for t in listing.data["results"]], [task_id])
        self.assertEqual(self.client.post(f"/api/tasks/{task_id}/accept/").data["assignment_status"], "accepted")
        self.assertTrue(Notification.objects.filter(user=self.alice, verb="task_accepted").exists())

    def test_group_membership_notes_and_group_tasks(self):
        self.client.force_authenticate(self.alice)
        group = self.client.post("/api/groups/", {"name": "Study crew"})
        self.assertEqual(group.status_code, 201)
        gid = group.data["id"]

        add = self.client.post("/api/memberships/", {"group": gid, "username": "bob"})
        self.assertEqual(add.status_code, 201, add.data)
        dup = self.client.post("/api/memberships/", {"group": gid, "username": "bob"})
        self.assertEqual(dup.status_code, 400)

        note = self.client.post("/api/notes/", {"group": gid, "title": "Plan", "content": "Meet Fri", "is_shared": True})
        self.assertEqual(note.status_code, 201)
        self.assertTrue(Notification.objects.filter(user=self.bob, verb="note_shared").exists())

        self.client.force_authenticate(self.bob)
        self.assertEqual(len(self.client.get("/api/notes/").data["results"]), 1)
        task = self.client.post("/api/tasks/", {"title": "Slides", "group": gid, "assignee_id": self.alice.id})
        self.assertEqual(task.status_code, 201)

    def test_attachment_size_limit(self):
        self.client.force_authenticate(self.alice)
        task_id = self.client.post("/api/tasks/", {"title": "With file"}).data["id"]
        small = SimpleUploadedFile("a.txt", b"hello")
        ok = self.client.post("/api/attachments/", {"task": task_id, "file": small}, format="multipart")
        self.assertEqual(ok.status_code, 201, ok.data)
        big = SimpleUploadedFile("big.bin", b"x" * (5 * 1024 * 1024 + 1))
        res = self.client.post("/api/attachments/", {"task": task_id, "file": big}, format="multipart")
        self.assertEqual(res.status_code, 400)

    def test_timeline_schedules_task_and_applies_to_calendar(self):
        self.client.force_authenticate(self.alice)
        for weekday in range(7):
            self.client.post("/api/timeline/availability/", {"weekday": weekday, "start_time": "09:00:00", "end_time": "17:00:00"})
        self.client.post("/api/tasks/", {"title": "Write report"})
        res = self.client.post("/api/timeline/suggest/?apply=true")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data["suggestions"]), 1)
        events = self.client.get("/api/calendar/events/", {"scope": "self"})
        self.assertEqual(len(events.data["results"]), 1)

    def test_pomodoro_session_lifecycle(self):
        self.client.force_authenticate(self.alice)
        s = self.client.post("/api/pomodoro/sessions/", {"session_type": "focus", "duration_minutes": 25})
        self.assertEqual(s.status_code, 201)
        done = self.client.post(f"/api/pomodoro/sessions/{s.data['id']}/complete/")
        self.assertEqual(done.data["status"], "completed")


class EmailPasswordAuthTests(APITestCase):
    payload = {"username": "nova_k", "email": "Nova@Example.com", "password": "Sturdy-pass-92", "first_name": "Nova"}

    def test_register_logs_in_and_normalises_email(self):
        res = self.client.post("/api/accounts/register/", self.payload)
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["email"], "nova@example.com")
        self.assertEqual(self.client.get("/api/accounts/me/").status_code, 200)

    def test_register_validation(self):
        User.objects.create_user("taken", "taken@example.com", "pw")
        bad_user = self.client.post("/api/accounts/register/", {**self.payload, "username": "taken"})
        self.assertIn("username", bad_user.data)
        bad_email = self.client.post("/api/accounts/register/", {**self.payload, "email": "TAKEN@example.com"})
        self.assertIn("email", bad_email.data)
        weak = self.client.post("/api/accounts/register/", {**self.payload, "password": "12345678"})
        self.assertIn("password", weak.data)
        short = self.client.post("/api/accounts/register/", {**self.payload, "username": "a b"})
        self.assertIn("username", short.data)

    def test_login_by_email_or_username_and_logout(self):
        User.objects.create_user("nova_k", "nova@example.com", "Sturdy-pass-92")
        for ident in ("nova@example.com", "NOVA_K"):
            res = self.client.post("/api/accounts/login/", {"identifier": ident, "password": "Sturdy-pass-92"})
            self.assertEqual(res.status_code, 200, ident)
        self.assertEqual(self.client.post("/api/accounts/logout/").status_code, 204)
        self.assertIn(self.client.get("/api/accounts/me/").status_code, (401, 403))

    def test_login_failure_is_generic(self):
        User.objects.create_user("nova_k", "nova@example.com", "Sturdy-pass-92")
        wrong_pw = self.client.post("/api/accounts/login/", {"identifier": "nova_k", "password": "nope"})
        no_user = self.client.post("/api/accounts/login/", {"identifier": "ghost", "password": "nope"})
        self.assertEqual(wrong_pw.status_code, 400)
        self.assertEqual(wrong_pw.data, no_user.data)


class TrailingSlashTests(APITestCase):
    def test_urls_work_with_and_without_trailing_slash(self):
        for path in ("/api/accounts/csrf/", "/api/accounts/csrf"):
            res = self.client.get(path)
            self.assertEqual(res.status_code, 200, path)  # no 301 redirect
        res = self.client.post(
            "/api/accounts/register",  # no slash, as a slash-stripping proxy would send it
            {"username": "slashy", "email": "slashy@example.com", "password": "Sturdy-pass-92"},
        )
        self.assertEqual(res.status_code, 201, res.content)
