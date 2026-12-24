// neo-trellis knowledge layer: zero-dependency ESM, Node >= 20.
//
// Design: AGENTS.md is a universal router that tells the agent how to find
// project knowledge without embedding project content. Per-project knowledge
// lives under .neo-trellis/ and is loaded on demand by scope.

import fs from 'node:fs';
import path from 'node:path';
import { markdownLinks } from './markdown.mjs';

export const KNOWLEDGE_DIR = '.neo-trellis';
export const MAP_PATH = `${KNOWLEDGE_DIR}/map.md`;
export const ROUTES_PATH = `${KNOWLEDGE_DIR}/routes.json`;

// Host and fallback entries share one rule for deciding what to read first.
const READING_ORDER = `For outside assessments, open redesigns, disputed assumptions, repeated
dissatisfaction or checks that miss the goal, use neo-trellis-review at
\`.neo-trellis/skills/review.md\` before project history. Review alone is read-only.

For development, including fixes and work after review, read \`.neo-trellis/map.md\`
and the relevant modules before broad exploration. Include all matching
\`.neo-trellis/routes.json\` scopes and contracts. Verify in code before editing.`;

export const ROUTER = `# Neo-Trellis

${READING_ORDER}

- Maintain scoped knowledge with \`.neo-trellis/skills/knowledge.md\`.
  Separate commitments from past choices.
- For multi-feature plans use neo-trellis-plan at \`.neo-trellis/skills/plan.md\`.
- To document product scope or work on a PRD, use neo-trellis-prd at
  \`.neo-trellis/skills/prd.md\`. Clarify, confirm the full revision, implement
  only as authorized and archive after verification. Reuse confirmed decisions.
  Ordinary tasks without PRD intent or an existing PRD skip this workflow.

After context loss recover the goal and phase. Never auto-resume on clear.
`;

export const KNOWLEDGE_SKILL = `# Maintain scoped knowledge

${READING_ORDER}

## Scope

Read only the affected modules and linked specs. Routes use the union of
matching path prefixes, including parents. Keep map.md aligned with routes.json,
the machine authority. Read files directly if CLI helpers are unavailable.
Build an empty map progressively from a bounded pass over entry points.
Mark gaps. Keep history and verdicts out of navigation.

## What survives this change?

Use plain language. Keep these distinctions where they matter.

- Goal — the user's desired outcome.
- Contract — what must hold, with source and scope. A required method binds
  within that scope. Surface conflicts, never rewrite promises to fit code.
- Decision — a chosen means. For consequential choices link evidence,
  uncertainty and reasons to reconsider.
- Fact — observed behavior or implementation. Update when it changes.
- Hypothesis — a prediction awaiting a test.

A spec label, passing test or repeated citation cannot establish lasting
authority. Trace disputed rules to their source. Preserve existing behavior
while obligations are unclear.

Record useful corrections, reproducible traps and failed approaches with
conditions and evidence. Do not widen a user correction or turn guesses into
rules. Update the owning module, reserve spec/ for shared obligations and
research/ for optional evidence. Mark replaced guidance \`superseded\` with
date, original scope and successor. Check affected notes after changes,
re-read edits and avoid routine journals.

After compaction recover the current phase and only relevant scope. On clear
do not auto-resume. Load plans or PRDs only for the identified work.
`;

const MAP_TEMPLATE = `# Project Map

> Built progressively from the actual code. Start with a bounded pass over
> top-level directories and entry points; record what is confirmed, mark
> unknowns explicitly, and extend as the codebase is explored.
> Keep the Code paths column aligned with \`routes.json\` — it is the
> machine authority for scope-to-knowledge mapping.
> Keep this page for navigation. Link out to constraints, decisions and
> history instead of putting solutions, verdicts or release logs here.

## Overview

<!-- One or two sentences: what this project is. -->

## Shared references

<!-- Link only what applies across modules, with neutral labels. -->

## Module map

| Module | Responsibility | Code paths | Knowledge |
|---|---|---|---|
<!-- | example | what it does | src/example/ | modules/example.md | -->

## Conventions

- This map is for navigation; verify behavior against actual code.
- When you modify a module, check whether its knowledge file is still accurate.
`;

