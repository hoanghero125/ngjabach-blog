# Security audit and fixes (2026-12-01)

Bach asked for an audit of what attackers could exploit, backend and front end ("make sure the front end
has no hint or things someone could exploit and get in"), then said go to the fixes. Branch
`fix/security-2026-12`.

## How it was done

Three read-only opus auditors with different lenses (API and auth; what the browser receives; dependencies,
secrets and configuration). Their claims were re-checked on a local copy before reporting. After the fixes,
one more opus auditor reviewed the diff assuming something broke; its findings were fixed too.

## Verdict

No unauthenticated way into the admin, drafts, raw content or writes. Held up: auth on every route, the CSRF
check (Origin, plus SameSite=Strict cookies), HS256 pinning, sanitised markdown (no script path), a strong
script CSP, no source maps, npm audit 0 (next 15.5.29), no open redirects.

## Bach's own actions (not code)

- **Rotate old credentials.** Early versions of this project were less careful with credentials; treat any
  admin password used before 2026 as known, and change it (`node scripts/create-admin.mjs` resets it and
  signs out every session). Details are in Bach's private notes, not here.
- In Vercel (Dek's account): scope MONGODB_URI and JWT_SECRET to Production only, protect preview
  deployments, check JWT_SECRET is at least 32 random characters, and add a Firewall rate limit.
- After the deploy, sign out and in once: it sets the trusted-device cookie and upgrades the password hash
  to the new cost (until then a wrong password for the real username answers slightly faster).

## Fixes

| Finding (confirmed how) | Fix |
|---|---|
| Login limit raced: 40 parallel wrong logins from one address were all judged (local test) | Each attempt is recorded before it is judged; refused requests are released, so a flood cannot extend a lock |
| A stranger could lock the owner out with 30 failures on the username | A trusted-device cookie (HttpOnly, Path=/api/auth, tied to the current password) skips the username limit, never the per-address one |
| Draft oracle: a draft's address answered 200, a missing post 404 (local test) | Drafts are 404 like missing posts; the admin previews them at `/admin/preview/<slug>` (shared `PostView`) |
| The built-in content (placeholder notes, hidden entries) shipped in every page's JavaScript | The client gets an empty skeleton (`site/empty.ts`); the admin fetches defaults from `/api/site?defaults=1` |
| Public reads hit the database on every request; query strings dodged the CDN | Canonical addresses (unknown, repeated or unexpected query values redirect, 308), a short CDN cache, and a 15-second memo per warm function, cleared on every post change; Mongo pool 5 |
| Notes-to-self (HTML comments) public in the API and page data | Stripped from every public response; fenced code kept; an unclosed `<!--` cannot be saved |
| `#%` in a post address crashed the page | `decodeHash` falls back to the raw fragment |
| `/\evil.com` passed the link checks; in posts, `/\` and `//` links, `__` ids and `name` attributes | Refused in site links; dropped after sanitising in posts (`rehypeHarden`) |
| JWT subject not type-checked (matters only if the secret leaks) | Subject must be a 24-hex id, version a number |
| Unused remote image host | Removed; `images.unoptimized` |
| Placeholder cleaner backtracked (1.6 s on 1,500 spaces) | A linear scan |
| HSTS without subdomains | `max-age=63072000; includeSubDomains` (preload is Bach's call) |
| bcrypt cost 10 | Cost 12, upgraded at login; the timing dummy matches |
| Helper script: any SITE_URL, session left open, Git Bash echoes passwords | Only the live site or a local copy; signs out; warns when input is not a terminal |

Not changed: Google Fonts, `/api/auth/me` on every page view, media ids guessable by time (low; a larger
change), and the author list of Paper #1 (Bach's earlier ruling allows it).

## Tests

site 196, API 44, CMS 43, and the new `tests/security.test.mjs` 42 (run last; it starts from cleared login
attempts). `tests/live-check.mjs` gains four security checks for after the deploy.
