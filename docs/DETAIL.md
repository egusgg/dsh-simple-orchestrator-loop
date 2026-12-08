# Simple orchestrator loop

Adds one selectable agent preset, **Simple orchestrator loop**, that runs a coding task through two child agents instead of writing the code itself.

## What it composes

| Preset | Role |
|---|---|
| `simple-orchestrator-loop` | Plans, decomposes, briefs the pair, adjudicates findings, escalates at the cap, and commits. |
| `simple-orchestrator-loop-implementor` | Child role: implements one delegated task per call, verifies it, reports back. |
| `simple-orchestrator-loop-reviewer` | Child role: reviews the implementor's working tree, may create throwaway tests, never edits tracked code. |

The orchestrator gets the Standard toolset plus two delegation tools, `implementor` and `reviewer`. Every fix — including small ones — goes through the pair unless the user's current instruction explicitly tells the orchestrator to edit directly; that permission ends with that instruction. One task per loop, one commit per task.

## Settings

**Settings → Simple orchestrator loop** edits only this mode's Host entry; sessions started with another preset never read it.

- **Maximum verify rounds per task** — after this many failed reviewer rounds the orchestrator stops and asks the user how to proceed.
- **Implementor / reviewer provider and model** — picked from the live model catalog; empty inherits the orchestrator session's model. The choice is read at each delegation, so it applies to the next child without a restart.
- **Implementor / reviewer instructions** — appended to that child's system prompt on every request.

## Behavior notes

- Children share the orchestrator's working directory. Never run an implementor and a reviewer at once; the orchestrator's protocol forbids it and both tools are marked non-concurrent.
- The reviewer's scratch files live in `.simple-orchestrator-loop-tmp/` and must be removed before it reports; the orchestrator checks `git status` before committing.
- The loop cap is enforced by the orchestrator's instructions, not by a runtime counter.
- The two child presets are selectable from the mode picker as well, because presets have no hidden flag. They work standalone but are meant to be delegated to.
- This preset is a copy of Standard, so it does not pick up later changes to the shipped Standard preset automatically.