const MODULES_INDEX = `# Modules

One file per module: \`modules/<name>.md\`. Each file should cover:

- Purpose and boundaries (what it does and deliberately does not do)
- Key entry points and important code paths
- Observed facts and dependencies, with links to applicable contracts
- Where useful, identify the goal, current decision and open hypothesis
  separately. Link evidence and conditions for revisiting the choice.
- Constraints and counter-intuitive traps ("common misjudgment -> correct
  behavior -> evidence")
`;

const SPEC_INDEX = `# Specs

Keep binding cross-module obligations here. State what is promised, to whom,
its source, applicable scope and how to verify it. Resolve conflicts explicitly.
Keep a chosen method in the module unless the method itself is required.
Check the source and scope of mixed legacy entries before proposing changes.

Add one file per contract area (e.g. \`compatibility.md\`, \`monetary-values.md\`).
`;

const RESEARCH_INDEX = `# Research

Keep dated evidence and decision rationale here, off the routine reading path.
For an important choice, record the goal and scope, alternatives, evidence
and counterevidence, what remains a hypothesis, and when to revisit it.
Link the original observation or experiment. Check applicability before reuse.
`;

const EMPTY_ROUTES =
  JSON.stringify(
    {
      version: 1,
      routes: [
        // { paths: ['src/foo/'], knowledge: ['.neo-trellis/modules/foo.md'] },
      ],
    },
    null,
    2,
  ) + '\n';

// Returns a path -> text dictionary for a fresh .neo-trellis/ scaffold.
// Templates contain structure only; nothing is invented about the project.
export function scaffoldKnowledge() {
  return {
    'AGENTS.md': ROUTER,
    [MAP_PATH]: MAP_TEMPLATE,
    [`${KNOWLEDGE_DIR}/skills/knowledge.md`]: KNOWLEDGE_SKILL,
    [`${KNOWLEDGE_DIR}/modules/index.md`]: MODULES_INDEX,
    [`${KNOWLEDGE_DIR}/spec/index.md`]: SPEC_INDEX,
    [`${KNOWLEDGE_DIR}/research/index.md`]: RESEARCH_INDEX,
    [ROUTES_PATH]: EMPTY_ROUTES,
  };
}

const EXTERNAL_LINK_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:|^#/;

