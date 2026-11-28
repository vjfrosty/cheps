# Notice

cheps is released under the MIT license. See [`LICENSE`](LICENSE).

It is a port, so it contains work by three parties. Each keeps the copyright in its own part.

| Part | Copyright | License | Source |
| --- | --- | --- | --- |
| The Claude Code port: the build tools, the rewrite rules, the router `SKILL.md`, the Claude Code and claude.ai notes, the Claude Code version of `make-bot-ui`, and the changes made to the ported files | © 2026 Yasen Ivanov (vjfrosty) | MIT | this repository |
| pstack: the playbooks, principles, skills, agents and guide that cheps is ported from | © 2026 Lauren Tan (poteto) | MIT | <https://github.com/cursor/plugins/tree/main/pstack> |
| The `control-ui`, `control-cli` and `deslop` skills, from `cursor-team-kit` | © 2026 Cursor | MIT | <https://github.com/cursor/plugins/tree/main/cursor-team-kit> |

The original license files are kept unchanged in the skill's `licenses/` folder: `pstack.txt` and `cursor-team-kit.txt`. The skill's `UPSTREAM` file records the upstream commit it was built from.

## What was changed

The ported files are not the originals. The build rewrites Cursor tool names, paths and model names to their Claude Code equivalents, renames the skill and its entry points from pstack and poteto names to cheps names, and replaces `make-bot-ui` with a Claude Code version. The README lists the changes.

## Names and endorsement

cheps is unofficial. It is not affiliated with, sponsored by, or endorsed by Lauren Tan, Cursor, or Anthropic. "pstack", "poteto", "Cursor", "Claude" and "Claude Code" are used only to say where the work comes from and what it runs on. The MIT license does not grant rights to anyone's names, logos or trademarks, and cheps ships none of the upstream logos.

## If you share cheps

Keep `LICENSE` and the `licenses/` folder with any copy of the skill, changed or not. That is the whole condition.
