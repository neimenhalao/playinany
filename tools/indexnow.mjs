// IndexNow (Bing, Yandex, Seznam, Naver …). Reads the URL list from the last build (indexnow.json in the build folder).
//   node tools/indexnow.mjs diff          – show URLs not yet sent (compared with data/indexnow-sent.json)
//   node tools/indexnow.mjs send          – send only new URLs and record them in data/indexnow-sent.json
//   node tools/indexnow.mjs send --all    – send every URL (e.g. right after launch on the real domain)
// Skips everything while the site is a preview (NOINDEX=1 or no SITE_DOMAIN). Run from PowerShell locally (Bash has no network).
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const [mode = 'diff', flag] = process.argv.slice(2);
const host = process.env.SITE_DOMAIN;
const out = process.env.OUT_DIR || (process.env.CI ? 'dist' : path.join(os.tmpdir(), 'playinany-dist'));
const urls = JSON.parse(await readFile(path.join(out, 'indexnow.json'), 'utf8'));
const sent = JSON.parse(await readFile('data/indexnow-sent.json', 'utf8').catch(() => '[]'));
const fresh = flag === '--all' ? urls : urls.filter((u) => !sent.includes(u));
console.log(`${urls.length} URLs in build, ${fresh.length} to send`);
if (mode === 'diff') { fresh.slice(0, 50).forEach((u) => console.log('  ' + u)); process.exit(0); }
if (!host || process.env.NOINDEX === '1' || host.endsWith('github.io')) { console.log('Skipping IndexNow (preview)'); process.exit(0); }
if (!fresh.length) { console.log('Nothing new'); process.exit(0); }
const key = (await readdir('site')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, 32);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList: fresh.slice(0, 10000) }),
});
console.log(`IndexNow: HTTP ${res.status} for ${fresh.length} URLs`);
if (res.ok && !process.env.CI) await writeFile('data/indexnow-sent.json', JSON.stringify([...new Set([...sent, ...fresh])].sort(), null, 1));
