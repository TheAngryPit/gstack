import { describe, expect, test } from 'bun:test';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { adaptNativeTemplate } from '../scripts/resolvers/native-template';
import { replaceBlock } from '../scripts/resolvers/native-template-utils';
import { HOST_PATHS, type TemplateContext } from '../scripts/resolvers/types';
import { RESOLVERS } from '../scripts/resolvers';
import { generateSpecReviewLoop } from '../scripts/resolvers/spec-review';
import { generateQuestionTuning } from '../scripts/resolvers/question-tuning';
import { runGeneration } from '../scripts/gen-skill-docs';

const root = resolve(import.meta.dir, '..');
const parity = JSON.parse(readFileSync(resolve(root, 'codex-parity.json'), 'utf8'));
const ORIGINAL: string = parity.upstream_commit;
const { reviewed: integration, landed } = parity.squash_proof;
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');
function git(...args: string[]): string {
  const result = Bun.spawnSync(['git', ...args], { cwd: root, timeout: 30_000 });
  if (result.exitCode) throw new Error(result.stderr.toString());
  return result.stdout.toString();
}
function verifyLanding(reviewed: string, merged: string) {
  git('merge-base', '--is-ancestor', ORIGINAL, reviewed);
  git('merge-base', '--is-ancestor', merged, 'HEAD');
  const tree = (ref: string) => git('rev-parse', ref + '^{tree}').trim();
  if (tree(reviewed) !== tree(merged)) throw new Error('The reviewed and landed trees differ');
}
const paths = git('ls-tree', '-r', '--name-only', ORIGINAL).trim().split('\n')
  .filter(path => /^(?:SKILL\.md\.tmpl|[^/]+\/SKILL\.md\.tmpl|[^/]+\/sections\/[^/]+\.md\.tmpl)$/.test(path));
function ctx(skillName: string, host = 'codex'): TemplateContext {
  return { skillName, tmplPath: `${skillName}/SKILL.md.tmpl`, host, paths: HOST_PATHS[host] };
}
const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();

