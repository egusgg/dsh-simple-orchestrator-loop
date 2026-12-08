/**
 * Preset half: the implementor's and the reviewer's role brief.
 *
 * One module, mounted once in each child preset with `role` set, so each child
 * reads its own settings text. The text is a function over the Host settings
 * entry, so edits apply to the next prompt assembly.
 *
 * @module @yatagasaru/dsh-simple-orchestrator-loop/prompt-role
 */

import z from '@deepseek-ai/schemastery'

/** `simpleOrchestratorLoop` is the Host service the profile row provides. */
export const inject = ['systemPrompt', 'simpleOrchestratorLoop']

/** Which role this mount plays. */
export const Config = z.object({
  role: z.union([z.const('implementor'), z.const('reviewer')]),
})

/**
 * Register this role's brief for the child agent scope.
 * @param ctx - the preset-scoped context of one child session.
 * @param config - the row config naming the role.
 */
export function apply(ctx, config) {
  ctx.effect(() => ctx.systemPrompt.section({
    name: `simple-orchestrator-loop:role-${config.role}`,
    order: 100,
    text: () => ctx.simpleOrchestratorLoop.instructions(config.role).trim(),
    interpolate: false,
  }), `simple-orchestrator-loop: ${config.role} brief`)
}
