import { repoRoot } from './private-terms.mjs';
// usage: node tests/cms.test.mjs   (server on :3100, test DB on :27999; see tests/README.md)
import { createRequire } from 'module';
import path from 'path';
const proj = process.argv[2] || repoRoot;
const require = createRequire(path.join(proj, 'package.json'));
const mongoose = require('mongoose');

const BASE = 'http://localhost:3100';
let fail = 0, n = 0;
const check = (name, ok, extra = '') => { n++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : '  <-- ' + extra}`); if (!ok) fail++; };
const H = { Origin: BASE, 'x-real-ip': '10.42.0.1' };
const req = async (method, p, { body, cookie, headers = {}, raw } = {}) => {
  const res = await fetch(BASE + p, {
    method,
    headers: { ...(raw ? {} : { 'content-type': 'application/json' }), ...(cookie ? { cookie } : {}), ...headers },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const buf = Buffer.from(await res.arrayBuffer());
  let data = null; try { data = JSON.parse(buf.toString()); } catch {}
  return { status: res.status, data, buf, headers: res.headers };
};

const login = await req('POST', '/api/auth/login', { body: { username: 'testadmin', password: 'correct-horse-battery' }, headers: H });
const cookie = login.headers.get('set-cookie').split(';')[0];
const A = { cookie, headers: H };

// ---------- Site content ----------
let r = await req('GET', '/api/site');
check('public site content readable, defaults when nothing saved', r.status === 200 && r.data.profile.name === 'Nguyễn Gia Bách' && r.data.news.length === 15, r.status);
r = await req('PUT', '/api/site', { body: { section: 'news', data: [] } });
check('save without login -> 401', r.status === 401, r.status);
r = await req('PUT', '/api/site', { ...A, headers: { ...H, Origin: 'https://evil.example' }, body: { section: 'news', data: [] } });
check('save from another website -> 403', r.status === 403, r.status);
r = await req('PUT', '/api/site', { ...A, body: { section: 'admins', data: [] } });
check('unknown section -> 400', r.status === 400, r.status);
r = await req('PUT', '/api/site', { ...A, body: { section: 'news', data: [{ date: 'Jan 2027', text: 'x', href: 'javascript:alert(1)' }] } });
check('javascript: link rejected', r.status === 400 && /Recent updates › update 1 › Link/.test(r.data.message), JSON.stringify(r.data));
r = await req('PUT', '/api/site', { ...A, body: { section: 'news', data: [{ date: 'Jan 2027', text: 'x', href: '//evil.example/x' }] } });
check('protocol-relative link rejected', r.status === 400, r.status);
r = await req('PUT', '/api/site', { ...A, body: { section: 'profile', data: { photo: 'javascript:alert(1)', name: 'X' } } });
check('javascript: photo rejected', r.status === 400 && /Photo/.test(r.data.message), JSON.stringify(r.data));
r = await req('PUT', '/api/site', { ...A, body: { section: 'publications', data: [{ authors: ['A'], year: 2026 }] } });
check('missing required field named in error', r.status === 400 && /publication 1 › Title: is required/.test(r.data.message), JSON.stringify(r.data));
r = await req('PUT', '/api/site', { ...A, body: { section: 'profile', data: { name: 'x'.repeat(500), photo: '/img/a.jpg' } } });
check('over-long text rejected', r.status === 400 && /at most 100/.test(r.data.message), JSON.stringify(r.data));
r = await req('PUT', '/api/site', { ...A, body: { section: 'publications', data: [{ title: 'T', authors: ['A'], year: '20x6' }] } });
check('bad number rejected', r.status === 400 && /whole number/.test(r.data.message), JSON.stringify(r.data));
r = await req('PUT', '/api/site', { ...A, body: { section: 'news', data: [{ date: 'Jan 2027', text: { $gt: '' } }] } });
check('operator object rejected', r.status === 400, r.status);

r = await req('PUT', '/api/site', {
  ...A,
  body: { section: 'news', data: [{ date: 'Jan 2027', text: '  Paper accepted at TESTCONF.  ', href: 'https://example.org/p', isAdmin: true }, { date: 'Dec 2026', text: 'Second', href: '' }] },
});
check('valid save -> 200, page refreshed', r.status === 200 && r.data.refreshed === true, JSON.stringify(r.data));
check('text trimmed and unknown keys dropped', r.data?.data?.[0]?.text === 'Paper accepted at TESTCONF.' && !('isAdmin' in (r.data?.data?.[0] || {})), JSON.stringify(r.data?.data?.[0]));
r = await req('GET', '/api/site');
check('saved section returned, others still default', r.data.news[0].date === 'Jan 2027' && r.data.profile.name === 'Nguyễn Gia Bách', JSON.stringify(r.data.news[0]));
r = await req('GET', '/');
check('home page shows the new news right away', r.buf.toString().includes('Paper accepted at TESTCONF.'), 'not in HTML');

r = await req('PUT', '/api/site', {
  ...A,
  body: { section: 'profile', data: { name: 'Test Name', authorName: 'T. Name', photo: '/img/ngjabach.jpg', roles: ['Role A', '', '  '], location: 'Hanoi', email: 'a@b.co', cvPdf: '', bio: ['Bio line'], interests: ['X'], researchStatement: 'S', links: [{ label: 'Site', href: 'https://x.org', icon: 'website' }] } },
});
check('profile save, empty lines dropped', r.status === 200 && JSON.stringify(r.data.data.roles) === '["Role A"]', JSON.stringify(r.data));
r = await req('GET', '/cv');
check('CV page shows new name (server-rendered)', r.buf.toString().includes('Test Name'), 'not in HTML');

// A corrupted section in the database must fall back to the default, not break pages.
await mongoose.connect('mongodb://127.0.0.1:27999/ngjb_test');
await mongoose.connection.db.collection('sitecontents').updateOne({ key: 'main' }, { $set: { 'data.skills': [{ bogus: 1 }], 'data.projects': 'not a list' } });
r = await req('GET', '/api/site');
check('corrupted sections fall back to defaults', r.status === 200 && r.data.skills[0].group === 'Programming' && r.data.projects.length === 10, JSON.stringify(r.data?.skills?.[0]));
r = await req('GET', '/api/site'); // other sections intact
check('valid sections unaffected by corrupted ones', r.data.profile.name === 'Test Name', r.data?.profile?.name);
await mongoose.connection.db.collection('sitecontents').deleteMany({});
await mongoose.disconnect();

// ---------- Media ----------
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
r = await req('POST', '/api/media?filename=x.png', { raw: PNG, headers: { ...H, 'content-type': 'image/png' } });
check('upload without login -> 401', r.status === 401, r.status);
r = await req('POST', '/api/media?filename=../../etc/pass%20wd.png', { raw: PNG, cookie, headers: { ...H, 'content-type': 'image/png' } });
check('png upload -> 201', r.status === 201 && r.data.contentType === 'image/png', JSON.stringify(r.data));
check('filename cleaned (no path)', r.data?.filename === 'pass-wd.png', r.data?.filename);
const img = r.data;
r = await req('GET', img.url);
check('served with right type and long cache', r.status === 200 && r.headers.get('content-type') === 'image/png' && /immutable/.test(r.headers.get('cache-control')) && r.buf.equals(PNG), `${r.status} ${r.headers.get('content-type')}`);
r = await req('POST', '/api/media?filename=evil.png', { raw: Buffer.from('<html><script>alert(1)</script></html>'), cookie, headers: { ...H, 'content-type': 'image/png' } });
check('HTML disguised as PNG rejected', r.status === 415, r.status);
r = await req('POST', '/api/media?filename=x.svg', { raw: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'), cookie, headers: { ...H, 'content-type': 'image/svg+xml' } });
check('SVG rejected', r.status === 415, r.status);
r = await req('POST', '/api/media?filename=big.png', { raw: Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), cookie, headers: { ...H, 'content-type': 'image/png' } });
check('over 4 MB rejected', r.status === 413, r.status);
r = await req('POST', '/api/media?filename=cv.pdf', { raw: Buffer.from('%PDF-1.4\n%test pdf body\n'), cookie, headers: { ...H, 'content-type': 'application/pdf' } });
check('pdf upload -> 201', r.status === 201 && r.data.contentType === 'application/pdf', JSON.stringify(r.data));
r = await req('GET', '/api/media');
check('list requires login', r.status === 401, r.status);
r = await req('GET', '/api/media', { cookie });
check('list shows uploads without file bytes', r.status === 200 && r.data.length === 2 && !('data' in r.data[0]), JSON.stringify(r.data?.[0]));
r = await req('DELETE', img.url);
check('delete without login -> 401', r.status === 401, r.status);
r = await req('DELETE', img.url, A);
check('delete -> 200', r.status === 200, r.status);
r = await req('GET', img.url);
check('deleted file -> 404', r.status === 404, r.status);
check('bad media id -> 404', (await req('GET', '/api/media/not-an-id')).status === 404);

// ---------- Drafts ----------
r = await req('POST', '/api/blogs', { ...A, body: { title: 'Secret draft', slug: 'secret-draft', content: 'hidden', published: false } });
check('create draft -> 201, no publish date', r.status === 201 && r.data.published === false && !r.data.publishedAt, JSON.stringify(r.data));
const draft = r.data;
r = await req('GET', '/api/blogs');
check('draft hidden from public list', !r.data.some((b) => b.slug === 'secret-draft'), 'visible');
check('all=1 without login -> 401', (await req('GET', '/api/blogs?all=1')).status === 401);
r = await req('GET', '/api/blogs?all=1', { cookie });
check('all=1 as admin includes draft', r.data.some((b) => b.slug === 'secret-draft'), 'missing');
check('draft by slug hidden from public', (await req('GET', '/api/blogs/slug/secret-draft')).status === 404);
check('draft preview for admin', (await req('GET', '/api/blogs/slug/secret-draft', { cookie })).status === 200);
check('post by id requires login', (await req('GET', `/api/blogs/${draft._id}`)).status === 401);
r = await req('PUT', `/api/blogs/${draft._id}`, { ...A, body: { title: 'Secret draft', slug: 'secret-draft', content: 'hidden', published: 'yes' } });
check('non-boolean published rejected', r.status === 400, r.status);
r = await req('PUT', `/api/blogs/${draft._id}`, { ...A, body: { title: 'Now public', slug: 'secret-draft', content: 'hello', published: true } });
check('publish sets publish date', r.status === 200 && r.data.published === true && !!r.data.publishedAt, JSON.stringify(r.data));
r = await req('GET', '/api/blogs');
check('published post now public', r.data.some((b) => b.slug === 'secret-draft'), 'missing');

console.log(fail ? `${fail}/${n} FAILED` : `ALL ${n} PASSED`);
