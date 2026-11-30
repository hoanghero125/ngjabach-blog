import path from 'node:path';
import { privateTerms, repoRoot } from './private-terms.mjs';
// usage: node tests/site.test.mjs   (server on :3100, FRESH test DB, admin testadmin; see tests/README.md)
// Checks the CV upgrade: placeholders never public, raw view admin-only, defaults saveable,
// v3: plain honors (selected / listed / more), VLSP as research, CV layout, frame and cursor, server-rendered blog.
// Presentation round: thesis-first bio, status as the call to action, papers under review counted on Home,
// the publication name shown, results in the project briefs, blog categories only when used.
// v4 (2026-12): stage marks on honors, News in place of Projects, Research as a document page with its systems,
// gold and neutrals only, gilt heading rule, bookplate portraits, a print stylesheet for the CV.
const BASE = 'http://localhost:3100';
let fail = 0, n = 0;
const check = (name, ok, extra = '') => { n++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : '  <-- ' + extra}`); if (!ok) fail++; };
const H = { Origin: BASE, 'x-real-ip': '10.42.0.7' };
const req = async (method, p, { body, cookie, headers = {} } = {}) => {
  const res = await fetch(BASE + p, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, text, headers: res.headers };
};
const page = async (p) => (await req('GET', p)).text.replace(/\u2060/g, '');

// ---------- Public view: no placeholders anywhere ----------
let r = await req('GET', '/api/site');
check('public /api/site 200', r.status === 200, r.status);
check('public /api/site has no [placeholder', !/\[placeholder/i.test(r.text), r.text.match(/.{40}\[placeholder.{40}/i)?.[0]);
check('public: LinkedIn placeholder link dropped', !r.data.profile.links.some((l) => /linkedin/i.test(l.href)), JSON.stringify(r.data.profile.links));
check('public: six publications: HERMES, three masked papers, two VLSP 2026 papers (no placeholder titles)', r.data.publications.length === 6 && !r.data.publications.some((p) => /placeholder/i.test(p.title)), r.data.publications.map((p) => p.title).join(' | '));
check('public: under-review papers masked as Paper #1-3 (no venue, no brief)', ['Paper #1', 'Paper #2', 'Paper #3'].every((t) => r.data.publications.some((p) => p.title === t && !p.venue && !p.summary)), r.data.publications.map((p) => p.title).join(' | '));
check('public: VLSP is research (no VLSP award; project in Research)', !r.data.awards.some((a) => /VLSP/.test(a.detail + a.title)) && r.data.projects.filter((p) => /VLSP|DRiLL/.test(p.name + p.highlight)).every((p) => p.category === 'Research'), '');
check('public: 30 awards (none dropped, none hidden): 6 selected, 24 listed; no tier, no "more"', r.data.awards.length === 30 && r.data.awards.filter((a) => a.show === 'selected').length === 6 && r.data.awards.filter((a) => a.show !== 'selected').length === 24 && r.data.awards.every((a) => !('tier' in a) && a.show !== 'more'), r.data.awards.map((a) => a.show).join(','));
check('public: titles and highlights carry no symbols beyond commas', [...r.data.awards.map((a) => a.title), ...r.data.projects.map((p) => p.name), ...r.data.projects.map((p) => p.highlight || '')].every((t) => !/[;·/()]/.test(t)), [...r.data.awards.map((a) => a.title), ...r.data.projects.map((p) => p.highlight || '')].filter((t) => /[;·/()]/.test(t)).join(' | '));
check('public: no teammates or team names', !/Hibiscus|Four-person|four-person|NEU Linh|Le-Nam Nguyen and|Vu Van An/.test(JSON.stringify({ a: r.data.awards, p: r.data.projects, n: r.data.news, b: r.data.profile.bio })), '');
check('public: the two VLSP 2026 tasks are separate research items', r.data.projects.filter((p) => /^VLSP 2026 /.test(p.name)).length === 2 && r.data.projects.filter((p) => /^VLSP 2026 /.test(p.name)).every((p) => p.category === 'Research'), r.data.projects.map((p) => p.name).join(' | '));
check('public: OlpAI 2026 as two items (national finalist; northern-round prize)', r.data.awards.some((a) => a.title === 'National Finalist' && /OlpAI\) 2026/.test(a.detail)) && r.data.awards.some((a) => a.title === 'Second Prize in the Northern Round' && /2026/.test(a.detail)), '');
check('public: each Certificate of Merit is an award (Community)', r.data.awards.filter((a) => a.title === 'Certificate of Merit' && a.group === 'Community').length === 2, '');
check('public: Chu Van An brief leads with the national olympiad; no IELTS/SAT there', /National Olympiad in Informatics/.test(r.data.education[1].summary) && /Sao Chi Linh/.test(r.data.education[1].summary) && !/IELTS|SAT/.test(r.data.education[1].summary), r.data.education[1].summary);
check('public: FCT is a club membership, not a scholarship title', r.data.education[2].title === 'Member' && /club/i.test(r.data.education[2].summary), r.data.education[2].title);
check('public: IELTS and SAT kept under skills', JSON.stringify(r.data.skills).includes('IELTS 7.0') && JSON.stringify(r.data.skills).includes('SAT 1420'), '');
check('public: status is the call to action, its placeholder removed cleanly', r.data.profile.status === 'Looking for PhD positions', r.data.profile.status);
check('public: bio is security first, the clinical work an earlier side line, no prizes', /^I build machine learning for malware detection and analysis/.test(r.data.profile.bio[0]) && /edge devices/.test(r.data.profile.bio[0]) && /^Earlier, I worked on clinical AI/.test(r.data.profile.bio[1]) && !/Prize|finalist/i.test(r.data.profile.bio.join(' ')), r.data.profile.bio.join(' | ').slice(0, 160));
check('public: tags lead with malware analysis; clinical NLP last', r.data.profile.interests[0] === 'Malware analysis' && r.data.profile.interests.at(-1) === 'Clinical NLP', r.data.profile.interests.join(', '));
check('public: MalFast described by its outcome (edge devices), CPU only as a detail', r.data.projects.some((p) => p.name === 'MalFast' && /deployed directly on edge devices/.test(p.description)) && !/CPU-only|built to run on CPU alone/.test(JSON.stringify(r.data.profile)), '');
check('public: the two VLSP 2026 papers are published, with their authors', ['Multi-Model Minimum Bayes Risk Decoding', 'A Training-Free Hybrid of Rule-Based Reasoning'].every((t) => r.data.publications.some((p) => p.title.startsWith(t) && p.status === 'Published' && p.authors[0] === 'Gia-Bach Nguyen')), '');
check('public: no detailed scores or team counts for the shared tasks', !/BLEU|0\.9469|64\.019|of more than|of 3 teams|\d+ teams on/.test(JSON.stringify(r.data.projects.concat(r.data.publications))), '');
check('public: project briefs end cleanly where a result is still a placeholder', r.data.projects.every((p) => !/\[placeholder/i.test(p.description) && /[.)]$/.test(p.description)), r.data.projects.map((p) => p.description.slice(-20)).join(' | '));
check('public: BK_DRiLL gives its place, without a team count', r.data.projects.some((p) => /placed 8th on the private test\.$/.test(p.description)), '');
check('public: project titles in title case', ['BTS Digital Twin', 'Malware Detection and Analysis Software', 'Personal Website'].every((n) => r.data.projects.some((p) => p.name === n)), r.data.projects.map((p) => p.name).join(' | '));
check('public: bio is two short paragraphs', r.data.profile.bio.length === 2 && r.data.profile.bio.join(' ').length < 600, r.data.profile.bio.join(' ').length);
check('public: five tags, no unsupported ones', r.data.profile.interests.length === 5 && !r.data.profile.interests.some((x) => /Explainable/i.test(x)), r.data.profile.interests.join(', '));
check('public: courses and all 11 service entries kept (class roles split)', r.data.courses.length === 2 && r.data.service.length === 11, [r.data.courses.length, r.data.service.length].join('/'));
check('public: the papers-under-review update is dated 2026 (month still a placeholder)', r.data.news.some((x) => x.date === '2026' && /Three papers under review/.test(x.text)), JSON.stringify(r.data.news.slice(0, 4)));
check('public: one date style, a closed en dash', !/\d{4} – (\d{4}|present)/.test(JSON.stringify(r.data)), JSON.stringify(r.data).match(/.{20}\d{4} – .{10}/)?.[0]);
check('public: lab e-mail is the public address', r.data.profile.email === 'bachng.bai@st.neu.edu.vn', r.data.profile.email);
check('public: "[placeholder: month] 2026" -> "2026"', r.data.news.some((x) => x.date === '2026' && /VNPT/.test(x.text)), '');
check('public: MalEvo hidden until its brief is filled', !r.data.ongoingWork.some((w) => w.name === 'MalEvo') && r.data.ongoingWork.some((w) => w.name === 'MalFast'), JSON.stringify(r.data.ongoingWork));

for (const p of ['/', '/cv', '/research', '/news', '/blog', '/404-nope']) {
  const html = await page(p);
  check(`${p} HTML has no [placeholder`, !/\[placeholder/i.test(html), html.match(/.{40}\[placeholder.{40}/i)?.[0]);
}

// ---------- Raw view: admin only ----------
r = await req('GET', '/api/site?raw=1');
check('raw view without login -> 401', r.status === 401, r.status);
const login = await req('POST', '/api/auth/login', { body: { username: 'testadmin', password: 'correct-horse-battery' }, headers: H });
check('login ok', login.status === 200, login.status);
const cookie = login.headers.get('set-cookie').split(';')[0];
r = await req('GET', '/api/site?raw=1', { cookie });
check('raw view with login keeps placeholders', r.status === 200 && /\[placeholder/.test(r.text), r.status);
const raw = r.data;

// ---------- Every default section saves unchanged (so the admin can save what it shows) ----------
for (const section of Object.keys(raw)) {
  const s = await req('PUT', '/api/site', { cookie, headers: H, body: { section, data: raw[section] } });
  check(`default "${section}" passes validation`, s.status === 200, `${s.status} ${s.data?.message}`);
}
r = await req('GET', '/api/site');
check('after saving defaults, public still clean', !/\[placeholder/i.test(r.text), '');

// ---------- Award validation ----------
const awards = raw.awards;
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'awards', data: [{ ...awards[0], show: 'pinned' }] } });
check('unknown "show" value rejected', r.status === 400 && /Show on the CV/.test(r.data?.message || ''), JSON.stringify(r.data));
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'awards', data: [{ title: 'v2 award', detail: 'X', year: '2020', tier: 'gold', group: 'Scholarships' }] } });
check('v2-style award with a tier still saves; tier dropped, shown as listed', r.status === 200 && !('tier' in r.data.data[0]) && r.data.data[0].show === '', JSON.stringify(r.data));
const cvNoSel = await page('/cv');
check('/cv with nothing selected: the award is listed, no Selected label, no Show more', /v2 award/.test(cvNoSel) && !/>Selected</.test(cvNoSel) && !/Show \d+ more/.test(cvNoSel), '');
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'awards', data: [{ ...awards[0], group: 'Kindergarten' }] } });
check('unknown group rejected', r.status === 400, r.status);
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'awards', data: [{ title: 'Old-style award', detail: 'X', year: '2020' }] } });
check('old-style award (no group/note) still valid', r.status === 200 && r.data.data[0].show === '' && r.data.data[0].group === '', JSON.stringify(r.data));
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'projects', data: [{ ...raw.projects[0], status: 'Abandoned' }] } });
check('unknown project status rejected', r.status === 400, r.status);
// restore
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'awards', data: awards } });
check('awards restored', r.status === 200, r.status);
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'projects', data: raw.projects } });
check('projects restored', r.status === 200, r.status);

// ---------- Rendering ----------
const cv = await page('/cv');
const rawCv = (await req('GET', '/cv')).text;
check('/cv: year ranges kept on one line, titles and briefs (word joiners)', /\(2022\u2060–\u20602024\)/.test(rawCv), '');
check('/cv: selected honors in a row-major grid, OlpAI then Viettel then VOI', (() => { const h = cv.slice(cv.indexOf('>Selected<'), cv.indexOf('id="honors-all"')); const o = h.indexOf('(OlpAI) 2026'), v = h.indexOf('Viettel AI Race 2026'), n = h.indexOf('National Olympiad in Informatics'); return o > 0 && o < v && v < n; })() && /grid gap-x-12 lg:grid-cols-2/.test(cv), '');
check('/cv: honor groups flow in two balanced columns, in group order', (() => { const h = cv.slice(cv.indexOf('id="honors-all"')); const u = h.indexOf('University &amp; research'), inf = h.indexOf('Informatics olympiads'), m = h.indexOf('Mathematics competitions'), sc = h.indexOf('>Scholarships<'), co = h.indexOf('>Community<'); return u > 0 && u < inf && inf < m && m < sc && sc < co; })() && /id="honors-all" class="gap-x-12 pt-1 lg:columns-2"/.test(cv), '');
check('/cv: service and courses compact (organisation on the title line)', /<span class="font-semibold text-ink">Class President<\/span><span class="text-\[13.5px\] text-muted">, (<!-- -->)?Class IT1-04/.test(cv), '');
check('/cv: Vallet detail in English only on the English page', /Rencontres du Vietnam/.test(cv) && !/Gặp gỡ Việt Nam/.test(cv), '');
const honors = cv.slice(cv.indexOf('id="awards"'), cv.indexOf('id="service"'));
check('/cv: honors are plain (no cards, no tiers)', !/award-card|tier-(gold|diamond|silver)/.test(cv), '');
check('/cv: every award shows: no toggle, nothing hidden', />Selected</.test(honors) && !/Show \d+ more|aria-controls="honors-all"/.test(honors) && !/<li hidden/.test(honors), '');
check('/cv: every award is on the page (30)', awards.length === 30 && awards.every((a) => honors.includes(a.title.replace(/&/g, '&amp;'))), awards.filter((a) => !honors.includes(a.title.replace(/&/g, '&amp;'))).map((a) => a.title).join(' | '));
check('/cv: selected awards keep their brief, the full list does not', /Selected from (<!-- -->)?<strong[^>]*>more than 1,600 teams<\/strong>/.test(honors) && !/World Mind Innovation League/.test(honors), '');
check('/cv: the figure that makes an award count is bold, no stars left', /<strong[^>]*>13th of 74 teams<\/strong>/.test(honors) && !/\*\*/.test(honors), '');
check('/cv: stage marks, filled for national, outlined for regional or city, with a legend', (honors.match(/stage-mark full"/g) || []).length === 6 && (honors.match(/stage-mark hollow"/g) || []).length === 8 && /National level/.test(honors) && /Regional or city level/.test(honors), `${(honors.match(/stage-mark full"/g) || []).length} full, ${(honors.match(/stage-mark hollow"/g) || []).length} hollow`);
check('/cv: open contests get no mark', (() => { const i = honors.indexOf('Online International Math Challenge'); return i > 0 && !/stage-mark/.test(honors.slice(honors.lastIndexOf('<li', i), i)); })(), '');
check('/cv: marks have words for screen readers', /class="sr-only">National level(<!-- -->)?: </.test(honors), '');
check('/cv: no inflated VOI count', !/5,812/.test(cv), '');
const projSec = cv.slice(cv.indexOf('id="projects"'), cv.indexOf('id="awards"'));
check('/cv: research projects lead with MalFast (security first) and skip HERMES (it is publication [1])', /VLSP 2026 Machine Translation/.test(projSec) && /VLSP 2026 Spatial Reasoning QA/.test(projSec) && !/>HERMES</.test(projSec) && projSec.indexOf('MalFast') < projSec.indexOf('VLSP 2026'), '');
check('/cv: competition entries follow the research projects; tools are not CV items', projSec.indexOf('BTS Digital Twin') > projSec.indexOf('LLMs for Recommendation') && /BAIEdu/.test(projSec) && !/Personal Website/.test(projSec), '');
check('/cv: papers under review apart from the numbered list', /\[(<!-- -->)?3(<!-- -->)?\]/.test(cv) && !/\[(<!-- -->)?4(<!-- -->)?\]/.test(cv) && /id="cv-under-review"/.test(cv), '');
check('/cv: HERMES brief gives the result', /85\.9 AUROC, against 83\.5/.test(cv), '');
check('/cv: one withheld note instead of one per paper', (cv.match(/listed without title or venue/g) || []).length === 1 && !/Title and details withheld/.test(cv), '');
check('/cv: no motes', !/class="motes/.test(cv), '');
check('/cv shows both SCIC rows (no key collision drop)', /Second Prize, Q1 2026/.test(cv) && /Second Prize, Q2 2026/.test(cv), '');
check('/cv group headings', /School/.test(cv) && /Scholarships/.test(cv), '');
check('/cv bolds own name (plain and co-first)', /<strong class="font-bold text-ink">Gia-Bach Nguyen<\/strong>/.test(cv) && /<strong class="font-bold text-ink">Gia-Bach Nguyen<sup[^>]*>\*<\/sup><\/strong>/.test(cv), '');
check('/cv co-first footnote', /\*(<!-- -->)? ?(<!-- -->)?Co-first authors/.test(cv), '');
const pubSec = cv.slice(cv.indexOf('id="publications"'), cv.indexOf('id="projects"'));
check('/cv publications have no role notes (bold speaks for itself)', pubSec.length > 0 && !/First author|Co-author/.test(pubSec), '');
check('/cv shows "GPA 3.8/4.0", no extra note', /GPA 3\.8\/4\.0/.test(cv) && !/Latest-semester|latest semester/i.test(cv), '');
check('/cv: name in the serif, not the logo script', /<h1 class="soft m-0 font-display/.test(cv) && !/font-logo text-\[34px\]/.test(cv), '');
check('/cv: skills as plain lists (no chips)', /Python, C\/C\+\+, Java/.test(cv), '');
check('/cv: skills once on wide screens, once on phones (different ids)', /id="skills-h"/.test(cv) && /id="skills-m-h"/.test(cv), '');
const svcSec = cv.slice(cv.indexOf('id="service"'), cv.indexOf('id="courses"'));
check('/cv: service and courses full width, in two flowing columns', /gap-x-12 lg:columns-2/.test(svcSec) && /gap-x-12 lg:columns-2/.test(cv.slice(cv.indexOf('id="courses"'))), '');
check('/cv: wider page (1280 px)', /max-w-\[1280px\]/.test(cv), '');
check('/cv: research roles say what Bach does', /including MalFast/.test(cv) && /HERMES, a first-author paper accepted at CITA 2026/.test(cv), '');
check('gold strips on public pages', /class="gold-strip gold-strip-left"/.test(cv) && /class="gold-strip gold-strip-right"/.test(cv), '');
check('/cv two columns + sections', /lg:grid-cols-2/.test(cv) && /id="projects-h"[^>]*>Projects</.test(cv) && /Courses/.test(cv) && /Leadership &amp; service/.test(cv), '');
check('/cv: service ongoing first, then newest first', (() => { const s = cv.slice(cv.indexOf('id="service"'), cv.indexOf('id="courses"')); const a = s.indexOf('Member'), b = s.indexOf('Jul 2026'), c = s.indexOf('Sep–Dec 2025'), d = s.indexOf('>2022<'); return a > 0 && a < b && b < c && c < d; })(), '');
check('/cv: bookplate portrait, gilt heading rule, outline CV button only when a PDF is set', /class="bookplate/.test(cv) && /class="gilt-rule"/.test(cv) && !/shadow-glow/.test(cv), '');
check('/cv: one date style (no semibold dates)', !/font-semibold tabular-nums text-muted">(Nov|Aug|20)/.test(cv), '');
check('/cv scholarships: one line per school year, the year only in the date column', (cv.match(/>Sao Chi Linh Scholarship</g) || []).length === 3 && />Vallet Scholarship</.test(cv) && !/Scholarship, school year/.test(cv), (cv.match(/>Sao Chi Linh Scholarship</g) || []).length);
check('/cv: the publication name under the heading', /Published as (<!-- -->)?<span class="font-semibold text-ink">Gia-Bach Nguyen<\/span>/.test(cv), '');
check('/cv never says "Third Place"', !/Third Place/i.test(cv), '');
const home = await page('/');
check('home: Recent updates heading', /Recent updates/.test(home), '');
check('home: no Fresh from the shelves', !/Fresh from the shelves/.test(home), '');
check('home: 5 updates shown, then a link to News', (home.match(/grid-cols-\[76px_minmax\(0,1fr\)\] gap-4 py-2/g) || []).length === 5 && /href="\/news"[^>]*>All news \((<!-- -->)?15(<!-- -->)?\)/.test(home) && !/aria-expanded/.test(home.slice(home.indexOf('id="news-h"'))), '');
check('home: linked updates without underlines, with an arrow', !/underline decoration-line/.test(home) && /hover:text-accent-ink"[^>]*>First Prize in the Machine Translation[^<]*<span aria-hidden="true" class="text-faint"> →/.test(home), '');
check('home: status line above the card on phones, in the hero on wide screens', /inline-flex lg:hidden[^>]*>[\s\S]{0,400}Looking for PhD positions/.test(home) && /hidden lg:inline-flex[^>]*>[\s\S]{0,400}Looking for PhD positions/.test(home), '');
check('home: quiet outline View CV button', /border border-accent\/70[^>]*>View CV/.test(home) && !/bg-accent px-5 text-\[15px\] font-bold text-on-accent/.test(home), '');
check('home: no highlight tiles', !/award-card|Highlights/.test(home), '');
check('home: selected publications before recent updates', home.indexOf('id="pub-h"') > 0 && home.indexOf('id="pub-h"') < home.indexOf('id="news-h"'), '');
check('home: VLSP update links to the CV research projects', /href="\/cv#projects"/.test(home), '');
check('home: status pill is the call to action, no dangling comma', /Looking for PhD positions<\/p>/.test(home) && !/First-author paper at CITA 2026, OlpAI/.test(home), '');
check('home: papers under review counted under the publications', /href="\/research#under-review"[^>]*>Three more papers under review(<!-- -->)? →</.test(home) && home.indexOf('under-review') < home.indexOf('id="news-h"'), home.match(/.{60}under-review.{80}/)?.[0]);
check('home: publication name under the name, and in the title', /Published as (<!-- -->)?<span class="font-semibold text-ink">Gia-Bach Nguyen<\/span>/.test(home) && /<title[^>]*>Nguyễn Gia Bách \(Gia-Bach Nguyen\)<\/title>/.test(home), home.match(/<title[^>]*>[^<]*<\/title>/)?.[0]);
const research = await page('/research');
check('/research: the under-review list has its anchor', /id="under-review"/.test(research), '');
const researchBody = research.slice(0, research.indexOf('</main>'));
const systemsSec = researchBody.slice(researchBody.indexOf('id="systems"'));
check('/research: a document page (no sidebar), with its systems and shared tasks', !/aria-label="Profile"/.test(researchBody) && /id="systems"/.test(researchBody) && /VLSP 2026 Machine Translation/.test(systemsSec) && /BK_DRiLL/.test(systemsSec) && !/BTS Digital Twin/.test(researchBody), '');
check('/research: MalFast once (systems), not again under ongoing work', (research.match(/>MalFast</g) || []).length === 1, (research.match(/>MalFast</g) || []).length);
check('nav: News instead of Projects', /href="\/news"[^>]*>News</.test(home) && !/href="\/projects"/.test(home), '');
check('status labels are text in gold or grey, no coloured pills', !/pill-review|pill-done/.test(research + cv), '');
check('nav has no Blog link', !/href="\/blog"[^>]*>Blog</.test(home), '');
check('mascot in nav', /\/img\/roland\/roland-256\.png/.test(home), '');
check('favicon links', /apple-touch-icon/.test(home) && /icon-192\.png/.test(home), '');
r = await req('GET', '/blog');
check('/blog still served', r.status === 200, r.status);
check('/blog: no category filter while no post has a category', !/aria-label="Categories"/.test(r.text) && !/Paper explainers/.test(r.text), '');
r = await req('GET', '/projects', { headers: {} });
check('/projects redirects to the Research systems', [307, 308].includes(r.status) || /id="systems"/.test(r.text), r.status);
const rr = await fetch(BASE + '/projects', { redirect: 'manual' });
check('/projects -> /research#systems (temporary)', rr.status === 307 && /\/research#systems$/.test(rr.headers.get('location') || ''), `${rr.status} ${rr.headers.get('location')}`);
const rv = await fetch(BASE + '/vi/projects', { redirect: 'manual' });
check('/vi/projects keeps the language', /\/vi\/research#systems$/.test(rv.headers.get('location') || ''), rv.headers.get('location'));
const newsPage = await page('/news');
check('/news lists every update, grouped by year', /<h1[^>]*>News</.test(newsPage) && /id="y-2026"/.test(newsPage) && /id="y-2025"/.test(newsPage) && (newsPage.match(/border-b border-dashed border-line py-2.5 text-\[15px\]/g) || []).length === 15, (newsPage.match(/border-b border-dashed border-line py-2.5 text-\[15px\]/g) || []).length);
check('research systems keep their status and links', /In progress/.test(research) && /VLSP 2026 Machine Translation/.test(research) && /VLSP 2026 Spatial Reasoning QA/.test(research), '');
check('footer: source link and end mark', /class="footer-mark"/.test(home) && /github\.com\/hoanghero125\/ngjabach-blog/.test(home), '');

// ---------- Papers under review must not be findable (Bach, 2026-11-29) ----------
const SECRET = privateTerms();
if (!SECRET) console.log('SKIP leak checks: tests/private-terms.txt is missing (see private-terms.example.txt)');
const clean = (t) => !SECRET || !SECRET.test(t);
for (const p of ['/', '/cv', '/research', '/news', '/blog', '/api/site']) {
  const t = (await req('GET', p)).text;
  check(`${p} has no under-review paper names or student number`, clean(t), SECRET && t.match(SECRET)?.[0]);
}
const { readdirSync, readFileSync, statSync } = await import('node:fs');
const walk = (d) => readdirSync(d).flatMap((f) => { const q = `${d}/${f}`; return statSync(q).isDirectory() ? walk(q) : [q]; });
const leaks = walk(path.join(repoRoot, '.next', 'static')).filter((f) => f.endsWith('.js') && !clean(readFileSync(f, 'utf8')));
check('browser JS bundle has no under-review paper names', leaks.length === 0, leaks.join(', '));
for (const asset of ['/img/roland/roland-128.png', '/img/roland/roland-256.png', '/img/roland/roland-512.png', '/favicon.ico', '/icon-32.png', '/icon-192.png', '/apple-touch-icon.png']) {
  const a = await fetch(BASE + asset);
  check(`asset ${asset}`, a.status === 200, a.status);
}
const nf = await fetch(BASE + '/no-such-page');
const nfHtml = await nf.text();
check('404 page with mascot', nf.status === 404 && /roland-256/.test(nfHtml) && /in the library/.test(nfHtml), nf.status);

// ---------- Placeholder clean-up edge cases (from the code review) ----------
const cases = [
  ['Grade A- [placeholder]', 'Grade A-'],
  ['softmax() [placeholder: cite]', 'softmax()'],
  ['First author · [placeholder] · * equal contribution', 'First author · * equal contribution'],
  ['Joined [placeholder: date', 'Joined'],
  ['Result (see [placeholder: link]) here', 'Result (see) here'],
  ['[placeholder: month] 2026 – present', '2026 – present'],
];
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'news', data: cases.map(([t], i) => ({ date: `D${i}`, text: t, href: '' })) } });
check('edge-case news saved', r.status === 200, JSON.stringify(r.data));
const pub = (await req('GET', '/api/site')).data.news;
cases.forEach(([input, want], i) => check(`clean "${input}" -> "${want}"`, pub[i]?.text === want, JSON.stringify(pub[i]?.text)));
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'news', data: raw.news } });
check('news restored', r.status === 200, r.status);

// ---------- English and Vietnamese ----------
for (const p of ['/vi', '/vi/cv', '/vi/research', '/vi/news', '/vi/blog']) {
  const r2 = await req('GET', p);
  check(`${p} 200, lang=vi, clean`, r2.status === 200 && /<html lang="vi"/.test(r2.text) && !/\[placeholder/i.test(r2.text) && clean(r2.text), `${r2.status} ${r2.text.match(/<html[^>]*>/)?.[0]}`);
}
const enCv = await page('/cv'), viCv = await page('/vi/cv');
check('/cv is English (lang=en)', /<html lang="en"/.test(enCv) && /Curriculum Vitae/.test(enCv), '');
check('/vi/cv is Vietnamese: headings', /Lý lịch khoa học/.test(viCv) && /Giải thưởng và thành tích/.test(viCv) && /Quá trình đào tạo/.test(viCv), '');
check('/vi/cv is Vietnamese: content', />Học bổng Sao Chí Linh</.test(viCv) && !/năm học 20\d\d-20/.test(viCv) && /Dịch máy VLSP 2026/.test(viCv) && /Trợ lý nghiên cứu AI/.test(viCv) && />Tiêu biểu</.test(viCv) && /GPA 3,8\/4,0/.test(viCv), '');
check('/vi: the advisor name with diacritics; teammates no longer named', /Lương Văn Thiện/.test(viCv) && !(await req('GET', '/api/site?lang=vi')).data.awards.some((a) => /Nguyễn Lê Nam/.test(a.note)), '');
check('/vi/cv: withheld note and HERMES result in Vietnamese', /giữ kín tên và nơi gửi/.test(viCv) && /AUROC 85,9/.test(viCv), '');
check('/vi/cv: ranges use a hyphen', !/\d–\d/.test(viCv.replace(/<script[\s\S]*?<\/script>/g, '')), viCv.replace(/<script[\s\S]*?<\/script>/g, '').match(/.{30}\d–\d.{10}/)?.[0]);
check('/vi/cv co-first footnote in Vietnamese', /\*(<!-- -->)? ?(<!-- -->)?Đồng tác giả thứ nhất/.test(viCv), '');
check('language switch links both ways', /href="\/vi\/cv"/.test(enCv) && /href="\/cv"/.test(viCv), '');
check('hreflang alternates', /hrefLang="vi" href="https:\/\/www\.ngjabach\.blog\/vi\/cv"/i.test(enCv), enCv.match(/<link rel="alternate"[^>]*>/)?.[0]);
const viApi = (await req('GET', '/api/site?lang=vi')).data;
check('/api/site?lang=vi returns Vietnamese, no twins', viApi.cv === undefined && viApi.education[0].title === 'Cử nhân Khoa học máy tính' && !JSON.stringify(viApi).includes('titleVi'), viApi.education[0].title);
const enApi = (await req('GET', '/api/site')).data;
check('/api/site default is English, no twins', enApi.education[0].title === 'B.Sc. in Computer Science' && !JSON.stringify(enApi).includes('Vi"'), '');
const viHome = await page('/vi');
check('/vi home: Vietnamese UI + status', /Cập nhật gần đây/.test(viHome) && !/Thành tích nổi bật/.test(viHome) && /Tất cả tin tức \((<!-- -->)?15(<!-- -->)?\)/.test(viHome) && /href="\/vi\/news"[^>]*>Tin tức</.test(viHome), '');
check('/vi home: status, papers under review and publication name in Vietnamese', /Đang tìm vị trí nghiên cứu sinh tiến sĩ<\/p>/.test(viHome) && /Thêm ba bài báo đang phản biện/.test(viHome) && /Tên trên các bài báo: (<!-- -->)?<span class="font-semibold text-ink">Gia-Bach Nguyen/.test(viHome), '');
check('/vi 404 in Vietnamese', /Trang này không có trong thư viện/.test(await (await fetch(BASE + '/vi/khong-co')).text()), '');
// The Vietnamese twin is validated like its English field.
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'news', data: [{ date: 'x', text: 'ok', textVi: { $gt: '' } }] } });
check('Vietnamese twin validated (object rejected)', r.status === 400 && /Vietnamese/.test(r.data?.message || ''), JSON.stringify(r.data));
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'news', data: raw.news } });
check('news restored (2)', r.status === 200, r.status);
// A Vietnamese twin that is only a placeholder falls back to English (code review, 2026-11-29).
const edu = raw.education.map((e, i) => (i === 0 ? { ...e, titleVi: '[placeholder: dịch sau]' } : e));
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'education', data: edu } });
check('placeholder-only twin saved', r.status === 200, r.status);
check('placeholder-only twin falls back to English on /vi', (await req('GET', '/api/site?lang=vi')).data.education[0].title === 'B.Sc. in Computer Science', '');
r = await req('PUT', '/api/site', { cookie, headers: H, body: { section: 'education', data: raw.education } });
check('education restored', r.status === 200, r.status);
// Dynamic pages never advertise the route pattern.
const postHtml = await page('/post/does-not-exist');
check('post page: no [slug] in hreflang or language links', !/\[slug\]/.test(postHtml.replace(/<script[\s\S]*?<\/script>/g, '')), postHtml.match(/.{40}\[slug\].{20}/)?.[0]);
// Roland cursor.
const css = await Promise.all([...home.matchAll(/href="(\/_next\/static\/css\/[^"]+)"/g)].map((m) => fetch(BASE + m[1]).then((x) => x.text())));
check('cursor hotspot at the arrow tip (1 1); click ripple and strip styles present', css.some((c) => /cursor-32\.png"?\)? ?1 1/.test(c) || /cursor-32\.png'?\) 1 1/.test(c)) && css.some((c) => /\.click-ripple/.test(c) && /\.gold-strip/.test(c)), '');
check('cursor CSS present, in the base layer', css.some((c) => /cursor-32\.png/.test(c) && /cursor-pointer-32\.png/.test(c) && c.lastIndexOf('@layer', c.indexOf('cursor-32')) === c.lastIndexOf('@layer base', c.indexOf('cursor-32'))), '');
for (const a of ['/img/roland/cursor-32.png', '/img/roland/cursor-pointer-32.png']) check(`asset ${a}`, (await fetch(BASE + a)).status === 200, '');

// ---------- Blog and posts are server-rendered and refreshed after changes ----------
const SLUG = 'v3-ssr-check';
const post = { title: 'Server Rendered Check', slug: SLUG, content: '## Intro\n\nUnique body text for the SSR check.', tags: ['test'], category: '', published: true };
r = await req('POST', '/api/blogs', { cookie, headers: H, body: post });
check('post created', r.status === 201, r.status);
const postId = r.data?._id;
let ph = await req('GET', `/post/${SLUG}`);
check('/post HTML has the title, body and description (no browser needed)', ph.status === 200 && /Server Rendered Check/.test(ph.text) && /Unique body text for the SSR check/.test(ph.text) && /<meta name="description" content="[^"]*Unique body text/.test(ph.text), ph.status);
check('/post has exactly one meta description (its own)', (ph.text.match(/<meta name="description"/g) || []).length === 1, (ph.text.match(/<meta name="description"/g) || []).length);
check('home has exactly one meta description (the site one)', ((await page('/')).match(/<meta name="description"/g) || []).length === 1, '');
check('/vi/post HTML too', /Unique body text/.test((await req('GET', `/vi/post/${SLUG}`)).text), '');
check('/blog HTML lists the post', /Server Rendered Check/.test(await page('/blog')), '');
r = await req('PUT', `/api/blogs/${postId}`, { cookie, headers: H, body: { ...post, content: 'Edited body after save.' } });
check('post edited', r.status === 200, r.status);
check('/post refreshed right after the edit', /Edited body after save/.test(await page(`/post/${SLUG}`)), '');
r = await req('PUT', `/api/blogs/${postId}`, { cookie, headers: H, body: { ...post, content: 'Draft body, admin only.', published: false } });
check('post turned into a draft', r.status === 200, r.status);
ph = await req('GET', `/post/${SLUG}`);
check('draft: the public page is a 404 like a missing post (preview at /admin/preview)', ph.status === 404 && !/Draft body, admin only/.test(ph.text), ph.status);
check('draft: gone from /blog', !/Server Rendered Check/.test(await page('/blog')), '');
check('draft: public API still hides it', (await req('GET', `/api/blogs/slug/${SLUG}`)).status === 404, '');
check('draft: admin preview API returns it', (await req('GET', `/api/blogs/slug/${SLUG}`, { cookie })).status === 200, '');
r = await req('DELETE', `/api/blogs/${postId}`, { cookie, headers: H });
check('post deleted', r.status === 200, r.status);
{
  const made = [];
  for (const [slug, category] of [['cat-check-notes', 'ml-notes'], ['cat-check-journey', 'journey']]) {
    const c = await req('POST', '/api/blogs', { cookie, headers: H, body: { title: `Category check ${category}`, slug, content: 'Body.', tags: [], category, published: true } });
    if (c.status === 201) made.push(c.data._id || c.data.blog?._id || c.data.data?._id);
  }
  const bl = await page('/blog');
  check('/blog: only the categories in use', made.length === 2 && /aria-label="Categories"/.test(bl) && /ML notes &amp; tutorials/.test(bl) && /Journey &amp; personal/.test(bl) && !/Paper explainers/.test(bl) && !/Paper reading notes/.test(bl), made.length);
  for (const id of made) if (id) await req('DELETE', `/api/blogs/${id}`, { cookie, headers: H });
}
check('/post of a deleted post is a 404', (await req('GET', `/post/${SLUG}`)).status === 404, '');
check('/post of an unknown slug is a 404', (await req('GET', '/post/no-such-post-anywhere')).status === 404, '');
check('/post of an invalid slug is a 404', (await req('GET', '/post/Not_A_Slug!')).status === 404, '');

console.log(fail ? `${fail} of ${n} FAILED` : `ALL ${n} PASSED`);
process.exit(fail ? 1 : 0);
