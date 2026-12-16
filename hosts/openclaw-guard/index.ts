import { lstat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { isAbsolute, join } from 'node:path';

type GuardApi = {
  pluginConfig: { root: string, stateRoot: string, agents: string[] };
  on(name: 'before_tool_call', handler: (
    event: {toolName: string, params: Record<string, unknown>},
    ctx: {agentId?: string}
  ) => Promise<unknown>): void;
};

const deny = (blockReason: string) => ({ block: true, blockReason });

function check(script: string, payload: object, stateRoot: string) {
  return new Promise<string>((resolve, reject) => {
    const child = execFile('/bin/bash', [script], {
      env: { PATH: process.env.PATH, HOME: process.env.HOME, GSTACK_STATE_ROOT: stateRoot },
      timeout: 2500, maxBuffer: 65536,
    }, (error, stdout) => error ? reject(error) : resolve(stdout));
    if (!child.stdin) return reject(new Error('Missing guard stdin'));
    child.stdin.on('error', reject);
    child.stdin.end(JSON.stringify(payload));
  });
}

export default {
  id: 'gstack-guard',
  register(api: GuardApi) {
    const { root, stateRoot, agents } = api.pluginConfig;
    if (!isAbsolute(root) || !isAbsolute(stateRoot) || !agents.length)
      throw new Error('Configure absolute gstack paths and explicit agents');
    api.on('before_tool_call', async ({ toolName, params }, ctx) => {
      if (!['exec', 'edit', 'write', 'apply_patch'].includes(toolName)) return;
      if (!ctx.agentId) return deny('Cannot determine gstack guard scope');
      if (!agents.includes(ctx.agentId)) return;
      const shell = toolName === 'exec';
      if (!shell) {
        try {
          await lstat(join(stateRoot, 'freeze-dir.txt'));
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
          return deny('Cannot determine freeze state');
        }
        if (toolName === 'apply_patch')
          return deny('A freeze is active. Use edit or write with an absolute path for each change.');
      }
      const target = shell ? params.command : params.path ?? params.file_path;
      if (typeof target !== 'string' || !target.trim()) return deny('Missing command or path');
      if (!shell && (!isAbsolute(target) || (params.path && params.file_path && params.path !== params.file_path)))
        return deny('Use one unambiguous absolute path for guarded edits');
      const script = shell ? 'careful/bin/check-careful.sh' : 'freeze/bin/check-freeze.sh';
      const payload = shell ? { tool_name: 'Bash', tool_input: { command: target } }
        : { tool_name: toolName === 'edit' ? 'Edit' : 'Write', tool_input: { file_path: target } };
      try {
        const raw = await check(join(root, script), payload, stateRoot);
        const result = JSON.parse(raw);
        if (Object.getPrototypeOf(result) === Object.prototype && !Object.keys(result).length) return;
        const hook = result.hookSpecificOutput;
        if (hook?.permissionDecision === 'ask') return { requireApproval: {
          title: 'Gstack command review', description: hook.permissionDecisionReason || 'Review command',
          allowedDecisions: ['allow-once', 'deny'],
        }};
        return deny(hook?.permissionDecisionReason || 'Unexpected gstack guard response');
      } catch {
        return deny('Gstack guard failed. Check the trusted installation and state root.');
      }
    });
  },
};
