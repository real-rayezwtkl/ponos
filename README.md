# Ponos

**Effort, organized.**

Ponos is an open-source productivity app for people juggling their own work
alongside work shared with others. It combines a to-do list, group-based
task assignment/suggestion with shared notes, a Pomodoro timer, and a
calendar — split cleanly between "just me" and each group you're part of.

## Features

- **To-do list** — personal tasks, plus tasks assigned or suggested to you
  by others, with a per-task option to hide anything you don't want cluttering
  your list (without deleting it for whoever assigned it).
- **Tags & filtering** — categorise tasks with your own personal tags (several per task) and filter every task by deadline (overdue / today / next 7 days / later / none), priority, tags, status and search.
- **Deleting things** — delete tasks, groups (owner), leave groups or remove members, and remove buddies, each with a confirmation.
- **Buddy Accountability** — connect one-to-one with another user and assign
  each other tasks; the recipient accepts or declines before it lands on
  their list.
- **Groups** — shared spaces where members can assign or suggest tasks to
  each other, and keep notes about the group or about specific people in it.
- **Pomodoro timer** — focus sessions, optionally linked to a specific task.
- **Calendar** — a personal calendar plus a separate, distinct calendar view
  per group you belong to.
- **Timeline planner** — set your weekly availability and get a suggested
  schedule that fits your pending tasks around it.
- **Notifications** — in-app alerts for task assignments, accept/decline,
  buddy requests, and shared notes.
- **File attachments** — attach files up to 5MB to any task.
- **Theming** — an amethyst-and-silver design system in light, dark, or
  system-matched modes, with a fully customizable accent color synced to your
  account.
- **Sign in your way** — Google, GitHub, or email + password (rate-limited,
  hashed with Django's PBKDF2).
- Ships as a **website**, an **Android app**, and a **Windows/Linux desktop
  app** from one codebase.

## Tech stack

| Layer | Choice |
|---|---|
| Backend | Django + Django REST Framework + django-allauth |
| Database | PostgreSQL |
| Frontend | React + TypeScript + Vite + Tailwind CSS v4 |
| Android | [Capacitor](https://capacitorjs.com) |
| Windows/Linux desktop | [Tauri](https://tauri.app) |

## Project layout

```
ponos/
├── backend/          Django project (API + OAuth)
│   ├── accounts/     Custom user model, profile & theme settings
│   ├── todos/         Tasks + per-user hide preference
│   ├── groups/       Groups, membership, shared/personal notes
│   ├── buddies/      1:1 buddy connections (send/accept/decline)
│   ├── pomodoro/     Focus session tracking
│   ├── calendarapp/  Calendar events (self + per-group)
│   ├── notifications/ In-app alerts, generated via signals
│   ├── timeline/     Weekly availability + greedy task scheduler
│   └── attachments/  Task file attachments (5MB cap)
└── frontend/         React app (web, wrapped for Android + desktop)
    ├── src/theme/    Light/dark/system + custom accent theming
    ├── android/      Capacitor-generated native Android project
    └── src-tauri/    Tauri-generated native desktop shell
```

## Getting started

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in SECRET_KEY, DATABASE_URL, OAuth client IDs
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

You'll need a local PostgreSQL instance matching `DATABASE_URL` in `.env`
(or point it at `sqlite:///db.sqlite3` for quick local testing).

To enable sign-in, create OAuth credentials and add them to `.env`:
- Google: https://console.cloud.google.com/apis/credentials
- GitHub: https://github.com/settings/developers

### Frontend (website)

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173, proxies /api to the Django server
```

### Android app

Requires Android Studio + SDK installed locally.

```bash
cd frontend
npm run android:sync   # builds the web app and syncs it into the native project
npm run android:open   # opens the project in Android Studio to run/build
```

### Windows/Linux desktop app

Requires the Rust toolchain installed locally (https://rustup.rs).

```bash
cd frontend
npm run desktop:dev     # run the desktop shell in dev mode
npm run desktop:build   # produce a native installer for your OS
```

## Deployment

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for a full walkthrough of
hosting the frontend on Vercel and the backend + database on Render, with testable checkpoints.

## Compliance notes before publishing

- **Privacy Policy / Terms of Service**: placeholders are in `docs/`. Fill in
  your contact details and host them at a public URL — required for both
  Play Store listing and OAuth consent screen verification.
- **Play Store**: new personal developer accounts must run a closed test
  with 12+ testers for 14 continuous days before a public release.
- **OAuth verification**: Google requires a verified domain and a linked
  privacy policy once the app leaves "Testing" mode on the consent screen.
- See [docs/LAUNCH_CHECKLIST.md](./docs/LAUNCH_CHECKLIST.md) for the full list.

## License

MIT — see [LICENSE](./LICENSE). Contributions welcome; see
[CONTRIBUTING.md](./CONTRIBUTING.md).