function isInside(candidate, root) {
  const rel = path.relative(root, candidate);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

// Inspect a knowledge installation at root.
// Returns { errors, warnings } where each entry is { file, message }.
// Errors: missing map, markdown links that escape root, malformed routes.json,
// routes escaping root. Missing link targets are warnings (may be filled in
// during progressive initialization).
export function inspectKnowledge(root) {
  const errors = [];
  const warnings = [];
  const absRoot = path.resolve(root);

  const mapAbs = path.join(absRoot, MAP_PATH);
  if (!fs.existsSync(mapAbs)) {
    errors.push({ file: MAP_PATH, message: 'project map is missing' });
  }

  const routesFile = path.join(absRoot, ROUTES_PATH);
  if (fs.existsSync(routesFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(routesFile, 'utf8'));
      if (parsed?.version !== 1 || !Array.isArray(parsed.routes)) {
        errors.push({
          file: ROUTES_PATH,
          message: 'routes.json must be {version:1, routes:[...]}',
        });
      } else {
        for (const [i, route] of parsed.routes.entries()) {
          for (const err of validateRoute(route, i, absRoot)) {
            errors.push({ file: ROUTES_PATH, message: err });
          }
          for (const k of route?.knowledge ?? []) {
            if (typeof k !== 'string') continue;
            const abs = path.resolve(absRoot, k);
            if (isInside(abs, absRoot) && !fs.existsSync(abs)) {
              warnings.push({
                file: ROUTES_PATH,
                message: `route ${i}: knowledge file '${k}' does not exist yet`,
              });
            }
          }
        }
      }
    } catch (err) {
      errors.push({ file: ROUTES_PATH, message: `invalid JSON: ${err.message}` });
    }
  }

  // Check markdown links inside .neo-trellis/ and AGENTS.md.
  const mdFiles = [];
  const kdir = path.join(absRoot, KNOWLEDGE_DIR);
  if (fs.existsSync(kdir)) {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        // Do not follow symlinks during recursion: they can point outside
        // the project or create cycles.
        if (entry.isSymbolicLink()) continue;
        const p = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(p);
        else if (entry.name.endsWith('.md')) mdFiles.push(p);
      }
    };
    walk(kdir);
  }
  const agentsMd = path.join(absRoot, 'AGENTS.md');
  if (fs.existsSync(agentsMd)) mdFiles.push(agentsMd);

  for (const file of mdFiles) {
    const rel = path.relative(absRoot, file);
    const text = fs.readFileSync(file, 'utf8');
    for (const target of markdownLinks(text)) {
      if (EXTERNAL_LINK_RE.test(target)) continue;
      let decoded;
      try { decoded = decodeURIComponent(target.split(/[?#]/)[0]); }
      catch { warnings.push({ file: rel, message: `link '${target}' has invalid URL encoding` }); continue; }
      const resolved = path.resolve(path.dirname(file), decoded);
      if (!isInside(resolved, absRoot)) {
        errors.push({ file: rel, message: `link '${target}' escapes project root` });
      } else if (!fs.existsSync(resolved)) {
        warnings.push({ file: rel, message: `link '${target}' target does not exist` });
      }
    }
  }

  return { errors, warnings };
}

function normalizeRelPath(p) {
  return p.replace(/\\/g, '/').replace(/^\.\//, '');
}

// Shared strict schema check for one routes.json entry.
// Returns a list of error messages (empty when valid).
function validateRoute(route, i, absRoot) {
  const errors = [];
  for (const key of ['paths', 'knowledge']) {
    if (
      !Array.isArray(route?.[key]) ||
      route[key].length === 0 ||
      route[key].some((p) => typeof p !== 'string' || p.length === 0)
    ) {
      errors.push(`route ${i}: '${key}' must be a non-empty array of non-empty strings`);
      continue;
    }
    for (const p of route[key]) {
      if (!isInside(path.resolve(absRoot, p), absRoot)) {
        errors.push(`route ${i}: '${key}' entry '${p}' escapes project root`);
      }
    }
  }
  return errors;
}

// Map code paths to unique knowledge files via routes.json prefix matching.
// ALL matching routes contribute their knowledge files (a global or parent
// route's contract is never shadowed by a more specific route).
// paths: relative code paths (e.g. 'src/payments/refund.ts').
// Returns { knowledge: [unique paths sorted], unmatched: [input paths] }.
// Throws on malformed routes.json, schema violations, or inputs escaping
// the project root.
export function routeKnowledge(root, paths = []) {
  const absRoot = path.resolve(root);
  const routesFile = path.join(absRoot, ROUTES_PATH);

  let routes = [];
  if (fs.existsSync(routesFile)) {
    const parsed = JSON.parse(fs.readFileSync(routesFile, 'utf8'));
    if (parsed?.version !== 1 || !Array.isArray(parsed.routes)) {
      throw new Error(`${ROUTES_PATH} must be {version:1, routes:[...]}`);
    }
    routes = parsed.routes;
  }

  const schemaErrors = routes.flatMap((route, i) => validateRoute(route, i, absRoot));
  if (schemaErrors.length > 0) {
    throw new Error(`${ROUTES_PATH}: ${schemaErrors.join('; ')}`);
  }

  const knowledge = new Set();
  const unmatched = [];
  for (const codePath of paths.map(normalizeRelPath)) {
    const absCode = path.resolve(absRoot, codePath);
    if (!isInside(absCode, absRoot)) {
      throw new Error(`path '${codePath}' escapes project root`);
    }
    // Union of every matching route, ordered by prefix length so more
    // specific module knowledge sorts after broader/global entries.
    const matches = [];
    for (const route of routes) {
      let longest = -1;
      for (const prefix of route.paths.map(normalizeRelPath)) {
        if (
          prefix === '' || // root-scope route: matches everything
          codePath === prefix.replace(/\/$/, '') ||
          codePath.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`)
        ) {
          if (prefix.length > longest) longest = prefix.length;
        }
      }
      if (longest >= 0) matches.push({ longest, route });
    }
    matches.sort((a, b) => a.longest - b.longest);
    if (matches.length > 0) {
      for (const { route } of matches) {
        for (const k of route.knowledge) knowledge.add(normalizeRelPath(k));
      }
    } else {
      unmatched.push(codePath);
    }
  }

  return { knowledge: [...knowledge].sort(), unmatched };
}
