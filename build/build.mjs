// Smart Ticker — page build (no framework, no dependencies).
// Assembles app/index.html and every "<!--#include path-->" line in it into one self-contained page: dist/app/index.html.
//   node build/build.mjs            build
//   node build/build.mjs --check    build, then syntax-check every script and compare with the shipped baseline
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appDir = path.join(root, 'app');
const outFile = path.join(root, 'dist', 'app', 'index.html');
const INCLUDE = /^<!--#include ([A-Za-z0-9_./-]+)-->$/;

const read = (p) => {
  const t = fs.readFileSync(p, 'utf8');
  if (t.includes('\r')) { throw new Error(path.relative(root, p) + ' has Windows (CRLF) line endings; the page uses LF only'); }
  return t;
};

export function build() {
  const used = [];
  const lines = read(path.join(appDir, 'index.html')).split('\n');
  const out = lines.map((ln) => {
    const m = INCLUDE.exec(ln);
    if (!m) { return ln; }
    const p = path.resolve(appDir, m[1]);
    if (!p.startsWith(appDir + path.sep)) { throw new Error('include outside app/: ' + m[1]); }
    const body = read(p);
    if (!body.endsWith('\n')) { throw new Error(m[1] + ' must end with a new line'); }
    used.push(m[1]);
    return body.slice(0, -1);
  }).join('\n');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, out);
  return { out, used };
}

// every .js / .css / template under app/ must be included exactly once
function orphans(used) {
  const all = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { walk(p); } else { all.push(path.relative(appDir, p).split(path.sep).join('/')); } } };
  walk(appDir);
  const set = new Set(used);
  const dup = used.filter((u, i) => used.indexOf(u) !== i);
  return { unused: all.filter((f) => f !== 'index.html' && !set.has(f)), dup };
}

function syntax(used) {
  const bad = [];
  for (const f of used.filter((u) => u.endsWith('.js'))) {
    try { new vm.Script(read(path.join(appDir, f)), { filename: f }); } catch (err) { bad.push(f + ': ' + err.message); }
  }
  return bad;
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { out, used } = build();
  console.log('built ' + path.relative(root, outFile) + '  (' + used.length + ' parts, ' + Buffer.byteLength(out) + ' bytes, sha256 ' + sha(out) + ')');
  if (process.argv.includes('--check')) {
    let fail = false;
    const o = orphans(used);
    if (o.unused.length) { fail = true; console.error('not included anywhere: ' + o.unused.join(', ')); }
    if (o.dup.length) { fail = true; console.error('included more than once: ' + o.dup.join(', ')); }
    const bad = syntax(used);
    if (bad.length) { fail = true; console.error('syntax errors:\n  ' + bad.join('\n  ')); } else { console.log('syntax: ' + used.filter((u) => u.endsWith('.js')).length + ' scripts parse'); }
    const basePath = path.join(root, 'build', 'baseline.json');
    if (fs.existsSync(basePath)) {
      const base = JSON.parse(fs.readFileSync(basePath, 'utf8'));
      console.log(sha(out) === base.sha256 ? 'baseline: identical to shipped ' + base.version : 'baseline: differs from shipped ' + base.version + ' (expected once the source has been changed)');
    }
    process.exit(fail ? 1 : 0);
  }
}
