# Deploying Ponos (Vercel + Render)

**Architecture.** Vercel serves the React app *and* proxies `/api`, `/accounts`
and `/admin` to the Django backend on Render (see `frontend/vercel.json`).
Because the browser only ever talks to your Vercel domain, login cookies are
first-party — this avoids the third-party-cookie blocking that breaks
cross-site logins in Safari and Firefox. Vercel can't run Django itself (no
persistent server, no Postgres), so the backend + database live on Render.

Total time: ~45 minutes. Each checkpoint below is independently testable —
stop at any one and confirm it before moving on.

---

## Checkpoint 1 — Backend + database live on Render

1. Push the repo to GitHub.
2. Render dashboard → **New → Blueprint** → select the repo. Render reads
   `render.yaml` and creates the Postgres DB (`ponos-db`) and the web service
   (`ponos-api`). `SECRET_KEY` and `DATABASE_URL` are filled in automatically.
3. Render will ask for `FRONTEND_URL` and the Google/GitHub keys (`sync: false`).
   Type any placeholder for now (e.g. `x`) — you'll set the real values in
   Checkpoint 3. `ALLOWED_HOSTS` is **not** needed: the app automatically
   trusts its own Render hostname and your `FRONTEND_URL` host.
4. Wait for the first deploy to finish. Note your URL, e.g.
   `https://ponos-api.onrender.com`.

**Test it:** open `https://ponos-api.onrender.com/api/accounts/csrf/` — you
should see `{"csrfToken": "..."}`.
(Free tier sleeps after 15 min idle; the first request after that takes ~30–50s.)

> **Render may add a suffix to your service name** (e.g. `ponos-api-cyd9.onrender.com`).
> Always copy the exact URL from the Render dashboard — you'll need it for `vercel.json`.

## Checkpoint 2 — Frontend live on Vercel

1. In `frontend/vercel.json`, replace every `YOUR-RENDER-SERVICE` with your
   Render service name (e.g. `ponos-api`). Commit and push.
2. Vercel → **Add New → Project** → import the repo.
   - **Root Directory:** `frontend`
   - Framework: Vite (auto-detected), build `npm run build`, output `dist`
   - **Do not set `VITE_API_URL`** — leave it empty (the proxy handles it).
3. Deploy. You get a URL like `https://ponos-you.vercel.app`.

**Test it:** open the URL — you should see the Ponos sign-in screen. Also open
`https://ponos-you.vercel.app/api/accounts/csrf/` — same JSON as Checkpoint 1
(this proves the proxy works).

## Checkpoint 3 — OAuth sign-in works

1. In Render, set these env vars on `ponos-api` (it redeploys automatically):

   | Key | Value |
   |---|---|
   | `FRONTEND_URL` | `https://ponos-you.vercel.app` (scheme included, no trailing slash) |

   (`ALLOWED_HOSTS` is derived automatically — leave it unset.)

2. **Google:** [Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
   → Create OAuth client ID (Web application).
   - Authorized redirect URI: `https://ponos-you.vercel.app/accounts/google/login/callback/`
   - Copy the client ID/secret into Render as `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET`.
   - OAuth consent screen: add your own Google account as a **test user** (keep it in Testing mode for now).
3. **GitHub:** [Developer settings → OAuth Apps](https://github.com/settings/developers) → New.
   - Homepage URL: `https://ponos-you.vercel.app`
   - Callback URL: `https://ponos-you.vercel.app/accounts/github/login/callback/`
   - Copy ID/secret into Render as `GITHUB_OAUTH_CLIENT_ID` / `GITHUB_OAUTH_CLIENT_SECRET`.
4. Update the allauth site record (Render → service → **Shell**):
   ```
   python manage.py shell -c "from django.contrib.sites.models import Site; Site.objects.update_or_create(id=1, defaults={'domain': 'ponos-you.vercel.app', 'name': 'Ponos'})"
   ```

**Test it:** on the Vercel URL click *Continue with Google* (or GitHub). You
should land back in the app, signed in, with your name bottom-left.
Reload — you should stay signed in.

## Checkpoint 4 — Full feature pass (two accounts)

Use two accounts (e.g. one in a normal window, one in incognito):

- [ ] **Buddies:** A sends B a request by username → B sees the bell notification → accepts.
- [ ] **To-do:** A assigns B a task → B sees it under "Awaiting your response" → accepts → A gets a notification.
- [ ] **Groups:** A creates a group, adds B by username, posts a shared note → B sees it.
- [ ] **Attachments:** attach a small file to a task (works); try one over 5 MB (rejected with a clear message).
- [ ] **Pomodoro:** run a 1-minute focus session; the "completed today" count goes up.
- [ ] **Calendar / Timeline:** add an event; set availability, hit *Preview* then *Add to calendar*.
- [ ] **Theme:** change the accent colour in Settings, sign in on another browser — it follows your account.

## Checkpoint 5 — Make attachments durable (recommended before sharing widely)

Render's free-tier disk is wiped on every redeploy, which deletes uploaded
files. Use Cloudflare R2 (free tier, S3-compatible):

1. Cloudflare → R2 → create a bucket (`ponos-uploads`) and an API token with read/write.
2. Set on Render: `USE_S3=true`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
   `AWS_STORAGE_BUCKET_NAME`, `AWS_S3_ENDPOINT_URL` (`https://<account-id>.r2.cloudflarestorage.com`).
3. Make the bucket publicly readable (or attach a public domain) so attachment links open.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Sign-in button → Google error `redirect_uri_mismatch` | Redirect URI in Google console doesn't exactly match `https://<vercel-domain>/accounts/google/login/callback/` |
| Render deploy "Timed out" at the health check, logs full of `GET /api/accounts/csrf/ ... 400` | Django rejected the host (`DisallowedHost`). Fixed in code (the app now trusts `RENDER_EXTERNAL_HOSTNAME`); if you see it on an older version, set `ALLOWED_HOSTS` to your exact `*.onrender.com` hostname |
| Signed in, then immediately signed out | `FRONTEND_URL` on Render missing/incorrect (must be the exact Vercel URL) |
| `/api/...` returns the React page (even though `vercel.json` looks right) | Use regex rules (`/api/(.*)` → `.../api/$1`), not `/api/:path*` — the latter can miss URLs with a trailing slash. Then redeploy and retest in a private window |
| `/api/...` returns the React page | `vercel.json` still has `YOUR-RENDER-SERVICE`, or wasn't redeployed |
| Writes fail with 403 (CSRF) | `FRONTEND_URL` on Render doesn't exactly match your Vercel URL (scheme included, no trailing slash) |
| Sign-up shows "Couldn't reach the server" | The browser got no response. Most common: `VITE_API_URL` is set in Vercel (delete it, then **Redeploy** — env vars are baked in at build time). Also check the Network tab for a red/blocked `register/` request |
| Sign-up shows "unexpected response (HTTP 400)" | Django rejected the host: `FRONTEND_URL` on Render is missing or not exactly your Vercel URL |
| Everything is slow after idling | Render free tier cold start (~30–50s); a paid instance removes it |

Both platforms auto-deploy on every push to `main`; Render's build runs
migrations automatically.
