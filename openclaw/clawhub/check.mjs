import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

assert(process.argv[2], 'Pass the directory printed by build.mjs');
const root = resolve(process.argv[2]);
const read = file => readFileSync(join(root, file), 'utf8');
const plugin = JSON.parse(read('openclaw.plugin.json'));
const pkg = JSON.parse(read('package.json'));
assert.equal(plugin.id, 'gstack-openclaw');
assert.equal(plugin.version, pkg.version);
assert.equal(JSON.parse(read('.claude-plugin/plugin.json')).version, pkg.version);
assert.deepEqual(readdirSync(join(root, 'skills')), [plugin.id]);
assert.equal(read('LICENSE'), readFileSync(join(import.meta.dir, '../../LICENSE'), 'utf8'));
for (const name of ['assets/icon.png', 'assets/banner.jpg']) {
  const size = statSync(join(root, name)).size;
  assert(size > 0 && size < 500000, name);
}
const base = 'skills/' + plugin.id;
const catalog = read(base + '/catalog.md');
const routes = new Set();
for (const [, name, path] of catalog.matchAll(/^- \[([a-z0-9-]+)\]\((workflows\/[a-z0-9-]+\/SKILL.md)\)/gm)) {
  assert(!routes.has(name), name);
  routes.add(name);
  const md = read(join(base, path));
  assert.equal(Bun.YAML.parse(md.split('\n---')[0].slice(4)).name, name);
  if (md.includes('sections/preamble.md')) assert(read(join(base, path, '../sections/preamble.md')).length);
}
assert.equal(routes.size, readdirSync(join(root, base, 'workflows')).length);
for (const name of ['review', 'qa-only', 'plan-eng-review', 'gstack-ship']) assert(routes.has(name), name);
assert(!routes.has('captain'));
assert.match(read(base + '/workflows/gstack-review/sections/review-army.md'), /sessions_spawn/);
assert.match(read(base + '/workflows/gstack-ship/sections/pr-body.md'), /attribution only as required/);
for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
  assert(!file.isSymbolicLink());
  if (!file.isFile() || /\.(png|jpg)$/.test(file.name)) continue;
  const text = readFileSync(join(file.parentPath, file.name), 'utf8');
  assert(!text.includes(root) && !text.includes(import.meta.dir) && !text.includes(process.env.HOME + '/'), file.name);
}
console.log('Verified ' + routes.size + ' routes, host handling, artwork and license');
