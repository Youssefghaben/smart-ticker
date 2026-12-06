// npm test  (node --test)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from '../build/build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { out, used } = build();

test('the page has no include line left and no CRLF', () => {
  assert.equal(/^<!--#include /m.test(out), false);
  assert.equal(out.includes('\r'), false);
});

test('every source file under app/ is included exactly once', () => {
  const all = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { walk(p); } else { all.push(path.relative(path.join(root, 'app'), p).split(path.sep).join('/')); } } };
  walk(path.join(root, 'app'));
  assert.deepEqual(all.filter((f) => f !== 'index.html').sort(), [...used].sort());
  assert.equal(new Set(used).size, used.length);
});

test('every script block of the built page parses', () => {
  const re = /<script(?: data-mod="([^"]+)")?>\n([\s\S]*?)\n<\/script>/g;
  let m; let n = 0;
  while ((m = re.exec(out))) { n += 1; assert.doesNotThrow(() => new vm.Script(m[2], { filename: m[1] || 'base' }), 'script ' + (m[1] || 'base')); }
  assert.ok(n >= 40, 'script blocks found: ' + n);
});

test('modules load in ascending number order after the core', () => {
  const mods = [...out.matchAll(/<script data-mod="(\d+)-[^"]+">/g)].map((x) => Number(x[1]));
  assert.equal(mods[0], 0);
  assert.deepEqual(mods, [...mods].sort((a, b) => a - b));
});
