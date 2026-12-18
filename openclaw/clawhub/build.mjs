import { bundleRuntime, nativeGuide } from './runtime.mjs';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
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
copyFileSync(join(source, 'tools.md'), join(skill, 'tools.md'));
copyFileSync(join(source, 'entry.md'), join(skill, 'SKILL.md'));
write('.claude-plugin/plugin.json', { name: 'gstack-openclaw', version, description });
write('openclaw.plugin.json', {
  id: 'gstack-openclaw', name: 'Gstack for OpenClaw', version, description,
  skills: ['skills'], categories: ['developer-tools'],
  configSchema: { type: 'object', additionalProperties: false, properties: {} }
});

const dirs = join(render, '.openclaw/skills');
const excluded = new Set([...RETIRED_SKILLS, ...CREW_SKILLS]);
const routes = new Map();
let preamble;
const actions = JSON.parse(readFileSync(join(source, 'routes.json'), 'utf8'));
for (const dir of readdirSync(dirs).sort()) {
  if (excluded.has(dir.replace(/^gstack-/, ''))) continue;
  const from = join(dirs, dir);
  const md = readFileSync(join(from, 'SKILL.md'), 'utf8');
  const { name, description } = Bun.YAML.parse(md.split('\n---')[0].slice(4));
  if (!name || !description || routes.has(name)) throw new Error('Invalid route ' + dir);
  const path = 'workflows/' + dir;
  cpSync(from, join(skill, path), { recursive: true, filter(file) {
    if (file !== join(from, 'sections/preamble.md')) return true;
    const shared = readFileSync(file, 'utf8');
    if (preamble && preamble !== shared) throw Error('Different shared preambles: ' + dir);
    preamble = shared;
    return false;
  } });
  const review = name === 'review';
  const action = review ? readFileSync(join(source, 'review.md'), 'utf8') : actions[name];
  if (!action) throw Error('Missing OpenClaw workflow: ' + name);
  const title = review ? 'Review the supplied diff with the bundled checklist.' : action.split(/(?<=\.) /)[0];
  const header = '---\nname: ' + name + '\ndescription: ' + JSON.stringify(title) + '\n---\n\n';
  const folder = join(skill, path);
  const details = !review && !['setup-browser-cookies', 'gstack-upgrade'].includes(name);
  if (details) {
    const body = md.slice(md.indexOf('\n---\n', 4) + 5);
    writeFileSync(join(folder, 'criteria.md'), 'Reference only. Use the evaluation criteria and evidence requirements. The original CLI examples are not commands for this Gateway.\n\n' + body);
  }
  const link = details ? '\n\nRead the [workflow criteria](criteria.md) and the relevant sections before deciding. Preserve safety checks and evidence requirements. Use [OpenClaw tools](../../tools.md) for execution. Never run upstream shell examples or setup. Report any required proof you cannot obtain.' : '';
  writeFileSync(join(folder, 'SKILL.md'), header + action + link + '\n');
  routes.set(name, '- [' + name + '](' + path + '/SKILL.md) — ' + title);
}
for (const name of Object.keys(actions)) if (!routes.has(name)) throw Error('Obsolete workflow: ' + name);
if (preamble) writeFileSync(join(skill, 'preamble.md'), preamble);
const review = join(skill, 'workflows/gstack-review');
for (const file of readdirSync(join(root, 'review/specialists'))) {
  if (!file.endsWith('.md')) continue;
  mkdirSync(join(review, 'specialists'), { recursive: true });
  copyFileSync(join(root, 'review/specialists', file), join(review, 'specialists', file));
}

// Resolve guide references inside the installed bundle, even without a checkout.
const resources = [
  'docs/test-value-bar.md', 'ETHOS.md', 'review/gate-integrity.md', 'review/checklist.md', 'review/greptile-triage.md',
  'review/design-checklist.md', 'review/TODOS-format.md',
  'plan-devex-review/dx-hall-of-fame.md',
  'digital-twin/references/contract-honesty.md', 'digital-twin/references/tool-recipes.md'
];
const bundled = file => join(skill, file.includes('/') && !file.startsWith('docs/') ? 'workflows/gstack-' + file : file);
for (const file of resources) {
  mkdirSync(dirname(bundled(file)), { recursive: true });
  copyFileSync(join(root, file), bundled(file));
}
for (const file of readdirSync(skill, { recursive: true })) {
  if (!file.endsWith('.md')) continue;
  const target = join(skill, file);
  const text = readFileSync(target, 'utf8');
  let updated = text.replace(/~\/\.(?:openclaw|claude)\/skills\/gstack\/([\w./-]+\.md)\b/g, (_, name) => {
    if (!resources.includes(name) && name !== 'plan-design-review/SKILL.md') throw Error('Unbundled guide: ' + name);
    return relative(dirname(target), bundled(name)).replaceAll('\\', '/');
  });
  updated = updated.replace(/\$GSTACK_ROOT\/([\w./-]+\.md)\b/g, (_, name) =>
    relative(dirname(target), bundled(name)).replaceAll('\\', '/'));
  if (target === join(review, 'checklist.md')) {
    updated = updated.replaceAll('`~/.claude/skills/gstack/bin/gstack-decision-search --query "<dec-id>"`', 'the matching entry in the project decision log, if available');
    updated = updated.replace(/- Run `~\/\.claude\/skills\/gstack\/bin\/gstack-approval-classes check --base <base>`\./,
      '- Inspect the project’s declared approval rules and any existing approval report. Flag changes requiring owner consent. If the report is unavailable, state that approval tokens remain unverified. Never invent tokens.');
  }
  if (target === join(review, 'references/blocker-gate.md')) {
    updated = updated.replace(/^\*\*Required whenever emitting.*$/m, 'For repository reviews with authorized Node execution, pass the JSON array of findings to the bundled verify.mjs on stdin from the reviewed repository root. Use the absolute script path beside the installed catalog. Inspect all result buckets. Otherwise apply the criteria above manually and identify the check as manual.');
  }
  if (target === join(review, 'references/secondary-flows.md')) updated = updated.replaceAll('`review/', '`../');
  updated = updated.replaceAll('sections/preamble.md', relative(dirname(target), join(skill, 'preamble.md')).replaceAll('\\', '/'));
  updated = updated.replaceAll('(../../docs/pregate.md#docs-only)', '(https://github.com/TheAngryPit/gstack/blob/main/docs/pregate.md#docs-only-pull-requests-r81)');
  updated = nativeGuide(updated);
  if (updated !== text) writeFileSync(target, updated);
}
writeFileSync(join(skill, 'catalog.md'), '# Workflows\n\n' + [...routes.values()].join('\n') + '\n');
await bundleRuntime(root, skill);
console.log(pkg);
