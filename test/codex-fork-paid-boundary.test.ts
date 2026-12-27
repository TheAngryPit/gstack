import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '..');
const active = resolve(root, '.github/workflows');
const allowed = ['actionlint.yml', 'codex-native-parity.yml', 'free-tests.yml', 'quality-gate.yml'];

test('only downstream free validation workflows are active', () => {
  expect(readdirSync(active).sort()).toEqual(allowed);
  for (const file of allowed) {
    const source = readFileSync(resolve(active, file), 'utf8');
    const workflow = Bun.YAML.parse(source) as any;
    expect(workflow.on.schedule).toBeUndefined();
    expect(workflow.on.push.branches).toEqual(['main']);
    expect(workflow.on.pull_request_target).toBeUndefined();
    expect(workflow.permissions).toEqual({ contents: 'read' });
    expect(source).not.toMatch(/secrets\.|ubicloud-standard|test-paid|eval:bg|docker\/(?:login|build-push)-action/);
    for (const [id, job] of Object.entries(workflow.jobs) as [string, any][]) {
      expect(job['runs-on']).toBe(file === 'free-tests.yml' && id === 'windows-smoke' ? 'windows-latest' : 'ubuntu-24.04');
      if (file === 'free-tests.yml' && (id === 'version-gate' || id === 'plain-title')) {
        expect(job.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' });
      } else {
        expect(job.permissions).toBeUndefined();
      }
      if (file === 'free-tests.yml' && id !== 'plain-title') {
        expect(job.steps[0].if).toContain("github.event.pull_request.head.repo.full_name != github.repository");
        expect(job.steps[0].run).toBe('exit 1');
      }
    }
  }
});

test('required checks run real gates on the fork', () => {
  const workflow = Bun.YAML.parse(readFileSync(resolve(active, 'free-tests.yml'), 'utf8')) as any;
  expect(workflow.jobs['free-tests'].needs).toBe('free-suite');
  expect(workflow.jobs['free-tests'].steps.some((step: any) => step.run?.includes('test/version-gate-fragments.test.ts'))).toBe(true);
  expect(workflow.jobs['windows-smoke'].steps.some((step: any) => step.run?.includes('test-free-shards.ts --files-from'))).toBe(true);
  expect(workflow.jobs['version-gate'].name).toBe('Check VERSION is not stale vs queue');
  expect(workflow.jobs['check-freshness'].steps.some((step: any) => step.run?.includes('gen:skill-docs --host all'))).toBe(true);
  expect(workflow.jobs['plain-title'].name).toBe('Plain title');
  expect(workflow.jobs['plain-title'].steps[0].with.ref).toBe('${{ github.event.pull_request.base.sha }}');
});

test('the update resolver requires every active main-push workflow and actual job name', () => {
  const script = readFileSync(resolve(root, 'bin/gstack-update-candidate'), 'utf8');
  const workflows = script.match(/^WORKFLOWS=\(([^)]+)\)$/m)?.[1]?.split(' ') ?? [];
  const jobs = script.match(/^JOBS=\(([^)]+)\)$/m)?.[1]?.split(' ') ?? [];
  expect(workflows.toSorted()).toEqual(allowed);
  expect(jobs).toHaveLength(workflows.length);
  for (const [index, file] of workflows.entries()) {
    const workflow = Bun.YAML.parse(readFileSync(resolve(active, file), 'utf8')) as {
      on: { push: { branches: string[] } };
      jobs: Record<string, { name?: string }>;
    };
    expect(workflow.on.push.branches).toEqual(['main']);
    expect(Object.entries(workflow.jobs).map(([id, job]) => job.name ?? id)).toContain(jobs[index]);
  }
});

for (const file of ['evals.yml', 'evals-periodic.yml']) {
  test(`${file}: archived paid jobs retain their official-origin restriction`, () => {
    const source = readFileSync(resolve(root, '.github/upstream-workflows', file), 'utf8');
    const workflow = Bun.YAML.parse(source) as { jobs: Record<string, { if?: string }> };
    for (const [name, job] of Object.entries(workflow.jobs)) {
      expect(job.if, name).toMatch(/^(?:github\.repository == 'garrytan\/gstack'|\$\{\{ github\.repository == 'garrytan\/gstack' && \([\s\S]+\) \}\})$/);
    }
  });
}

test('free regression fixtures have a non-personal Git identity', () => {
  const workflow = Bun.YAML.parse(readFileSync(resolve(active, 'free-tests.yml'), 'utf8')) as any;
  expect(workflow.jobs['free-suite'].env).toEqual({
    GIT_AUTHOR_NAME: 'Downstream CI Fixture',
    GIT_AUTHOR_EMAIL: 'downstream-ci@example.test',
    GIT_COMMITTER_NAME: 'Downstream CI Fixture',
    GIT_COMMITTER_EMAIL: 'downstream-ci@example.test',
  });
});
