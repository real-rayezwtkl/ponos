# Letting anyone sign in with Google

Right now Google only lets the test users you listed sign in, because the OAuth
consent screen is in **Testing** mode. Ponos only asks Google for the basic
sign-in scopes (`openid`, email, profile). Google classes these as
*non-sensitive*, so there is no scope review — you mainly need to publish the
app and give Google correct branding links.

> Google's console is reorganised from time to time (it is now "Google Auth
> Platform" with **Branding**, **Audience** and **Data Access** pages). If a
> label differs, look for the equivalent.

## 1. Fill in Branding (Google Auth Platform → Branding)

| Field | Value (replace the domain with yours) |
|---|---|
| App name | `Ponos` |
| User support email | an inbox you actually read |
| Application home page | `https://ponos-livid.vercel.app` |
| Privacy policy link | `https://ponos-livid.vercel.app/privacy` |
| Terms of service link | `https://ponos-livid.vercel.app/terms` |
| Developer contact email | an inbox you actually read |

Both pages are built into the app and open without signing in. Before you
publish, edit `frontend/src/legal/config.ts` and set `contactEmail` (and
`operator` if you want your name shown), then redeploy.

## 2. Check Data Access

Only these scopes should be listed, all non-sensitive: `openid`,
`.../auth/userinfo.email`, `.../auth/userinfo.profile`. Don't add others.

## 3. Publish (Audience → Publish app)

Click **Publish app** to move from *Testing* to *In production*. Then test with a
Google account that is **not** on your test-user list, in a private window.

## 4. Optional but recommended: your own domain

Google's guidance is that branding (name, privacy policy, terms) is only shown
as verified once the domains involved are ones **you own** and can verify in
Search Console, and `vercel.app` is a shared domain you can't verify. Signing in
still works without this, but to get a clean, verified consent screen:

1. Buy a domain and add it in Vercel → your project → **Settings → Domains**.
2. In Render set `FRONTEND_URL` to both addresses, comma-separated, e.g.
   `https://ponos.example.com,https://ponos-livid.vercel.app`.
3. Add the new redirect URI in Google
   (`https://ponos.example.com/accounts/google/login/callback/`) and in your
   GitHub OAuth app.
4. Verify the domain in Google Search Console, add it under **Branding →
   Authorized domains**, update the three links above to the new domain, and
   submit for brand verification.

## Things to know

- Google recommends separate Google Cloud projects for testing and production.
  For a small project one project is fine; use two if you start experimenting
  with new scopes.
- If you ever request a sensitive scope (Calendar, Drive, …) a full verification
  review (days to weeks) is required. Ponos doesn't.
- Account deletion is currently "contact us" (see the Privacy Policy). Add a
  self-service delete before any app-store launch.
