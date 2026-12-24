import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import {
  platformFiles,
  integrationEdits,
  PLATFORMS,
} from "../src/platforms.mjs";
import { KNOWLEDGE_SKILL } from "../src/knowledge.mjs";
import { REVIEW_SKILL } from "../src/review.mjs";

// ---------------------------------------------------------------------------
// platformFiles
// ---------------------------------------------------------------------------
test("platformFiles returns expected skill paths per platform", () => {
  assert.ok(
    platformFiles("codex")[".agents/skills/neo-trellis/SKILL.md"],
  );
  assert.ok(
    platformFiles("claude")[".claude/skills/neo-trellis/SKILL.md"],
  );
  assert.ok(platformFiles("pi")[".pi/skills/neo-trellis/SKILL.md"]);
  assert.ok(
    platformFiles("antigravity")[".agents/skills/neo-trellis/SKILL.md"],
  );
});

test("every host and internal entry use the same read-only, two-stage review", () => {
  const directories = { codex: ".agents", antigravity: ".agents", claude: ".claude", pi: ".pi" };
  for (const platform of PLATFORMS) {
    const files = platformFiles(platform);
    const entry = files[directories[platform] + "/skills/neo-trellis-review/SKILL.md"];
    assert.equal(files[".neo-trellis/skills/review.md"], REVIEW_SKILL);
    assert.match(entry, /^---\nname: neo-trellis-review\ndescription: .+\n---\n\n/);
    assert.equal(entry.split("\n---\n\n")[1], REVIEW_SKILL);
  }
  const review = REVIEW_SKILL.replace(/\s+/g, " ");
  assert.match(review, /review alone is read-only/i);
  assert.match(review, /preliminary finding.*before opening history.*read the map/i);
  assert.match(review, /explicit authorization and host support/);
  assert.match(review, /disclose prior exposure/i);
  assert.match(review, /never weaken tests or silently change a contract/i);
  assert.match(review, /rule it out/);
});

test("plans and PRDs retain confirmation, trial and independent acceptance boundaries", () => {
  const files = platformFiles("codex");
  const [plan, prd] = ["plan", "prd"].map(name =>
    files[".neo-trellis/skills/" + name + ".md"].replace(/\s+/g, " "));
  for (const skill of [plan, prd]) {
    assert.match(skill, /review\.md before.*map/);
    assert.match(skill, /representative trial.*expand, adjust or stop/);
    assert.match(skill, /affected dependencies/);
    assert.match(skill, /continue (independent|unaffected) authorized/i);
  }
  assert.match(plan, /dependent work pending/);
  assert.match(plan, /full plan may confirm conditional work/);
  assert.match(plan, /complete plan and every PRD/i);
  assert.match(plan, /entire confirmed set on disk before starting/);
  assert.match(plan, /complete only when.*product scenarios pass/i);
  assert.match(prd, /user-required methods.*replaceable proposals/);
  assert.match(prd, /complete PRD.*explicit confirmation.*group approval/);
  assert.match(prd, /do not infer confirmation/i);
  assert.match(prd, /separate tests, observed experience and required user acceptance/i);
  assert.match(prd, /pending criteria active/);
  assert.match(prd, /reject symlinks and collisions/);
});

test("only Codex installs a hook runtime", () => {
  assert.ok(platformFiles("codex")[".neo-trellis/runtime/session.mjs"]);
  for (const p of ["claude", "pi", "antigravity"]) {
    const files = platformFiles(p);
    assert.equal(files[".neo-trellis/runtime/session.mjs"], undefined, p);
    assert.equal(files[".pi/extensions/neo-trellis.ts"], undefined, p);
  }
});

test("skill body embeds KNOWLEDGE_SKILL, not a stale copy", () => {
  for (const p of PLATFORMS) {
    const skill = Object.values(platformFiles(p)).find((t) =>
      t.startsWith("---\nname: neo-trellis"),
    );
    assert.ok(skill, p);
    assert.ok(skill.includes(KNOWLEDGE_SKILL));
  }
});

test("unknown platform throws", () => {
  assert.throws(() => platformFiles("opencode"), /unknown platform/);
});

// ---------------------------------------------------------------------------
// integrationEdits: partial fragments, never whole-file configs
// ---------------------------------------------------------------------------
test("codex edit targets hooks.json", () => {
  const [edit] = integrationEdits("codex");
  assert.equal(edit.path, ".codex/hooks.json");
  assert.equal(edit.hook.matcher, "compact");
});

test("claude, pi and antigravity need no hook edits", () => {
  assert.deepEqual(integrationEdits("claude"), []);
  assert.deepEqual(integrationEdits("pi"), []);
  assert.deepEqual(integrationEdits("antigravity"), []);
});

