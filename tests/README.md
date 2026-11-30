# Tests

End-to-end checks run against a local production build and a throwaway in-memory MongoDB. They never
touch the real database. Each suite prints one PASS or FAIL line per check and exits 1 if any fails.

| File | Checks |
|---|---|
| `site.test.mjs` | Site content and CV: placeholders never public, masked papers, honors, layout markers, English and Vietnamese, the server-rendered blog and its refresh, leak scans of pages, API and JS bundle |
| `api.test.mjs` | Login, sessions and cookies, CSRF and injection guards, post validation, create, reorder, update and delete |
| `cms.test.mjs` | Admin site content (validation, defaults fallback, page refresh) and media uploads |
| `security.test.mjs` | The 2026-12-01 audit fixes: login limits under bursts, trusted device, drafts as 404, notes-to-self kept on the server, canonical cached public reads, link and markdown hardening, token shape, no built-in content in the browser JavaScript, HSTS |
| `live-check.mjs` | Read-only checks of the live site after a deploy (`node tests/live-check.mjs [base]`) |
| `reset-site.mjs` | Drops saved content in the test DB and refreshes the pages (before screenshots) |
| `shoot.mjs` | Full-page screenshots through headless Chrome (`path@theme@width` specs) |

## Run

From the repo root, in Git Bash:

```bash
npm --prefix tests install                 # once: mongodb-memory-server
node tests/start-db.mjs &                  # throwaway DB on port 27999; leave it running
MONGODB_URI=mongodb://127.0.0.1:27999/ngjb_test JWT_SECRET=local-test-secret-0123456789abcdef npx next build
MONGODB_URI=mongodb://127.0.0.1:27999/ngjb_test JWT_SECRET=local-test-secret-0123456789abcdef node node_modules/next/dist/bin/next start -p 3100 &
printf 'testadmin\ncorrect-horse-battery\ncorrect-horse-battery\n' | MONGODB_URI=mongodb://127.0.0.1:27999/ngjb_test node scripts/create-admin.mjs
node tests/site.test.mjs && node tests/api.test.mjs && node tests/cms.test.mjs && node tests/security.test.mjs
```

- Run the suites on a FRESH database, in that order: they save and restore content, and a re-run on the
  same database can fail on leftovers. Restart `start-db.mjs` for a clean one.
- Start the server with `node`, not `npx`: on Windows, stopping an `npx` launch leaves the server holding
  the port.
- Create the admin only after the database is up; `create-admin` prints `Admin account "testadmin" created.`
  when it worked.

## Private terms

The leak checks look for the titles and code names of papers under review and personal identifiers.
Those terms are private, so they are not in the repo: put them in `tests/private-terms.txt` (gitignored),
one per line, as in `private-terms.example.txt`. Without the file the leak checks are skipped and the
suite says so.
