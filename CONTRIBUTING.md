# Contributing

Thanks for helping. cheps is a port, so most changes belong in one of three places.

## Where a change goes

| You want to | Change |
| --- | --- |
| Improve a playbook, principle or skill that comes from pstack | Send it upstream to [cursor/plugins](https://github.com/cursor/plugins). cheps picks it up on the next rebuild. |
| Fix wording that still assumes Cursor, or a Claude Code name that is wrong | A rule in `tools/rewrites.mjs` |
| Change the router, the renames, or what the skill ships | `tools/build.mjs` |
| Change the Claude Code notes, the claude.ai fallbacks, or `make-bot-ui` | `src/` |

Never edit `cheps/` by hand. It is generated, and CI fails when it does not match a fresh build.

## Build and check

You need Node 22 or later and a checkout of upstream at the commit in `cheps/UPSTREAM`.

```bash
git clone https://github.com/cursor/plugins upstream
git -C upstream checkout "$(sed -n 's/^commit //p' cheps/UPSTREAM)"

node tools/build.mjs --upstream upstream           # rebuild cheps/
node tools/build.mjs --upstream upstream --check   # what CI runs
node --test src/overrides/*/scripts/test/*.test.mjs
```

Commit the rebuilt `cheps/` together with the change that caused it.

## Moving to a newer pstack

Check out a newer upstream commit and rebuild. The build stops when:

- **A rewrite rule matched nothing.** Upstream reworded that sentence. Update the rule's `from` text in `tools/rewrites.mjs`.
- **A Cursor name is left.** Upstream added Cursor-specific wording. Add a rule for it.
- **An upstream name is left.** A new place says pstack or poteto. Add it to `RENAMES` in `tools/build.mjs`.

Fix each one and build again until it passes, then try the skill in Claude Code before you open a pull request.

## Ground rules

- Keep the credit to pstack and its author. Do not remove `licenses/` or the notices.
- A rule must say why when the reason is not obvious from the text it replaces.
- Add an entry to `CHANGELOG.md`.

By contributing, you agree that your contribution is released under the MIT license.
