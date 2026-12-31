import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const workflow = readFileSync(resolve(import.meta.dir, '../.github/workflows/free-tests.yml'), 'utf8');

function errors(source: string): string[] {
  const config: any = Bun.YAML.parse(source);
  const found: string[] = [];
  if (config.permissions?.contents !== 'read') found.push('permissions');
  for (const name of ['free-suite', 'free-tests', 'windows-smoke']) {
    const job = config.jobs?.[name];
    if (!job) { found.push(`${name}:missing`); continue; }
    const steps = job.steps ?? [];
    const reject = steps[0];
    if (reject?.if !== "github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name != github.repository" || reject.run !== 'exit 1' || reject['continue-on-error'] === true || job['continue-on-error'] === true) found.push(`${name}:fork`);
    const checkout = steps.find((step: any) => String(step.uses ?? '').startsWith('actions/checkout@'));
    if (!/^actions\/checkout@[0-9a-f]{40}$/.test(checkout?.uses ?? '') || checkout?.with?.['persist-credentials'] !== false || checkout?.with?.ref !== '${{ github.event.pull_request.head.sha || github.sha }}') found.push(`${name}:checkout`);
  }
  const suite = config.jobs?.['free-suite'];
  const binding = (suite?.steps ?? []).find((step: any) => String(step.run ?? '').includes('test/codex-gbrain-binding.test.ts'));
  if (!binding || !String(binding.run).trim().startsWith('bun test ') || /\|\|\s*true/.test(binding.run) || binding['continue-on-error'] === true) found.push('binding');
  const gate = config.jobs?.['free-tests'];
  const required = (gate?.steps ?? []).find((step: any) => step.name === 'Require downstream free suite');
  if (gate?.needs !== 'free-suite' || gate?.if !== 'always()' || required?.if !== "needs.free-suite.result != 'success'" || required?.run !== 'exit 1' || required?.['continue-on-error'] === true || gate?.['continue-on-error'] === true) found.push('gate');
  return found;
}

describe('downstream CI contract', () => {
  test('runs the pinned revision, blocks outside forks and propagates failed free-suite results', () => {
    expect(errors(workflow)).toEqual([]);
  });
  test('detects lost revision pin, fork rejection and failure propagation', () => {
    for (const [before, after, expected] of [
      ['- name: Reject outside fork execution', '- run: echo premature\n      - name: Reject outside fork execution', 'free-suite:fork'],
      ['persist-credentials: false', 'persist-credentials: true', 'free-suite:checkout'],
      ["github.event.pull_request.head.repo.full_name != github.repository", 'false', 'free-suite:fork'],
      ['run: exit 1', 'run: exit 1\n        continue-on-error: true', 'free-suite:fork'],
      ["needs.free-suite.result != 'success'", 'false', 'gate'],
    ]) {
      expect(workflow).toContain(before);
      expect(errors(workflow.replace(before, after))).toContain(expected);
    }
  });
});
