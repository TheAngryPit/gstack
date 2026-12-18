import { copyFileSync } from 'node:fs';
import { join } from 'node:path';

export async function bundleRuntime(root, skill) {
  const built = await Bun.build({
    entrypoints: [join(import.meta.dir, 'verify.mjs')],
    target: 'node', minify: { syntax: true, whitespace: true }
  });
  if (!built.success || built.outputs.length !== 1) throw Error(built.logs.join('\n'));
  await Bun.write(join(skill, 'verify.mjs'), built.outputs[0]);
  copyFileSync(join(root, 'node_modules/@babel/parser/LICENSE'), join(skill, 'BABEL-LICENSE.txt'));
}

export function nativeGuide(text) {
  return text
    .replace(/\x60SESSION_KIND: spawned\x60 echo enables spawned behavior[^\n]*\n[^\n]*/g, 'Only host metadata can establish a spawned session.')
    .replace(/\.\/setup --host openclaw --add-include plan-design-review/g, 'see plan-design-review in the installed catalog')
    .replace(/\.openclaw\/skills\/gstack-(autoplan|plan-ceo-review)\//g, 'workflows/gstack-$1/')
    .replace(/^## Preamble \((?:run first|after scope gate)\)[\s\S]*?end-of-output\./gm,
      '## OpenClaw session\n\nUse the current session and its authorized tools. Skip shell initialization, onboarding, analytics and update checks.')
    .replace(/^.*\$\{GSTACK_ROOT:-\/-\}.*git rev-parse --show-toplevel.*\n/gm, '')
    .replace(/^.*\.openclaw\/skills\/gstack(?:\/|\s|$).*$/gm, line => {
      if (/\[ -[xzfn] |^D=|^Use this checkout|^\x60\$B\x60/.test(line)) return '';
      return line.replace(/(?:~|\$HOME|\$_ROOT)?\/?\.openclaw\/skills\/gstack\b/g, 'upstream');
    })
    .replaceAll('~/.claude/skills/gstack/', 'upstream/')
    .replaceAll('$GSTACK_ROOT/', 'upstream/')
    .replaceAll('GSTACK_ROOT', 'upstream')
    .replaceAll('reinstall with ./setup or /gstack-upgrade', 'report the unavailable check')
    .replace(/^(```(?:bash|sh|shell)?\n)([\s\S]*?)^```/gm, (all, start, body) =>
      /upstream\/|\bgstack-[\w-]+/.test(body) ? '```text\nUpstream example only. Use the OpenClaw equivalent.\n' + body + '```' : all);
}
