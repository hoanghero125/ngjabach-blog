import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { repoRoot } from './private-terms.mjs';
// usage: node tests/security.test.mjs   (after the other suites; server on :3100, test DB on :27999, admin testadmin)
// The fixes of the 2026-12-01 security audit: login limits that hold under bursts, a trusted device that
// cannot be locked out, drafts indistinguishable from missing posts, notes-to-self kept on the server,
// one cacheable address per public resource, link and markdown hardening, token shape checks, no built-in
// content in the JavaScript, HSTS on subdomains, no remote image host.
const require = createRequire(path.join(repoRoot, 'package.json'));
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const BASE = 'http://localhost:3100';
const SECRET = process.env.JWT_SECRET || 'local-test-secret-0123456789abcdef';
const ORIGIN = { Origin: BASE };
let fail = 0, n = 0;
const check = (name, ok, extra = '') => { n++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : '  <-- ' + extra}`); if (!ok) fail++; };
const req = async (method, p, { body, cookie, headers = {} } = {}) => {
  const res = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, text, headers: res.headers, cookies: res.headers.getSetCookie?.() || [] };
};
const login = (u, p, ipAddr, cookie) => req('POST', '/api/auth/login', { body: { username: u, password: p }, headers: { 'x-real-ip': ipAddr }, cookie });
const cookieNamed = (r, name) => r.cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`)) || '';

await mongoose.connect('mongodb://127.0.0.1:27999/ngjb_test');
const attempts = mongoose.connection.db.collection('loginattempts');
await attempts.deleteMany({}); // earlier suites leave failed logins behind; start from a clean slate

// ---------- login limits ----------
let rs = await Promise.all(Array.from({ length: 30 }, () => login('nobody-burst', 'wrong-password-1', '10.200.0.1')));
const count = (s) => rs.filter((r) => r.status === s).length;
check('a burst of 30 parallel logins from one address: at most 10 are judged, the rest refused', count(401) <= 10 && count(429) >= 20, `401: ${count(401)}, 429: ${count(429)}`);
const kept = await attempts.countDocuments({ key: 'user:nobody-burst' });
check('refused attempts do not count (a flood cannot extend a lock)', kept <= 10, kept);

let ok = await login('testadmin', 'correct-horse-battery', '10.200.0.2');
const session = cookieNamed(ok, 'ngjb_session');
const device = cookieNamed(ok, 'ngjb_device');
check('a successful login sets the session and a trusted-device cookie', ok.status === 200 && session && device, ok.cookies.join(' | '));
check('the device cookie is HttpOnly, SameSite=Strict, scoped to /api/auth', ok.cookies.some((c) => /^ngjb_device=/.test(c) && /HttpOnly/.test(c) && /SameSite=Strict/.test(c) && /Path=\/api\/auth/.test(c)), '');
const user = await mongoose.connection.db.collection('users').findOne({ username: 'testadmin' });
check('the password hash is upgraded to cost 12 at login', bcrypt.getRounds(user.password) === 12, bcrypt.getRounds(user.password));

// Exactly 30 judged failures (earlier suites may have left some): one at a time, 10 from each of 3 addresses.
await attempts.deleteMany({ key: 'user:testadmin' });
for (const a of ['10.201.0.1', '10.201.0.2', '10.201.0.3']) for (let i = 0; i < 10; i++) await login('testadmin', 'wrong-guess-xyz', a);
let r = await login('testadmin', 'correct-horse-battery', '10.201.0.9');
check('after 30 failures from 3 addresses, the username is locked for a new browser', r.status === 429, r.status);
r = await login('testadmin', 'correct-horse-battery', '10.201.0.9', device);
check('the owner with the trusted-device cookie still gets in', r.status === 200, r.status);
const forged = jwt.sign({ typ: 'device', u: 'testadmin' }, 'some-other-secret', { algorithm: 'HS256' });
r = await login('testadmin', 'correct-horse-battery', '10.201.0.8', `ngjb_device=${forged}`);
check('a forged device cookie does not lift the lock', r.status === 429, r.status);
// A password change voids every trusted-device cookie (it is tied to the current password).
await mongoose.connection.db.collection('users').updateOne({ username: 'testadmin' }, { $set: { password: bcrypt.hashSync('correct-horse-battery', 12) } });
r = await login('testadmin', 'correct-horse-battery', '10.201.0.7', device);
check('after a password change, an old device cookie no longer lifts the lock', r.status === 429, r.status);
await attempts.deleteMany({ key: { $in: ['user:testadmin', 'user:nobody-burst'] } });
ok = await login('testadmin', 'correct-horse-battery', '10.201.0.6');
const session2 = cookieNamed(ok, 'ngjb_session');

