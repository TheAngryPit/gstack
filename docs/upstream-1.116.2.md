# Upstream 1.116 release notes

The code integrates upstream commit `0cd790c05f5d86b836857ddab3f9f20052fcf32e` (1.116.2.0). The fork retains its existing release version until its normal release process stamps it. The notes below are preserved from the upstream changelog. Paths in upstream notes use upstream installation conventions; use the corresponding installed Gstack path for this host.

## [1.116.2.0] - 2026-12-29

Includes a security fix. Please update.

If you use gbrain, do this once after you update: run `~/.claude/skills/gstack/bin/gstack-gbrain-sync.ts --check-notes`. It changes nothing itself and says what to do next.

- **Setup only suggests Aside on macOS.** On Linux and Windows the `browser:` line in the setup summary no longer mentions Aside, which doesn't run there; it reports the bundled browser when it works and otherwise only the Chromium remedy to re-run `./setup`. macOS output is unchanged. Reported by Muhammad Abdullah (@shabdullah02) in #5708, first fixed by @CJstate and @naitik2608, with @Barack-zero-to-one.

- **`/autoplan` shows which untracked files go to the other model, and can leave them out.** `gstack-autoplan next --tracked-only` sends only tracked changes, so scratch notes in the checkout stay on your machine. Without it, new files are still part of the draft as before, and a `DRAFT_UNTRACKED:` line names each one before anything is sent. The help now says so too. An untracked file left out because its name looks like a secret no longer raises the plan's risk level. Asked for by @exGeni, with a first version by @HazemKhaled and the way to make it work by @Barack-zero-to-one.

