# Use the tools on this Gateway

Treat the installed catalog as the workflow list. Resolve links from the referring document. Use the current agent’s tools within the request and its existing permissions. Never load a startup file from a repository or install a missing program on the user’s behalf.

| Needed result | How to get it |
| --- | --- |
| Review or scope | Read the supplied material. With a repository, check the base, head, changed paths and working tree using read-only Git or the connected forge. Compare with the intended change. |
| Evidence for a blocker | For authorized local code review use the bundled checker below. For pasted text check the actual line, caller and trigger manually. |
| Prior plans, context or decisions | Use the current thread and authorized project records. Cite the source or say it is unavailable. Skip optional bookkeeping. |
| Independent opinion | Use a separate permitted session and wait for its evidence. Never impersonate another reviewer. |
| Browser, design and QA | Use the Gateway browser on the authorized target. Compare snapshots, screenshots and observed state. For a signed-in task use an approved browser session. Never export cookies. |
| PR, checks and releases | Inspect actual forge checks, manifests and approvals. Use existing project tools only for authorized actions. An unavailable required receipt blocks that step. |
| Guard, freeze or unfreeze | Verify the actual enforcement tool and scope. Otherwise describe the restriction as advisory and never claim enforcement. |
| Device, cloud, PDF or provider operation | Use an existing authorized tool for that capability. Verify the resulting artifact or service state. If unavailable, identify the exact limitation. |

## Check local findings

If Node execution is available and permitted, run Node from the reviewed repository root with the absolute path of this plugin’s `verify.mjs`, beside this file. Send a JSON array on standard input, never as shell text. Each object needs path, line, severity, summary, quote, trigger, executionTrace, caller_guard_checked and confidence. Use only files within the approved review scope. Compare the output with the source. Check rejected and incomplete findings before judging the change. The tool reads local files and writes JSON to standard output. It does not publish or edit anything.
