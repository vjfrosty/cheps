# 🥔 cheps

<img src="assets/logo.png" alt="cheps logo: a box of fries with a terminal prompt" width="160">

Rigorous engineering workflows for Claude Code, packed as one skill.

> 🥔 → 🍟 **pstack is poteto's stack. cheps is what you get when you slice that potato and fry it for Claude Code.** Same potato, different kitchen.

`claude-code` · `claude-skill` · `agent-skills` · `ai-agents` · `subagents` · `developer-workflow` · `code-quality` · `code-review` · `tdd` · `pstack` · `potato`

**Port by Yasen Ivanov ([vjfrosty](https://github.com/vjfrosty))** · based on [pstack](https://github.com/cursor/plugins/tree/main/pstack) by poteto (Lauren Tan) · [MIT license](LICENSE)

cheps is an unofficial port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by poteto (Lauren Tan). pstack is written for Cursor. cheps rewrites it for Claude Code and renames it, so nobody mistakes it for the original. It is not affiliated with or endorsed by Cursor or the original author. The ideas, playbooks and principles are theirs. The port is mine.

## What you get

One skill, `cheps`, that routes to 62 sub-skills:

- **`cheps-mode`**: the main entry point. It matches your task to one of twenty-two playbooks (bug fix, feature, refactoring, perf, investigation, opening a PR, overnight runs, and more) and pulls in the other skills as the steps need them.
- **Workflow skills**: `unslop`, `tdd`, `swarm`, `arena`, `interrogate`, `architect`, `how`, `why`, `recall`, `reflect`, `statechart`, and others.
- **Twenty-four principles**: one short skill each, such as `principle-fix-root-causes` and `principle-prove-it-works`.
- **`control-ui`, `control-cli`, `deslop`**: from Cursor's `cursor-team-kit`, because the playbooks call them.
- **A guide**: `cheps/docs/guide/` walks through a first real task.

## Install

### As a plugin

In Claude Code:

```text
/plugin marketplace add vjfrosty/cheps
/plugin install cheps@vjfrosty-plugins
```

This installs the skill and both subagents (`cheps:cheps-agent`, `cheps:comment-sicko`). The command is `/cheps:cheps <name>`. Bare `/cheps` also works when no other command uses that name. If you copied cheps by hand before, delete `~/.claude/skills/cheps` so you don't end up with two `cheps` skills.

### By hand

Copy the `cheps` folder into your skills folder:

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

## What changed from pstack

| pstack on Cursor | cheps on Claude Code |
| --- | --- |
| A plugin with 59 separate skills | One skill, `cheps`, that routes to 62 sub-skills |
| `/poteto-mode`, `/setup-pstack`, `poteto-agent` | `/cheps cheps-mode`, `/cheps setup-cheps`, `cheps-agent` |
| `Task` subagents, `AskQuestion`, read-only mode | The `Agent` tool, `AskUserQuestion`, the `Explore` agent |
| Cursor cloud agents | Subagents in their own git worktree |
| `.cursor/` paths, rules and transcripts | `.claude/` paths, rules and transcripts |
| Cursor model slugs, with a Gemini seat on review panels | Claude Code models (`opus xhigh`), with Sonnet in that seat |
| A judge from another vendor | A judge from another model family |
| Cursor's `/loop`, Plan Mode, Custom Modes, `create-skill` | Claude Code's `/loop`, plan mode, a loaded skill, `skill-creator` |
| `deslop`, `control-ui`, `control-cli` need a second plugin | Bundled |
| `make-bot-ui` wakes a Cursor Automations webhook | `make-bot-ui` starts a local `claude -p` run or fires a cloud scheduled task |
| Cursor's app data in the disk cleanup step | Old Claude Code transcripts |
| A README and guide about Cursor | A guide rewritten for Claude Code |

Added, with no pstack equivalent:

- **`docs/harness/claude-ai.md`**: how each subagent, shell, browser and PR step runs on claude.ai, where there is no coding agent.
- **`docs/harness/claude-code.md`**: short notes on subagents, models and skipped steps.
- **A build that checks itself**: it fails when a rule stops matching or a Cursor or pstack name is left over.

## Why it works on Claude Code

pstack is mostly instructions, not code. Its skills are Markdown files in the open Agent Skills format, which Claude Code reads natively. What ties pstack to Cursor is the names it uses for the things an agent does. Claude Code has an equivalent for nearly every one:

- **Spawning helpers.** pstack's playbooks hand work to subagents, in parallel and in the background. Claude Code's `Agent` tool does the same, with `Explore` for read-only work and worktree isolation in place of a cloud machine per agent.
- **Picking a model per role.** pstack sends code, judgment and review to different models. Claude Code's `Agent` tool takes a model and an effort level per call, so the same roles map to Fable, Opus, Sonnet and Haiku.
- **Remembering settings.** Cursor loads always-applied rules. Claude Code loads every file in `~/.claude/rules/` into each new session, so `setup-cheps` writes its model choices there.
- **Reading its own history.** `recall`, `reflect` and the audit skills read past transcripts. Claude Code keeps them as files under `~/.claude/projects/`, so those skills still work.
- **Running long jobs.** Overnight playbooks need a wake mechanism and a machine that stays on. Claude Code has `/loop`, scheduled tasks and cloud sessions.
- **One skill instead of many.** A skill can load more files as it needs them. `cheps/SKILL.md` is a short router that reads the right sub-skill on demand, so 62 skills cost one entry in your skill list.

Two things are weaker than on Cursor, and the skill says so when they matter:

- **Second opinions come from another Claude model, not another vendor.** Every model in Claude Code is Claude, so a review panel is less varied.
- **Cursor-only features are skipped.** A step that needs Cursor Automations or Bugbot setup writes one line saying it was skipped, then carries on.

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

[`CONTRIBUTING.md`](CONTRIBUTING.md) says where each kind of change goes, and [`CHANGELOG.md`](CHANGELOG.md) lists releases.

The build fails when a rule stops matching or a Cursor or pstack name is left over, so an upstream change cannot slip through unported. When that happens, fix the rule in `tools/rewrites.mjs` and build again.

## Credits

- 🍟 **Yasen Ivanov ([vjfrosty](https://github.com/vjfrosty))**: the Claude Code port. That covers the build tools, the rewrite rules, the single-skill router, the Claude Code and claude.ai notes, and the Claude Code version of `make-bot-ui`.
- 🥔 **[poteto](https://x.com/poteto) (Lauren Tan)**: [pstack](https://github.com/cursor/plugins/tree/main/pstack), the original work. The playbooks, principles, skills and guide are theirs.
- **[Cursor](https://github.com/cursor/plugins)**: the `control-ui`, `control-cli` and `deslop` skills, from `cursor-team-kit`.

cheps is unofficial. It is not affiliated with or endorsed by Cursor, the original author, or Anthropic.

## License

[MIT](LICENSE). You can use, change, share and sell it, as long as copies keep the license and copyright notices. It comes with no warranty.

[`NOTICE.md`](NOTICE.md) says who owns which part. The upstream notices are kept in [`cheps/licenses/`](cheps/licenses/): pstack is © Lauren Tan, and the `cursor-team-kit` skills are © Cursor. The port is © Yasen Ivanov.
