import { existsSync, copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { CREW_SKILLS, RETIRED_SKILLS } from '../../scripts/discover-skills.ts';

const source = import.meta.dir;
const root = resolve(source, '../..');
const output = mkdtempSync(join(tmpdir(), 'gstack-clawhub-'));
const render = join(output, 'render');
const pkg = join(output, 'gstack-openclaw');
const skill = join(pkg, 'skills/gstack-openclaw');
const { version, description } = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
const build = Bun.spawnSync({
  cmd: [process.execPath, '--no-env-file', '--config=/dev/null', 'scripts/gen-skill-docs.ts', '--host', 'openclaw', '--out-dir', render],
  cwd: root, timeout: 300000, env: { ...process.env, HOME: output, GSTACK_HOME: join(output, 'state') }
});
if (!build.success) throw new Error(build.stderr.toString() || 'OpenClaw generation failed');

const write = (file, value) => writeFileSync(join(pkg, file), JSON.stringify(value, null, 2) + '\n');
mkdirSync(skill, { recursive: true });
mkdirSync(join(pkg, '.claude-plugin'));
for (const file of ['package.json', 'README.md', 'assets']) cpSync(join(source, file), join(pkg, file), { recursive: true });
copyFileSync(join(root, 'LICENSE'), join(pkg, 'LICENSE'));
copyFileSync(join(source, 'entry.md'), join(skill, 'SKILL.md'));
copyFileSync(join(root, 'review/second-look.md'), join(skill, 'second-look.md'));
write('.claude-plugin/plugin.json', { name: 'gstack-openclaw', version, description });
write('openclaw.plugin.json', {
  id: 'gstack-openclaw', name: 'Gstack for OpenClaw', version, description,
  skills: ['skills'], categories: ['developer-tools'],
  configSchema: { type: 'object', additionalProperties: false, properties: {} }
});

const dirs = join(render, '.openclaw/skills');
const excluded = new Set([...RETIRED_SKILLS, ...CREW_SKILLS]);
const routes = new Map();
for (const dir of readdirSync(dirs).sort()) {
  if (excluded.has(dir.replace(/^gstack-/, ''))) continue;
  const from = join(dirs, dir);
  const md = readFileSync(join(from, 'SKILL.md'), 'utf8');
  const { name, description } = Bun.YAML.parse(md.split('\n---')[0].slice(4));
  if (!name || !description || routes.has(name)) throw new Error('Invalid route ' + dir);
  const path = 'workflows/' + dir;
  cpSync(from, join(skill, path), { recursive: true });
  if (dir === 'gstack-review') {
    const sections = join(skill, path, 'sections');
    const army = join(sections, 'review-army.md');
    copyFileSync(join(root, 'review/specialists/cross-cutting.md'), join(sections, 'cross-cutting.md'));
    writeFileSync(army, readFileSync(army, 'utf8').replace('`$GSTACK_ROOT/review/specialists/cross-cutting.md`', '`cross-cutting.md` relative to this section'));
  }
  const inline = (file, title) => existsSync(join(from, file)) ? '`' + file + '`' : title;
  const portable = md
    .replaceAll('~/.openclaw/skills/gstack/review/second-look.md', '../../second-look.md')
    .replaceAll('(`browse/SKILL.md`, `sections/command-list.md`)', '(read `workflows/gstack-browse/SKILL.md` via skills_read, “Full Command List”)')
    .replaceAll('`sections/gate-and-file.md`', inline('sections/gate-and-file.md', 'the “Phase 4.5: Quality Gate” and filing instructions in this guide'))
    .replaceAll('`sections/audit-scope.md`', inline('sections/audit-scope.md', '“README quality check” in this guide'))
    .replaceAll('`sections/review-sections.md`', inline('sections/review-sections.md', '“Review Sections” in this guide'));
  if (portable !== md) writeFileSync(join(skill, path, 'SKILL.md'), portable);
  const summary = description.split('Voice triggers')[0].trim().replace(/\s+/g, ' ');
  const sentence = summary.match(/^.*?[.!?](?= |$)/)?.[0] ?? summary;
  routes.set(name, '- [' + name + '](' + path + '/SKILL.md) — ' + sentence);
}
writeFileSync(join(skill, 'catalog.md'), '# Workflows\n\n' + [...routes.values()].join('\n') + '\n');
console.log(pkg);
