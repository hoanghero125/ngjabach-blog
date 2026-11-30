const BASE = 'http://localhost:3100';
const ORIGIN = { Origin: BASE };
let fail = 0, n = 0;
const check = (name, ok, extra = '') => { n++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : '  <-- ' + extra}`); if (!ok) fail++; };
const req = async (method, path, { body, cookie, headers = {} } = {}) => {
  const res = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  let data = null; try { data = await res.json(); } catch {}
  return { status: res.status, data, setCookie: res.headers.get('set-cookie') || '', headers: res.headers };
};
const ip = (x) => ({ 'x-real-ip': x });
const login = (u, p, ipAddr = '10.0.0.1', extra = {}) => req('POST', '/api/auth/login', { body: { username: u, password: p }, headers: { ...ip(ipAddr), ...extra } });
const post = (i) => ({ title: `Post ${i}`, slug: `post-${i}`, content: `# Hello ${i}\n\nBody $x^${i}$`, tags: ['a', 'A ', 'a', 'b'] });

// --- public + unauthenticated
let r = await req('GET', '/api/blogs');
check('public list works', r.status === 200 && Array.isArray(r.data), r.status);
r = await req('POST', '/api/blogs', { body: post(1) });
check('create without login -> 401', r.status === 401, r.status);
r = await req('PUT', '/api/blogs/reorder', { body: { ids: [] } });
check('reorder without login -> 401', r.status === 401, r.status);
r = await req('GET', '/api/auth/me');
check('session check without cookie -> 401', r.status === 401, r.status);
check('old swap endpoint removed', (await req('PUT', '/api/blogs/swap/a/b')).status === 404);

// --- login validation & NoSQL injection
r = await login({ $ne: null }, { $ne: null });
check('operator-object login -> 400 (NoSQL injection blocked)', r.status === 400, r.status);
r = await login('testadmin', 'wrong-password', '10.9.9.9');
check('wrong password -> 401, no cookie', r.status === 401 && !r.setCookie, r.status);
r = await login('nobody', 'whatever', '10.9.9.9');
check('unknown user -> same 401 message', r.status === 401 && r.data?.message === 'Invalid credentials', JSON.stringify(r.data));
r = await login('testadmin', 'correct-horse-battery', '10.0.0.1', { Origin: 'https://evil.example' });
check('login from another website -> 403', r.status === 403, r.status);

r = await login('testadmin', 'correct-horse-battery');
check('correct login -> 200', r.status === 200, r.status);
const sc = r.setCookie;
check('cookie is HttpOnly', /HttpOnly/i.test(sc), sc);
check('cookie is SameSite=Strict', /SameSite=Strict/i.test(sc), sc);
check('cookie is Secure in production', /Secure/i.test(sc), sc);
check('token not in response body', !JSON.stringify(r.data).includes('eyJ'), JSON.stringify(r.data));
const cookie = sc.split(';')[0];
check('session check with cookie -> 200', (await req('GET', '/api/auth/me', { cookie })).status === 200);

// --- CSRF
r = await req('POST', '/api/blogs', { cookie, body: post(1), headers: { Origin: 'https://evil.example' } });
check('create from another website (CSRF) -> 403', r.status === 403, r.status);

// --- validation
for (const [name, body] of [
  ['slug with spaces', { ...post(9), slug: 'bad slug' }],
  ['slug as object', { ...post(9), slug: { $gt: '' } }],
  ['missing title', { ...post(9), title: '' }],
  ['tags not strings', { ...post(9), tags: [{ $ne: 1 }] }],
  ['too many tags', { ...post(9), tags: Array.from({ length: 25 }, (_, i) => `t${i}`) }],
]) {
  r = await req('POST', '/api/blogs', { cookie, body, headers: ORIGIN });
  check(`rejects ${name} -> 400`, r.status === 400, `${r.status} ${JSON.stringify(r.data)}`);
}