- On macOS and Windows, when `browse` won't reuse a running browser because the proxy settings differ, the `unset` advice now names every proxy variable that is set. It named only the one in force, so after following it the next variable took over and you were refused again. A proxy written like `socks4:user:password@host:1080`, a kind `browse` doesn't support, now gets the usual warning instead of being used as an HTTP proxy with the wrong user (#3456). First fixed by @notsoravii, with @Barack-zero-to-one.

- `/design-consultation` no longer downloads a browser you didn't ask for. Looking at other sites is optional there, but its check for gstack's own browser installed Chromium (about 115 MB) when it was missing. It now only looks, and goes on without the pictures. The skills that need the browser still install it on first use, and now tell you when they do. Reported by @DemetriAI (#5661), first fixed by @naitik2608.

- **gstack no longer reports a working Chromium as unavailable on Windows when closing the test browser hangs.** The setup check and the browser check now wait at most ten seconds for `browser.close()`, then kill the browser process and count the check as passed; a close error, or a hung launch or page load, still fails. Reported by @jsurya860 in #5629, also by @DemetriAI; first fixed by @ferqis.

- **`/build-check` now starts from your CI config and runs every pull request job your machine can run, not only the tests of the files you changed.** Before, it answered `NOT_READY` on repaired branches in larger projects, because its own test picker found too many tests or none. Now it says what ran, what didn't and why, and which command or CI job runs the rest. When a job CI runs was left out, it says "green for what ran here", never just "green".
- It stops starting new checks after about 20 minutes. On a small dependency bump in Prometheus it took 19 and 31 minutes, against 59 and 60 before. On one of the two gbrain changes we timed it was faster too, on the other slower.
- The `READY_FOR_SHIP` and `NOT_READY` lines are gone from `/build-check`. `/build-check quick` and its `VERIFY` line are unchanged.

`/captain` now works without Capy: `./setup --add-include captain`, then type `/captain` and your job in Claude Code, and one session leads several workers on your own machine, each in its own copy of the project. Before, setup said it had installed `/captain` and Claude Code answered "Unknown command".

- You give it a daily limit per project. A worker that what's left of the day doesn't cover isn't started, and it tells you why and how to go on. The Captain's own session counts too, but isn't stopped.
- A second Captain in the same project is stopped before it starts anything, and is told since when the first one leads and which of its workers are running.
- The Captain ends its turn while the workers work and wakes when they are done. After a restart, `/captain carry on` goes on where it was.
- If your saved packs include `ops` or `full`, `/captain` appears with this upgrade.

`/captain` now comes with every install, so there is nothing to add first: open Claude Code in your project and type `/captain` and your job.

- The Captain is told to stop and ask you before its own next answers would take the day over your limit, and no worker gets that money.
- A second Captain in the same project tells you since when the first one leads.
- It works in Codex too (`$gstack-captain`), with its spending counted from Codex's own session files.
- An upgrade adds `/captain` and changes nothing else you chose. To turn it off: `~/.claude/skills/gstack/bin/gstack-config set disabled_skills captain`, then run setup again.

**The check for destructive commands takes about half as long, and nothing about its answers changes.** gstack looks at every Bash command before it runs, and most of that time went into starting small programs. An ordinary command now starts one of them instead of five or six. On Windows it also no longer starts Python to read the command a second time. Measured and reported by @DanCanadian (#5930).

Clicking a button that closes its own window now says `Clicked … → its window closed`. Now and then `browse click` reported "closed" as an error although the click had worked. A window that closes before the click gets there is still an error.

- `gstack-global-discover`, which `/retro global` uses to find your work, counts every Codex session. Codex writes its whole system prompt into a session's first line; once that line passed 128 KB, the session was left out of the count with a "could not parse Codex session" warning. The line is now read to its end, whatever its length up to 16 MB. First fixed by @ferqis, with @Barack-zero-to-one.

- **A finished test run counts in two more places, so gstack stops running the same tests twice.** Playwright's `list`, `line` and `dot` reports are now counted: before, a green Playwright run was recorded as "unknown" and never reused. A flaky, cut-off or partial report still isn't counted. In a repository made with `git init --object-format=sha256`, gstack now accepts its longer ids: before, it recorded a passing run there and then rejected its own record as malformed. Approvals, CI results and `/retro` accept them too. Contributed by @nfitzsimmons, @woodsonl and @phucnsp.

`gstack-crew wait`, which `/captain` uses to wake up when a worker needs it, now also returns at once for a worker that failed before the wait began. It used to miss that worker and keep waiting until the others were done. Each failure wakes you once: a later wait goes on waiting for the rest, until you resume that worker and it fails again.

- gstack-crew Claude lanes on Windows can now edit and write files inside their worktree, because the permission allowlist writes drive-letter paths in the `//c/...` form Claude Code matches. First fixed by @naitik2608, checked on Windows by @Barack-zero-to-one (#5645).

**gstack no longer asks before your agent deletes, resets or force-pushes. In every session it now refuses only to wipe a disk, your home folder, or a system or personal folder such as `/etc` or `~/.ssh`.** `rm -rf` in a project, `git reset --hard`, a force-push and `DROP TABLE` run without a question or a warning, in Claude Code and Codex. A refusal says why, and that you can run the command in your own terminal.

- To have every check back in one session, type `/careful` or `/guard`, at the start or in the middle.
- To have it in all of them, run `gstack-config set destructive_guard on`. If you already saved `on` or `off`, nothing changes for you.
- When the check itself can't run, your command does. Before, a missing Bun or a broken install could block every command.
- `/careful` and `/guard` now also turn every check on in Codex and in Claude Code's subagents, where their own hooks don't run.
- `gstack-config set destructive_guard` now says when it doesn't know a value, and keeps the one you had.

`/document-release` now has one job: making the docs you already have true again after a long branch or a release. It goes through the commits one at a time, writes down what was true before and what is true now, and corrects every sentence that still says the old thing. It corrected more outdated statements on two long branches we tried.

It no longer edits your changelog, version, TODOS or pull request description, lists what has no docs yet, checks your list of forbidden words, or asks a second model to review. For pages that don't exist yet, use `/document-generate`.

- When you edit a `package.json` script, a Makefile or a workflow step that names a test, `gstack-pregate` now runs that test too. Before, only the tests that read the config file itself ran. The test runs the way your other tests do, not through the edited command, so a typo in the command itself still shows up only when you run it. First version by @RagavRida (#3537).

`/land-and-deploy` is now one short page: it merges your pull request once its checks pass, releases it the way your project does, and doesn't call it live until it has used what changed on the live site, and again ten minutes later. If it sees something that could break the site, it fixes that on the pull request before merging. If something is wrong after the release, it fixes it or puts the old version back, and checks that too.

Typing `/land-and-deploy` is now your yes to both the merge and the release. It still asks before it merges over a red check your repository doesn't require or when no CI ran, and when your project doesn't say how it's released. The first-run dry run, the readiness report, the version check and the saved deploy report are gone, and it leaves the merged branch where it is. It no longer offers to set up a service in your browser; `/setup-deploy` does.

Two landings no longer get in each other's way: `gstack-ship-queue land --pin` keeps its lock while it runs, whichever machine it runs on. On cloud machines started from one snapshot, another machine's landing used to look like a dead one of your own, so a second landing could take its lock halfway. A running landing now renews the lock at least every 75 seconds. If its machine sleeps or dies, the next landing takes over within 5 minutes (20 while `land.merged_checks` run), and one that lost its lock stops before it merges. `--break-lock` no longer breaks a running landing's lock.

Fixes reach you sooner: landing a change in gstack itself no longer waits for a second full test run when another change landed first. That run held up every other landing for 9 minutes at the median, and none of the last 410 found a clash between two changes. Your own projects are unaffected: `land.merged_ci` works as before where you set it, and `docs/ship-policy.md` now says what it costs.

**`/landing-report` and `/gstack-ship` no longer offer a version number that is already published as a tag.** They look at the tags on `origin`, so a checkout that hasn't fetched lately gets the right number too. `/landing-report` now also lists pull requests from forks and pull requests stacked on another one. A stacked one counts once it raises the version itself. The number a fork's pull request uses is skipped, but it doesn't push the next version any further, because anyone can open one. GitHub only: on GitLab the queue is read as before, and the tag check works everywhere.

- `/office-hours` sends a founder with no real outcome yet to the right place. The reality check said to follow "the memo route below", but that text is in another file, Phase 2C; it now names Phase 2C, so the agent opens it. Reported by @aryatafvizi (#5622), fixed by @naitik2608.

`/plan-eng-review` now has one job: finding what your plan forgot and fixing the plan. It reads the code the plan touches, works out what happens to data people already have, when two processes run at once, in the other features that use the same code, and when a step fails halfway, and writes each fix into the plan with a test for it. It asks you only what people will notice.

We had Opus 5.6 plan and build three real features with the old and the new version. The code passed as many hidden checks or more, for a little over half the money. Asking Claude to look for these gaps in one sentence did as well, so the skill's worth is that you don't have to remember it. Nine other features came out complete without any help, so harder cases are still needed to show more.

You no longer get a separate review report, diagrams, confidence scores, a task list or a test-plan file: the plan itself is the result. It also no longer looks up a saved CEO plan or design doc on its own (name the file to include it), asks a second model, or reads what gstack learned in earlier sessions. For the product side of a plan, use `/plan-ceo-review`.

- `gstack-pregate` runs shell test suites named `*.test.sh`, and says when a `dependencies` entry can never select a test. Before, a repository that mapped `tools/check-map.sh` to `tools/check-map.test.sh` had every change to it stopped with `PREGATE_NO_LANE`, while `gstack-pregate validate` called the policy fine. Now `validate`, and `lanes --explain` for the files you touched, name each entry whose path doesn't exist or is no test that anything runs (#5377). Reported by @Markhenn and @st-h, first fixed by @ferqis, with @notsoravii and @Barack-zero-to-one.

- **To connect gstack's side panel in your own Chrome, run `~/.claude/skills/gstack/bin/gstack-extension key` in your project's folder.** The panel, `BROWSER.md` and the last changelog left out the path, so the command wasn't found in a normal install.
- The README's "What we know about this version" now describes 1.116.1.0: what it adds to a session, its release checks, and what changed in the command guard.

**`/retro` no longer reports a negative working time.** When a commit was rebased or cherry-picked days after it was written, the total active time could come out below zero, and such a commit on top could drop out weeks from the weekly trend. Sessions and weeks now go by when each commit was written.

**`/retro` counts people and work, not merges, bots and lock files.** Merge commits no longer add to the number of commits, bots such as Dependabot are listed apart from contributors, and lock files don't count as added lines. Someone who commits under two names with the same email address counts once. When two names only look alike, `/retro` says so instead of guessing, and a line in `.mailmap` settles it. The first comparison with a saved retro may show fewer commits and lines than before, because the older one still counted them.

**Checking a push for keys no longer slows down with a long file that has a word like "authorization" on many lines.** Some keys only count next to such a word, so the check reads the whole file at every commit that changed it. It ran every rule over all the text around those words, for each version. Now it reads only the text beside the lines you added, with the one rule in question, and finds the same keys. A 1 MB file changed by 40 commits took 7.1 seconds and now takes 1.7. Reported by @Barack-zero-to-one (gstack#5913).

`/gstack-ship` looks at the live site again after ten minutes even when your change was already live before you typed it. Before, it could say "nothing left to ship" and leave, and a site that broke a few minutes later went unnoticed.

On its shorter page, `/gstack-ship` still tells the agent never to delete, skip or loosen a test or a check to get a pass.

- `/ship` can push from a repository whose own pre-push hook runs longer than ten minutes. `gstack-ship-release push` used to stop `git push` after a fixed 600 seconds and call it a failed push, whatever `--step-timeout` said. `git push` now gets the step's budget: `--step-timeout <s>`, else `step_timeout_s` from the base branch's `.gstack/pregate.json` (never under 600 seconds), else an hour. At the limit the hook and everything it started are stopped too, the message names the budget and how to raise it, and a push that already reached the remote counts as done. Reported and first fixed by @woodsonl.

`/gstack-ship` is shorter and asks fewer questions, with the same steps. If you say "ship it" or "release it", that's your yes: it merges and releases without asking again. Typed on its own it still stops once the pull request is open.

- On the base branch it starts a new branch instead of stopping.
- In a project without CI, its own test run on the commit counts, so it no longer gets stuck before the merge.
- A patch or micro version needs no extra answer. It still takes a minor or major version only when you name it.

Your saved tabs are there for the first command after a browser restart. With `BROWSE_PERSIST_STATE=1`, that command could say every tab was closed and run on a blank tab, or run on the wrong tab. It now waits until the saved tabs are back; if they take longer than 20 seconds, browse says so and asks you to run the command again. Stopping the browser while tabs are still loading, or while one tab is stuck, no longer drops the others from the saved session.

The first `./setup` on a new Windows computer no longer ends with "Browser unavailable" when the browser works. ngrok, which only `/pair-agent` uses to share your browser over the internet, can't load on a Windows without Microsoft's C++ runtime. Setup took that for a broken browser and failed with an npm `EOVERRIDE` error. It now says the browser is ready and names the one command that adds the runtime.

On Windows, `./setup`, `gstack-browser-ensure` and `gstack-doctor --check` now say the browser works only if browse can really start it. They used to try Chromium without its sandbox, while browse starts it with the sandbox, so on a computer where something holds the sandbox up they said "works" and the first browse command failed. If the sandbox only crashes, browse runs without it and the checks pass, as before.

On a busy Windows computer the first browse command waits for the browser instead of giving up. That can take more than 30 seconds when every core is busy; browse now waits up to 60 and, after 10 seconds, says that it is still starting. If the browser can't start at all, you see the reason at once on every system, not after the whole wait.

## [1.116.1.0] - 2026-12-28

Includes a security fix. Please update.

Includes a security fix. Please update.

The `/captain` start program now counts a day's money once: the day can start at the owner's hour (`day_starts`), unfinished workers hold back only what they usually still cost, and two starts at the same moment can't both spend the same money.

/captain no longer counts money spent before today as today's after a quiet day or two, so it stops refusing workers you can afford. The guide to running workers without Capy now says that workers get all your environment variables, keys included.

- Includes a security fix. Please update.

Includes a security fix. Please update.

- When gstack starts Codex for its own work, such as a review, a second opinion or a crew worker, Codex runs there without your MCP servers, apps and plugins. Your model, sign-in and other settings stay, and so does everything in the Codex you start yourself.
- If Codex can't leave them out one by one, for example because its settings file has an error, `codex review` started by gstack no longer stops: it runs without your Codex settings and says so in one line.

`$gstack-review` in Codex now repairs the serious bugs it finds, as the page promises. Called without any further words, it often only reported them and left them open. For a report alone, add "change nothing".

gstack now installs newer releases of four locked dependencies: @babel/parser, diff (now 10), image-size and marked.

**Pushing to a fork checks sealed files against what the fork really has.** This matters only if your project has a `sealed` setting in `.gstack/pregate.json`. The pre-push hook and `gstack-pregate sealed` now ask the repository you push to which commits it has and whether strangers can read it, instead of relying on what your clone remembers or on a setting that every copy carries. They also hold every push to the policy on the main branch of `upstream` and `origin`, so a fork that lags behind doesn't loosen it. Pushes to your own private repository work as before. If your private fork isn't on GitHub, or `gh` can't read it, a push of sealed files there is now refused, and the message gives you the one command that allows it. Contributed by @woodsonl.

- Includes a security fix. Please update.

The daily model check no longer reports Google's live-audio and transcription models as new model families.

The daily model check now opens a pull request when Anthropic, OpenAI or Google lists a model family with a new name, or OpenAI lists a bare name such as `gpt-7` above the current Astra pin. Before, a new family went unnoticed.

The daily model check now opens another update when a new model appears while an earlier update is still waiting, instead of staying quiet until that one is merged or closed.

- The README's "What we know about this version" now describes 1.116.0.0: what it adds to a session, its release checks, and the `/review` test of the version you install.

Includes a security fix. Please update.

- If you use gstack's side panel in your own Chrome, connect it with a key now, once: run `gstack-extension key` in your project's folder, click "enter key" at the bottom right of the side panel and paste. After that it finds the browse server again by itself, also after a restart. `gstack-extension key --new` replaces the key. The browser that gstack opens itself connects as before.
- The side panel now also finds a browse server that isn't on port 34567.
- While an agent is paired, your tabs in that browser open local files only from the project and the temp folder.

gstack now installs newer releases of two locked dependencies, domutils and hono, and its weekly test-timing, test-health and Windows test jobs can finish green again.

## [1.116.0.0] - 2026-12-27

On macOS and Windows, `browse` now says that the system's proxy settings can still apply when it can't use your `HTTPS_PROXY`; before, it said it connects directly, so private traffic could go through a proxy you thought was off. For a direct connection, set `BROWSE_PROXY_URL=direct`. Thanks to @notsoravii for the fix (#5885, #3454).

When a change touches more than 300 test files, `/build-check` now tells the agent to run the jobs your CI runs on a pull request, instead of leaving every test to `/gstack-ship`. Before, it ran only the typecheck and the build on such a change, so a test that checks the whole repository, such as a list or a count, could still fail in CI.

**The daily limit no longer sets money aside for gstack's own hourly money check.** When that check had been silent for more than three hours, `/captain`'s start program took it for an unfinished worker, reserved a whole worker's cost for it and could refuse a new worker too early. The check also went silent too easily: when its machine had just woken and was still loading the Drive, it gave up for another hour. Now it waits up to two minutes and tries again.

On a Mac, `gstack-doctor` now says when the screen is locked or asleep, with how to fix it, because an agent can't click anything there until it is unlocked and awake.

**The offline diagram page is built with es-toolkit 1.54.0**, so people who scan gstack no longer see 1.52.0 flagged. This is housekeeping, not a security fix: mermaid's core uses only `clone`, `memoize` and `merge` from the package, not the function the advisory is about, and a flowchart rendered before and after gives the same SVG and PNG. Contributed by @sonukapoor (#5875).

**The push check now reads a changed file whole, at every commit you push.** Some keys are only recognized by a line near
them: an AWS secret by its name, a private key by its first line. They now stop the push when the two lines come from
different commits. A key on an old line nobody touched doesn't stop anyone.

A password inside one-line JSON, such as a nested `"password"` field, is caught like the same field on its own
line, and so is an AWS secret that starts or ends with `/` or `+`.

**A change that took many rounds of review lands again.** The question gstack asks before a merge took twice as long with
every round two readers had finished, and after eight rounds the landing hung. It now takes seconds, however many rounds
there were.

**When gstack puts something live, it looks at the live site again ten minutes later, and only then tells you how it stands.** Some releases break only after a few minutes, when the agent has already said that it's live. `/land-and-deploy` always does it now, and `/gstack-ship` does when its merge puts something live. A pull request, or a merge that deploys nothing, doesn't wait. If you ran `/canary` on the release, that counts as the second look. If you don't want the wait, say so.

Updating gstack no longer stops on Apple Silicon Macs where Homebrew's GNU tools come first in the `PATH`; the update also deletes the 85 MB backups that each stopped try left behind. Thanks to @ikraamg, who found the cause (#5842).

**`/gstack-ship` is now one short page that takes a branch to a pull request in six steps.** Get ready, test, ask whether a revert undoes it, push, write the pull request, finish. It used to be about twenty steps in more than a dozen files, with its own reviewers, a budget, a phase record and a receipt for each step. Routine work now gets no reviewer and no question. A change whose harm stays after a revert (deleted data, exposed secrets, something sent out or paid) still gets a second look by two readers before it's marked ready.

- **Still refused:** a ready pull request while a test of yours fails, a push when the tests can't run, a key anywhere in the new commits (one that a later commit deleted too), a force-push, a serious problem hidden in a ready pull request, and a merge you didn't ask for. In a public repository a security hole is told to you, never written into the pull request.
- **One command pushes.** `gstack-ship-release push` scans every commit the remote doesn't have, pushes exactly the commit you tested, and installs the key-scan hook if you agreed to it in `./setup`.
- **Gone:** the commands `gstack-ship-preflight`, `gstack-ship-budget`, `gstack-ship-phase`, `gstack-ship-run`, `gstack-ship-parts`, `gstack-docs-candidate`, `gstack-greptile-early`, `gstack-issue-links` and `gstack-specialist-stats`; the settings `review_effort_tiers` and `ship_greptile_early`; the test, coverage, docs-audit, plan-check and review stages inside `/gstack-ship`; and the paid tests that only checked those stages. Run `/review`, `/document-release` or `/test-audit` yourself when you want one of them.
- **Unchanged:** the version and changelog step, `.gstack/ship-policy.json`, App Store and TestFlight releases, and the hand-over to `/land-and-deploy`. An unfinished `/gstack-ship` run from an older version doesn't block the upgrade.

When you send something from the side panel's Inspector to Claude, the panel now shows you the page's text first, and it goes only if you press Send. Characters you couldn't see are written out, the text reaches Claude marked as coming from a web page, and it waits in the prompt until you press Enter. The Cleanup button no longer asks before it sends gstack's own fixed text. This replaces the check that rated page text before sending it, together with its `GSTACK_SECURITY_OFF` switch; what stands between a web page and your machine is now described in `ARCHITECTURE.md`.

**A clean push no longer stops at random when you have your own pre-push hook.** If you turned on gstack's push check and
your own hook finished without reading the list of branches, git could refuse the push with exit code 141. Now only your
hook's own answer counts. You don't have to reinstall anything: the next push that goes through replaces the old hook,
keeps it as `pre-push.earlier`, and leaves it alone if you edited it.

- The push check also refuses a password in a commit message when it is written like `DB_PASSWORD=...` anywhere on a line,
  or stands alone after a password's or secret's name, also when it is made only of letters. A word inside a sentence
  still only warns.

- **The README now starts with what gstack does and how to install it.** It is less than half as long. It shows one real `/review` run, with [the change and the full answer](docs/example-review.md), and says what we know about the current version. Results for older versions moved out; the README links to them in gstack-evals.

**The README's Claude Code and Codex commands now install the tested release.** They used to install whatever was on `main` that minute, with changes no release had, while setup showed the last release's version. The new commands clone the `stable` branch and tell setup to follow it, so `/gstack-upgrade` moves you from release to release. If you already have gstack, nothing changes: the commit you run stays until the next release passes it.

**The README now has the test of the cheaper `/review` that comes with this release.** On 19 pull requests it found 35 serious problems that running code could prove, for $1.33 each time. The same model simply asked for a review found 25 for $0.46, and four such reviews together 44 for $1.84. Against those four the result is unclear.

- `/open-gstack-browser` and the docs now describe the side panel as it is: Claude Code in a terminal, not a chat.

**`/review` no longer starts over after each fix.** It used to read the whole diff again, with both extra readers, every
time it changed something. Now it proves each fix with a test or a run that failed before and passes now, and reads its
own patch once. A second model looks at the patch only if the fix touched the part that can do lasting harm.

- The two extra readers start only when the agent can name what a revert wouldn't undo, or when you ask for them. Being
  unsure isn't enough.
- `/review` still has no limit on rounds, time or money.

**Two small faults in `/review` are gone.** The page no longer tells the agent to run a check that always failed because
it needs a file the agent can't name. And when the agent writes down which callers it read instead of just "true", the
finding is now accepted with that text; before, it was thrown out and had to be sent again.

Right before `/gstack-ship` merges, it reads the new comments on the pull request. If someone asks to wait, it doesn't merge and tells you who and why; if someone reports a real problem, it fixes it and tests again.

**What gstack writes into your project's `CLAUDE.md` and `AGENTS.md` is now one line instead of up to 50, so every session starts with less to read.** `/sync-gbrain` adds one line about code search, `/setup-gbrain` adds nothing, and the team note (`gstack-team-init`), the design note and the Capy and OpenClaw blocks are short. When you upgrade, the project you upgrade in has the old long sections shortened or removed. In your other projects gstack mentions them once a skill runs there, and `gstack-instructions refresh` shortens them. It only replaces text that is exactly what gstack wrote: a section you changed stays, and so does every other line. `/captain` now tells workers to use the repository's page on how to run the real product, or to write one, and to give upkeep work a number to reach and an end.

An install cloned from the `stable` branch alone (`git clone --branch stable` with `--single-branch` or `--depth 1`) now upgrades: with nothing configured it follows `stable`, where before it looked for `main`, which such a clone doesn't have, and stopped. A first setup of any clone of `stable` records `stable` too. Nobody else changes branch, and `gstack-config set update_channel main` still wins. If you have such an install now, run `gstack-config set update_channel stable` once, then `/gstack-upgrade`.

Includes a security fix. Please update.

**When two of your computers changed the same gstack file, sync now stops and gives you one command to fix it (#3763).** Before, that computer could neither push nor pull, and after the first run nothing said why. Now each sync and `gstack-doctor` name the file, and print the command that syncs the version you choose, this computer's or the other one's; the version you don't choose stays in git. A decision log is never settled that way. Conflict markers left by an older sync, now also found in `.jsonl` files, are not pushed, and the message has the commands that repair the file. Reported with a full reproduction by @exGeni.

`gstack-team-init --help` prints how to use it and changes nothing. Before, `gstack-team-init required --help` set up the repository you were in (`CLAUDE.md`, a hook and `.claude/settings.json`), and `gstack-team-init --help` ended in an error.

Includes a security fix. Please update.

**gstack now tells you when two agents are both giving orders to the same crew.** That's easy to miss: each one makes sense on its own, but the crew can't know which one to follow, and work gets done twice or thrown away. Once a day the hourly money check counts who sends your Captain orders. When two other Captains each sent 20 or more in 24 hours, you hear once who they are, with the advice to choose one. It stops no work, makes no model calls and doesn't name the same two twice. It reads English messages only. It's on by default with `/captain`.

**The hourly check no longer sleeps through a worker that goes on by itself.** It used to stop looking for up to a week once no worker was running, and only a new worker woke it. A worker that went on after a message or a test result spent money unseen. Now it looks every hour until no thread has done anything for a day, then once a day.

Includes a security fix. Please update.

On Windows, updating gstack now finishes while an old gstack program is still open, such as a design board, and says which one to close; before, the update stopped halfway and the old programs stayed. Thanks to @alexanderhaire, who found the cause and how to fix it (#5732).

### Changed
- **`/design-html` is one short page of instructions now.** It was about 7,300 words and is now about 630. Most of the old text told the model how to write HTML it already knows how to write, and in an earlier test on Opus 5.6 it showed no benefit over Claude Code without gstack: it won 5 pages, lost 3 and tied 12, though gstack's browser was missing in most of its runs. What is left is the steps models skip. The model finds the approved mockup or plan and matches it, decides who the page is for before writing code, makes every control work, and looks at the result on a phone and a desktop screen. The short version hasn't been compared yet, so we don't claim better designs.
- `/design-html` saves the page where you work, not in gstack's own folder, and builds with plain CSS. It no longer adds the Pretext text layout script (30 to 40 kB on every page), a live-reload server, text you can edit in the browser, or dark mode. It also stops running the design lint and the optional impeccable checker, and no other gstack skill runs that checker by itself any more. Both are still there to run yourself: `gstack-design-lint <page>` and `gstack-design-detect.ts scan <page>`. To change a page, say what you want in the chat.

- Eight skills find the branch your change will merge into with one command, `gstack-base-branch`, not a page of steps. It works for GitHub, GitLab and company-hosted versions of both, and falls back to git when neither tool answers.
- `/land-and-deploy` remembers a confirmed deploy setup with `gstack-deploy-fingerprint`. The calculation was written out in two places, and a change to one would have made it ask again for no reason. Setups you already confirmed still count.
- `/review` refreshes the base branch with the command its Gemini version already used, so every host does it the same way.
- `make-pdf`, `retro`, `eval-plan`, `design-shotgun`, `document-release`, `canary`, `spec` and the OpenClaw CEO review are shorter. The removed lines repeated rules stated earlier in the same skill, listed flags that `make-pdf` prints itself, or described features that don't exist yet.

- **gstack takes about 450 MB less disk space.** Every install included speech recognition packages that only one optional setting of `gstack-voice-preview` uses. They are no longer installed, and `/gstack-upgrade` removes them from an existing install unless you downloaded a speech model. If you use `gstack-voice-preview --stt-adapter local_onnx`, it prints the one command that installs the package again, outside gstack's folder.

- **New installs of gstack now count how it's used, without your name or an ID for you or your computer.** If you already have gstack, nothing changes: your setting stays as it was, and an update never switches it on. On a new install, setup shows what is sent and the command that turns it off, and the first counts go out a day later at the earliest. In a European time zone, on UTC or without a time zone, setup asks first, and no answer means no. When setup can't tell that this is your first gstack on your own computer (a container, a virtual machine, a cloud agent's machine, CI, leftovers of an earlier install), it switches nothing on. Turn it off with `gstack-config set telemetry off`, or set `DO_NOT_TRACK=1`; `gstack-telemetry-sync --show` prints what would be sent. [What is sent](docs/privacy.md).

- **Usage counts send less.** Only the rows `gstack-telemetry-log` writes leave your machine; other lines in the same file, which the server never stored, now stay on it. So does a row whose label looks like a sentence rather than a short word.
- **Uninstalling remembers a no to usage counts.** If you had turned them off or never answered, `gstack-uninstall` leaves one empty file, `~/.gstack-telemetry-off`, so a later reinstall keeps them off. Nobody's setting changes with this release.

### Fixed
- `/design-html` asks before it replaces a file it didn't make, a page from an earlier run included, and saves beside it when nobody can answer. Before, a second page on the same day could replace the first one, and adding the text layout script could replace a file named `t` in the current folder.
- Screenshots of a long page are readable. `/design-html` now takes one full-width picture per screen; a single tall picture was shrunk until the text couldn't be read. Other tools can do the same with `gstack-render <file or address> --screens`.
- With usage reporting turned on, runs in Codex are counted. Codex stopped the report before it was written when it was the last thing a skill did, so many of its runs, from any skill, were missing.

- **New windows and pop-ups that a page opens now show up in `browse tabs` in headless mode.** A link that opens a new window, or a page that calls `window.open()`, used to look like a click that did nothing: the window opened, but gstack never listed it. Now you can switch to it with `tab <id>`, use it, and go back to the page that opened it, which stays the active tab. This also covers a pop-up that opens another window and closes itself right away, and windows opened after `handoff`. A pop-up that lands on a cloud metadata or link-local address is closed before it is listed; the browser has already sent that one request by then. Found and first fixed by @AbsurdCactus (#5848, #5855), with the self-closing case from @Barack-zero-to-one.

- **`/plan-tune` no longer loses a preference you just gave it.** It rewrote your profile file itself, so an answer could disappear when another gstack command saved at the same moment. It now saves through `gstack-developer-profile --set-declared`, which waits its turn, checks each value and changes nothing when one is wrong or the profile can't be read. If you stop partway, the answers you gave are kept. Contributed by @garrytan-agents (#5915), like the rest of this entry.
- On GPT models, questions come in one format. The model-specific instructions described a second one that contradicted the first.
- `/ci-audit` says which checks its offline audit runs and names the seven it doesn't. Before, it claimed more than it checked.
- `/skillify` gives the real limit for a skill name, 64 characters.
- An engineering plan review with open findings can't be saved as clean. `gstack-review-log` refuses, says which counts are open and saves nothing.

- **`/gstack-ship` pushes to your fork when you told git to push there.** If `branch.<name>.pushRemote` or `remote.pushDefault` names a remote, the branch goes to that remote. Before, gstack always pushed to `origin`, which failed when you may not write there. The check for keys before the push now covers exactly the commits your fork doesn't have yet, and the pull request still opens against the original repository. Without such a setting nothing changes. Found and first fixed by @woodsonl (#5817).

- **A decision you redact stays gone on all your computers.** When you redacted a decision on one computer, compacted and synced, another computer that still had the old copy put the text back on the remote the next time it logged a decision. Now the redaction leaves a marker with the decision's id and no text. When another computer syncs, it removes that decision from its own files, doesn't push it, and says so in one line. Before, sync could also stop there and ask you to merge the decision log by hand; that is only needed now when the other computer compacted with an older gstack. Upgrade all your computers: an older gstack can still push its old copy. A redaction doesn't clean git's history, so a text that was synced once is still in older commits ([details](docs/gbrain-sync.md#redacted-decisions)).
- `gstack-decision-log` refuses a new decision under the id of a redacted one, because it would never be shown.

- **If you set `GSTACK_SKIP_ASIDE=1`, gstack no longer asks you to download Aside.** On a Mac, the browser skills used to treat "skip Aside" like "Aside is missing" and told you to download it, and `./setup` ended with the same suggestion. Now they say that Aside was skipped and use gstack's own browser. Reported by @keskinonur (#5928).

- **Applying a suggestion in `/plan-tune` no longer wipes your developer profile.** When `developer-profile.json` couldn't be read, for example because a sync had left conflict markers in it, `gstack-distill-apply` replaced the whole file with the one setting it was changing and said `APPLIED`. Now it changes nothing, names the file to repair and keeps the suggestion for later. It also waits its turn when another gstack command is writing the profile, so neither change gets lost. The saved notes in `free-text-memory.json` are protected the same way.

- **The notice and the question about usage counts no longer show a stray backslash.** They said `gstack\'s` where `gstack's` was meant.

- **Upgrading no longer leaves links to files gstack stopped shipping.** After an update from 1.115.0.0, `~/.claude/skills/gstack-ship/DRIVER.md` and a few others would have pointed at nothing. `./setup` now removes such a link when gstack made it and its file is gone.

### Added
- **`DO_NOT_TRACK=1` now turns gstack's usage counts off, whatever is saved.** Nothing is logged or sent, and gstack doesn't ask about it.
- **`gstack-telemetry-sync --show` prints exactly what the next send would hold, and sends nothing.**

### Removed
- **gstack is about 14,000 lines smaller, and everything you use still works.** These parts were no longer used by any skill:
  - `gstack-security-dashboard` showed attacks found by the page checker that was already removed, so it had nothing new to show.
  - `gstack-design-detect.ts` ran the optional impeccable checker. It now prints what to use instead: `gstack-design-lint <page>`, or your own `impeccable detect <page>`. The settings `design_detector` and `design_detector_install_prompted` do nothing any more; a line you have in `config.yaml` can stay.
  - `$B domain-skill` saved notes about a website, but no skill read them back. It now points to `gstack-learnings-log`. Notes you saved stay on your disk.

