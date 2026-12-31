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
  for (const [file] of md.matchAll(/(?<![\w/.-])(?:sections|templates)\/[\w-]+\.md\b/g)) {
    assert(read(join(base, path, '..', file)).trim(), path + ' → ' + file);
  }
  for (const [file] of md.matchAll(/workflows\/[\w-]+\/SKILL\.md/g)) {
    assert(read(join(base, file)).trim(), file);
  }
  for (const title of ['Full Command List', 'Phase 4.5: Quality Gate', 'README quality check', 'Review Sections']) {
    if (!md.includes('“' + title + '”')) continue;
    const target = title === 'Full Command List' ? read(base + '/workflows/gstack-browse/SKILL.md') : md;
    assert(target.split('\n').some(line => line.replace(/^#+ /, '') !== line && line.replace(/^#+ /, '').startsWith(title)), path + ' → ' + title);
  }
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
assert.match(autoplan, /sections\/native-review\.md/);
const autoplanReview = read(base + '/workflows/gstack-autoplan/sections/native-review.md');
assert.match(autoplanReview, /sessions_spawn/);
assert.match(autoplanReview, /sessions_yield/);
assert.doesNotMatch(autoplanReview, /codex exec|claude -p/);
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
assert.match(ship, /--sha <tested-sha>/);
assert.match(ship, /A run that executed no tests isn't a pass/);
assert.match(ship, /PR alone does not authorize a merge/);
const eng = read(base + '/workflows/gstack-plan-eng-review/SKILL.md');
assert(eng.includes('Keep unanswered choices pending'));
assert(eng.indexOf('## Native review and test value') >= 0 && eng.indexOf('## Native review and test value') < eng.indexOf('## Finish'));
assert.doesNotMatch(eng, /claude -p|codex exec/);
assert.doesNotMatch(ship, /generated with (?:\[)?(?:claude code|openai codex)|co-authored-by: *(?:claude|codex)/i);
assert.match(read(base + '/SKILL.md'), /attribution rules of the repository and the acting account/);
assert.match(read(base + '/SKILL.md'), /Prefer available authorized native actions over shell instructions/);
assert.match(read(base + '/SKILL.md'), /Apply Aside or \$B instructions only if that driver was selected/);
for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
  assert(!file.isSymbolicLink());
  if (!file.isFile() || /\.(png|jpg)$/.test(file.name)) continue;
  const text = readFileSync(join(file.parentPath, file.name), 'utf8');
  assert(!text.includes(root) && !text.includes(import.meta.dir) && !text.includes(process.env.HOME + '/'), file.name);
}
console.log('Verified ' + routes.size + ' routes, host handling, artwork and license');
