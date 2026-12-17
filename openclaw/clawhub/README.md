# Gstack for OpenClaw

[![CI](https://img.shields.io/github/actions/workflow/status/TheAngryPit/gstack/free-tests.yml?branch=main&style=flat-square&label=ci)](https://github.com/TheAngryPit/gstack/actions/workflows/free-tests.yml)
[![License](https://img.shields.io/github/license/TheAngryPit/gstack?style=flat-square)](https://github.com/TheAngryPit/gstack/blob/main/LICENSE)

![Gstack for OpenClaw. Plan, review and ship software.](assets/banner.jpg)

Use one OpenClaw skill to pick the right [gstack](https://github.com/garrytan/gstack) workflow for a plan, a pull request or a release. The plugin includes the guides. Workflows that run commands also need a trusted local gstack installation.

**Garry Tan and the gstack contributors** created the workflows and the underlying tools. TheAngryPit maintains this community adaptation for OpenClaw.

## Install

On the machine running your Gateway, install the bundle from ClawHub.

```sh
openclaw plugins install clawhub:@theangrypit/gstack-openclaw
openclaw skills info gstack-openclaw
```

Check the publisher and the requested capabilities before accepting. If OpenClaw says the change takes effect on the next Gateway start, wait for that start and check again. Look for an eligible skill named `gstack-openclaw` on your agent.

## Quick start

In a fresh OpenClaw conversation, try this without giving the agent a repository or credentials.

> Use gstack-openclaw. I want a bug report on the checkout page without changing anything. Which workflow fits? Don't start it.

The answer should be **qa-only**. The regular **qa** workflow can edit code. Choosing a guide needs no browser, command execution or second agent.

## Pick the right check

| What you want | Guide | What to expect |
| --- | --- | --- |
| Find holes in a design before coding | plan-eng-review | Failure cases and decisions that affect the implementation |
| Check a branch before landing | review | Findings tied to changes and a record of what was checked |
| Reproduce a bug without fixing it | qa-only | Steps, observed behavior and evidence |
| Prepare a pull request | gstack-ship | Checks and an explicit account of actions taken, within the scope you granted |

The catalog opens one guide at a time. If Pstack already owns the work, ask for a specific check and bring the findings back to that session. Fuller Stack and Pstack Extras are optional.

## Run a workflow

For shell steps, follow the [gstack setup instructions](https://github.com/TheAngryPit/gstack/blob/main/docs/OPENCLAW.md) on the execution host. Set `GSTACK_ROOT` in the agent’s execution environment to your trusted checkout containing `bin/` and `lib/`. Check that the selected helper exists before running it. An existing native registration can use the same checkout.

Browser tests need a browser and an authorized target. Independent reviews need permission to start and collect separate sessions. When a tool is missing, ask which part of the review ran and which part remains unverified.

## What gets installed

The bundle adds one entry and its reference files. It does not install a browser, start a background service, register enforcement hooks or grant access to accounts. The bundled design preview includes a JavaScript variant switcher for local prototypes.

The OpenClaw host adapter is experimental. Keep your normal tool permissions and review gates. If another agent also provides a skill named `gstack`, use `gstack-openclaw` to select this bundle.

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