// ---------- session tokens ----------
const evil = jwt.sign({ sub: { $ne: null }, ver: 0 }, SECRET, { algorithm: 'HS256' });
check('a token whose subject is an object is refused (no query operators reach the database)', (await req('GET', '/api/auth/me', { cookie: `ngjb_session=${evil}` })).status === 401);
const strVer = jwt.sign({ sub: String(user._id), ver: '0' }, SECRET, { algorithm: 'HS256' });
check('a token whose version is not a number is refused', (await req('GET', '/api/auth/me', { cookie: `ngjb_session=${strVer}` })).status === 401);
check('the real session still works', (await req('GET', '/api/auth/me', { cookie: session })).status === 200);
const sessionNow = session2 || session;

// ---------- drafts ----------
r = await req('POST', '/api/blogs', { cookie: sessionNow, headers: ORIGIN, body: { title: 'Secret draft', slug: 'secret-codename-draft', content: 'Draft body.', tags: [], category: '', published: false } });
const draftId = r.data?._id;
check('draft created', r.status === 201, r.status);
const draftPage = await fetch(BASE + '/post/secret-codename-draft');
const missingPage = await fetch(BASE + '/post/no-such-post-anywhere');
check('a draft page answers 404, exactly like a missing post', draftPage.status === 404 && missingPage.status === 404, `${draftPage.status} / ${missingPage.status}`);
check('the draft API answers 404 to guests', (await req('GET', '/api/blogs/slug/secret-codename-draft')).status === 404);
r = await req('GET', '/api/blogs/slug/secret-codename-draft', { cookie: sessionNow });
check('the admin still gets the draft, never cached', r.status === 200 && /no-store/.test(r.headers.get('cache-control') || ''), r.status);
check('the private preview page exists and is not indexed', (await fetch(BASE + '/admin/preview/secret-codename-draft')).status === 200 && /noindex/.test((await fetch(BASE + '/admin/preview/secret-codename-draft')).headers.get('x-robots-tag') || ''));
if (draftId) await req('DELETE', `/api/blogs/${draftId}`, { cookie: sessionNow, headers: ORIGIN });

// ---------- notes-to-self and markdown hardening ----------
const content = 'Visible text.\n\n<!-- private note: secret-codename -->\n\n<div id="__NEXT_DATA__">x</div>\n\n[bad link](/\\evil.com) and [good link](/cv) and [rel](//evil.org)\n\n<img name="getElementById" src="/img/roland/roland-256.png">\n\n```html\n<!-- shown in a tutorial -->\n```';
r = await req('POST', '/api/blogs', { cookie: sessionNow, headers: ORIGIN, body: { title: 'Public post', slug: 'public-hardening-post', content, tags: [], category: '', published: true } });
const pubId = r.data?._id;
check('public post created', r.status === 201, r.status);
const list = await req('GET', '/api/blogs');
const fromList = (list.data || []).find((b) => b.slug === 'public-hardening-post');
check('the public list carries no HTML comments', fromList && !/private note/.test(fromList.content) && /Visible text/.test(fromList.content), fromList?.content);
check('the public list is cached a minute at the CDN', /s-maxage=60/.test(list.headers.get('cache-control') || ''), list.headers.get('cache-control'));
r = await req('GET', '/api/blogs/slug/public-hardening-post');
check('the public post API carries no HTML comments', r.status === 200 && !/private note/.test(r.text), r.status);
check('a published post is cached a minute, with no stale copies', /s-maxage=60/.test(r.headers.get('cache-control') || '') && !/stale-while-revalidate/.test(r.headers.get('cache-control') || ''), r.headers.get('cache-control'));
const postHtml = await (await fetch(BASE + '/post/public-hardening-post')).text();
check('the post page and its data carry no HTML comments', /Visible text/.test(postHtml) && !/private note/.test(postHtml), '');
check('an author-written id starting "__" is dropped', !/<div id="__NEXT_DATA__">x<\/div>/.test(postHtml) && /<div>x<\/div>/.test(postHtml), postHtml.match(/.{20}>x<\/div>.{0}/)?.[0]);
check('a link a browser would read as another site is dropped; a normal one kept', !/href="\/\\evil\.com"/.test(postHtml) && !/href="\/\/evil\.org"/.test(postHtml) && /href="\/cv"/.test(postHtml), '');
check('a name attribute (which could shadow document methods) is dropped', !/name="getElementById"/.test(postHtml) && /roland-256\.png/.test(postHtml), '');
check('a comment inside fenced code is kept (tutorials)', fromList && /shown in a tutorial/.test(fromList.content), '');
r = await req('POST', '/api/blogs', { cookie: sessionNow, headers: ORIGIN, body: { title: 'Unclosed', slug: 'unclosed-note', content: 'Text <!-- a note that never ends', tags: [], category: '', published: true } });
check('a post with an unclosed note is refused', r.status === 400 && /not closed/.test(r.data?.message || ''), r.status);
if (pubId) await req('DELETE', `/api/blogs/${pubId}`, { cookie: sessionNow, headers: ORIGIN });

