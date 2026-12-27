# Gstack for OpenClaw

[![CI](https://img.shields.io/github/actions/workflow/status/TheAngryPit/gstack/free-tests.yml?branch=main&style=flat-square&label=ci)](https://github.com/TheAngryPit/gstack/actions/workflows/free-tests.yml)
[![License](https://img.shields.io/github/license/TheAngryPit/gstack?style=flat-square)](https://github.com/TheAngryPit/gstack/blob/main/LICENSE)

Ask your OpenClaw agent to review a plan, check a pull request or reproduce a bug. One skill picks the right guide from [Garry Tan’s gstack](https://github.com/garrytan/gstack).

![The gstack factory with a red lobster claw](assets/banner.jpg)

## Why we maintain this

We want the full gstack workflow in OpenClaw without having to start Claude Code. Take code review. Your OpenClaw agent can ask a second session to check the diff and bring its findings back to the chat where you started.

**Once upstream gstack gives OpenClaw the same capabilities as Claude Code, we’ll stop maintaining this adaptation and point users to the upstream version.**

Found a gap? [Open an issue on our fork](https://github.com/TheAngryPit/gstack/issues) or [send a pull request](https://github.com/TheAngryPit/gstack/pulls). A small example that works in Claude Code and fails in OpenClaw is especially useful.

## Install

Run these commands on your OpenClaw Gateway host.

```sh
openclaw plugins install clawhub:@theangrypit/gstack-openclaw
openclaw skills info gstack-openclaw
```

Check the publisher and permissions before accepting. Follow any Gateway restart prompt, then check that your agent lists `gstack-openclaw` as eligible.

## Quick start

Select **gstack-openclaw** in a new chat. Try this first.

> “A discount disappears when I refresh the cart. Which guide would you use to check the proposed fix in a pull request? Stop after choosing.”

Expect **review**. It checks the diff for regressions and missing proof.

Choosing a guide works without a checkout, browser or credentials. To inspect the change, [connect the tools](#connect-the-tools) and point the agent to the diff.

## What to ask next

| Ask your agent | Guide |
| --- | --- |
| “Before we build coupons, what should happen when two discounts overlap?” | `plan-eng-review` |
| “Review this diff. Can a refresh still drop the discount?” | `review` |
| “Check the planned checkout layout before implementation.” | `plan-design-review` |
| “Run the release checks and open a PR. Stop before merge.” | `gstack-ship` |

Already working in Fuller Stack or Pstack Extras? Ask for the missing check in that conversation. Gstack brings the findings back to the same plan. Both plugins are optional.

## Connect the tools

The plugin ships the guides. Use authorized native actions, including the gateway browser, directly. Only for gstack shell helpers, follow the [OpenClaw setup guide](https://github.com/TheAngryPit/gstack/blob/main/docs/OPENCLAW.md) on the machine that runs them. Set `GSTACK_ROOT` to a trusted gstack checkout with `bin/` and `lib/` and check that the required helper exists. You can reuse an existing checkout. If your agent also lists `gstack`, select `gstack-openclaw` for this plugin.

Browser checks need a browser and an authorized target. Independent reviews need permission to start separate sessions and collect their results. If a tool is missing, ask which checks ran and which are still open.

The OpenClaw adapter is experimental. Keep your usual approvals in place. The bundle installs no browser, hooks or background service and grants no account access. Its design preview uses JavaScript to switch between local prototypes.

## Contribute

Tell us which workflow you tried, your OpenClaw and gstack versions, what you expected and what happened. Use a small test project and remove private URLs, tokens and conversation details. Reproductions, tests, documentation fixes and code are all welcome.

## Credits

[Garry Tan and the gstack contributors](https://github.com/garrytan/gstack/graphs/contributors) created the workflows and tools. [TheAngryPit](https://github.com/TheAngryPit/gstack) maintains this community adaptation for OpenClaw.

## Development

From a checkout of [TheAngryPit/gstack](https://github.com/TheAngryPit/gstack) with its Bun dependencies installed, build the bundle in a fresh temporary directory and inspect it before publishing.

```sh
bundle="$(bun openclaw/clawhub/build.mjs)"
bun openclaw/clawhub/check.mjs "$bundle"
clawhub package publish "$bundle" --family bundle-plugin --dry-run
```

The build uses the fork’s OpenClaw generator. Changes to a workflow belong in its source template. Rebuild the bundle to include them.

## License

[MIT](https://github.com/TheAngryPit/gstack/blob/main/LICENSE). Copyright © 2026 Garry Tan. The bundle includes the original license.
