// node tools/probe.mjs <page> <t> "<js expression using window.DBG>"  -> prints the value after seeking to t
import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const CHROME = process.env.CHROME || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => fs.existsSync(p));
if (!CHROME) { console.error('No Chrome/Edge found: set the CHROME environment variable to its path.'); process.exit(1); }
const GPU = process.platform === 'win32' ? ['--use-angle=d3d11'] : process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=gl'];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [, , page, t, expr] = process.argv;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: [...GPU, '--enable-gpu', '--ignore-gpu-blocklist'] });
const tab = await browser.newPage(); tab.on('pageerror', e => console.log('page error:', e.message));
await tab.setViewport({ width: 540, height: 960 });
await tab.goto(`http://127.0.0.1:${server.address().port}/${page}`, { waitUntil: 'load' });
await tab.waitForFunction('window.OPENER && window.OPENER.ready', { timeout: 300000 });
for (const tt of t.split(',')) console.log(tt, JSON.stringify(await tab.evaluate(async (tt, expr) => { await window.OPENER.seekFrame(+tt); return eval(expr); }, +tt, expr)));
await browser.close(); server.close();
