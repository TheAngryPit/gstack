import { describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runBashScript } from './helpers/bash-script';

const source = readFileSync(resolve(import.meta.dir, '../setup'), 'utf8');
function fn(name: string): string {
  const start = source.indexOf(`${name}() {`);
  const end = source.indexOf('\n}\n', start);
  if (start < 0 || end < 0) throw new Error(`missing ${name}`);
  return source.slice(start, end + 2);
}
const funcs = ['_link_or_copy', '_gstack_generated_header', '_backup_skill_md', '_owned_for_windows_refresh', '_repair_partial_codex_entry', 'link_codex_skill_dirs'];
const scripts = [
  'set -e', 'IS_WINDOWS=1', 'CODEX_REPO_LOCAL=0', '_DISABLED_SKILLS=', 'GSTACK_ENABLED_SKILLS=',
  '_SKILL_BACKUP_ROOT=', '_BACKED_UP_SKILL_MDS=()', ...funcs.map(fn),
].join('\n');
const generated = '<!-- AUTO-GENERATED from test.md.tmpl — do not edit directly -->\n';

function fixture(count = 2) {
  const tmp = mkdtempSync(join(tmpdir(), 'gstack-codex-partial-'));
  const root = join(tmp, 'gstack'), target = join(tmp, 'skills');
  mkdirSync(target, { recursive: true });
  for (let i=0;i<count;i++) {
    const name = `gstack-fixture-${i}`;
    const src = join(root, '.agents/skills', name), dest = join(target, name);
    mkdirSync(join(src, 'agents'), { recursive: true });
    mkdirSync(join(src, 'sections'), { recursive: true });
    mkdirSync(join(dest, 'agents'), { recursive: true });
    writeFileSync(join(src, 'SKILL.md'), `---\nname: ${name}\n---\n${generated}current\n`);
    writeFileSync(join(src, 'agents/openai.yaml'), 'interface:\n  display_name: current\n');
    writeFileSync(join(src, 'sections/guide.md'), generated+'current section\n');
    writeFileSync(join(dest, 'agents/openai.yaml'), `interface:\n  display_name: "${name}"\n  default_prompt: "Use ${name} for this task."\n`);
    if(i%2===0){ mkdirSync(join(dest, 'sections')); writeFileSync(join(dest, 'sections/guide.md'), generated+'previous section\n'); }
  }
  const run = (overrides = '') => runBashScript(`${scripts}\n${overrides}\nlink_codex_skill_dirs "$TEST_ROOT" "$TEST_TARGET"\n`, {
    env: { ...process.env, HOME: tmp, GSTACK_STATE_ROOT: join(tmp, 'state'), TEST_ROOT: root, TEST_TARGET: target }, timeout: 15000,
  });
  return {tmp, root, target, run};
}