// ---------- one address per public resource ----------
r = await req('GET', '/api/blogs?x=1');
check('/api/blogs with a stray parameter redirects to the canonical address', r.status === 308 && r.headers.get('location') === '/api/blogs', `${r.status} ${r.headers.get('location')}`);
r = await req('GET', '/api/site?lang=vi&bust=123');
check('/api/site keeps lang, drops the rest', r.status === 308 && r.headers.get('location') === '/api/site?lang=vi', `${r.status} ${r.headers.get('location')}`);
for (const [p, to] of [['/api/site?lang=xx', '/api/site'], ['/api/site?lang=vi&lang=vi', '/api/site?lang=vi'], ['/api/blogs?all=2', '/api/blogs']]) {
  r = await req('GET', p);
  check(`${p} redirects to ${to} (only canonical values pass)`, r.status === 308 && r.headers.get('location') === to, `${r.status} ${r.headers.get('location')}`);
}
r = await req('GET', '/api/site');
check('/api/site (public) is cached a minute at the CDN', /s-maxage=60/.test(r.headers.get('cache-control') || ''), r.headers.get('cache-control'));
check('/api/site?raw=1 is never cached', /no-store/.test((await req('GET', '/api/site?raw=1', { cookie: sessionNow })).headers.get('cache-control') || ''));
const up = await fetch(BASE + '/api/media?filename=t.png', { method: 'POST', headers: { cookie: sessionNow, Origin: BASE }, body: Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C6300010000050001', 'hex') });
const media = await up.json().catch(() => ({}));
if (media.url) {
  r = await req('GET', `${media.url}?n=${Date.now()}`);
  check('a media file with a cache-busting parameter redirects to its one address', r.status === 308 && r.headers.get('location') === media.url, `${r.status} ${r.headers.get('location')}`);
  await req('DELETE', media.url, { cookie: sessionNow, headers: ORIGIN });
} else check('media upload for the redirect check', false, up.status);

// ---------- built-in content stays on the server ----------
check('guests cannot read the built-in content', (await req('GET', '/api/site?defaults=1')).status === 401);
r = await req('GET', '/api/site?defaults=1', { cookie: sessionNow });
check('the admin gets the built-in content from the server', r.status === 200 && /\[placeholder/.test(r.text), r.status);
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = path.join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') && files.push(p); } };
walk(path.join(repoRoot, '.next', 'static'));
const leaked = files.filter((f) => /if VNPT allows it|MalEvo|\[placeholder: author list\]/.test(readFileSync(f, 'utf8')));
check('no built-in content (placeholder notes, hidden entries) in the browser JavaScript', files.length > 0 && leaked.length === 0, leaked.map((f) => path.basename(f)).join(', '));

// ---------- links, headers, images ----------
const raw = (await req('GET', '/api/site?raw=1', { cookie: sessionNow })).data;
r = await req('PUT', '/api/site', { cookie: sessionNow, headers: ORIGIN, body: { section: 'profile', data: { ...raw.profile, links: [...raw.profile.links, { label: 'Bad', href: '/\\evil.com', icon: 'website' }] } } });
check('a site link with a backslash is refused', r.status === 400, r.status);
const h = (await fetch(BASE + '/')).headers;
check('HSTS covers subdomains', /includeSubDomains/.test(h.get('strict-transport-security') || ''), h.get('strict-transport-security'));
const img = await fetch(BASE + '/_next/image?url=' + encodeURIComponent('https://dl.imgdrop.io/x.png') + '&w=64&q=75');
check('the image optimiser does not fetch remote hosts', img.status !== 200, img.status);
await req('POST', '/api/auth/logout', { cookie: sessionNow, headers: ORIGIN });

await mongoose.disconnect();
console.log(fail ? `${fail}/${n} FAILED` : `ALL ${n} PASSED`);
process.exit(fail ? 1 : 0);
