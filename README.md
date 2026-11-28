# cheps

Rigorous engineering workflows for Claude Code, packed as one skill.

cheps is an unofficial port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by poteto (Lauren Tan). pstack is written for Cursor. cheps rewrites it for Claude Code and renames it, so nobody mistakes it for the original. It is not affiliated with or endorsed by Cursor or the original author. The ideas, playbooks and principles are theirs. The port is mine.

## What you get

One skill, `cheps`, that routes to 62 sub-skills:

- **`cheps-mode`**: the main entry point. It matches your task to one of twenty-two playbooks (bug fix, feature, refactoring, perf, investigation, opening a PR, overnight runs, and more) and pulls in the other skills as the steps need them.
- **Workflow skills**: `unslop`, `tdd`, `swarm`, `arena`, `interrogate`, `architect`, `how`, `why`, `recall`, `reflect`, `statechart`, and others.
- **Twenty-four principles**: one short skill each, such as `principle-fix-root-causes` and `principle-prove-it-works`.
- **`control-ui`, `control-cli`, `deslop`**: from Cursor's `cursor-team-kit`, because the playbooks call them.
- **A guide**: `cheps/docs/guide/` walks through a first real task.

## Install

In Claude Code, copy the `cheps` folder into your skills folder:

```bash
git clone https://github.com/vjfrosty/cheps
cp -r cheps/cheps ~/.claude/skills/cheps
```

Use `.claude/skills/cheps` inside a repository to install it for that project only. Then start a new session.

Optionally make the two subagents real agent types:

```bash
cp ~/.claude/skills/cheps/agents/*.md ~/.claude/agents/
```

On claude.ai, build `cheps.zip` (see below) and upload it under Settings → Capabilities → Skills. claude.ai has no subagents, so cheps runs their steps inline and says so. Independent review and overnight runs need Claude Code.

## Use

```text
/cheps fix the scroll drift bug. repro first, then fix and verify.
/cheps setup-cheps
/cheps cheps-help which skill do i use to compare two designs?
/cheps unslop this paragraph
```

A task with no skill name goes to `cheps-mode`. Run `/cheps setup-cheps` once to choose models and a reasoning budget.

## What the port changes

| pstack on Cursor | cheps on Claude Code |
| --- | --- |
| `Task` subagents, `AskQuestion`, read-only mode | the `Agent` tool, `AskUserQuestion`, the `Explore` agent |
| Cursor cloud agents | subagents in their own git worktree |
| `.cursor/` paths and transcripts | `.claude/` paths and transcripts |
| Cursor model slugs, with a Gemini seat on review panels | Claude Code models (`opus xhigh`), with Sonnet in that seat |
| A judge from another vendor | a judge from another model family, which is a weaker check, and the skill says so |
| `make-bot-ui` wakes a Cursor Automations webhook | `make-bot-ui` starts a local `claude -p` run or fires a cloud scheduled task |
| `/poteto-mode`, `/setup-pstack`, `poteto-agent` | `/cheps cheps-mode`, `/cheps setup-cheps`, `cheps-agent` |

Steps that need a Cursor-only feature, such as Cursor Automations, are skipped with a one-line note.

## Rebuild from upstream

`cheps/` is generated. Do not edit it by hand.

```bash
git clone https://github.com/cursor/plugins upstream
node tools/build.mjs --upstream upstream          # writes cheps/
node tools/build.mjs --upstream upstream --zip    # also writes cheps.zip for claude.ai
```

- `tools/rewrites.mjs` holds the Cursor-to-Claude-Code rules.
- `tools/build.mjs` applies them, renames the entry points, and writes the router `cheps/SKILL.md`.
- `src/` holds what this port wrote from scratch: the Claude Code notes, the claude.ai fallbacks, and the Claude Code version of `make-bot-ui`.
- `cheps/UPSTREAM` records the upstream commit the skill was built from.

The build fails when a rule stops matching or a Cursor or pstack name is left over, so an upstream change cannot slip through unported. When that happens, fix the rule in `tools/rewrites.mjs` and build again.

## License

MIT. See [`LICENSE`](LICENSE). The upstream notices are kept in [`cheps/licenses/`](cheps/licenses/): pstack is © Lauren Tan, and the `cursor-team-kit` skills are © Cursor.
