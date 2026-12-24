---
name: neo-trellis
description: Navigate scoped knowledge, build a map, record corrections and update knowledge after development.
---

# Maintain scoped knowledge

For outside assessments, open redesigns, disputed assumptions, repeated
dissatisfaction or checks that miss the goal, use neo-trellis-review at
`.neo-trellis/skills/review.md` before project history. Review alone is read-only.

For development, including fixes and work after review, read `.neo-trellis/map.md`
and the relevant modules before broad exploration. Include all matching
`.neo-trellis/routes.json` scopes and contracts. Verify in code before editing.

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
research/ for optional evidence. Mark replaced guidance `superseded` with
date, original scope and successor. Check affected notes after changes,
re-read edits and avoid routine journals.

After compaction recover the current phase and only relevant scope. On clear
do not auto-resume. Load plans or PRDs only for the identified work.
