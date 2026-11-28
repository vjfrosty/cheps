# Changelog

## 0.1.0 (2026-11-28)

First release. Built from pstack 0.15.48, at cursor/plugins commit `b7b93c3`.

- All of pstack packed as one Claude Code skill, `cheps`, that routes to 62 sub-skills.
- Skills, agents and the guide rewritten for Claude Code: the `Agent` tool, `AskUserQuestion`, `Explore`, worktree isolation, `.claude/` paths and transcripts, and Claude Code models.
- Entry points renamed: `cheps-mode`, `cheps-help`, `setup-cheps`, `cheps-agent`. A task with no skill name goes to `cheps-mode`.
- Review panels use Fable, Opus and Sonnet, and judges are picked by model family.
- `control-ui`, `control-cli` and `deslop` bundled from `cursor-team-kit`.
- `make-bot-ui` ported: buttons start a local `claude -p` run or fire a cloud scheduled task.
- Fallbacks for claude.ai, where there are no subagents.
- A build that fails when a rewrite rule stops matching or an upstream name is left over.
