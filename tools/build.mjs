#!/usr/bin/env node

// Builds cheps/, one Agent Skill for Claude Code, from a checkout of https://github.com/cursor/plugins.
//
//   node tools/build.mjs --upstream ../plugins          write cheps/
//   node tools/build.mjs --upstream ../plugins --zip    also write cheps.zip for claude.ai
//   node tools/build.mjs --upstream ../plugins --check  fail if cheps/ is out of date
//
// Three passes over pstack's skills, agents and guide:
//   1. rewrites.mjs turns Cursor wording into Claude Code wording.
//   2. RENAMES gives the skill and its entry points their cheps names.
//   3. Relative links to upstream files the skill leaves out point at GitHub.
// The build fails when a rewrite rule matches nothing or an upstream name is left over, so a change upstream cannot
// slip through unported.

import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve as absolute, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { CURSOR_OK, LEFTOVERS, rewrite, slashRule } from "./rewrites.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const flag = process.argv.indexOf("--upstream");
if (flag < 0 || !process.argv[flag + 1]) {
  console.log("usage: node tools/build.mjs --upstream <checkout of cursor/plugins> [--zip | --check]");
  process.exit(1);
}
const UPSTREAM = absolute(process.argv[flag + 1]);
const PSTACK = join(UPSTREAM, "pstack");
const SKILLS = join(PSTACK, "skills");
const KIT = join(UPSTREAM, "cursor-team-kit");
// pstack's playbooks call these cursor-team-kit skills by name, so cheps carries them.
const KIT_SKILLS = ["control-ui", "control-cli", "deslop"];
const SRC = join(ROOT, "src");
// A folder here replaces the upstream skill's whole folder, for a skill no line-by-line rewrite can port.
const OVERRIDES = join(SRC, "overrides");
const OVERRIDDEN = readdirSync(OVERRIDES);
const NAME = "cheps";
const OUT = join(ROOT, NAME);
const NOTES = "docs/harness/claude-code.md";
const CLAUDE_AI = "docs/harness/claude-ai.md";
const GITHUB = "https://github.com/cursor/plugins";
const LINK = /\]\(([^)\s]+)\)/g;
const ENTRY = ["poteto-mode", "poteto-help", "setup-pstack"];

// Upstream name → cheps name. Applied to paths and to text, longest first.
// A bare `pstack` in a GitHub URL or a test fixture path is upstream's own path, so it stays.
const RENAMES = [
  [/@cursor-skill\/poteto-mode-tools/g, "@cheps-skill/cheps-mode-tools"],
  [/poteto-mode/g, "cheps-mode"],
  [/poteto-help/g, "cheps-help"],
  [/poteto-agent/g, "cheps-agent"],
  [/setup-pstack/g, "setup-cheps"],
  [/Poteto mode/g, "Cheps mode"],
  [/Poteto subagent/g, "Cheps subagent"],
  [/Poteto help/g, "Cheps help"],
  [/poteto's agent style/g, "A rigorous agent style"],
  [/Use for poteto, /g, "Use for "],
  // cheps does not ship upstream's README, so the pointer to it goes to the guide alone.
  [/The \[README\]\([^)]*\) and \[guide page 1\]\(([^)]*)\) have the details\./g, "[Guide page 1]($1) has the details."],
  [/(?<!main\/)(?<!plugins\/)\bpstack\b/g, NAME],
];
const rename = (text) => RENAMES.reduce((value, [from, to]) => value.replace(from, to), text);
// Outside these contexts, an upstream name left in the skill is a miss.
const UPSTREAM_NAME = /poteto|\bpstack\b/i;
const UPSTREAM_OK = /cursor\/plugins|plugins\/pstack|by poteto|poteto's pstack|x\.com\/poteto/i;

// Bundle paths always use `/`, so the rules in rewrites.mjs match on Windows too.
const bundlePath = (from, path) => relative(from, path).split(sep).join("/");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

