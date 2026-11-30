// usage: node tests/shoot.mjs <outDir> <base> <spec...>   spec = path@theme@width  (e.g. /cv@light@390)
// Optional: EVAL='<js>' runs in the page before each shot (e.g. to open a toggle). In Git Bash, prefix
// MSYS_NO_PATHCONV=1 so /cv is not rewritten into a Windows path.
// Full-page screenshots through the Chrome DevTools protocol (headless Chrome, own profile).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [outArg, base, ...specs] = process.argv.slice(2);
const outDir = path.resolve(outArg); // Chrome needs an absolute profile path
mkdirSync(outDir, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9333;
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--disable-gpu', '--hide-scrollbars',
  `--user-data-dir=${path.join(outDir, '.profile')}`, 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 150 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const waiters = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method) for (const w of [...waiters]) if (w.method === m.method) { waiters.splice(waiters.indexOf(w), 1); w.resolve(m); }
});
const send = (method, params = {}) => new Promise((resolve) => { const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
const once = (method) => new Promise((resolve) => waiters.push({ method, resolve }));

await send('Page.enable');
if (process.env.COOKIE) {
  const [name, value] = process.env.COOKIE.split('=');
  await send('Network.enable');
  await send('Network.setCookie', { name, value, url: base, httpOnly: true, sameSite: 'Strict' });
}
for (const spec of specs) {
  const [p, theme, w] = spec.split('@');
  const width = Number(w);
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  // The site reads the theme from localStorage before paint (public/theme-init.js).
  const first = once('Page.loadEventFired');
  await send('Page.navigate', { url: base + '/?t=' + Date.now() });
  await Promise.race([first, sleep(15000)]);
  await send('Runtime.evaluate', { expression: `localStorage.setItem('theme', '${theme}')` });
  const loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url: base + p });
  await Promise.race([loaded, sleep(15000)]);
  await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
  await sleep(700);
  if (process.env.EVAL) { await send('Runtime.evaluate', { expression: process.env.EVAL }); await sleep(300); }
  const { result } = await send('Runtime.evaluate', { expression: 'Math.ceil(document.documentElement.scrollHeight)', returnByValue: true });
  const height = Math.min(result.result.value, 9000);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await sleep(300);
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const name = `${(p === '/' ? 'home' : p.replace(/[\/#?]/g, '_').replace(/^_/, ''))}-${theme}-${width}.png`;
  writeFileSync(path.join(outDir, name), Buffer.from(shot.result.data, 'base64'));
  const over = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollWidth > window.innerWidth', returnByValue: true });
  console.log(name, `${width}x${height}`, over.result.result.value ? 'HORIZONTAL-OVERFLOW' : '');
}
ws.close(); chrome.kill();