describe('original source to native obligations', () => {
  test('CEO native review preserves required metrics, failure stops and state-root resolution', () => {
    const source = git('show', `${ORIGINAL}:scripts/resolvers/spec-review.ts`);
    const native = generateSpecReviewLoop(ctx('plan-ceo-review'));
    for (const obligation of ['0H spec-review metrics', 'required when writing is permitted',
      'even if the reviewer failed', 'failed mkdir', 'failed append', 'JSON null',
      '## Reviewer Concerns', '0D', '0H approval', 'both inputs', 'Flag contradictions',
      'accepted expansions', 'required behavior missing from both', 'Cite input and',
      'Overall PASS only if all dimensions', 'no unapproved creep or YAGNI']) {
      expect(native).toContain(obligation);
    }
    expect(source).toContain('failed mkdir or append stops the review');
    expect(native).toContain('gstack-paths --get GSTACK_STATE_ROOT');
    expect(native).toContain('GSTACK_STATE_ROOT/analytics/spec-review.jsonl');
    expect(native).not.toContain('~/.gstack/analytics');
    expect(native).not.toContain('Append best-effort metrics');
    expect(generateSpecReviewLoop(ctx('plan-eng-review'))).toContain('best-effort');
    expect(generateSpecReviewLoop(ctx('plan-ceo-review', 'claude'))).toContain('failed mkdir or append stops the review');
  });

  test('rejects a different reviewed tree even with the same upstream ancestor', () => {
    expect(() => verifyLanding(integration + '^', landed)).toThrow('The reviewed and landed trees differ');
  });

  test('all pinned upstream inputs remain present and unadapted hosts and skills preserve their source', () => {
    expect(ORIGINAL).toMatch(/^[0-9a-f]{40}$/);
    for (const pin of [integration, landed]) expect(pin).toMatch(/^[0-9a-f]{40}$/);
    verifyLanding(integration, landed);
    expect(git('show', `${ORIGINAL}:VERSION`).trim()).toBe(parity.upstream_version);
    expect(paths.length).toBeGreaterThan(0);
    const base = process.env.GITHUB_EVENT_NAME === 'pull_request'
      ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH!, 'utf8')).pull_request.base.sha
      : 'HEAD';
    const forkBase = git('merge-base', 'HEAD', base).trim();
    expect(read('VERSION').trim()).toBe(git('show', `${forkBase}:VERSION`).trim());
    expect(read('docs/upstream-1.116.2.md')).toContain(ORIGINAL);
    for (const path of paths) {
      const text = read(path);
      for (const host of ['claude', 'factory', 'kiro', 'opencode', 'slate', 'cursor', 'copilot', 'openclaw', 'hermes', 'gbrain']) {
        if (host === 'openclaw' && ['ship/SKILL.md.tmpl', 'land-and-deploy/SKILL.md.tmpl'].includes(path)) {
          const rendered = adaptNativeTemplate(text, ctx(path.split('/')[0], host), path);
          const added = path.startsWith('ship/')
            ? /\n\nA run that executed no tests [^\n]+head must be the commit you tested\.[^\n]+PR alone does not authorize a merge or release\.[^\n]+/
            : /\n\nIf harm would survive a revert, follow `~\/.openclaw\/skills\/gstack\/review\/second-look.md` before merging\./;
          expect(rendered).toMatch(added);
          expect(rendered.replace(added, '')).toBe(text);
          continue;
        }
        if (host === 'openclaw' && /^ship\/sections\/(documentation|plan-completion|test-coverage|greptile)\.md\.tmpl$/.test(path)) {
          expect(adaptNativeTemplate(text, ctx('ship', host), path)).toContain('sessions_yield');
          continue;
        }
        if (host === 'openclaw' && /^(autoplan|spec|plan-[^/]+|careful|freeze|unfreeze|guard|setup-gbrain)\//.test(path)) continue;
        if (host === 'openclaw' && path === 'document-release/SKILL.md.tmpl') {
          expect(adaptNativeTemplate(text, ctx('document-release', host), path)).toContain('{{CODEX_DOC_REVIEW}}');
          continue;
        }
        expect(adaptNativeTemplate(text, ctx(path.split('/')[0], host), path)).toBe(text);
      }
    }
  });

  for (const host of ['codex', 'openclaw']) {
    test(`${host} autoplan preserves every planning criterion and the single approval gate`, () => {
      const file = 'autoplan/SKILL.md.tmpl';
      const original = git('show', `${ORIGINAL}:${file}`);
      const native = adaptNativeTemplate(read(file), ctx('autoplan', host), file);
      const plan = original.slice(original.indexOf('## 2. Think it through once'), original.indexOf('## 4.'));
      for (const criterion of ['what outcome would matter 10x more', 'What can fail', 'empty, loading', 'each error say', '## Big decisions']) expect(plan).toContain(criterion);
      expect(native).toContain(plan);
      expect(native).toContain('## Research first');
      expect(native).toContain('gstack-autoplan prior-art check');
      expect(native).toContain('sections/native-review.md');
      const review = RESOLVERS.AUTOPLAN_NATIVE_REVIEW(ctx('autoplan', host));
      expect(review).toContain(host === 'codex' ? 'fork_turns: "none"' : 'sessions_spawn');
      expect(native).not.toMatch(/gstack-autoplan run|DRIVER\.md|ExitPlanMode/);
      expect(native).toContain('review_not_run');
      expect(native).toContain('gstack-autoplan next --no-outside');
      expect(native).toContain('"$GSTACK_BIN"/gstack-autoplan next --no-outside');
      expect(native.match(/## 5\. One approval step/g)).toHaveLength(1);
      expect(native).toContain('**STOP** and wait for the reply');
      expect(native).toContain('--gate-rev <n>');
      expect(native).toContain('--by human');
      expect(native).toContain('They say no:** stop');
    });
  }

  test('native opinions keep mutually exclusive scope, all mode criteria and fail-closed order', () => {
    const output = RESOLVERS.NATIVE_OPINION_MODES(ctx('review'));
    for (const obligation of ['exactly ONE mode', 'base...HEAD', 'staged and unstaged', 'DIFF_START / DIFF_END', 'production failure modes', 'missing tests', 'maintainability', 'GATE FAIL', 'empty output', 'critical findings', 'untagged output', 'Only P2/advisory', '330-second', '600-second', 'silent data corruption', 'privilege escalation', 'logical gaps', 'unstated assumptions', 'missing dependencies', 'sequencing', 'Recommendation:', 'FULL actual output verbatim', 'same consultation', 'read-only allowlist', 'resume failure', 'usage or unknown', 'codex-review', 'findings_fixed']) expect(output).toContain(obligation);
    expect(output.indexOf('1. Failed/aborted')).toBeLessThan(output.indexOf('2. Empty'));
    expect(output.indexOf('2. Empty')).toBeLessThan(output.indexOf('3. Any [P0]'));
    expect(output.indexOf('3. Any [P0]')).toBeLessThan(output.indexOf('4. No P0'));
    expect(output.indexOf('4. No P0')).toBeLessThan(output.indexOf('5. Only P2'));
    expect(output).toContain('never interpret'.replace('n', 'N'));
    expect(output).not.toContain('claude -p');
    expect(output).not.toContain('codex exec');
  });

  test('generated Codex review, planning, ship and office-hours outputs retain current gates; design-shotgun keeps its CLI contract', async () => {
    const outputRoot = mkdtempSync(resolve(tmpdir(), 'gstack-codex-native-render-'));
    try {
      const generated = await runGeneration({ host: 'codex', outputRoot, contentLinkRoot: null, log: () => {} });
      expect(generated.exitCode).toBe(0);
      const rendered = (skill: string, file = 'SKILL.md') =>
        readFileSync(resolve(outputRoot, '.agents', 'skills', `gstack-${skill}`, file), 'utf8');

      const planEng = rendered('plan-eng-review');
      for (const clause of [
        '**Test value bar.** Propose or write a test only with all four answers',
        'protects=', 'fails_when=', 'why_new=', 'seam=',
        'Record decisions the operator actually made',
        'Otherwise list them and their affected next actions',
        'an unresolved unrelated choice does not block approved work',
      ]) expect(planEng).toContain(clause);

      const ship = rendered('ship');
      for (const clause of ['A run that executed no tests', 'gstack-ship-release push', '--sha <tested-sha>',
        'Merge only if the person asked', 'gstack-land-check', '--match-head-commit <sha>']) expect(ship).toContain(clause);
      expect(ship).not.toMatch(/Agent tool|subagent_type|claude -p|codex exec/);

      const review = rendered('review');
      for (const clause of ['Native second-opinion modes', 'exactly ONE mode', 'GATE FAIL', 'logical gaps', 'Recommendation:']) expect(review).toContain(clause);
      const nativeReview = review.slice(review.indexOf('## Native second-opinion modes'));
      expect(nativeReview).not.toMatch(/codex exec|claude -p/);
      const reviewAdversarial = rendered('review', 'sections/edge-case-audit.md');
      expect(review).toContain("Two more readers, for harm that can't be undone or when asked");
      for (const clause of ['Step 4.8', 'review_not_run', 'concrete counterexample', 'Step 5', 'without an inner repair loop', 'fork_turns: "none"']) expect(reviewAdversarial).toContain(clause);
      expect(reviewAdversarial).not.toMatch(/claude -p|codex exec/);

      const officeHours = rendered('office-hours', 'sections/design-and-handoff.md');
      for (const clause of ['fresh task through', 'complete findings schema', 'all five review dimensions', 'complete verdict JSON', 'actual handle and await terminal completion']) expect(officeHours).toContain(clause);
      expect(officeHours).not.toMatch(/Use the Agent tool|run_in_background: false/);

      const shotgun = rendered('design-shotgun');
      expect(shotgun).toContain('Use AskUserQuestion to confirm before spending API credits:');
      expect(shotgun).toContain("Generate each variant with Codex's built-in `$imagegen` skill.");
      expect(normalize(shotgun)).toContain(normalize('Do not run `scripts/image_gen.py`, ask for `OPENAI_API_KEY`, or run any `$D` generation command.'));
      expect(normalize(shotgun)).toContain(normalize('If Codex explicitly denies the claim write, preserve the refusal and stop;'));
      expect(shotgun).not.toContain('$D variants --briefs-file');
      expect(shotgun).not.toMatch(/Launch N (?:Agent|native) workers|Native worker task template|fresh-context worker API/);

      const specGate = rendered('spec', 'sections/gate-and-file.md');
      expect(specGate).toContain('read the allocated file first if the host file-write tool requires it');
      expect(specGate).not.toContain("Claude Code's Write tool needs a Read");
      expect(specGate).toContain('"$GSTACK_BIN/gstack-post" issue-create --title-file "$TITLE_FILE" --body-file "$REDACT_FILE"');
      expect(specGate).toContain('HIGH or unresolved MEDIUM blocks disclosure');
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });

  test('the cross-cutting reader uses the native host and waits for evidence', () => {
    for (const host of ['codex', 'openclaw']) {
      const output = normalize(RESOLVERS.REVIEW_ARMY(ctx('review', host)));
      for (const clause of ['cross-cutting.md', 'A timeout does not prove', 'incomplete, never clean',
        'Edit nothing', 'fingerprint', 'Never lower a severity', 'quality_score', 'read-only',
        ...host === 'codex' ? ['spawn_agent', 'fork_turns: "none"', 'wait_agent', 'review_not_run'] : ['sessions_spawn', 'sessions_yield', 'runId']]) expect(output).toContain(clause);
      expect(output).not.toMatch(/Agent tool|subagent_type|claude -p|codex exec/);
    }
  });

  test('native preference instructions separate optional choices from permission decisions', () => {
    const output = generateQuestionTuning(ctx('review'));
    expect(output).toContain('optional preference');
    expect(output).toContain('never authorises');
    expect(output).toContain('native question schema');
    expect(output).toContain('best-effort');
    expect(output).not.toContain('PreToolUse');
    expect(output).not.toContain('PostToolUse');
    expect(output).toContain('Exit code 2 = rejected as not user-originated; do not retry.');
  });

  test('source drift is an explicit failure instead of silently retaining legacy dispatch', () => {
    expect(() => replaceBlock('no matching section', 'start', 'end', 'native')).toThrow('anchor drift');
    expect(() => replaceBlock('start start end', 'start', 'end', 'native')).toThrow('anchor drift');
    const path = 'autoplan/SKILL.md.tmpl';
    const marker = '## 4. One read by another model';
    for (const changed of ['', marker + marker]) {
      expect(() => adaptNativeTemplate(read(path).replace(marker, changed), ctx('autoplan'), path)).toThrow('anchor drift');
    }
    const shotgunTemplate = read('design-shotgun/SKILL.md.tmpl');
    expect(shotgunTemplate.match(/\{\{DESIGN_SHOTGUN_GENERATION\}\}/g)).toHaveLength(1);
    expect(RESOLVERS.DESIGN_SHOTGUN_GENERATION(ctx('design-shotgun'))).toContain("Codex's built-in `$imagegen` skill");
  });
});
