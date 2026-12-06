// Serves dist/app on 127.0.0.1 for a quick look in a browser (no launcher: the page runs on its built-in sample data).
//   node build/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'app');
const port = Number(process.argv[2] || process.env.PORT || 4173);
const TYPES = { '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon' };

http.createServer((req, res) => {
  const name = decodeURIComponent((req.url || '/').split('?')[0]);
  // "/" switches the cloud link off for this origin first (sts.cloud.off), so a test page never registers itself
  // as an installation on the Firebase server; open /index.html directly to run with the cloud link on.
  if (name === '/') { res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' }); res.end('<!doctype html><meta charset="utf-8"><script>localStorage.setItem("sts.cloud.off","1");location.replace("/index.html");</script>'); return; }
  const file = path.join(dir, name);
  if (!file.startsWith(dir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'));
