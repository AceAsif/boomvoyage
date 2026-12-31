// The ? key help: it is wired up, and it names every shortcut the keydown handler has.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const main = fs.readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8');
const help = /const KEY_HELP = '([^']+)'/.exec(main)[1];

test('? shows the key help for longer than a normal message', () => {
  assert.match(main, /key === '\?'\) toast\(KEY_HELP, 6000\)/);
});

test('the help names every single-letter shortcut in the handler, plus Space and Esc', () => {
  const letters = [...main.matchAll(/key === '([a-z])'/g)].map((m) => m[1].toUpperCase());
  assert.ok(letters.length >= 5);
  for (const k of [...new Set(letters), 'Space', 'Esc']) assert.ok(new RegExp(`\\b${k}\\b`).test(help), `${k} missing from KEY_HELP`);
});

test('the README keys line mentions ?', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  assert.match(readme, /^Keys:.*`\?` show this list of keys/m);
});
