import { toShellPath, type TemplateContext } from './types';
import { generateCodexNativeReview } from './codex-native-review';
import { runtimeRootPrelude } from './runtime-root';

export function nativeDisabledReviewGate(ctx: TemplateContext, skill: string, phase: string): string {
  const bin = toShellPath(ctx.paths.binDir);
  return `**Check the native-review switch immediately before dispatch.** Run this block and follow its result:

\`\`\`bash
${runtimeRootPrelude(ctx)}
_NATIVE_REVIEW_MODE=$("${bin}/gstack-config" get codex_reviews 2>/dev/null) || {
  echo 'Cannot read codex_reviews; native reviewer was not dispatched.' >&2
  exit 1
}
case "$_NATIVE_REVIEW_MODE" in
  disabled)
    "${bin}/gstack-review-log" '{"skill":"${skill}","timestamp":"'"$(date -u +%Y-%m-%dT%H:%M:%SZ)"'","status":"skipped","source":"none","host":"codex","outside_provider":"native-context","outside_status":"disabled","phase":"${phase}","commit":"'"$(git rev-parse --short HEAD 2>/dev/null || true)"'"}' || {
      echo 'Cannot persist disabled native-review coverage; do not claim it was recorded.' >&2
      exit 1
    }
    echo 'CODEX_REVIEW_MODE: disabled'
    ;;
  enabled)
    echo 'CODEX_REVIEW_MODE: enabled'
    ;;
  *)
    echo 'Cannot determine codex_reviews state; native reviewer was not dispatched.' >&2
    exit 1
    ;;
esac
\`\`\`

Only dispatch the native reviewer when the block reports \`CODEX_REVIEW_MODE: enabled\`. If disabled, stop this review branch after the skipped record; do not launch any native reviewer or substitute another provider.`;
}

/** Native dispatch changes the transport, not the source workflow's acceptance criteria. */
export function nativeSecondOpinion(ctx: TemplateContext): string {
  return `## Phase 3.5: Independent Second Opinion (optional)

${generateCodexNativeReview(ctx, 'optional second opinion')}
If declined or unavailable, remember that the second opinion did NOT run in the design
doc, founder signals, and Phase 4. Continue to alternatives without fabricated findings.

Prepare the mode (Startup or Builder), problem statement, key answers (1-2 sentences
per Q&A, with only minimum relevant, approved quotes), landscape findings if researched,
agreed premises, and codebase context (project, languages, recent activity). Do not pass
the conversation or private material; label omissions that constrain the review.

**Startup mode instructions:** What is the STRONGEST version of what this person is
trying to build? Steelman it in 2-3 sentences. What is the ONE thing from their answers
that reveals the most about what they should actually build? Quote it and explain why.
Name ONE agreed premise you think is wrong, and what evidence would prove you right.
If you had 48 hours and one engineer to build a prototype, what would you build?
Be specific: tech stack, features, what you'd skip. Be direct. Be terse. No preamble.

**Builder mode instructions:** What is the COOLEST version they haven't considered?
What ONE answer reveals what excites them most? Quote it. What existing open source
project or tool gets them 50% of the way there, and what is the remaining 50% to build?
If you had a weekend, what would you build first? Be specific. Be direct. No preamble.
Do not invent current project capabilities; mark unverified landscape claims.

Present the full returned output verbatim under SECOND OPINION (native Codex context).
Then give 3-5 synthesis bullets: where you agree, where you disagree and why, and
whether the challenged premise changes your recommendation. This is independent
context, not cross-model evidence. If a premise is challenged, ask one plain-text
question for the operator's explicit decision: revise the premise, or keep it and
proceed. Never incorporate it automatically. Preserve their reasoning; defending a
premise with reasons is a founder signal, merely dismissing it is not.
`;
}