// --- create, ordering, tags dedupe
const created = [];
for (const i of [1, 2, 3]) {
  r = await req('POST', '/api/blogs', { cookie, body: post(i), headers: ORIGIN });
  created.push(r.data);
  if (i === 1) check('create -> 201 with deduped tags', r.status === 201 && JSON.stringify(r.data.tags) === '["a","A","b"]', `${r.status} ${JSON.stringify(r.data?.tags)}`);
}
r = await req('POST', '/api/blogs', { cookie, body: post(1), headers: ORIGIN });
check('duplicate slug gets -1 suffix', r.status === 201 && r.data.slug === 'post-1-1', r.data?.slug);
created.push(r.data);
let list = (await req('GET', '/api/blogs')).data;
check('newest post listed first', list[0].slug === 'post-1-1' && list[3].slug === 'post-1', list.map(b => b.slug).join(','));

// --- reorder
const wanted = [created[0], created[2], created[3], created[1]].map(b => b._id);
r = await req('PUT', '/api/blogs/reorder', { cookie, body: { ids: wanted }, headers: ORIGIN });
check('reorder -> 200', r.status === 200, r.status);
list = (await req('GET', '/api/blogs')).data;
check('reorder persisted exactly', JSON.stringify(list.map(b => b._id)) === JSON.stringify(wanted), list.map(b => b.slug).join(','));
r = await req('PUT', '/api/blogs/reorder', { cookie, body: { ids: wanted.slice(1) }, headers: ORIGIN });
check('reorder with a missing post -> 409', r.status === 409, r.status);
r = await req('PUT', '/api/blogs/reorder', { cookie, body: { ids: [wanted[0], wanted[0], wanted[1], wanted[2]] }, headers: ORIGIN });
check('reorder with duplicate ids -> 400', r.status === 400, r.status);

// --- update keeps slug, slug route
r = await req('PUT', `/api/blogs/${created[0]._id}`, { cookie, body: { ...post(1), title: 'Renamed title' }, headers: ORIGIN });
check('update title keeps the URL slug', r.status === 200 && r.data.slug === 'post-1' && r.data.title === 'Renamed title', JSON.stringify(r.data?.slug));
check('get by slug', (await req('GET', '/api/blogs/slug/post-1')).data?.title === 'Renamed title');
check('weird slug -> 404', (await req('GET', '/api/blogs/slug/%24ne')).status === 404);
r = await req('GET', '/api/blogs/not-an-id');
check('invalid id -> 400 generic message', r.status === 400 && !('invalidId' in (r.data || {})), JSON.stringify(r.data));

// --- delete renumbers
r = await req('DELETE', `/api/blogs/${created[2]._id}`, { cookie, headers: ORIGIN });
check('delete -> 200', r.status === 200, r.status);
list = (await req('GET', '/api/blogs')).data;
check('order renumbered after delete', JSON.stringify(list.map(b => b.order)) === '[2,1,0]', JSON.stringify(list.map(b => b.order)));

// --- logout revokes
r = await req('POST', '/api/auth/logout', { cookie, headers: ORIGIN });
check('logout clears cookie', r.status === 200 && /Max-Age=0/.test(r.setCookie), r.setCookie);
check('old cookie rejected after logout (revoked)', (await req('POST', '/api/blogs', { cookie, body: post(7), headers: ORIGIN })).status === 401);
check('forged token rejected', (await req('GET', '/api/auth/me', { cookie: 'ngjb_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.' })).status === 401);

// --- rate limit
for (let i = 0; i < 10; i++) await login('testadmin', `bad-${i}`, '10.66.66.66');
r = await login('testadmin', 'correct-horse-battery', '10.66.66.66');
check('11th attempt from same IP -> 429 even with right password', r.status === 429 && r.headers.get('retry-after') === '900', r.status);
r = await login('testadmin', 'correct-horse-battery', '10.77.77.77');
check('other IP can still log in', r.status === 200, r.status);

// --- headers
const page = await fetch(BASE + '/blog');
const h = page.headers;
check('CSP header set', (h.get('content-security-policy') || '').includes("script-src 'self'"), h.get('content-security-policy'));
check('X-Frame-Options DENY', h.get('x-frame-options') === 'DENY');
check('nosniff', h.get('x-content-type-options') === 'nosniff');
check('no X-Powered-By', !h.get('x-powered-by'));
check('admin pages noindex', ((await fetch(BASE + '/admin')).headers.get('x-robots-tag') || '').includes('noindex'));
console.log(fail ? `${fail}/${n} FAILED` : `ALL ${n} PASSED`);