// ---------------------------------------------------------------------------
// Runtime hook: simulate hosts piping JSON on stdin
// ---------------------------------------------------------------------------
function fixture(routes = []) {
  const dir = mkdtempSync(join(tmpdir(), "neotrellis-"));
  mkdirSync(join(dir, ".neo-trellis"), { recursive: true });
  writeFileSync(
    join(dir, ".neo-trellis", "routes.json"),
    JSON.stringify({ version: 1, routes }),
  );
  writeFileSync(
    join(dir, ".neo-trellis", "map.md"),
    "# Project map\n",
  );
  return dir;
}

function runHook(root, execCwd, stdinText) {
  const files = platformFiles("codex");
  const runtime = join(root, ".neo-trellis", "runtime", "session.mjs");
  mkdirSync(dirname(runtime), { recursive: true });
  writeFileSync(runtime, files[".neo-trellis/runtime/session.mjs"]);
  const out = execFileSync("node", [runtime], {
    cwd: execCwd,
    input: stdinText,
    encoding: "utf8",
    timeout: 10000,
  });
  return out ? JSON.parse(out) : null;
}

test("SessionStart/startup emits short nav via nested output only", () => {
  const dir = fixture([
    {
      paths: ["src/payments/"],
      knowledge: [".neo-trellis/modules/payments.md"],
    },
  ]);
  const res = runHook(
    dir,
    dir,
    JSON.stringify({
      hook_event_name: "SessionStart",
      source: "startup",
      cwd: dir,
    }),
  );
  // nested hookSpecificOutput only — no top-level additionalContext
  assert.equal(res.additionalContext, undefined);
  const out = res.hookSpecificOutput;
  assert.equal(out.hookEventName, "SessionStart");
  assert.match(out.additionalContext, /map\.md/);
  assert.match(out.additionalContext, /routes\.json/);
  // routes are NOT inlined — the hook is a pointer, not a reader
  assert.doesNotMatch(out.additionalContext, /src\/payments/);
  rmSync(dir, { recursive: true, force: true });
});

test("walks up from a nested cwd to find the project root", () => {
  const dir = fixture([{ paths: ["src/"], knowledge: ["x.md"] }]);
  const nested = join(dir, "src", "deep", "dir");
  mkdirSync(nested, { recursive: true });
  const res = runHook(
    dir,
    nested,
    JSON.stringify({
      hook_event_name: "SessionStart",
      source: "startup",
      cwd: nested,
    }),
  );
  assert.match(res.hookSpecificOutput.additionalContext, /map\.md/);
  rmSync(dir, { recursive: true, force: true });
});

test("compact adds a reload hint; never restores a task", () => {
  const dir = fixture([]);
  const res = runHook(
    dir,
    dir,
    JSON.stringify({
      hook_event_name: "SessionStart",
      source: "compact",
      cwd: dir,
    }),
  );
  const ctx = res.hookSpecificOutput.additionalContext;
  assert.match(ctx, /review\.md[\s\S]+before history/);
  assert.match(ctx, /Recover the phase and any preliminary finding/);
  assert.match(ctx, /Only for development,\s+reload/);
  assert.match(ctx, /reload the relevant module entry/);
  assert.doesNotMatch(ctx, /task|resume previous/i);
  rmSync(dir, { recursive: true, force: true });
});

test("malformed JSON fails open with no output or stack noise", () => {
  const dir = fixture([]);
  const res = runHook(dir, dir, "{not json");
  assert.equal(res, null);
  rmSync(dir, { recursive: true, force: true });
});

test("non-string cwd falls back to process.cwd()", () => {
  const dir = fixture([]);
  const res = runHook(
    dir,
    dir,
    JSON.stringify({
      hook_event_name: "SessionStart",
      source: "startup",
      cwd: 42,
    }),
  );
  assert.match(res.hookSpecificOutput.additionalContext, /map\.md/);
  rmSync(dir, { recursive: true, force: true });
});

test("exits silently with no .neo-trellis root", () => {
  const dir = mkdtempSync(join(tmpdir(), "neotrellis-none-"));
  const files = platformFiles("codex");
  const runtime = join(dir, "runtime", "session.mjs");
  mkdirSync(dirname(runtime), { recursive: true });
  writeFileSync(runtime, files[".neo-trellis/runtime/session.mjs"]);
  const out = execFileSync("node", [runtime], {
    cwd: dir,
    input: JSON.stringify({
      hook_event_name: "SessionStart",
      source: "startup",
      cwd: dir,
    }),
    encoding: "utf8",
  });
  assert.equal(out, "");
  rmSync(dir, { recursive: true, force: true });
});

test("clear emits entry without restoring prior work", () => {
  const dir = fixture([]);
  const res = runHook(
    dir,
    dir,
    JSON.stringify({
      hook_event_name: "SessionStart",
      source: "clear",
      cwd: dir,
    }),
  );
  const ctx = res.hookSpecificOutput.additionalContext;
  assert.match(ctx, /map\.md/);
  assert.doesNotMatch(ctx, /reload/);
  rmSync(dir, { recursive: true, force: true });
});
