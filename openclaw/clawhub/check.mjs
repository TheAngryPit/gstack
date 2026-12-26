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
for (const name of ['review', 'plan-design-review', 'plan-eng-review', 'gstack-ship']) assert(routes.has(name), name);
for (const name of ['captain', 'qa', 'qa-only', 'design-review']) assert(!routes.has(name), name);
const reviewDir = base + '/workflows/gstack-review/sections/';
const army = read(reviewDir + 'review-army.md');
assert.match(army, /sessions_spawn/);
assert.match(army, /`cross-cutting.md` relative to this section/);
assert(!army.includes('$GSTACK_ROOT/review/specialists/'));
assert.equal(read(reviewDir + 'cross-cutting.md'), readFileSync(join(import.meta.dir, '../../review/specialists/cross-cutting.md'), 'utf8'));
const autoplan = read(base + '/workflows/gstack-autoplan/SKILL.md');
assert.match(autoplan, /sessions_spawn/);
assert.match(autoplan, /gstack-autoplan next --no-outside/);
assert.doesNotMatch(autoplan, /gstack-autoplan run|DRIVER\.md|ExitPlanMode/);
const ship = read(base + '/workflows/gstack-ship/SKILL.md');
assert.equal(read(base + '/second-look.md'), readFileSync(join(import.meta.dir, '../../review/second-look.md'), 'utf8'));
for (const name of ['review', 'ship', 'codex', 'land-and-deploy']) {
  const guide = read(base + '/workflows/gstack-' + name + '/SKILL.md');
  assert(guide.includes('`../../second-look.md`'), name);
  assert(!guide.includes('~/.openclaw/skills/gstack/review/second-look.md'), name);
}
assert.match(ship, /gstack-post pr-create/);
assert.match(ship, /head must be the commit you tested/);
assert.doesNotMatch(ship, /generated with (?:\[)?(?:claude code|openai codex)|co-authored-by: *(?:claude|codex)/i);
assert.match(read(base + '/SKILL.md'), /attribution rules of the repository and the acting account/);
for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
  assert(!file.isSymbolicLink());
  if (!file.isFile() || /\.(png|jpg)$/.test(file.name)) continue;
  const text = readFileSync(join(file.parentPath, file.name), 'utf8');
  assert(!text.includes(root) && !text.includes(import.meta.dir) && !text.includes(process.env.HOME + '/'), file.name);
}
console.log('Verified ' + routes.size + ' routes, host handling, artwork and license');