export function nativePlanReview(ctx: TemplateContext, findingsPolicy: string): string {
  const devexContext = ctx.skillName === 'plan-devex-review' ? `

**DX working-list context:** Build this from the full working list before preparing
or truncating the plan packet. Preserve the approved context outside any size-limited
plan excerpt:

REVIEW CONTEXT (from the full working list, outside the truncated plan body):
<requested DX mode and explicit boundaries>
<each approved decision: selected option, answer reference and exact scope,
including any explicitly approved exception to those boundaries>
<persona, approved clock and target, benchmark boundaries and evidence limitations>

Keep this context with the approved plan in the bounded packet. Missing implementation
remains a verification gap. Reopen an accepted contract only for concrete new evidence
or a changed assumption; a preferred new remedy is still a decision.` : '';
  return `## Native Codex independent plan challenge (default-on)

Run after all review sections, without an extra opt-in. Respect the operator's existing
\`gstack-config set codex_reviews disabled\` off-switch: if disabled, record a skip.
Otherwise explain that this is a standard step and that the switch remains available.

${nativeDisabledReviewGate(ctx, 'codex-plan-review', 'plan-review')}

${devexContext}

${generateCodexNativeReview(ctx, 'independent plan challenge')}
This same-harness native challenge never establishes outside-provider coverage.
It is a separate native context, not cross-model evidence; it establishes no
cross-model consensus. If unavailable, record review_not_run and continue to the
required outputs, unless this particular review was explicitly required.

Read the exact plan being reviewed and any earlier CEO scope decisions/vision.
Supply the approved plan and relevant decisions in the bounded packet; include
the CEO scope summary when reviewing the CEO plan. If a size
limit requires excerpts (the legacy limit is 30KB), declare "Plan truncated for size",
the omitted sections and resulting coverage gap; do not claim full-plan review.

**Review criteria:** Challenge logical gaps and unstated assumptions, overcomplexity
and simpler alternatives, feasibility and hidden complexity, missing dependencies
and sequencing, and strategic alignment: are we building the right thing?
Return concrete findings tied to plan passages, not a generic endorsement.

Show the full review output verbatim. Present tension points neutrally: both sides,
the evidence each uses and any missing context. The user decides. For substantive
findings, follow the decision procedure for this plan type below; do not auto-apply
the second opinion. Record accepted changes, rejected findings with reasoning, and
unresolved decisions in the plan/report.
${findingsPolicy}

Log \`codex-plan-review\` with actual native provenance, status, findings and
disposition. Disabled, unavailable or failed is skipped or review_not_run, never a
completed clean review.
`;
}

