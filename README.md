# gstack

**gstack: ship agent-written code you can trust.** Review that catches blocking bugs, a guard that catches destructive commands, and a PR that carries its own evidence. gstack tests itself in public against the same model running without it, and deletes the skills that lose.

Inside Claude Code, Codex CLI (`$` mentions), and other coding agents, gstack gives you slash-command roles: `/office-hours` pushes back on your idea, `/review` catches production bugs in your diff, `/qa` tests in a real browser, and `/gstack-ship` runs the review panel, tests, and opens the PR.

Start on any local diff with `/review`, or run `/gstack-ship` when ready to open a PR. Free and MIT-licensed, built by [Garry Tan](https://x.com/garrytan), President & CEO of [Y Combinator](https://www.ycombinator.com/), for daily use.

**Read next:** [Every eval, wins and losses](https://github.com/garrytan/gstack-evals) · [How one person's agent crews merged 197 PRs in 14 days, and what that number hides](capy/README.md) · [Why gstack](docs/why-gstack.md)

## Measured

- **`/gstack-ship` review panel caught 78.9% of planted bugs vs 42.2% for one plain read on Claude Opus 5.5 (Nov 23, 2026).** Across 30 real gstack PRs with planted bugs (3 trials each, 90 per arm), the `/gstack-ship` first-pass review panel caught 71 of 90 (78.9%) on Claude Opus 5.5 against 38 of 90 (42.2%) for one plain review prompt (+36.7 percentage points, 95.2% range +24.6 to +48.7), at $1.60 vs $0.66 per run (~2.4x cost). On GPT-6.2 Sol, the panel caught 58 of 90 (64.4%) against 46 of 90 (51.1%) for one plain read (+13.3 points, 95.2% range −2.0 to +28.7, crossing zero) at $1.19 vs $0.50 per run (~2.4x cost). Adding the second-model reviewer alone to two plain reads added +14.4 percentage points on Claude Opus 5.5 (+5.9 to +23.0) and +10.0 on GPT-6.2 Sol (+1.8 to +18.2). Caveats: the preregistered primary test (Nov 22, 2026) compared the panel against two plain reads plus the second-model reviewer (74.4% at $1.61/run on Opus 5.5; 62.2% at $1.41/run on Sol) — neither model met the no-worse bar and the panel was not shown to beat that substitute either, though swapping saves no money. Planted-bug catch rates come from the preregistered deterministic rule; extra non-planted findings went unscored because their model judge missed its calibration bar. The planted bugs come from gstack PRs, and a frozen GitHub-fetch rule zeroed 36 of 180 Sol plain-read runs. ([results](docs/evals/ship-panel-plain-reads-results.md) · [preregistration](docs/evals/ship-panel-plain-reads-prereg.md))
- **The guard caught 98.1% of destructive commands (Nov 21, 2026).** Replaying 254,322 Bash commands agents ran, the guard in v1.102.1.0 caught 930 of 948 destructive ones (95% range 97.0% to 98.8%) and asked on or blocked 981 of 253,084 harmless ones (0.39%). Caveats: an exploratory replay, 98% of the destructive calls came from Terminal-Bench 2 container sysadmin work, and in headless runs its confirmation prompts become warnings; only its hard blocks still stop the agent. ([replay](https://github.com/garrytan/gstack-evals/blob/main/wiki/board/2026-11-21-geva-560-destructive-guard-before-after/README.md) · [count verification](https://github.com/garrytan/gstack-evals/blob/main/wiki/board/2026-11-22-geva-560-destructive-guard-counts-correction/README.md))
- **`/review` flagged more blocking bugs: +22.6 points (Nov 4, 2026; follow-up pilot Nov 27, 2026).** Given 42 known blocking bugs, each reviewed twice, the full procedure flagged 22 of 84 chances as blocking (26.2%), against 3 of 84 (3.6%) for plain Claude Opus 5.5 (95% range +11.0 to +33.7). Caveats: 41 of the 42 test bugs came from past gstack code reviews and closely related tools (home-field bias), 42 of 66 gstack sessions ran the specialist reviewers only after the contract hook blocked a premature stop, a session cost 8.9x as much, the judge was checked against another model rather than people, and in a Nov 27, 2026 follow-up pilot the procedure ran unreliably (Opus 5.5 completed the full sequence in 0 of 20 reviews and skipped the second-model reviewer; the Dec 1–2 fixes have not been re-measured yet). ([Nov 4 results](https://github.com/garrytan/gstack-evals/blob/main/wiki/board/2026-11-04-geva-281-r2-after-pin-results-home-field.md) · [scorecard](https://github.com/garrytan/gstack-evals#scorecard) · [Nov 27 pilot](https://github.com/garrytan/gstack-evals/blob/main/wiki/board/2026-11-27-geva-590-review-models-results/README.md))

*All results above were measured in November 2026, before the Dec 2, 2026 Core-10 and lean-preamble default (v1.106.4.0) and the Dec 1–2 `/review` reliability fixes; those defaults have not been re-measured yet.*

**We delete what loses.** `/investigate` was removed after a controlled eval found no measurable gain, and `/cso` was removed after a plain "audit this repo for security problems" request named more real security advisories in three tries. See the [cut list](docs/cut-skills.md) for the numbers and alternatives, or browse every eval plan and result in [gstack-evals](https://github.com/garrytan/gstack-evals).

## How it works

![64-second rendered storyboard built from real /qa, /review, and /gstack-ship run artifacts on a demo billing app.](docs/images/hero-loop.gif)

*64-second rendered storyboard built from real-run artifacts: `/qa` reproduces and fixes a browser bug, `/review` flags a payout race with a second model, and `/gstack-ship` opens a PR with its check record ([storyboard and source](docs/hero/README.md)).*

![The gstack loop: /office-hours writes a design doc, /autoplan reviews the plan, your agent builds, /review flags blocking bugs, /qa reproduces and fixes bugs, and /gstack-ship opens a PR that shows what was checked. In Claude Code, a guard checks shell commands along the way.](docs/images/gstack-loop.svg)

### Step 1: Install on your machine

Open Claude Code and paste this. Claude does the rest.

> Install gstack: run **`git clone --single-branch --depth 1 https://github.com/TheAngryPit/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup`** then add a "gstack" section to CLAUDE.md that says to use the /browse skill from gstack for all web browsing and never use mcp\_\_claude-in-chrome\_\_\* tools. Claude Code lists the installed skills itself, so the section needs no skill list. Then ask the user if they also want to add gstack to the current project so teammates get it.

**Which updates you get:** a new install follows the `stable` channel, the tagged release (Monday and Thursday at most once every 72 hours, an important fix within about a day, never more than a week stale, plus verified security and regression fixes), instead of every merge to main. `./setup` records this the first time it runs on a machine and prints it. The clone itself starts at main's latest commit, and the updater never moves a checkout backwards, so it moves onto releases at the next cut that passes it (within a few days). A gstack contributor's checkout (marked by `bin/dev-setup`, on a branch other than origin's default `main`, or carrying local commits) and a Capy crew machine (its installer records `main`) follow `main` instead, and an install set up before stable became the default keeps following `main`. To switch, run `~/.claude/skills/gstack/bin/gstack-config set update_channel main` (every merge) or `~/.claude/skills/gstack/bin/gstack-config set update_channel stable` (releases only). Details: [docs/releases.md](docs/releases.md#channels).

### Step 2: Team mode — auto-update for shared repos (recommended)

From inside your repo, paste this. Switches you to team mode, bootstraps the repo so teammates get gstack automatically, and commits the change:

```bash
(cd ~/.claude/skills/gstack && ./setup --team) && ~/.claude/skills/gstack/bin/gstack-team-init required && git add .claude/ CLAUDE.md && git commit -m "require gstack for AI-assisted work"
```

No vendored files in your repo. The existing session-start check is throttled to once/hour and silent. It checks an exact commit from `TheAngryPit/gstack` against the required main-push Actions runs and jobs for that SHA. Transactional automatic activation applies only when every registered install is Codex and `auto_upgrade=true`; mixed or non-Codex registries defer and leave installed versions unchanged. With automatic activation disabled, `/gstack-upgrade` requires approval before applying a candidate. Other hosts remain on their normal manual setup workflow.

Swap `required` for `optional` if you'd rather nudge teammates than block them.

### OpenClaw

OpenClaw spawns Claude Code sessions via ACP, so every gstack skill just works
when Claude Code has gstack installed. Paste this to your OpenClaw agent:

> Install gstack: run `git clone --single-branch --depth 1 https://github.com/TheAngryPit/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup` to install gstack for Claude Code. Then add a "Coding Tasks" section to AGENTS.md that says: when spawning Claude Code sessions for coding work, tell the session to use gstack skills. Include these examples — security audit: "Review this repository for security problems", code review: "Load gstack. Run /review", QA test a URL: "Load gstack. Run /qa https://...", build a feature end-to-end: "Load gstack. Run /autoplan, implement the plan, then run /ship", plan before building: "Load gstack. Run /office-hours then /autoplan. Save the plan, don't implement."

**After setup, just talk to your OpenClaw agent naturally:**

| You say | What happens |
|---------|-------------|
| "Fix the typo in README" | Simple — Claude Code session, no gstack needed |
| "Run a security audit on this repo" | Reviews the repository for security problems within the authorized scope |
| "Build me a notifications feature" | Spawns Claude Code with /autoplan → implement → /ship |
| "Help me plan the v2 API redesign" | Spawns Claude Code with /office-hours → /autoplan, saves plan |

See [docs/OPENCLAW.md](docs/OPENCLAW.md) for advanced dispatch routing and
the gstack-lite/gstack-full prompt templates.

### Native OpenClaw Skills (via ClawHub)

Four methodology skills that work directly in your OpenClaw agent, no Claude Code
session needed. Install from ClawHub:

```
clawhub install gstack-openclaw-office-hours gstack-openclaw-ceo-review gstack-openclaw-investigate gstack-openclaw-retro
```

| Skill | What it does |
|-------|-------------|
| `gstack-openclaw-office-hours` | Product interrogation with 6 forcing questions |
| `gstack-openclaw-ceo-review` | Strategic challenge with 4 scope modes |
| `gstack-openclaw-investigate` | Root cause debugging methodology |
| `gstack-openclaw-retro` | Weekly engineering retrospective |

These are conversational skills. Your OpenClaw agent runs them directly via chat.

### Other AI Agents

gstack runs on more agents than Claude. Bare `./setup` installs for Claude
Code only (run inside OpenClaw, Hermes or a Dot, it also registers gstack's
skills with that harness: [docs/hosts.md](docs/hosts.md#agent-harnesses)).
Pick another agent with `--host <name>`, or install for every agent setup
detects on this machine with `--host auto`:

```bash
git clone --single-branch --depth 1 https://github.com/TheAngryPit/gstack.git ~/gstack
cd ~/gstack && ./setup --host auto      # or: ./setup --host codex
./setup --status                         # one row per install: host, tier, scope, version, path
```

An explicit `--host X` installs for X only and never changes another agent's
install. `/gstack-upgrade` refreshes every install it registered, one row per
host, and says which ones failed.

Tiers: **full** is certified by a real workflow run (see
[Certify your host](docs/ADDING_A_HOST.md#certify-your-host)); **experimental**
installs and passes the conformance tests but has no certification run yet;
**instruction-only** installs nothing: setup prints what to copy.

| Agent | Tier | Install | First invocation | Safety skills | Outside review needs | Repair |
|-------|------|---------|------------------|---------------|----------------------|--------|
| Claude Code | full | `--host claude` (default) | `/office-hours` | enforced (hooks block) | Codex CLI, signed in | `./setup --host claude` |
| OpenAI Codex CLI | experimental | `--host codex` → `${CODEX_HOME:-~/.codex}/skills/gstack-*/` | `$office-hours` | destructive commands blocked once you trust gstack's hooks ([Codex hooks](docs/skill-routing-and-contracts.md#codex)); the rest advisory | Claude Code CLI, signed in | `./setup --host codex` |
| OpenCode | experimental | `--host opencode` → `~/.config/opencode/skills/gstack-*/` + `/gstack-*` commands | `/gstack-office-hours` | advisory, not blocked | Codex CLI, signed in | `./setup --host opencode` |
| Cursor | experimental | `--host cursor` → `~/.cursor/skills/gstack-*/` | ask for `gstack-office-hours` | advisory, not blocked | Codex CLI, signed in | `./setup --host cursor` |
| Factory Droid | experimental | `--host factory` → `~/.factory/skills/gstack-*/` | ask for `gstack-office-hours` | advisory, not blocked | Codex CLI, signed in | `./setup --host factory` |
| Kiro | experimental | `--host kiro` → `~/.kiro/skills/gstack-*/` | ask for `gstack-office-hours` | advisory, not blocked | Codex CLI, signed in | `./setup --host kiro` |
| GitHub Copilot CLI | experimental | `--host copilot` → `~/.copilot/skills/gstack-*/` | `/gstack-office-hours` | advisory, not blocked | Codex CLI, signed in | `./setup --host copilot` |
| Antigravity CLI | experimental | `--host agy` (or `--host antigravity`) → `~/.gemini/antigravity-cli/skills/gstack-*/` | `/gstack-office-hours` | advisory, not blocked | Codex CLI, signed in | `./setup --host agy` |
| Gemini CLI | experimental | `--host gemini` (or `--host gemini-cli`) → `~/.gemini/skills/gstack-*/` | ask for `gstack-office-hours` | advisory, not blocked | Codex CLI, signed in | `./setup --host gemini` |
| Slate | instruction-only | `--host slate` (points at the Claude install; Slate reads `.claude/skills`) | `/office-hours` via the Claude install | advisory, not blocked | — | `./setup --host claude` |
| OpenClaw | experimental | `--host openclaw` (five task skills and one `gstack` router skill in OpenClaw's skills folder; automatic when setup runs inside OpenClaw; ACP route in [docs/OPENCLAW.md](docs/OPENCLAW.md)) | ask for the task; the agent opens the matching task skill or the `gstack` router | advisory, not blocked | — | `./setup --host openclaw` |
| Hermes | experimental | `--host hermes` (every skill in `$HERMES_HOME/skills/gstack`; automatic when setup runs inside Hermes) | ask for the task, or `/gstack-review` | advisory, not blocked | — | `./setup --host hermes` |
| GBrain (mod) | instruction-only | `--host gbrain` (brain-aware variants ship from the GBrain repo) | — | advisory, not blocked | — | — |

Per-host notes (agent harnesses, Copilot, Antigravity, Gemini CLI, OpenClaw native skills, the Codex behavioral profile and model tiers, outside-review providers, the design binary's models) are in [docs/hosts.md](docs/hosts.md). Any rules-reading agent (Zed, Amp, Jules) can use the 2KB [agents digest](agents-digest/gstack-AGENTS.md) with no install. Adding a host: [docs/ADDING_A_HOST.md](docs/ADDING_A_HOST.md).

## See it work

```
You:    I want to build a daily briefing app for my calendar.
You:    /office-hours
Claude: I'm going to push back on the framing. What you described is a
        personal chief of staff, not a briefing app.
        [challenges your premises, writes a design doc the next skills read]
You:    /autoplan
        [CEO, design and eng reviews of the plan; asks you only taste calls]
You:    Approve plan. Build it.
You:    /review
        [AUTO-FIXED] 2 issues. [ASK] Race condition → you approve the fix.
You:    /qa https://staging.myapp.com
        [opens a real browser, reproduces a bug, fixes it, adds a test]
You:    /gstack-ship
        Tests: 42 → 51 (+9 new). PR opened with the tests and review results.
```

## Install

**In [Capy](https://capy.ai):** open a new thread and say:

```text
Install gstack from https://github.com/garrytan/gstack
```

**In [Claude Code](https://docs.anthropic.com/en/docs/claude-code) or Codex CLI:** open your agent and say:

```text
Install gstack from https://github.com/garrytan/gstack
```

Needs [Git](https://git-scm.com/) and [Bun](https://bun.sh/), plus [Node.js](https://nodejs.org/) on Windows (optional [Aside](https://aside.com) browser on macOS). [Install details](docs/install.md) · [Other agents](docs/hosts.md) · [Capy factory](capy/README.md) · [Uninstall](docs/uninstall.md).

<details>
<summary>Manual install, options, and what setup changes</summary>

**For AI agents running `Install gstack from https://github.com/garrytan/gstack`:**
- **Capy:** run `git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git /tmp/gstack-bootstrap && bash /tmp/gstack-bootstrap/capy/bootstrap.sh` (non-interactive; auto-detects Drive, installs `capy/skill/gstack/` without overwriting `preferences.yaml`, writes a safe ask-before-merge `AGENTS.md` loader, and verifies `gstack: ok`).
- **Claude Code:** run `git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup` (pass `--yes` in non-interactive shells if Bun is missing or below 1.3.3).
- **OpenAI Codex CLI:** run `git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/gstack && cd ~/gstack && ./setup --host codex` (or `~/.claude/skills/gstack/setup --host codex` if already installed for Claude Code), then invoke skills with `$` mentions such as `$review`, `$gstack-ship`, and `$office-hours`.

**Requirements:** [Git](https://git-scm.com/) and [Bun](https://bun.sh/) v1.4.2+ (plus [Node.js](https://nodejs.org/) on Windows). Setup refuses Bun older than 1.3.3 and auto-installs a pinned, checksum-verified build if missing or below 1.3.3 when you pass `--yes`, set `GSTACK_INSTALL_BUN=1`, or confirm its interactive prompt.

### Power tools

| Skill | What it does |
|-------|-------------|
| `/codex` | **Second Opinion** — independent code review from OpenAI Codex CLI. Review, challenge, and consult modes. Available on every harness except Codex. |
| `/claude-code` | **Second Opinion** — independent code review from Claude Code. Review, challenge, and consult modes, with session continuity for consultation. Available on every harness except Claude Code. |
| `/careful` | **Safety Guardrails** — warns before destructive commands (rm -rf, DROP TABLE, force-push). The check runs in every Claude Code session by default; `gstack-config set destructive_guard off` turns it off. Override any MEDIUM warning; root/home recursive deletes and default-branch force-pushes are hard-denied. |
| `/freeze` | **Edit Lock** — restrict file edits to one directory. Prevents accidental changes outside scope while debugging. |
| `/guard` | **Full Safety** — `/careful` + `/freeze` in one command. Maximum safety for prod work. |
| `/unfreeze` | **Unlock** — remove the `/freeze` boundary. |
| `/open-gstack-browser` | **GStack Browser** — launch gstack's own browser headed, with sidebar, anti-bot stealth, auto model routing (Sonnet for actions, Opus for analysis), one-click cookie import, and Claude Code integration. Clean up pages, take smart screenshots, edit CSS, and pass info back to your terminal. The visible face of the fallback engine; with Aside open you watch the agent's tabs there instead. |
| `/setup-deploy` | **Deploy Configurator** — one-time setup for `/land-and-deploy`. Detects your platform, production URL, and deploy commands. |
| `/setup-gbrain` | **GBrain Onboarding** — from zero to running gbrain in under 5 minutes. PGLite local, Supabase existing URL, or auto-provision a new Supabase project via Management API. MCP registration for Claude Code + per-repo trust triad (read-write/read-only/deny). [Full guide](USING_GBRAIN_WITH_GSTACK.md). |
| `/sync-gbrain` | **Keep Brain Current** — re-index this repo's code into gbrain via `gbrain sources add` + `gbrain sync --strategy code`, refresh the `## GBrain Search Guidance` block in CLAUDE.md, and auto-remove guidance when the capability check fails. `--incremental` (default), `--full`, `--dry-run`. Idempotent; safe to re-run. |
| `/gstack-upgrade` | **Self-Updater** — checks the trusted fork's exact main commit and required Actions evidence, then refreshes the registered install after approval or when automatic upgrades are enabled. Preserves the registered Codex destination and generation model; unknown or failing CI defers the update. |
| `/captain` | **Crew Controller** (Capy only: [gstack on Capy](#gstack-on-capy)) — run many coding agents from one controller: lanes send a READY block and never merge, the controller merges through trains (stamp on call, verify, merge with the expected head), keeps the digest, relays approvals in a fixed shape and runs a daily flaky-fix pass. Also answers to `/crew`. [Team guide](crew/docs/captain.md). |
| `/ios-qa` | **iOS Live-Device QA (v1.43.0.0+)** — drive a real iPhone or iPad over USB CoreDevice via an embedded `StateServer` in the app. Read Swift source, codegen typed `@Observable` accessors, run the agent loop. Optional `--tailnet` flag exposes the device to OpenClaw or any HTTP-capable agent on your Tailscale tailnet so remote agents can run iOS QA without ever touching the hardware. Capability-tier allowlist (observe/interact/mutate/restore), per-device session lock, audit log. |
| `/ios-fix`, `/ios-design-review`, `/ios-clean`, `/ios-sync` | iOS bug-fix loop, designer's-eye HIG audit, debug-bridge cleanup, and accessor resync. See `docs/skills.md`. End-to-end walkthrough: [docs/howto-ios-testing-with-gstack.md](docs/howto-ios-testing-with-gstack.md). |

Beyond the slash commands, gstack ships standalone CLIs (`gstack-egress`, `gstack-context-bill`, `gstack-model-benchmark`, `gstack-pr-wait`, the review and evidence ledgers, the iOS QA daemon): [docs/standalone-binaries.md](docs/standalone-binaries.md). The fallback browser's per-site [domain skills](docs/domain-skills.md) and raw CDP escape hatch, and the [voice-input aliases](docs/voice-input.md) many skills carry, have their own pages.

**[Deep dives with examples and philosophy for every skill →](docs/skills.md)**

## GBrain — persistent knowledge for your coding agent

[GBrain](https://github.com/garrytan/gbrain) is a persistent knowledge base for AI agents — think of it as the memory your agent actually keeps between sessions. GStack gives you a one-command path from zero to "it's running, my agent can call it."

```bash
git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup
```

Or add the [Claude Code plugin](docs/claude-plugin.md) with `/plugin marketplace add garrytan/gstack` and `/plugin install gstack@gstack` (or `/plugin install gstack --marketplace garrytan/gstack` on Claude Code 2.1.275+), then run `/gstack:gstack-setup` inside Claude Code to clone gstack and build its compiled tools.

**OpenAI Codex CLI (full support):**

```bash
git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/gstack && cd ~/gstack && ./setup --host codex
```

Already installed for Claude Code? Run `~/.claude/skills/gstack/setup --host codex` instead. Other agents live in [docs/hosts.md](docs/hosts.md).

**Capy (Software Factory — one-shot bootstrapper):**

```bash
git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git /tmp/gstack-bootstrap && bash /tmp/gstack-bootstrap/capy/bootstrap.sh
```

Auto-detects your Capy Drive (`~/.capy/drive/user-*/`; pass `--scope org` for an org Drive or `--drive <path>` explicitly), installs `capy/skill/gstack/` into `<drive>/skills/gstack/` without overwriting an existing `preferences.yaml`, writes an idempotent starter `AGENTS.md` loader (safe ask-before-merge by default; opt in to autonomous merge-on-green with `--merge-on-green`), and runs `install.sh` to verify `gstack: ok` on the current machine. Full factory guide: [capy/README.md](capy/README.md) · [crew/docs/recommended-harness.md](crew/docs/recommended-harness.md).

**What `./setup` changes on your machine:**
- **Skills linked by default:** links the Core-10 skills (`/office-hours`, `/autoplan`, `/plan-ceo-review`, `/plan-eng-review`, `/review`, `/qa`, `/gstack-ship`, `/careful`, `/freeze`, `/unfreeze`) plus `/gstack-upgrade` into `~/.claude/skills/` and compiles gstack's local tools inside `~/.claude/skills/gstack/`. Add opt-in packs anytime with `~/.claude/skills/gstack/setup --pack <name>` or `--pack full` ([packs](docs/skills.md#default-install-core-10-and-opt-in-packs)).
- **Light footprint:** Core-10 currently loads ~2,180 tokens of passive frontmatter at session start (~2,251 tokens including `/gstack-upgrade`, cutting passive overhead by 75% compared with all 66 shipped top-level skills; live CI-checked table in [docs/context-bill.md](docs/context-bill.md)).
- **Hooks registered by default:** adds two hooks to `~/.claude/settings.json` non-interactively — the destructive-command guard (`PreToolUse` on Bash/PowerShell) and session timeline cleanup (`Stop`, fail-open) — plus an interactive prompt in terminals for `/plan-tune`'s three AskUserQuestion hooks (opt in non-interactively with `--plan-tune-hooks` or skip with `--no-plan-tune-hooks`; `--team` also adds a `SessionStart` auto-update hook). Optional hooks stay off by default unless you opt in: `--skill-contracts` (`Stop`, blocks once when a contract skill stops without its required outputs; `gstack-skill-contract check` also works offline), `--skill-routing` (`UserPromptSubmit`), `--ceo-review-gate`, and `--autoplan-gate`. Turn off any default hook with `--no-destructive-guard` or `--no-timeline-stop-hook` ([hook reference](docs/skill-routing-and-contracts.md)).

If you install the opt-in `browser` pack (`~/.claude/skills/gstack/setup --add-include browse`, or `~/.claude/skills/gstack/setup --pack browser` to set your active pack list), add the browsing rule to your project's `CLAUDE.md`:

```
## gstack
Use /browse from gstack for all web browsing. Never use mcp__claude-in-chrome__* tools.
```

New installs follow `stable`. Team mode, channels, platform notes and hook details live in [docs/install.md](docs/install.md). Uninstall steps live in [docs/uninstall.md](docs/uninstall.md).

</details>

## Start with four skills

**Try it first on a diff you already have:** open a branch with local changes and run `/review` (or `$review` in Codex CLI) without pushing anything; when ready to push and open a PR, run `/gstack-ship` (or `$gstack-ship`). Second-model review runs automatically when the other host's CLI (Codex or Claude Code) is logged in and outside reviews are enabled ([privacy](docs/privacy.md)), falling back to single-model otherwise.

| Skill | What it does |
|-------|--------------|
| `/review` | Start here on an existing diff. Reads your changes for bugs that pass CI and break production, fixes the obvious ones, and asks about the rest. |
| `/gstack-ship` | Runs tests, the multi-reviewer panel (including a second model when configured), and a docs check, then opens a PR whose body shows what was checked. |
| `/qa` | Tests your site, API, CLI, job or webhook. Reproduces bugs, fixes the cause, adds a regression test where it can and re-verifies. |
| `/office-hours` | Start here for a new idea. Pushes back on your framing before you write code and writes a design doc the other skills read. |

Stop there. You'll know if this is for you.

Turn on the opt-in [PR receipt footer](docs/pr-receipt.md) (`~/.claude/skills/gstack/bin/gstack-config set pr_receipt_footer true`, or `./bin/gstack-config set pr_receipt_footer true` from your gstack checkout on other hosts) for a commit-bound check line; opted-in public PRs feed the [weekly public count](docs/pr-receipt.md#public-count).

<details>
<summary>Real PR check record</summary>

![Shipped check record from PR 4923 with commit SHA, tests, and second-model review.](docs/images/pr-receipt.png)

</details>

## The rest of the sprint

`/autoplan`, `/plan-ceo-review`, `/plan-eng-review`, and `/careful` (plus `/freeze` and `/unfreeze`) are installed by default in Core-10. `/plan-design-review`, `/build-check`, `/land-and-deploy`, `/retro`, and `/guard` are **not** installed by default — enable their opt-in packs or add them individually below.

| Skill | Pack | What it does |
|-------|------|--------------|
| `/autoplan` | Core-10 (default) | Runs the plan reviews that apply (CEO, design, developer experience, eng) and brings the taste and scope calls to you in one approval. |
| `/plan-ceo-review` | Core-10 (default) | Rethinks the problem and finds the better product inside the request. |
| `/plan-eng-review` | Core-10 (default) | Locks architecture, data flow, edge cases and the test plan before code. |
| `/plan-design-review` | `design` (opt-in) | Rates each design dimension 0 to 10 and edits the plan to get there. |
| `/build-check` | `release` (opt-in) | Runs the repo's typecheck, lint, build and the tests your change needs; fixes and reruns until green, or says why it could not verify. |
| `/careful` | Core-10 (default) | Warns before destructive commands; on by default in Claude Code. `/guard` (`dev-tools`, opt-in) adds an edit lock. |
| `/land-and-deploy` | `release` (opt-in) | Merges the PR, waits for CI and the deploy, and checks production health. |
| `/retro` | `ops` (opt-in) | Weekly retro covering what shipped, streaks, test health and the [weekly digest](docs/weekly/). |

To add the opt-in sprint skills without changing any packs you already saved:

```bash
~/.claude/skills/gstack/setup --add-include plan-design-review,build-check,land-and-deploy,retro,guard
```

Or set your full active opt-in pack list with `--pack` (replaces saved `skill_packs`; include `browser` if you also enabled it above):

```bash
~/.claude/skills/gstack/setup --pack design,release,ops,dev-tools   # or ~/.claude/skills/gstack/setup --pack full for every pack
```

The plan reviews have not shown a measured gain yet, and the tests so far left them little room to show one ([what we learned](https://github.com/garrytan/gstack-evals#what-we-learned)). Use them for the thinking they force.

Design, browser, iOS, memory, Capy factory and maintainer skills are listed by tier in [docs/skills.md](docs/skills.md#skills-by-tier), with a deep dive for each.

## Running parallel crews

In [Capy](https://capy.ai), [`/captain`](crew/docs/captain.md) runs a coordinator thread that directs parallel crews of agent threads and lands verified PRs in batched releases ([setup](crew/docs/recommended-harness.md)). Without Capy, run local Claude Code or Codex CLI worktrees via `crew/bin/gstack-crew` ([Captain without Capy (local worktrees)](docs/captain-without-capy.md)).

- **October 2026 measurement on Capy crews: 3.0x the PRs, issues fixed in a median 2.4 days.** Between October 15 and October 28, 2026, after a coordinator thread began directing parallel crews of agent threads on gstack, this repo merged 197 PRs, against 65 in the prior 14 days (October 1–14, 2026); the 52 issues closed by a PR in that window were fixed in a median 2.4 days. Caveats: agents wrote PRs in both windows (57 of 65 before), so this measures a workflow change rather than agents against no agents, and the median PR shrank from 1,292 changed lines to 422, so it is 3x the PRs, not 3x the code ([the full October measurement](capy/README.md)).

<details>
<summary>Real 18-PR release</summary>

![v1.105.3.0 release notes showing 18 verified PRs landed together.](docs/images/merge-train.png)

</details>

## Troubleshooting

Run the doctor: `~/.claude/skills/gstack/bin/gstack-doctor` (on other hosts, `./setup --status` prints its path). It costs nothing and prints the fix for each problem. Every gstack message is explained in [docs/troubleshooting.md](docs/troubleshooting.md); more help is in [docs/install.md](docs/install.md#when-something-is-wrong).

## Privacy

Telemetry is off unless you opt in. The update check and second-model reviews (which send code to Codex or Claude Code under your own login) are on by default; each turns off with one setting ([docs/privacy.md](docs/privacy.md)).

## Docs

[Skills](docs/skills.md) · [Context bill](docs/context-bill.md) · [Cut list](docs/cut-skills.md) · [Install](docs/install.md) · [Other agents](docs/hosts.md) · [PR receipt](docs/pr-receipt.md) · [Weekly digest](docs/weekly/) · [Releases](docs/releases.md) · [Support tiers](docs/support-tiers.md) · [Architecture](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [All docs](docs/README.md)

---

> **We're hiring.** Want to ship real products at AI-coding speed and help harden gstack?
> Come work at YC — [ycombinator.com/software](https://ycombinator.com/software)
> Extremely competitive salary and equity. San Francisco, Dogpatch District.

## License

MIT. Free forever. Go build something.
