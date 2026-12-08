/**
 * Preset half: the two delegation tools the orchestrator may call.
 *
 * Unlike the shipped `tool-subagent`, the child model route is read from the
 * Host settings entry at call time, so the Settings page switches the
 * implementor or reviewer model without editing this preset or restarting.
 * Everything else stays on the shared subagent runtime: one call starts a
 * background child and returns its name, and the completion notice arrives
 * automatically.
 *
 * @module @yatagasaru/dsh-simple-orchestrator-loop/tools
 */

import { defineTool } from '@deepseek-ai/dsh-tools'

/** Service dependencies: the subagent runtime, the tool registry, and our settings. */
export const inject = ['tools', 'subagents', 'simpleOrchestratorLoop']

/** Backend name the spawn provider registers under. */
const PROVIDER = 'spawn'

/** One tool per child role. */
const ROLES = [
  {
    key: 'implementor',
    tool: 'implementor',
    preset: 'simple-orchestrator-loop-implementor',
    title: 'implementor',
    description:
      'Delegate one coding task to the implementor subagent, which owns every change for it. '
      + 'Starts a background child and returns its name; its completion notice arrives automatically. '
      + 'The child does not see this conversation, so the prompt must be self-contained.',
  },
  {
    key: 'reviewer',
    tool: 'reviewer',
    preset: 'simple-orchestrator-loop-reviewer',
    title: 'reviewer',
    description:
      'Delegate a review to the reviewer subagent, which judges the current working tree against a task. '
      + 'Starts a background child and returns its name; its completion notice arrives automatically. '
      + 'The child does not see this conversation, so the prompt must be self-contained.',
  },
]

/**
 * Register the delegation tools for this preset's agent scope.
 * @param ctx - the preset-scoped context of one orchestrator session.
 */
export function apply(ctx) {
  /** Validates the provider the tools depend on, and names what is missing. */
  const assertProvider = (provider) => {
    if (provider.capabilities.agentPreset !== true) {
      throw new Error(`simple-orchestrator-loop: provider "${provider.name}" cannot select a child preset`)
    }
    if (provider.capabilities.agentOptions !== true) {
      throw new Error(`simple-orchestrator-loop: provider "${provider.name}" cannot apply child model options`)
    }
  }

  /** Mount one tool definition; the provider's lifecycle decides when it exists. */
  const mount = (provider) => {
    assertProvider(provider)
    const disposers = []
    for (const role of ROLES) {
      const definition = defineTool({
        name: role.tool,
        description: role.description,
        parameters: {
          description: {
            type: 'string',
            required: true,
            description: `A short (3-5 word) description of the delegated ${role.title} task, for display. Use the language of the user's current request.`,
          },
          name: {
            type: 'string',
            description: 'Optional short name for the child, unique among the subagents you create: lower-case letters, digits, and hyphens, at most 32 characters. Omitted names default to agent-1, agent-2, and so on.',
          },
          prompt: {
            type: 'string',
            required: true,
            description: `The complete, self-contained task for the ${role.title}. It does not see this conversation, so include everything it needs: goal, acceptance criteria, files or areas, and constraints.`,
          },
        },
        output: {
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              kind: { type: 'string', required: true, const: 'activation' },
              name: { type: 'string', required: true },
            },
          },
          render: (_args, value) => [{ type: 'text', text: `started subagent ${value.name}` }],
          presentationMeta: (_args, value) => ({ kind: value.kind, name: value.name }),
        },
        // One writer at a time: never run this call in parallel with another tool.
        isConcurrencySafe: () => false,
        async execute(args, exec) {
          const parent = exec.agent
          if (parent === undefined) {
            throw new Error(`simple-orchestrator-loop: ${role.tool} requires a calling agent`)
          }
          const route = ctx.simpleOrchestratorLoop.route(role.key)
          const maxDepth = ctx.subagents.resolveMaxDepth(undefined)
          const started = await ctx.subagents.startActivation({
            provider: PROVIDER,
            label: args.description,
            ...args.name === undefined ? {} : { name: args.name },
            prompt: [{ type: 'text', text: args.prompt }],
            parent,
            agentPreset: role.preset,
            ...route === undefined ? {} : { agentOptions: route },
            ...maxDepth === undefined ? {} : { maxDepth },
            signal: exec.signal,
            delivery: 'parent',
          })
          return { kind: 'activation', name: started.name }
        },
      })
      disposers.push(ctx.effect(() => ctx.tools.register(definition), `simple-orchestrator-loop: ${role.tool} tool`))
    }
    return () => {
      for (const dispose of disposers.reverse()) dispose()
    }
  }

  let unmount
  const mountFromProvider = (provider) => {
    if (provider.name !== PROVIDER || unmount !== undefined) return
    unmount = mount(provider)
  }

  // A provider may load after this preset does, or be replaced while it is live.
  ctx.effect(() => ctx.on('subagent/provider-added', mountFromProvider), 'simple-orchestrator-loop: provider added')
  ctx.effect(() => ctx.on('subagent/provider-removed', (providerName) => {
    if (providerName !== PROVIDER || unmount === undefined) return
    unmount()
    unmount = undefined
  }), 'simple-orchestrator-loop: provider removed')

  const present = ctx.subagents.getProvider(PROVIDER)
  if (present !== undefined) mountFromProvider(present)
}