/** Adapt the shared plan policy to Codex's same-harness review and choice schema. */
export function adaptCodexPlanDecisionPolicy(ctx: TemplateContext, sharedPolicy: string): string {
  let policy = sharedPolicy;

  if (ctx.skillName === 'plan-ceo-review') {
    const comparisonStart = policy.indexOf('\n**Cross-model tension:**');
    if (comparisonStart !== -1) policy = policy.slice(0, comparisonStart);
    policy = policy
      .replace(
        'Enter after either an external reviewer or the bounded native fallback completed\nwith a valid report. Apply Outside Voice Integration Rule to every finding from that\nreport. Native fallback findings count as findings from the current harness, but never\nas outside coverage. Disabled or unavailable reviews skip this block.',
        'Enter after the native reviewer completed with a valid report. Apply the finding\nintegration rules below to every native finding. Disabled or unavailable reviews skip\nthis block.',
      )
      .replace('**Outside evidence:**', '**Evidence:**')
      .replace('For an outside finding, substitute', 'For a native finding, substitute');
  } else if (ctx.skillName === 'plan-eng-review' || ctx.skillName === 'plan-devex-review') {
    policy = policy
      .replace('**Cross-model tension:**', '**Native reviewer findings:**')
      .replaceAll('outside finding', 'native reviewer finding')
      .replaceAll('outside findings', 'native reviewer findings');
  } else {
    policy = policy.replace('**Cross-model tension:**', '**Native finding decisions:**');
  }

  policy = policy
    .replaceAll('four-option menus instead of the ordinary 2-3 options', 'four intended outcomes through native 2-3 option stages')
    .replaceAll('Use AskUserQuestion, recommend + WHY', 'Use the advertised native input schema, recommend + WHY')
    .replaceAll('Use AskUserQuestion.', 'Use the advertised native input schema.');

  const policyChoices = /A\) Apply this change; B\) Keep this (?:row|commitment)'s\s+current value; C\) Investigate before choosing; D\) Defer this proposed change only\.?/g;
  policy = policy.replace(policyChoices,
    'the four intended outcomes: Apply this change, Keep the current value, Investigate before choosing, or Defer this proposed change only.');
  policy = policy
    .replaceAll('A) Include; B) Defer; C) Cut; D) Hold', 'the four candidate dispositions: Include, Defer, Cut, and Hold')
    .replaceAll('D leaves this proposal row unresolved.', 'Deferring leaves this proposal row unresolved.');

  const nativeChoiceTransport = `**Native choice transport:** Before asking, present the full decision brief with its evidence, current commitment or candidate, proposed change, recommendation, and every permitted outcome. Save the staged options under the same decision row and record each actual answer before moving on. A routing answer is not a disposition or approval; do not edit until the final outcome is answered. Use the advertised native input schema with at most three mutually exclusive options. If it is unavailable, ask plainly and wait for the actual answer.

For policy or implementation choices, preserve all four outcomes (Apply, Keep, Investigate, and Defer this proposed change only) in the brief. Ask first: A) Apply this change; B) Keep the current value; C) More actions. If C, ask a second question: A) Investigate before choosing; B) Defer this proposed change only.

For candidate scope, preserve Include, Defer, Cut, and Hold in the brief. Ask first: A) Include; B) More dispositions; C) Hold. If B, ask a second question: A) Defer; B) Cut; C) Hold. Name one candidate per row. Hold stops for discussion without changing the prior disposition; the routing choice only opens the next question. A deferred policy change remains unresolved and does not change candidate scope or scheduling.

`;
  const firstDecision = policy.indexOf('\n- **Policy or implementation:**');
  if (firstDecision !== -1) {
    return `${policy.slice(0, firstDecision)}\n\n${nativeChoiceTransport}${policy.slice(firstDecision)}`;
  }
  return `${nativeChoiceTransport}${policy}`;
}

export function nativeDocReview(ctx: TemplateContext): string {
  return `## Native Codex Documentation Review (default-on)

After documentation edits, compare the docs with what actually shipped. Respect the
existing \`codex_reviews disabled\` off-switch and report the skip honestly. In a
spawned document-release session, skip this pass: the dispatching parent owns review
and any required operator decisions. Note this in the Step 9 health summary.

${nativeDisabledReviewGate(ctx, 'codex-doc-review', 'documentation')}

${generateCodexNativeReview(ctx, 'documentation review')}
This is default-on, not an additional opt-in. If no reviewer is available, report
review_not_run in Step 9, unless the operator explicitly required successful review.

**Determine the release diff range:** Recompute the SAME merge-base range used by
document-release preflight, not HEAD~1 or an invented range:

\`\`\`bash
DOC_DIFF_BASE=$(git merge-base origin/<base> HEAD 2>/dev/null || git merge-base <base> HEAD)
\`\`\`

Replace <base> with the already verified base branch. If neither succeeds, stop this
review and report the missing comparison baseline. Compare the working-tree docs with
the shipped diff. Include touched docs and any other documentation affected by the
claims (not a fixed allowlist). Parent prepares only the relevant approved material.

**Review criteria:** documentation mismatches; new public commands, flags, config keys
or endpoints left undocumented; stale examples, paths, counts and versions; CHANGELOG
claims that oversell or undersell the actual implementation. Cite evidence from both
the docs and the source diff, and flag missing evidence instead of guessing.

Show the full findings verbatim. Ask once for the actual operator decision:
Apply all, Skip, or Decide per-finding. This is a required apply gate, not permission
for automatic edits. Apply only the approved findings; preserve the existing CHANGELOG
and VERSION rules. Log \`codex-doc-review\` with actual native provenance, counts,
dispositions and gaps; unavailable is not clean. Continue to Step 9, with any commit,
push or publication still requiring its existing workflow authority.
`;
}
