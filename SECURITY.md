# Security notes

Audit of the attached build (`site code.zip`) and the related PHP backend
(`index.php` found on the device).

## 1. Exposed master key - critical

`omni-data/.master.key` was shipped inside the static site archive: a 32-byte
master key sitting next to the deployed site.

Static files are public: anyone who can fetch the site can fetch this key.
It is excluded from this deploy, but **treat it as compromised**:

1. Rotate/replace the key on the server.
2. Re-encrypt anything protected with it.
3. Never place keys, `data.json`, login logs or session files under the web root.

## 2. Backend findings (`index.php`)

| # | Severity | Finding | Fix |
|---|----------|---------|-----|
| 1 | Critical | Default admin password is `omkareshwar` (hardcoded hash). | Force a password change on first login; never ship a default. |
| 2 | High | `data.json`, `failed_logins.json` and uploads live in the web root and are directly fetchable. `data.json` contains the bcrypt hash and all content. | Move state outside the document root (e.g. `../omni-data/`), or deny access in the server config. |
| 3 | High | Session cookie uses PHP defaults: no `HttpOnly`, `SameSite`, `Secure`; no `use_strict_mode`. | `session_set_cookie_params(['httponly'=>true,'samesite'=>'Strict','secure'=>$https])` and `ini_set('session.use_strict_mode','1')` before `session_start()`. |
| 4 | Medium | No security headers (CSP, `X-Content-Type-Options`, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`, HSTS). | Send them for HTML responses; JSON API can stay strict. |
| 5 | Medium | Auth token accepted from the query string (`check_auth?token=`), so it can end up in logs/referrers. | Accept it from `POST` body or an `Authorization` header only. |
| 6 | Medium | Uploads are stored under the web root and may be served inline. PDFs/TXT are allowed. | Serve with `Content-Disposition: attachment`, disable script execution in `uploads/` (`.htaccess`/server config), keep MIME allow-list. |
| 7 | Low | Failed-login file grows forever and stores IPs without expiry. | Prune entries older than 24h. |
| 8 | Low | `logout` destroys the session but not the cookie. | `setcookie(session_name(), '', time()-42000, '/')`. |
| 9 | Low | Read-modify-write races on `data.json` can lose concurrent edits. | Already uses `LOCK_EX` on write; add `flock` around read+write. |

Good practices already present: `password_hash`/`password_verify`, `hash_equals`,
`session_regenerate_id(true)` on login, `finfo` MIME checks, random upload names,
`esc_url` scheme allow-list, HTML escaping in the admin UI, host-header validation,
rate limiting, `display_errors=0`, upload path traversal protection.

## 3. Preview shim (`assets/preview-api.js`)

- Runs entirely in the visitor's browser; content lives in `localStorage`.
- It is **not** an auth system. Anyone can read or edit their own local copy with
  devtools. Do not store confidential content in it.
- The password is client-side by design. It is removed from production deployments.
- Uploads are limited to images under 800 KB to protect the storage quota.

## 4. Deployment hygiene

- `.nojekyll` is present so GitHub Pages serves all files as-is.
- No secrets, no `data.json`, no uploads, no session state are part of this repo.
- External media URLs were replaced with local assets.
- A CSP is set in `index.html` (GitHub Pages cannot set headers).
