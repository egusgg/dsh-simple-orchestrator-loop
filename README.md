<p align="center">
  <img src="icon.svg" width="72" height="72" alt="Simple orchestrator loop icon">
</p>

# Simple orchestrator loop for DeepSeek Harness

**The workflow you already use, in a simple automated loop.**

A lot of orchestration setups are built for hands-off runs, with node graphs, workflow files, and extra services that make it hard to step in once things start moving.

This plugin for [DeepSeek Harness](https://deepseek.com/en/harness/) is built for a different kind of work: keeping the loop small, familiar, and easy to steer.

You talk to one orchestrator. It does not write code itself. Instead, it takes one task at a time, briefs an **implementor** to build it, sends the diff to a **reviewer** in a fresh context, and commits once the check is clean. There is no new mental model to learn and no extra scaffolding to maintain. Each round tells you what changed and why, and when a task hits its retry cap or needs a judgment call, the loop pauses and asks you how to proceed.

Installing the plugin adds two interfaces to DeepSeek Harness:

- **Orchestrator mode in Agent Presets**, to run sessions in this loop.
- **A loop settings page**, to configure the retry cap, per-role models, and instructions.

## What that buys you

- **A read from a separate context.** The reviewer works from the task and the working tree rather than from the implementor's own session.
- **Verdict before commit.** A task is committed only after a round with no blocking findings and no reviewer scratch files left over.
- **One commit per task.** Each task lands as its own commit, and tasks are never batched into one diff.
- **Bounded rounds, then a decision.** Fix/verify runs a configurable number of times, then the orchestrator stops and asks you: accept the work with the standing findings, run more rounds, revert the task, or take over.
- **Per-role control.** Provider, model, reasoning effort, and each role's instructions are set in Settings and apply without a restart.
- **Nothing to maintain.** No dependencies, no build step. The files in the repository are the files that run.

## The loop

1. **Plan**: the orchestrator works on one task at a time, decomposing the request when it spans several deliverables.
2. **Implement**: it briefs the `implementor` with a self-contained task, which owns every code change for it.
3. **Review**: the `reviewer` inspects the implementor's working tree against the same task and reports blocking and non-blocking findings.
4. **Adjudicate**: valid blocking findings go back to the implementor, then the reviewer runs again.
5. **Commit**: after a round with no blocking findings and no scratch files left behind, the orchestrator commits that one task.

The fix/verify loop stops after a configurable number of rounds and asks you how to proceed, instead of looping forever or silently committing unfinished work.

## Presets

| Preset | Role |
| --- | --- |
| `simple-orchestrator-loop` | Plans, decomposes, briefs the pair, adjudicates findings, escalates at the cap, and commits. |
| `simple-orchestrator-loop-implementor` | Internal child role: implements one delegated task per call, verifies it, reports back. |
| `simple-orchestrator-loop-reviewer` | Internal child role: reviews the working tree, may create throwaway tests, never edits tracked code. |

The orchestrator gets the Standard toolset plus two delegation tools, `implementor` and `reviewer`. Both are backed by the shared subagent runtime: a call starts a background child and returns its name, and the completion notice arrives automatically.

## Settings

Everything is configured in **Settings → Loop**. Sessions started with another preset never read these values, and changes apply to the next prompt assembly or delegation without a restart.

| Setting | Default | Effect |
| --- | --- | --- |
| Maximum verify rounds per task | `2` | After this many failed reviewer rounds, the orchestrator stops and asks you what to do (`1`–`5`). |
| Implementor / reviewer provider, model, reasoning | inherit | The child's model route. Empty inherits the orchestrator session's route. Picked from the live model catalog. |
| Implementor / reviewer instructions | built in | The role brief appended to that child's system prompt on every request. |

## Install

### Requirements

- DeepSeek Harness `0.3.0-rc.2` or newer in the `0.3` line, with a web profile (Node.js 24.9 or newer). On DSH 0.2.x, stay on plugin version 1.0.5.
- `pnpm` on your `PATH` for the command-line install below.
- The model catalog available in the deployment, if you want to pick child models in Settings.

### From a checkout (recommended)

1. Clone this repository.
2. In DSH, open **Settings → Plugins → Add plugin** and select the checkout directory. A local directory install links the checkout, so later edits apply on restart.
3. Restart DSH when asked, then pick **Orchestrator mode** in the mode picker.

### From a packed tarball

1. Build the archive:

   ```sh
   npm run pack:dist
   ```

2. Install it into the profile you use, from the checkout:

   ```sh
   TGZ="$PWD/$(ls -t dist/*.tgz | head -n 1)"
   dsh plugin --profile web add -w "$TGZ"
   ```

3. Restart DSH, then pick **Orchestrator mode** in the mode picker.

## Use it

Pick **Orchestrator mode** as the mode for a session, then describe the task. The orchestrator reports after each round: what the implementor changed, the reviewer's verdict and findings, its adjudication, and the next action. It keeps going automatically and only asks you when it hits the loop cap or a genuinely ambiguous decision.

Small exceptions: the orchestrator may edit files directly when your current instruction explicitly says so (for example, "write the plan to PLAN.md"). That permission ends with that instruction. The next code change goes back through the pair.

## Behavior notes and limitations

- **Serial children.** The implementor and reviewer share the orchestrator's working directory, so they never run at the same time. Both tools are marked non-concurrent.
- **Reviewer scratch space.** The reviewer may create temporary tests in `.simple-orchestrator-loop-tmp/` and must remove them before reporting. The orchestrator checks `git status` before committing.
- **Instruction-enforced cap.** The verify-loop cap lives in the orchestrator's protocol text, not in a runtime counter.
- **Visible child presets.** DSH presets have no hidden flag, so the two child presets also appear in the mode picker. They work standalone but are meant to be delegated to.

## Development

The plugin has no dependencies and no build step. The files in the repository are the files that run.

```sh
npm run check       # parse every module and validate metadata
npm run pack:dist   # build dist/egusgg-dsh-simple-orchestrator-loop-<version>.tgz
```

After editing a linked checkout, restart DSH to load the new host and client modules.

## License

[MIT](LICENSE)
