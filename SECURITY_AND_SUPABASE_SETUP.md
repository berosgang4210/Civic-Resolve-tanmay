# Security Warning Fix & Supabase Setup

## 1. Fix Chrome "Dangerous site" warning (civic-resolve-tanmay.vercel.app)

Chrome shows this when Google Safe Browsing flags the domain. For a legitimate app like yours it’s often a **false positive** (new domain, no history yet).

### What we fixed in code
- **CSP (Content-Security-Policy)** in `vercel.json` was blocking Supabase. We updated it to:
  - Allow scripts from `https://cdn.jsdelivr.net` (Supabase client).
  - Allow connections to `https://*.supabase.co` so auth and API calls work.
- After redeploying to Vercel, the app can talk to Supabase correctly. That doesn’t remove the Chrome warning by itself; you still need to report it (below).

### What you need to do in Chrome / Google
1. In Chrome, on the warning page, click **Details**.
2. Use the link to **report that this is not a dangerous site** (or open: [Report a Safe Browsing error](https://safebrowsing.google.com/safebrowsing/report_error/)).
3. Enter: `https://civic-resolve-tanmay.vercel.app`
4. Submit. Google may take 24–48 hours to re-check; after that the warning often goes away.

Until then you can:
- Use **another browser** (e.g. Edge, Firefox) to open the site, or
- In Chrome, click **Details** and choose to proceed (not recommended long-term; fixing the flag is better).

---

## 2. OAuth-safe auth (redirect allowlist)

Redirects after login are **allowlisted** so the app cannot be used for open-redirect or phishing:

- **Allowed post-login paths:** `dashboard.html`, `report.html`, `map.html`, `authority.html`, `index.html` (and paths without `.html` where applicable).
- Stored `civic_redirect` is only used if it matches this list; otherwise the app redirects to the role default (dashboard or authority).
- When you add **Supabase OAuth** (e.g. Google/GitHub), use the same idea:
  - Set `redirectTo` to a URL that is in your Supabase **Redirect URLs** (e.g. `https://civic-resolve-tanmay.vercel.app/dashboard.html`).
  - You can get a safe redirect URL from the API: `GET /api/config/auth-redirect-url` returns `redirectUrl` and `allowedPaths`.
  - Supabase handles PKCE for OAuth; we only restrict where we send the user after auth.

---

## 3. Supabase configuration for Vercel

For auth (login/signup) to work on **https://civic-resolve-tanmay.vercel.app**, Supabase must allow that URL.

### In Supabase Dashboard
1. Open [Supabase Dashboard](https://app.supabase.com) → your project (**wkihcwhwvfmbsuexifkc**).
2. Go to **Authentication** → **URL Configuration**.
3. Set:
   - **Site URL:** `https://civic-resolve-tanmay.vercel.app`
   - **Redirect URLs:** add:
     - `https://civic-resolve-tanmay.vercel.app`
     - `https://civic-resolve-tanmay.vercel.app/**`
4. Save.

### Vercel environment variables (optional override)
If you want to override the defaults, in Vercel → Project → **Settings** → **Environment Variables** add:

- `SUPABASE_URL` = your Supabase project URL  
- `SUPABASE_ANON_KEY` = your Supabase anon/public key  
- `SUPABASE_SERVICE_ROLE_KEY` = service role key (server only; never expose in client)

Redeploy after changing env vars.

---

## 4. Test Supabase configuration

### Server-side test (works even if Chrome blocks the site)
From any machine with internet:

```bash
curl https://civic-resolve-tanmay.vercel.app/api/test/supabase
```

- **Success:** `{"ok":true,"message":"Supabase connected",...}`
- **Failure:** `{"ok":false,"error":"...","details":"..."}`

### Client-side config check
In a browser (or another browser if Chrome blocks the app):

- **Config:**  
  `https://civic-resolve-tanmay.vercel.app/api/config/supabase`  
  Should return `url` and `anonKey` (no service role key).

### In-browser test (after Chrome warning is gone or in another browser)
1. Open `https://civic-resolve-tanmay.vercel.app`.
2. Open DevTools (F12) → **Console**.
3. After the page loads you should see no Supabase-related errors, and auth (login/signup) should work if URL Configuration is set as above.

---

## 5. Summary checklist
- [ ] Redeploy on Vercel after pulling the latest code (CSP + test endpoint).
- [ ] In Supabase: set **Site URL** and **Redirect URLs** for `civic-resolve-tanmay.vercel.app`.
- [ ] Run `curl .../api/test/supabase` to confirm Supabase is connected.
- [ ] Report the Chrome Safe Browsing false positive so the warning can be cleared.
