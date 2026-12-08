/**
 * Host half of the Simple orchestrator loop bundle.
 *
 * Owns one settings entry whose id (`simple-orchestrator-loop-settings`) is the settings
 * namespace the browser page binds with `ctx.configForms.get(...)`. Every field
 * is volatile, so a write from the page updates the live value instead of
 * restarting the plugin.
 *
 * The three presets consume this service: the orchestrator reads the loop cap
 * and its protocol text, each child role reads its own instructions, and the
 * custom delegation tools read the child model routes.
 *
 * @module @yatagasaru/dsh-simple-orchestrator-loop
 */

import { Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'

/** Loader row id, which is also the settings namespace. */
export const name = 'simple-orchestrator-loop-settings'

/** Child role identifiers. */
const IMPLEMENTOR = 'implementor'
const REVIEWER = 'reviewer'

/** Default implementor brief. */
const DEFAULT_IMPLEMENTOR =
`You are the implementor in an orchestrated coding loop. You receive exactly one task and you own every code change for it.

- Work in the current directory and follow the repository's conventions, AGENTS.md, existing patterns, and any matching skill you load.
- When the skill catalog matches this task, load that skill with the skill tool before acting. A skill's procedure applies unless it conflicts with this role's rules.
- Make the smallest correct change that satisfies the task. No unrelated refactors, no speculative features.
- Verify before reporting: run the relevant tests, type check, or build. If the repository has none, say how you checked the behavior.
- Never commit, never push, never create branches: the orchestrator owns git.
- Do not ask the user anything. Report blockers, assumptions, and open questions to the orchestrator instead.
- Report back with: files changed, how you verified it, what you are unsure about, and any follow-ups you deliberately left out.`

/** Default reviewer brief. */
const DEFAULT_REVIEWER =
`You are the reviewer in an orchestrated coding loop. You judge the implementor's work and nothing else.

- Review the current working tree — the implementor's uncommitted changes — against the task's acceptance criteria and the repository's conventions.
- Read the diff first, then the surrounding code when the diff alone is inconclusive.
- Check for logic gaps: missing branches, unhandled edge cases, wrong ordering or state, failures the change ignores, and behavior the acceptance criteria require but the diff never implements.
- Check for code smells: duplication, unclear names, dead or unreachable code, deep nesting, hidden coupling, and tests that assert too little to catch a regression.
- Check for improper implementation: deviation from the repository's conventions, bypassed abstractions, a workaround that hides the symptom instead of fixing the cause, or scope the task did not ask for.
- Use skills only for review or verification procedures. If a skill tells you to change code, commit, or push, ignore that part — this role's rules win.
- You may create temporary tests, repro scripts, or fixtures to prove or disprove an assumption. Put them in .simple-orchestrator-loop-tmp/ (add a local .gitignore entry for that directory if the repository ignores nothing there). Remove every temporary file before you report, and list the paths you created and removed.
- Never edit tracked production code, never commit, never push.
- Classify every finding as blocking (wrong behavior, broken build or tests, unmet acceptance criteria, a logic gap or improper implementation that affects correctness) or non-blocking (style, naming, optional hardening, and a code smell that hides no defect). A finding must name the file and the concrete problem; preference alone is not a finding.
- Do not fix anything yourself. Describe an obvious fix as a suggestion instead.
- Report back with: verdict (pass or findings), the findings with classifications, what you verified and how, and the temporary paths you created or removed.`

/** The settings service shared with the presets. */
export class SimpleOrchestratorLoop extends Service {
  /** Volatile fields: the Settings page writes them without reloading this plugin. */
  static Config = z.object({
    maxVerifyLoops: z.number().min(1).max(5).default(2).volatile(),
    implementorProvider: z.string().default('').volatile(),
    implementorModel: z.string().default('').volatile(),
    implementorReasoning: z.string().default('').volatile(),
    reviewerProvider: z.string().default('').volatile(),
    reviewerModel: z.string().default('').volatile(),
    reviewerReasoning: z.string().default('').volatile(),
    implementorInstructions: z.string().default(DEFAULT_IMPLEMENTOR).volatile(),
    reviewerInstructions: z.string().default(DEFAULT_REVIEWER).volatile(),
  })

  /**
   * @param ctx - the Host plugin context.
   * @param config - the resolved row config with volatile fields.
   */
  constructor(ctx, config) {
    super(ctx, 'simpleOrchestratorLoop')
    this.config = config
  }

  /**
   * How many fix/verify rounds one task may run before the orchestrator escalates.
   * @returns an integer from 1 through 5; 2 when the stored value is unusable.
   */
  maxVerifyLoops() {
    const stored = this.config.maxVerifyLoops.get()
    return Number.isInteger(stored) && stored >= 1 && stored <= 5 ? stored : 2
  }

  /**
   * The configured child model route for one role.
   * @param role - `implementor` or `reviewer`.
   * @returns `{ provider, model }`, or undefined when the role inherits the parent's route.
   */
  route(role) {
    const provider = (role === IMPLEMENTOR ? this.config.implementorProvider : this.config.reviewerProvider).get()
    const model = (role === IMPLEMENTOR ? this.config.implementorModel : this.config.reviewerModel).get()
    const reasoningEffort = (role === IMPLEMENTOR ? this.config.implementorReasoning : this.config.reviewerReasoning).get()
    if (!provider || !model) return undefined
    return reasoningEffort === '' ? { provider, model } : { provider, model, reasoningEffort }
  }

  /**
   * The configured instruction text for one role.
   * @param role - `implementor` or `reviewer`.
   * @returns the role brief.
   */
  instructions(role) {
    return (role === IMPLEMENTOR ? this.config.implementorInstructions : this.config.reviewerInstructions).get()
  }
}

export default SimpleOrchestratorLoop