function frontmatter(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const field = (key) => block.match(new RegExp(`^${key}:(.*)$`, "m"))?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  // A folded or literal scalar (`description: >-`) continues on the indented lines below it.
  const folded = block.match(/^description:\s*[>|][+-]?\s*\n((?:[ \t]+.*\n?)+)/m)?.[1];
  const description = folded ? folded.split("\n").map((line) => line.trim()).filter(Boolean).join(" ") : (field("description") ?? "");
  return { name: field("name"), description };
}

const fail = (lines) => {
  for (const line of lines) console.log(`FAIL ${line}`);
  if (lines.length > 0) process.exit(1);
};

if (!existsSync(SKILLS) || !existsSync(KIT)) fail([`${UPSTREAM} is not a checkout of cursor/plugins: pstack/skills or cursor-team-kit is missing`]);
const version = JSON.parse(readFileSync(join(PSTACK, "plugin.json"), "utf8")).version;
let commit = "unknown";
try {
  commit = execFileSync("git", ["-C", UPSTREAM, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
} catch {}

const skillNames = readdirSync(SKILLS).filter((name) => existsSync(join(SKILLS, name, "SKILL.md")));
const problems = [];
for (const name of ENTRY) if (!skillNames.includes(name)) problems.push(`entry skill ${name} is missing upstream`);
for (const name of KIT_SKILLS) if (skillNames.includes(name)) problems.push(`cursor-team-kit skill ${name} collides with a pstack skill`);
fail(problems);

// 0. Collect.
const copies = [
  ...walk(SKILLS).filter((path) => !OVERRIDDEN.some((name) => path.startsWith(`${join(SKILLS, name)}${sep}`))),
  ...walk(join(PSTACK, "agents")),
  ...walk(join(PSTACK, "docs/guide")),
  join(PSTACK, "LICENSE"),
];
// The statechart test corpus is upstream's developer tests: 377 fixture files the skill never reads, enough to push the
// plugin past the directory's 512-file limit.
const DEV_ONLY = /^skills\/statechart\/scripts\/test\//;
const files = new Map(copies.map((path) => [bundlePath(PSTACK, path), file(path)]).filter(([path]) => !DEV_ONLY.test(path)));
for (const path of walk(OVERRIDES)) files.set(posix.join("skills", bundlePath(OVERRIDES, path)), file(path));

// 1. Cursor wording → Claude Code wording.
const REWRITABLE = /^((skills|agents)\/.*\.(md|sh)|docs\/guide\/.*\.md)$/;
const texts = new Map([...files].filter(([path]) => REWRITABLE.test(path)).map(([path, { bytes }]) => [path, bytes.toString("utf8")]));
const missed = rewrite(texts, [slashRule([...skillNames, ...KIT_SKILLS])]);
const leftovers = [];
for (const [path, text] of texts) {
  if (!path.endsWith(".md")) continue;
  text.split("\n").forEach((line, i) => {
    if (LEFTOVERS.some((re) => re.test(line)) || (/\bcursor\b/i.test(line) && !CURSOR_OK.test(line))) leftovers.push(`Cursor name left: ${path}:${i + 1}: ${line.slice(0, 140)}`);
  });
}
fail([...missed.map((rule) => `rewrite matched nothing: ${String(rule.from).slice(0, 100)}`), ...leftovers]);

// The notes this repository wrote are already in Claude Code terms. They take the rename pass only.
texts.set(NOTES, readFileSync(join(SRC, "claude-code.md"), "utf8"));
texts.set(CLAUDE_AI, readFileSync(join(SRC, "claude-ai.md"), "utf8"));
for (const path of [NOTES, CLAUDE_AI]) files.set(path, { bytes: Buffer.alloc(0), executable: false });

// 3 runs before 2, while paths still match upstream: a link to an upstream file the skill leaves out goes to GitHub.
const has = (path) => files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`));
for (const [path, text] of texts) {
  if (!path.endsWith(".md")) continue;
  texts.set(
    path,
    text.replace(LINK, (link, href) => {
      const target = href.replace(/[#?].*/, "");
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) return link;
      const resolved = posix.join(posix.dirname(path), target).replace(/\/$/, "");
      if (resolved.startsWith("..") || has(resolved) || !existsSync(join(PSTACK, resolved))) return link;
      const kind = statSync(join(PSTACK, resolved)).isDirectory() ? "tree" : "blob";
      return `](${GITHUB}/${kind}/main/pstack/${resolved}${href.slice(href.search(/[#?]|$/))})`;
    }),
  );
}

// 2. Upstream names → cheps names, in text and in paths.
const CREDIT = `> Adapted from [pstack](${GITHUB}/tree/main/pstack) by poteto (Lauren Tan), MIT. cheps is an unofficial port for Claude Code.\n\n`;
const renamed = new Map();
const unported = [];
// Scripts and manifests carry upstream names too, in package names and marker files.
const SCRIPT = /\.(ts|mjs|js|json|lock|tsv|html)$/;
for (const [path, entry] of files) {
  const target = rename(path);
  const script = !texts.has(path) && SCRIPT.test(path);
  if (texts.has(path) || script) {
    let text = rename(texts.get(path) ?? entry.bytes.toString("utf8"));
    if (path === "docs/guide/README.md") text = text.replace(/^(# [^\n]*\n\n)/, `$1${CREDIT}`);
    text.split("\n").forEach((line, i) => {
      if (UPSTREAM_NAME.test(line) && !UPSTREAM_OK.test(line)) unported.push(`upstream name left: ${target}:${i + 1}: ${line.slice(0, 140)}`);
    });
    entry.bytes = Buffer.from(text);
  }
  renamed.set(target, entry);
}
fail(unported);

for (const name of KIT_SKILLS) {
  for (const path of walk(join(KIT, "skills", name))) renamed.set(posix.join("skills", bundlePath(join(KIT, "skills"), path)), file(path));
}
renamed.set("licenses/pstack.txt", renamed.get("LICENSE"));
renamed.delete("LICENSE");
renamed.set("licenses/cursor-team-kit.txt", file(join(KIT, "LICENSE")));
renamed.set("LICENSE", file(join(ROOT, "LICENSE")));
renamed.set("NOTICE.md", file(join(ROOT, "NOTICE.md")));

// The router. Sub-skill descriptions are read after the rewrite and rename passes, so the tables match the files.
const described = (dir) => ({ dir, ...frontmatter(renamed.get(`skills/${dir}/SKILL.md`).bytes.toString("utf8")) });
const all = [...new Set([...renamed.keys()].map((path) => path.match(/^skills\/([^/]+)\/SKILL\.md$/)?.[1]).filter(Boolean))].sort().map(described);
fail(all.filter(({ dir, name }) => dir !== name).map(({ dir, name }) => `skills/${dir}/SKILL.md has name ${JSON.stringify(name)}`));
const entry = ENTRY.map(rename);
const cell = (text) => text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const row = ({ dir, description }) => `| [\`${dir}\`](skills/${dir}/SKILL.md) | ${cell(description)} |`;
const table = (rows) => `| skill | use it for |\n| --- | --- |\n${rows.map(row).join("\n")}`;
const isKit = ({ dir }) => KIT_SKILLS.includes(dir);
const isPrinciple = ({ dir }) => dir.startsWith("principle-");

const SKILL = `---
name: ${NAME}
description: "cheps: rigorous engineering workflows for Claude Code. Playbooks for bug fixes, features, refactors, perf work, investigations, PRs and overnight runs, plus engineering principles, prose unslopping, TDD, review and verification skills. Use when the user says cheps or /cheps, names a cheps skill (unslop, tdd, interrogate, swarm, arena, statechart, why, how, reflect, recall, ...), or asks for rigorous, verified, minimal-code engineering work."
---

# cheps

cheps is an unofficial Claude Code port of [pstack](${GITHUB}/tree/main/pstack) by poteto (Lauren Tan), built from pstack ${version}. Each cheps skill lives at \`skills/<name>/SKILL.md\` next to this file. This file only routes. Never follow a cheps skill from memory: read its SKILL.md first.

## Before anything else

1. Read [cheps in Claude Code](${NOTES}). It covers subagents, models, and the steps that need a feature Claude Code does not have.
   - No \`Agent\` tool in this session (claude.ai chat or project) → also read [cheps on claude.ai](${CLAUDE_AI}) and run its "Detect first" checks. It says how each subagent, shell, browser, and PR step runs there, and it wins over the Claude Code notes.
2. Pick the skill from the user's request:
   - The user names one (\`/cheps <name>\`, "use <name>", "unslop this") → that skill.
   - A task with no skill name (\`/cheps fix the scroll drift\`), or rigorous engineering work of any kind (bug, feature, refactor, perf, investigation, PR, overnight run) → \`cheps-mode\`. It picks a playbook and pulls in the other skills itself.
   - "Which skill?" or "how do I use cheps?" → \`cheps-help\`.
   - First use, or the user wants to choose models → \`setup-cheps\`.
3. Read \`skills/<name>/SKILL.md\` with the Read tool and follow it. Resolve the links it contains relative to that file.

## Notes

| A skill says | Here |
| --- | --- |
| \`/deslop\`, \`control-ui\`, or \`control-cli\` "from the \`cursor-team-kit\` plugin" | Bundled here. Read \`<cheps>/skills/<name>/SKILL.md\`. You do not need that plugin. |
| \`control-ui\` needs a browser | Use the session's Playwright or Chromium. With none, use a browser MCP tool if the session has one, else the \`run\` skill, and say which driver produced the evidence. |
| \`subagent_type: "cheps-agent"\` or \`"comment-sicko"\` | See Subagents in the Claude Code notes: use the agent type if it is installed, else \`general-purpose\` with the agent file as its first read. |

## Entry points

${table(entry.map((dir) => all.find((s) => s.dir === dir)))}

## Workflow skills

${table(all.filter((s) => !isKit(s) && !isPrinciple(s) && !entry.includes(s.dir)))}

## From cursor-team-kit

The playbooks call these by name. They come from the \`cursor-team-kit\` plugin (MIT, \`licenses/cursor-team-kit.txt\`).

${table(all.filter(isKit))}

## Principles

\`cheps-mode\` cites these. Read a principle's SKILL.md before you cite it.

${table(all.filter(isPrinciple))}

## Also here

- \`agents/\`: the \`cheps-agent\` and \`comment-sicko\` subagent definitions.
- \`docs/harness/\`: the Claude Code notes and the claude.ai fallbacks.
- \`docs/guide/\`: the guide, a walkthrough of a first real task.
- \`LICENSE\`, \`NOTICE.md\` and \`licenses/\`: MIT, who owns which part, and the upstream notices.
- \`UPSTREAM\`: the cursor/plugins commit this was built from.
`;
renamed.set("SKILL.md", { bytes: Buffer.from(SKILL), executable: false });
renamed.set("UPSTREAM", { bytes: Buffer.from(`${GITHUB}\npstack ${version}\ncommit ${commit}\n`), executable: false });

if (process.argv.includes("--check")) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).map((path) => [bundlePath(OUT, path), file(path)]) : []);
  const drifted = [...new Set([...renamed.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [renamed.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`${NAME}/${path}`);
  if (drifted.length > 0) {
    console.log(`${NAME}/ is out of date. Run the build and commit the result.`);
    process.exit(1);
  }
  console.log(`${NAME}/ is up to date.`);
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of renamed) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  console.log(`${all.length} skills written to ${NAME}/ from pstack ${version} (${commit.slice(0, 7)})`);
  if (process.argv.includes("--zip")) {
    rmSync(join(ROOT, `${NAME}.zip`), { force: true });
    execFileSync("zip", ["-qr", `${NAME}.zip`, NAME], { cwd: ROOT });
    console.log(`wrote ${NAME}.zip`);
  }
}
