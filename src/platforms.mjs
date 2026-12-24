// Pertexo platform file generation. Zero-dependency, Node >= 20, ESM.
// platformFiles(platform) -> { relativePath: fileText }
// integrationEdits(platform) -> [{ path, hook }] partial hook config to MERGE,
// never a whole-file replacement.

import { KNOWLEDGE_SKILL } from "./knowledge.mjs";
import { PRD_SKILL, PRD_SKILL_MD } from "./prd.mjs";
import { PLAN_SKILL, PLAN_SKILL_MD } from "./plan.mjs";
import { REVIEW_SKILL, REVIEW_SKILL_MD } from "./review.mjs";

const RUNTIME_PATH = ".pertexo/runtime/session.mjs";
export const HOOK_COMMAND = `node ${RUNTIME_PATH}`;

// ---------------------------------------------------------------------------
// Shared skill text. Same body installed under each platform's skill dir so
// the agent sees one consistent workflow regardless of harness.
// ---------------------------------------------------------------------------
const SKILL_MD = `---
name: pertexo
description: Navigate scoped knowledge, build a map, record corrections and update knowledge after development.
---

${KNOWLEDGE_SKILL}`;

// ---------------------------------------------------------------------------
// Self-contained session hook runtime. Copied verbatim into the host project;
// it must not import anything outside itself.
// ---------------------------------------------------------------------------
const SESSION_RUNTIME = String.raw`#!/usr/bin/env node
// pertexo session hook: emits a SHORT navigation entry on
// startup / resume / compact / clear. It never inlines document bodies and
// never restores a previous task.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
    // Non-interactive callers may close stdin slowly; don't hang the hook.
    setTimeout(() => resolve(data), 3000).unref();
  });
}

function findRoot(start) {
  let dir = start;
  for (let i = 0; i < 20; i++) {
    if (existsSync(join(dir, ".pertexo"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
  return null;
}

function navigation(source) {
  const lines = [
    "[pertexo] Direction review: .pertexo/skills/review.md before history.",
    "Development: .pertexo/map.md and .pertexo/routes.json.",
  ];
  if (source === "compact" || source === "resume") {
    lines.push("Recover the phase and any preliminary finding. Only for development, reload the relevant module entry.");
  }
  return lines.join("\n");
}

let input = {};
try {
  input = JSON.parse((await readStdin()) || "{}");
} catch {
  process.exit(0); // malformed payload: fail open, no stack noise
}
// Real protocol: hook_event_name is e.g. "SessionStart"; the trigger is in
// source ("startup" | "resume" | "clear" | "compact").
const source = input.source || "startup";
const cwd = typeof input.cwd === "string" ? input.cwd : process.cwd();
const root = findRoot(cwd);
if (!root) process.exit(0);

const text = navigation(source);
// Codex reads the nested hookSpecificOutput shape; hookEventName echoes
// the incoming event name, not the source.
const hookEventName =
  typeof input.hook_event_name === "string"
    ? input.hook_event_name
    : "SessionStart";
process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: { hookEventName, additionalContext: text },
  }),
);
`;

const SKILL_PATHS = {
  codex: ".agents/skills/pertexo/SKILL.md",
  claude: ".claude/skills/pertexo/SKILL.md",
  pi: ".pi/skills/pertexo/SKILL.md",
  antigravity: ".agents/skills/pertexo/SKILL.md",
};

export const PLATFORMS = Object.keys(SKILL_PATHS);

export function platformFiles(platform) {
  const skillPath = SKILL_PATHS[platform];
  if (!skillPath) {
    throw new Error(
      `unknown platform ${JSON.stringify(platform)}; expected one of ${PLATFORMS.join(", ")}`,
    );
  }
  const files = {
    [skillPath]: SKILL_MD,
    [skillPath.replace('/pertexo/', '/pertexo-review/')]: REVIEW_SKILL_MD,
    '.pertexo/skills/review.md': REVIEW_SKILL,
    [skillPath.replace('/pertexo/', '/pertexo-plan/')]: PLAN_SKILL_MD,
    '.pertexo/skills/plan.md': PLAN_SKILL,
    [skillPath.replace('/pertexo/', '/pertexo-prd/')]: PRD_SKILL_MD,
    '.pertexo/skills/prd.md': PRD_SKILL,
    '.pertexo/skills/knowledge.md': KNOWLEDGE_SKILL,
  };
  if (platform === "codex") {
    files[RUNTIME_PATH] = SESSION_RUNTIME;
  }
  return files;
}

// Partial hook config fragments. Callers deep-merge these into existing
// settings instead of overwriting the file.
export function integrationEdits(platform) {
  if (platform !== "codex") return [];
  return [
    {
      path: ".codex/hooks.json",
      hook: {
        matcher: "compact",
        hooks: [
          { type: "command", command: HOOK_COMMAND, timeout: 10 },
        ],
      },
    },
  ];
}
