/** Full generated Codex skills AND carved sections, never the live install. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { readSkillStartup } from './helpers/skill-startup';

const ROOT = resolve(import.meta.dir, '..');
const scratch = mkdtempSync(join(tmpdir(), 'gstack-codex-complete-output-'));
const rendered = join(scratch, 'render');
const skills = join(rendered, '.agents', 'skills');

function read(skill: string, section?: string): string {
  const file = join(skills, `gstack-${skill}`, section ? `sections/${section}.md` : 'SKILL.md');
  return section ? readFileSync(file, 'utf8') : readSkillStartup(file);
}

function readComplete(skill: string): string {
  return corpus(join(skills, `gstack-${skill}`)).map(file => file.text).join('\n');
}

function corpus(dir: string): Array<{ path: string; text: string }> {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? corpus(path)
      : /\.(?:md|yaml)$/.test(entry.name) ? [{ path: relative(skills, path).split(sep).join('/'), text: readFileSync(path, 'utf8') }] : [];
  });
}

beforeAll(() => {
  for (const host of ['codex', 'claude']) {
    const child = Bun.spawnSync([process.execPath, '--no-env-file', 'run', 'scripts/gen-skill-docs.ts', '--host', host, '--out-dir', rendered], {
      cwd: ROOT,
      env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: join(scratch, 'home'), GSTACK_HOME: join(scratch, 'state'), CODEX_HOME: join(scratch, 'codex'), TMPDIR: scratch },
      timeout: 120_000,
    });
    if (child.exitCode !== 0) throw new Error(`isolated ${host} render failed: ${child.stderr.toString()}`);
  }
}, 120_000);

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe('complete native Codex output', () => {
  test('all generated skills and sections reject executable legacy dispatch dependencies', () => {
    const files = corpus(skills).filter(file => !file.path.startsWith('gstack-claude-code/'));
    expect(files.some(file => file.path === 'gstack-office-hours/sections/design-and-handoff.md')).toBe(true);
    expect(read('ship')).toContain('gstack-post pr-create');
    expect(readComplete('ship')).toContain('request_user_input_async');
    expect(files.filter(file => file.text.includes('$HOME/.claude/plans'))).toEqual([]);
    const legacy = /ExitPlanMode|subagent_type:\s*["']general-purpose|run_in_background:\s*false|\bclaude\s+-p\b/;
    const violations = files.flatMap(file => file.text.split('\n').flatMap((line, index) => legacy.test(line) ? [`${file.path}:${index + 1}: ${line}`] : []));
    expect(violations).toEqual([]);
    expect(read('claude-code')).toContain('claude -p');
    expect(read('review')).toContain('verify accepted fixes independently');
    const officeHours = readComplete('office-hours');
    expect(officeHours).toContain('## Phase 4: Alternatives Generation');
    expect(officeHours).toContain('Produce 2-3 distinct implementation approaches.');
    expect(officeHours).toContain('Emit ONE AskUserQuestion that lists every alternative (A/B and optionally C) as numbered options');
    expect(officeHours).toContain('**STOP.** Do NOT proceed to Phase 4.25, 4.5, 5 or 6, or write any design doc, until the user responds.');
    expect(officeHours).toContain('A "clearly winning approach" still needs explicit approval; writing the recommendation in prose and continuing is the failure this gate prevents.');
  });

  test('office hours retains both mode-specific cold reads and two design lenses', () => {
    const output = readComplete('office-hours');
    for (const criterion of ['STRONGEST version', 'COOLEST version', '48 hours', 'weekend', 'visual thesis', 'hero → support → detail → CTA', 'specific font names, hex', 'color values, and spacing values', 'label unverified font availability']) {
      expect(output).toContain(criterion);
    }
    expect(output).toContain('fork_turns: "none"');
    expect(output).toContain('not cross-model');
    expect(output).toContain('review_not_run');
  });

  test('spec review checks five dimensions and stops on unchanged work or resolved blockers', () => {
    const output = read('office-hours', 'design-and-handoff');
    expect(output).toMatch(/refuses a design that has not\s+changed since its last review/);
    for (const criterion of [
      'Completeness', 'Consistency', 'Clarity', 'Scope', 'Feasibility',
      'UNCHANGED', 'PASS: no blocking findings remain', 'On a stop, do not re-dispatch',
      'Reviewer Concerns', 'quality_score',
    ]) expect(output).toContain(criterion);
    expect(output).toContain('fork_turns: "none"');
    expect(output).toContain('unreviewed doc');
  });

  test('plan and documentation reviews retain their distinct acceptance criteria', () => {
    const plan = read('plan-ceo-review', 'review-sections');
    const planAll = read('plan-ceo-review') + plan;
    for (const criterion of ['logical gaps', 'overcomplexity', 'feasibility', 'sequencing', 'strategic', 'user decides']) expect(planAll).toContain(criterion);
    const docs = readComplete('document-release');
    for (const criterion of ['DOC_DIFF_BASE', 'commands, flags, config keys', 'stale examples', 'CHANGELOG', 'Decide per-finding', 'codex-doc-review']) expect(docs).toContain(criterion);
  });

  test('readiness and report consumers preserve review data without promising Claude or recursive wrappers', () => {
    for (const skill of ['plan-ceo-review', 'plan-eng-review', 'plan-devex-review', 'devex-review']) {
      const output = readComplete(skill);
      expect(output).toContain('Review Readiness Dashboard');
      expect(output).toContain('| Runs | Last');
      expect(output).toContain('VERDICT:');
      expect(output).not.toContain('Every diff gets both Claude');
    }
  });

  test('plan mode preserves developer authority and real user approval gates', () => {
    const output = read('office-hours') + readComplete('office-hours');
    expect(output).toContain('In plan mode follow the actual developer-controlled plan contract');
    expect(output).toContain('prose does not change collaboration mode');
    expect(output).toContain('This skill produces design docs or decision memos, not code.');
    expect(output).toContain('plain-text question');
    expect(output).toContain('still needs explicit approval; writing the recommendation in prose and continuing is the failure this gate prevents.');
    expect(output).toContain('Do NOT proceed to Phase 4.25, 4.5, 5 or 6');
    expect(output).toContain('Approve — mark Status: APPROVED');
    expect(output).toContain('the unapproved file stays Status: DRAFT');
    expect(output).toContain('Once the design doc is APPROVED, deliver the closing sequence.');
    expect(readComplete('plan-eng-review')).toContain('NO UNRESOLVED DECISIONS');
  });

  test('ship verifies the tested commit and retains release and approval boundaries', () => {
    const ship = readComplete('ship');
    for (const criterion of [
      'gstack-ship-policy show-effective', 'gstack-ship-release version',
      "A run that executed no tests isn't a pass", 'gstack-ship-release push',
      '--sha <tested-sha>', 'Never go around it', 'gstack-post pr-create',
      '$GSTACK_ROOT/review/second-look.md', 'Without readers it stays a draft',
      'If the commit changes after testing, test the new revision before claiming it passed', 'Merge only if the person asked for it',
      'gstack-land-check', '--match-head-commit <sha>',
    ]) expect(ship).toContain(criterion);
    expect(ship).not.toContain('auto-choose the RECOMMENDED option');
  });

  test('spec metadata matches the host and engine lock advice preserves process ownership', () => {
    expect(read('spec').split('\n---')[0]).toContain('Codex');
    expect(read('spec').split('\n---')[0]).not.toContain('Claude Code agent');
    const sync = read('sync-gbrain');
    expect(sync).toContain('engine-locked');
    expect(sync).toContain('do not stop or kill');
    expect(sync).not.toContain('Stop that process');
  });

  test('other-host workflows retain their legacy execution paths and review dimensions', () => {
    const claude = (skill: string, section?: string): string => readFileSync(join(rendered, skill, section ? `sections/${section}.md` : 'SKILL.md'), 'utf8');
    expect(claude('office-hours')).toContain('second opinion');
    expect(claude('office-hours', 'design-and-handoff')).toContain('Use the Agent tool');
    expect(claude('spec', 'gate-and-file')).toContain('claude -p');
    expect(claude('ship')).toContain('~/.claude/skills/gstack/review/second-look.md');
    expect(claude('ship')).not.toContain('$GSTACK_ROOT/review/second-look.md');
  });
});
