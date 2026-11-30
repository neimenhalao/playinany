// Local static server for the build output, behaving like GitHub Pages (folder -> index.html, else 404.html).
// npm run build && npm run serve  ->  http://localhost:4350/playinany/
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(process.env.OUT_DIR || path.join(os.tmpdir(), 'playinany-dist'));
const port = Number(process.env.PORT || process.argv[2] || 4350);
const BP = process.env.BASE_PATH ?? '/playinany';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/' && BP) { res.writeHead(302, { Location: BP + '/' }); return res.end(); }
  if (BP && p.startsWith(BP)) p = p.slice(BP.length) || '/';
  let f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  try {
    if ((await stat(f)).isDirectory()) f = path.join(f, 'index.html');
    const body = await readFile(f);
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(await readFile(path.join(root, '404.html')).catch(() => 'Not found'));
  }
}).listen(port, () => console.log(`PlayInAny on http://localhost:${port}${BP}/ (serving ${root})`));
