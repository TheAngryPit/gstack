import { expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import guard from '../hosts/openclaw-guard/index.ts';

test('OpenClaw uses upstream careful and the active freeze lease without running the proposed commands', async () => {
  const root = resolve(import.meta.dir, '..');
  const stateRoot = realpathSync(mkdtempSync(join(tmpdir(), 'gstack-oc-')));
  const allowed = join(stateRoot, 'allowed');
  mkdirSync(allowed);
  symlinkSync(stateRoot, join(allowed, 'outside'));
  type Check = (event: { toolName: string, params: Record<string,string> }, ctx: {agentId:string}) => Promise<{block?:boolean}|undefined>;
  let check!: Check;
  guard.register({ pluginConfig: { root, stateRoot, agents: ['test'] }, on(name, handler) {
    expect(name).toBe('before_tool_call');
    check = handler as Check;
  }});
  const run = (toolName: string, params: Record<string,string>, agentId = 'test') => check({ toolName, params }, {agentId});
  const freeze = (...args: string[]) => execFileSync('/bin/bash', [join(root,'freeze/bin/freeze-state.sh'), ...args],
    { timeout: 5000, encoding: 'utf8', env: { ...process.env, GSTACK_STATE_ROOT: stateRoot, CODEX_SESSION_ID: '', CLAUDE_CODE_SESSION_ID: '' } });
  const owner = freeze('acquire', allowed).match(/FREEZE_OWNER=(\w+)/)![1];
  try {
    expect((await run('apply_patch', {input:'patch'}))?.block).toBe(true);
    expect(await run('apply_patch', {input:'patch'}, 'other')).toBeUndefined();
    expect(await run('exec', {command:'pwd'})).toBeUndefined();
    expect((await run('exec', {command:'rm -rf /'}))?.block).toBe(true);
    expect(await run('exec', {command:'rm -rf /'}, 'other')).toBeUndefined();
    expect(await run('write', {path:join(allowed,'a')})).toBeUndefined();
    for (const path of ['relative', join(stateRoot,'b'), join(allowed,'outside','b')])
      expect((await run('edit', {path}))?.block).toBe(true);
  } finally {
    freeze('release', owner);
  }
  expect(await run('apply_patch', {input:'patch'})).toBeUndefined();
  expect(await run('edit', {path:'relative'})).toBeUndefined();
  expect(await run('edit', {path:join(stateRoot,'b')})).toBeUndefined();
});

test('OpenClaw renders native reviews, scoped memory and honest guard instructions', () => {
  const root = resolve(import.meta.dir, '..');
  const out = mkdtempSync(join(tmpdir(), 'gstack-oc-render-'));
  execFileSync(process.execPath, ['scripts/gen-skill-docs.ts', '--host', 'openclaw', '--out-dir', out], { cwd: root, timeout: 20000 });
  const read = (skill: string, file = 'SKILL.md') => readFileSync(join(out,'.openclaw','skills','gstack-' + skill,file), 'utf8');
  const skills = join(out, '.openclaw', 'skills');
  for (const file of readdirSync(skills, {recursive:true, encoding:'utf8'}).filter(f => f.endsWith('.md'))) {
    expect(readFileSync(join(skills, file), 'utf8'), file).not.toMatch(/run_in_background|subagent_type|TaskStop|EXIT PLAN MODE GATE|call plan approval/);
  }
  const ship = read('ship');
  expect(ship).not.toMatch(/\$HOME\/\.(claude|codex)\/plans|both Claude and Codex agree/);
  expect(ship).toContain('gstack-post pr-create');
  expect(ship).toContain('head must be the commit you tested');
  const army = read('review','sections/review-army.md');
  expect(army).toContain('fingerprint');
  expect(read('autoplan')).toContain('sections/native-review.md');
  expect(read('autoplan')).not.toContain('~/.claude/skills/gstack/bin/gstack-autoplan');
  for (const text of [army, read('autoplan', 'sections/native-review.md'), read('spec'), read('document-release')]) {
    expect(text).toContain('sessions_yield');
    expect(text).toContain('sessions_spawn');
    expect(text).not.toMatch(/codex exec|claude -p|collaboration\.spawn_agent/);
  }
  const release = read('document-release');
  expect(release.indexOf('Verify every changed documentation claim')).toBeGreaterThan(release.indexOf('## 3. Correct them'));
  expect(release.indexOf('Verify every changed documentation claim')).toBeLessThan(release.indexOf('## 4. Finish'));
  expect(read('setup-gbrain')).toContain('existing OpenClaw MCP binding');
  expect(read('office-hours')).toContain('GBrain MCP connection');
  expect(read('review','sections/preamble.md')).toContain('Ask one decision at a time');
  expect(read('freeze')).toContain('advisory');
  for (const skill of ['plan-eng-review', 'plan-ceo-review', 'autoplan']) {
    const plan = read(skill);
    expect(plan).toContain('Prefer callable ask_user');
    expect(plan).toContain('native approval flow');
    expect(plan).toContain('Prior approval covers unchanged scope');
    expect(plan).toContain('timeout or dispatch receipt is not consent');
    expect(plan).not.toContain('ExitPlanMode');
  }
}, 30000);
