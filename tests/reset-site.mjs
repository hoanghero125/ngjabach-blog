import { repoRoot } from './private-terms.mjs';
// usage: node tests/reset-site.mjs : drop saved site content (test DB), then save one default section to refresh pages
import { createRequire } from 'module'; import path from 'path';
const require = createRequire(path.join(process.argv[2] || repoRoot, 'package.json'));
const mongoose = require('mongoose');
await mongoose.connect('mongodb://127.0.0.1:27999/ngjb_test');
await mongoose.connection.db.collection('sitecontents').deleteMany({});
await mongoose.disconnect();
const B = 'http://localhost:3100', H = { Origin: B, 'x-real-ip': '10.42.0.99', 'content-type': 'application/json' };
const login = await fetch(B + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: 'testadmin', password: 'correct-horse-battery' }) });
const cookie = login.headers.get('set-cookie').split(';')[0];
const raw = await (await fetch(B + '/api/site?raw=1', { headers: { cookie } })).json();
const r = await fetch(B + '/api/site', { method: 'PUT', headers: { ...H, cookie }, body: JSON.stringify({ section: 'awards', data: raw.awards }) });
console.log('reset', r.status, (await r.json()).refreshed);
