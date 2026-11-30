import { privateTerms } from './private-terms.mjs';
// usage: node tests/live-check.mjs [base]   Read-only checks of the live site after a deploy.
const BASE = process.argv[2] || 'https://ngjabach.blog';
let fail = 0, n = 0;
const check = (name, ok, extra = '') => { n++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : '  <-- ' + extra}`); if (!ok) fail++; };
const get = async (p) => { const r = await fetch(BASE + p, { redirect: 'follow' }); return { status: r.status, text: await r.text() }; };
const SECRET = privateTerms();
if (!SECRET) console.log('SKIP leak checks: tests/private-terms.txt is missing (see private-terms.example.txt)');
const clean = (t) => !SECRET || !SECRET.test(t);

const api = JSON.parse((await get('/api/site')).text);
check('api: 30 awards, 6 selected, none hidden, no tier', api.awards.length === 30 && api.awards.filter((a) => a.show === 'selected').length === 6 && api.awards.every((a) => !('tier' in a) && a.show !== 'more'), api.awards.length);
check('api: the two VLSP 2026 tasks are separate research items; no teammates', api.projects.filter((p) => /^VLSP 2026 /.test(p.name) && p.category === 'Research').length === 2 && !/Hibiscus|Four-person/.test(JSON.stringify(api)), '');
check('api: no VLSP award', !api.awards.some((a) => /VLSP/.test(a.detail)), '');
check('api: two-paragraph bio, five tags', api.profile.bio.length === 2 && api.profile.interests.length === 5, '');
check('api: no placeholders, no paper names', !/\[placeholder/i.test(JSON.stringify(api)) && clean(JSON.stringify(api)), '');

const cv = await get('/cv');
check('/cv 200', cv.status === 200, cv.status);
check('/cv: plain honors, everything shown (no toggle)', !/Show (<!-- -->)?\d+(<!-- -->)? more/.test(cv.text) && !/<li hidden/.test(cv.text) && !/award-card/.test(cv.text), '');
check('/cv: GPA 3.8/4.0, no extra note', /GPA 3\.8\/4\.0/.test(cv.text) && !/Latest-semester/i.test(cv.text), '');
check('/cv: gold strips, 1280 px page', /gold-strip-left/.test(cv.text) && /max-w-\[1280px\]/.test(cv.text), '');
check('/cv: HERMES result', /85\.9 AUROC/.test(cv.text), '');
const vi = await get('/vi/cv');
check('/vi/cv Vietnamese', vi.status === 200 && /<html lang="vi"/.test(vi.text) && /Dịch máy VLSP 2026/.test(vi.text) && /Lương Văn Thiện/.test(vi.text), vi.status);
const home = await get('/');
check('home: publications before updates, no highlights', home.text.indexOf('id="pub-h"') > 0 && home.text.indexOf('id="pub-h"') < home.text.indexOf('id="news-h"') && !/award-card/.test(home.text), '');
check('home: papers under review counted, publication name shown', /href="\/research#under-review"/.test(home.text) && /Published as/.test(home.text) && /\(Gia-Bach Nguyen\)<\/title>/.test(home.text), '');
check('/cv: scholarship titles without the year; BK_DRiLL place without a team count', !/Scholarship, school year/.test(cv.text) && /placed 8th on the private test/.test(cv.text), '');
// The Profile is saved in the admin, so these two follow only once Bach runs the design folder's apply-live-copy.mjs.
check('profile: security-first bio (after apply-live-copy)', /^I build machine learning for malware detection and analysis/.test(api.profile.bio[0]), api.profile.bio[0].slice(0, 60));
check('profile: status is the PhD call to action (after apply-live-copy)', /^Looking for PhD positions/.test(api.profile.status), api.profile.status);
const post = await get('/post/hermes-when-clinical-notes-become-a-knowledge-graph');
check('post: duplicate sentence gone (after apply-live-copy)', !/Always keeping the higher-scoring candidate/.test(post.text), '');
check('post is server-rendered (title, body, description in HTML)', post.status === 200 && /<title[^>]*>HERMES/.test(post.text) && /MIMIC-III/.test(post.text) && /<meta name="description"/.test(post.text), post.status);
const blog = await get('/blog');
check('/blog lists the post in its HTML', /HERMES: When Clinical Notes/.test(blog.text), '');
check('/post/unknown is a 404', (await get('/post/no-such-post-anywhere')).status === 404, '');
check('v4: News in the nav, stage marks and figures on the CV, research systems', /href="\/news"/.test(home.text) && /stage-mark full/.test(cv.text) && /<strong[^>]*>13th of 74 teams/.test(cv.text) && /id="systems"/.test((await get('/research')).text), '');
const projRedirect = await fetch(BASE + '/projects', { redirect: 'manual' });
check('v4: /projects redirects to /research#systems', projRedirect.status === 307 && /\/research#systems$/.test(projRedirect.headers.get('location') || ''), projRedirect.status);
const hsts = (await fetch(BASE + '/')).headers.get('strict-transport-security') || '';
check('security: HSTS covers subdomains', /includeSubDomains/.test(hsts), hsts);
// Vercel keeps s-maxage for itself and sends browsers "max-age=0", so ask its cache header instead.
await fetch(BASE + '/api/blogs');
const blogsApi = await fetch(BASE + '/api/blogs');
const vcache = blogsApi.headers.get('x-vercel-cache') || '';
check('security: public post list served from the CDN cache, without HTML comments', /HIT|STALE/.test(vcache) && !/<!--/.test(await blogsApi.text()), vcache);
const bust = await fetch(BASE + '/api/blogs?x=' + Date.now(), { redirect: 'manual' });
check('security: stray query parameters redirect to the canonical address', bust.status === 308, bust.status);
const chunks = [...home.text.matchAll(/src="(\/_next\/static\/chunks\/pages\/_app-[^"]+\.js)"/g)].map((m) => m[1]);
const appJs = chunks.length ? await (await fetch(BASE + chunks[0])).text() : '';
check('security: no built-in content in the browser JavaScript', appJs.length > 0 && !/if VNPT allows it|\[placeholder: author list\]/.test(appJs), chunks[0]);
for (const p of ['/', '/cv', '/research', '/news', '/blog', '/vi', '/vi/cv']) {
  const r = await get(p);
  check(`${p}: 200, no placeholders or paper names`, r.status === 200 && !/\[placeholder/i.test(r.text) && clean(r.text), r.status);
}
for (const a of ['/img/roland/cursor-32.png', '/img/roland/cursor-pointer-32.png']) check(`asset ${a}`, (await fetch(BASE + a)).status === 200, '');
const css = await Promise.all([...home.text.matchAll(/href="(\/_next\/static\/css\/[^"]+)"/g)].map((m) => fetch(BASE + m[1]).then((x) => x.text())));
check('css: cursor hotspot 1 1, ripple, strips', css.some((c) => /cursor-32\.png"?\)? ?1 1/.test(c)) && css.some((c) => /\.click-ripple/.test(c) && /\.gold-strip/.test(c)), '');
console.log(fail ? `${fail} of ${n} FAILED` : `ALL ${n} PASSED`);
process.exit(fail ? 1 : 0);
