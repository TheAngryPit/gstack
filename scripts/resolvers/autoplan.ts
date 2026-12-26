import { readFileSync } from 'node:fs';
import type { TemplateContext } from './types';
import { generateCodexNativeReview } from './codex-native-review';
import { replaceBlock } from './native-template-utils';

export function adaptAutoplan(text: string, ctx: TemplateContext, source: string): string {
  if (!['codex', 'openclaw'].includes(ctx.host) || !source.replaceAll('\\', '/').endsWith('autoplan/SKILL.md.tmpl')) return text;

  const driver = readFileSync(new URL('../../autoplan/DRIVER.md.tmpl', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const research = driver.match(/^## Research first\n[\s\S]+?(?=^## The default run$)/m)?.[0];
  if (!research) throw new Error('Autoplan research anchor drift');
  const start = '## 4. One read by another model';
  const review = generateCodexNativeReview(ctx, 'independent plan review');
  const native = replaceBlock(text, start, '## 5. One approval step', `## 4. One independent read

Respect the existing codex_reviews switch. If disabled, record review_not_run and the reason. Otherwise:

${review}

For each finding record what changed or why you kept it under ## Review record. Bring serious disagreements to the owner. Never claim another model family reviewed the plan without evidence. If independent review is unavailable, disclose the gap. A required review stays pending until completed or waived.

Send the finished plan to the local approval gate. The tool records outside coverage only. Report native coverage separately.

\`\`\`bash
RUN="$(git rev-parse --show-toplevel 2>/dev/null || pwd)/.gstack/tmp/autoplan/$(date +%Y%m%d-%H%M%S)-$$"
~/.claude/skills/gstack/bin/gstack-autoplan next --no-outside --out "$RUN" --plan "<ACTIVE_PLAN>"
\`\`\``);
  return native
    .replace('Read "Research first" in that `DRIVER.md`', 'follow Research first below')
    .replace('## 2. Think it through once', research + '## 2. Think it through once')
    .replace('one read by another model', 'one independent read')
    .replaceAll('one top model from another family', 'one independent native reviewer')
    .replace(/^(- \*\*A person asked for more reviewers.*?): Read .*$/m, '$1: Apply the requested criteria through authorised native reviewers. Preserve explicit provider requests and report unavailable coverage without switching providers.')
    .replace(/^(- \*\*`SESSION_KIND: unattended`.*?):\*\* Read .*$/m, '$1:** Prepare the same plan and leave the approval pending. Do not start external reviewers.')
    .replace('In plan mode, ExitPlanMode', 'In plan mode, the native approval prompt')
    .replace('and build it.', 'and build only within the approved scope.');
}
