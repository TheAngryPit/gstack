import type { TemplateContext } from './types';

export const chatDecision = 'Ask one decision at a time only for unresolved choices. Prefer callable ask_user, otherwise an enabled native question tool or plain chat. Wait for an explicit answer. Never duplicate a question or treat a reply as tool permission.';

export const openClawWorker = 'Dispatch via sessions_spawn with a fresh subagent context only when authorised and available. Preserve configured routing. Send only the authorised scope, evidence, allowed operations and output contract. Exclude secrets, history and unrelated data. Track runId. When waiting, use sessions_yield if available or end the turn and resume on matching completion. Acceptance is not completion. Do not retry while a worker may still be active.';

export const reviewer = openClawWorker + ' Require read-only review without further delegation. On refusal, missing evidence, timeout or failure mark coverage incomplete. Never substitute a different provider or count self-review as independent.';

export function openClawStep(name: string): string | undefined {
  switch (name) {
    case 'CODEX_DOC_REVIEW':
      return 'Verify every changed documentation claim against the implementation. ' + reviewer;
    case 'SPEC_WORKTREE_FAILURE':
      return 'If worktree creation failed, stop. Keep the filed issue and report execution pending.';
    case 'SPEC_HOST_DISPATCH':
      return 'Only for authorised --execute, verify the clean worktree is pinned to PIN_SHA. Require sessions_spawn with a supported working-directory binding to SPAWN_PATH. If unavailable, stop and report pending. Pass the approved archived spec, allowed paths, tests and stop conditions. Preserve configured routing. Track the run to completion, verify the diff and tests, then report results separately from filing.';
    case 'SPEC_HOST_EXECUTION':
      return 'Only after the approved filing step, use an authorised sessions_spawn worker with a separate verified workspace. Otherwise report execution pending.';
    case 'CODEX_PLAN_REVIEW':
    case 'DESIGN_OUTSIDE_VOICES':
    case 'CODEX_SECOND_OPINION':
    case 'ADVERSARIAL_STEP': {
      const objective = {
        CODEX_PLAN_REVIEW: 'Challenge the plan against its assumptions, dependencies and rollback. Wait for the operator’s decision before implementation.',
        DESIGN_OUTSIDE_VOICES: 'Check the proposed design against its intended audience and accessibility requirements.',
        CODEX_SECOND_OPINION: 'Offer a second opinion. Only dispatch if requested or accepted.',
        ADVERSARIAL_STEP: 'Find a concrete counterexample to the change, including the failing input and observable effect.',
      }[name];
      return objective + '\n\n' + reviewer + '\n\nReport evidence and severity for each finding. Verify findings before acting. A fresh reviewer does not imply a different model.';
    }
    case 'GBRAIN_CONTEXT_LOAD':
      return 'If a GBrain MCP connection is explicitly bound to this task, use its advertised search and read tools within the authorised scope. Cite relevant pages. If unavailable or ambiguous, report missing context. Never switch brains or infer a binding from a local CLI.';
    case 'GBRAIN_SAVE_RESULTS':
      return 'Only with write authority for this outcome and an explicit GBrain binding, save a sanitised result through that same MCP connection and verify by reading it back. Otherwise leave it unsaved and say so.';
    default: return undefined;
  }
}

export function openClawTemplate(text: string, ctx: TemplateContext, source: string): string {
  if (ctx.skillName === 'spec') text = text.replaceAll('codex quality', 'native quality')
    .replaceAll('pre-codex', 'pre-dispatch').replaceAll('spawns a Claude Code agent', 'dispatches an OpenClaw subagent');
  if (ctx.skillName === 'spec' && source.endsWith('gate-and-file.md.tmpl')) {
    return text.replaceAll('{{OUTSIDE_LABEL}}', 'Native reviewer')
      .replace('{{OUTSIDE_PREFLIGHT:opt-in:plan-review}}', 'Verify sessions_spawn availability and review authority before sending any bytes.')
      .replace('{{OUTSIDE_INVOCATION:spec}}', reviewer)
      .replace('{{OUTSIDE_PROVENANCE:spec-quality-gate}}', 'Record actual reviewer, revision, outcome and any gaps. Never infer provider diversity.');
  }
  if (!source.replaceAll('\\', '/').endsWith('SKILL.md.tmpl')) return text;
  const body = text.indexOf('\n---\n');
  if (body < 0) return text;
  if (ctx.skillName.startsWith('plan-') || ctx.skillName === 'autoplan') {
    return text.slice(0, body + 5) + '\nKeep this review read-only apart from authorised planning artifacts. ' + chatDecision + ' The completion check verifies deliverables and never asks for approval again. Honour an active host plan mode and its native approval flow. If approval is required, present the exact plan and scope, offer approve, revise or stop, and wait for the operator. Prior approval covers unchanged scope. A suggestion, timeout or dispatch receipt is not consent. Hidden workers return pending decisions to the parent. Stop before implementation when the host or task requires it. This is a workflow instruction, not a sandbox.\n' + text.slice(body + 5);
  }
  const replace = (value: string) => {
    const description = ctx.skillName === 'setup-gbrain' ? 'Verify an existing OpenClaw GBrain MCP connection and its read scope.'
      : 'Use ' + ctx.skillName + ' to check the scope of command and file protections on OpenClaw. Advisory unless the guard is active.';
    return '---\nname: ' + ctx.skillName + '\ndescription: ' + description + '\n---\n\n' + value + '\n';
  };
  if (ctx.skillName === 'setup-gbrain') return replace(
    'Check the existing OpenClaw MCP binding for the requested brain. Confirm the intended identity, source and permissions with a scoped search and read of a known page. Report any mismatch or unavailable tool. If unbound, ask which existing connection to use. Do not register another client, create a database, change accounts or enable sync as part of this check.');
  if (['freeze', 'unfreeze', 'guard', 'careful'].includes(ctx.skillName)) return replace(
    'OpenClaw defaults to advisory checks. Confirm the active gstack-guard plugin, agent scope and state root before claiming enforcement. The plugin screens exec and checks edit/write paths. During a freeze it blocks apply_patch. Use scoped edit/write instead. Shell writes and other tools are outside the file boundary. ' +
    (ctx.skillName === 'careful' ? 'Check for destructive operations before execution. A blocked command must remain blocked.' :
    'Use the trusted installation’s freeze/bin/freeze-state.sh with the same GSTACK_STATE_ROOT as the plugin. The boundary affects every session sharing this root. Confirm ownership and scope before changing it. ' +
    (ctx.skillName === 'unfreeze' ? 'Release only the current owner’s lease with release OWNER. Verify the result.' : 'Confirm the directory with the operator. Run acquire with its quoted absolute path, retain the returned owner for release and verify the boundary. Never overwrite an existing lease.')));
  return text;
}
