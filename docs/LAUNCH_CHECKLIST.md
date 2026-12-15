# Launch checklist

Use this before submitting Ponos to any app store or moving OAuth out of
testing mode. Not legal advice — have a lawyer review the policy docs if
you're launching to the public at scale.

## Before any public launch

- [ ] Fill in `docs/PRIVACY_POLICY.md` and `docs/TERMS_OF_SERVICE.md` with
      your real name/org, contact email, and jurisdiction.
- [ ] Host both at a public, stable URL (e.g. GitHub Pages, or a page on
      your own domain).
- [ ] Pick a final license if MIT isn't right for you (swap `LICENSE`).

## Email/password accounts

- [ ] Email addresses are **not verified** at sign-up. Before a wide public
      launch, add email verification (and password reset) with a transactional
      email provider, so nobody can register with an address they don't own.

## Google/GitHub OAuth consent screen

- [ ] Add the privacy policy URL to the OAuth consent screen config.
- [ ] Verify your domain in Google Search Console if using a custom domain
      for the privacy policy / homepage.
- [ ] Keep the app in "Testing" mode with explicit test users while you
      develop; only submit for verification when ready for public sign-ups.

## Google Play Store (Android)

- [ ] Create a Play Console developer account (one-time $25 fee).
- [ ] Generate a signed release build:
      `cd frontend && npm run android:sync && npm run android:open`, then
      **Build > Generate Signed Bundle/APK** in Android Studio.
- [ ] Fill out the **Data Safety** section accurately (this app collects:
      account email/name via OAuth, and user-generated content — tasks,
      notes, calendar events).
- [ ] New personal developer accounts: run a **closed test with 12+
      testers for 14 continuous days** before you can publish publicly.
- [ ] Set `targetSdkVersion` to the current Play-required API level (check
      `frontend/android/app/build.gradle` — Google updates this requirement
      roughly yearly).
- [ ] Add a privacy policy URL in the Play Console store listing.

## Windows/Linux desktop (Tauri)

- [ ] `cd frontend && npm run desktop:build` on each target OS (Tauri
      cross-compiles poorly; build on the OS you're targeting, or use CI
      runners for each).
- [ ] Windows: consider code-signing the installer to avoid SmartScreen
      warnings (requires a code-signing certificate).
- [ ] Linux: Tauri can output `.deb`, `.rpm`, and `AppImage` — pick based on
      your target distros.

## Website

- [ ] Deploy the Django backend somewhere with HTTPS (Railway, Render,
      Fly.io, a VPS, etc.) and update `FRONTEND_URL`/`CORS_ALLOWED_ORIGINS`/
      `CSRF_TRUSTED_ORIGINS` in `backend/config/settings.py` accordingly.
- [ ] Deploy the frontend build (`npm run build` → `frontend/dist`) to
      static hosting (Vercel, Netlify, Cloudflare Pages, etc.).
- [ ] Update OAuth redirect URIs in Google/GitHub developer consoles to
      point at your production backend domain.
