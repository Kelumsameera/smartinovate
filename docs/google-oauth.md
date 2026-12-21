# Google sign-in (OAuth) setup

1. Open <https://console.cloud.google.com/>, create or choose a project owned by the business account.
2. **APIs & Services → OAuth consent screen**: user type *External*; app name “SmartInnovate”; support email; logo
   (optional); authorized domain = the confirmed production domain; developer contact email. Scopes: only `openid`,
   `email`, `profile`. Publish the app (Testing mode only allows listed test users).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → *Web application*.
   - Authorized JavaScript origins: `https://<your-domain>` (and `http://localhost:3000` for development).
   - Authorized redirect URIs: `https://<your-domain>/api/auth/callback/google`
     (and `http://localhost:3000/api/auth/callback/google`).
4. Copy the client ID and secret into `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` on the server, set `AUTH_URL` to the
   same domain, and redeploy.
5. Test: sign in with a Google account → you should land in the customer portal with the Customer role.

Notes

- Only Google accounts with a verified email are accepted. The profile photo is synced on each Google sign-in.
- If someone already registered with email/password using the same address, Google sign-in is linked to that account
  (`allowDangerousEmailAccountLinking`). This is safe here because the `signIn` callback rejects any Google profile
  whose `email_verified` is not true, so only the real owner of the mailbox can link.
- Google sign-in never grants admin access. Staff roles are given in **Admin → Users** by a Super Admin.
- If the variables are missing, the Google button explains that Google sign-in is not configured.