describe('Windows registered Codex skills', () => {
  test('restores 41 incomplete generated entries and repeats without losing the previous files', () => {
    const f=fixture(41);
    try {
      const first=f.run(); expect(first.status, first.stderr).toBe(0);
      const backups = join(f.tmp, 'state/backups/skills');
      const backupRun = join(backups, readdirSync(backups)[0]!);
      const destination = join(backupRun, readdirSync(backupRun)[0]!);
      for(let i=0;i<41;i++) expect(readFileSync(join(destination, `gstack-fixture-${i}/agents/openai.yaml`),'utf8')).toContain(`gstack-fixture-${i}`);
      expect(readFileSync(join(destination,'gstack-fixture-0/sections/guide.md'),'utf8')).toContain('previous section');
      for(let i=0;i<41;i++) expect(readFileSync(join(f.target, `gstack-fixture-${i}/SKILL.md`),'utf8')).toContain('current');
      const second=f.run(); expect(second.status, second.stderr).toBe(0);
      for(let i=0;i<41;i++) expect(existsSync(join(f.target, `gstack-fixture-${i}/SKILL.md`))).toBe(true);
      expect(readFileSync(join(f.target, 'gstack-fixture-0/sections/guide.md'),'utf8')).toContain('current section');
    } finally { rmSync(f.tmp,{recursive:true,force:true}); }
  }, 45000);
  test('repairs an empty guide only when other files identify the skill', () => {
    const f = fixture();
    try {
      const guide = join(f.target, 'gstack-fixture-0/SKILL.md');
      const other = join(f.target, 'gstack-fixture-1');
      writeFileSync(guide, '');
      rmSync(join(other, 'agents'), {recursive: true});
      writeFileSync(join(other, 'SKILL.md'), '');
      expect(f.run().status).not.toBe(0);
      expect(readFileSync(guide, 'utf8')).toContain('current');
      expect(readFileSync(join(other, 'SKILL.md'), 'utf8')).toBe('');
    } finally { rmSync(f.tmp, { recursive: true, force: true }); }
  });
  test('leaves an incomplete foreign directory untouched and reports failure', () => {
    const f=fixture();
    try {
      const file=join(f.target,'gstack-fixture-0/private-notes.txt'); writeFileSync(file,'keep me');
      const result=f.run(); expect(result.status).not.toBe(0);
      expect(existsSync(join(f.target, 'gstack-fixture-1/SKILL.md'))).toBe(true);
      expect(readFileSync(file,'utf8')).toBe('keep me');
      expect(existsSync(join(f.target,'gstack-fixture-0/SKILL.md'))).toBe(false);
      expect(result.stderr).toContain('gstack-fixture-0');
    } finally { rmSync(f.tmp,{recursive:true,force:true}); }
  }, 30000);
  test('refuses a symlink in an incomplete directory without touching the destination', () => {
    const f=fixture();
    try {
      const path=join(f.target,'gstack-fixture-0/sections/guide.md'); rmSync(path);
      const external=join(f.tmp,'external.md'); writeFileSync(external,'personal'); symlinkSync(external,path);
      const result=f.run(); expect(result.status).not.toBe(0);
      expect(readFileSync(external,'utf8')).toBe('personal');
      expect(existsSync(join(f.target,'gstack-fixture-0/SKILL.md'))).toBe(false);
    } finally { rmSync(f.tmp,{recursive:true,force:true}); }
  }, 30000);
  test('restores the original directory after a copy leaves partial output', () => {
    const f = fixture();
    try {
      const result = f.run('_link_or_copy() { mkdir "$2"; echo partial > "$2/SKILL.md"; return 1; }');
      expect(result.status).not.toBe(0);
      const target = join(f.target, 'gstack-fixture-0');
      expect(existsSync(join(target, 'SKILL.md'))).toBe(false);
      expect(readFileSync(join(target, 'sections/guide.md'), 'utf8')).toContain('previous section');
    } finally { rmSync(f.tmp, { recursive: true, force: true }); }
  }, 30000);
  test('reports a backup failure and leaves the incomplete entry in place', () => {
    const f=fixture();
    try {
      const block=join(f.tmp,'not-a-directory'); writeFileSync(block,'keep');
      const result=f.run(`_SKILL_BACKUP_ROOT="$HOME/not-a-directory"`); expect(result.status).not.toBe(0);
      expect(readFileSync(block,'utf8')).toBe('keep');
      expect(readFileSync(join(f.target,'gstack-fixture-0/agents/openai.yaml'),'utf8')).toContain('gstack-fixture-0');
      expect(existsSync(join(f.target,'gstack-fixture-0/SKILL.md'))).toBe(false);
    } finally { rmSync(f.tmp,{recursive:true,force:true}); }
  }, 30000);
  test('keeps retired generated sections in the backup', () => {
    const f = fixture();
    try {
      const original = join(f.target, 'gstack-fixture-0/sections/retired.md');
      writeFileSync(original, generated + 'retired');
      const result = f.run();
      expect(result.status, result.stderr).toBe(0);
      expect(existsSync(original)).toBe(false);
      const backups = join(f.tmp, 'state/backups/skills');
      const run = join(backups, readdirSync(backups)[0]!);
      expect(readFileSync(join(run, readdirSync(run)[0]!, 'gstack-fixture-0/sections/retired.md'), 'utf8')).toBe(generated + 'retired');
    } finally { rmSync(f.tmp, { recursive: true, force: true }); }
  }, 30000);
  test('rejects an incomplete directory listing even after seeing valid files', () => {
    const f = fixture();
    try {
      const result = f.run('find() { command find "$@"; return 1; }');
      expect(result.status).not.toBe(0);
      expect(existsSync(join(f.target, 'gstack-fixture-0/SKILL.md'))).toBe(false);
    } finally { rmSync(f.tmp, { recursive: true, force: true }); }
  }, 30000);
  test.each([0, 1])('does not treat arbitrary YAML as proof that a partial directory belongs to gstack (%i)', (index) => {
    const f=fixture();
    try {
      const file=join(f.target,`gstack-fixture-${index}/agents/openai.yaml`); writeFileSync(file,'personal: yes\n');
      const result=f.run(); expect(result.status).not.toBe(0);
      expect(readFileSync(file,'utf8')).toBe('personal: yes\n');
      expect(existsSync(join(f.target,`gstack-fixture-${index}/SKILL.md`))).toBe(false);
    } finally { rmSync(f.tmp,{recursive:true,force:true}); }
  }, 30000);
});
