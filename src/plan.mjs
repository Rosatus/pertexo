export const PLAN_SKILL = `# Multi-feature plans

Use for splitting a goal or listing, reading, revising and continuing plans.
For a direction assessment, use .neo-trellis/skills/review.md before history.
Ordinary planning needs no review. Respond in the user's language.

## Scope and confirmation

Start from observable end-to-end outcomes. Check the map, applicable
contracts and real entry points. Split into independently demonstrable
slices. Show delivery order, acceptance examples and direct dependencies.
Check unique IDs, existing targets and no cycles. Define shared contracts once.
In a new project start with a thin working user path. A single feature can
go straight to the PRD workflow.

- Progressive (default) — confirm the outline and expanded near-term PRDs.
- Full — resolve shared questions first. Show the complete plan and every
  PRD, in batches if needed. Stage long reviews in drafts. One confirmation
  may cover the explicitly identified plan and PRD revisions.
- Execution is separate. Record the user's scope (planning only, named slices
  or whole revision through product acceptance). Reuse clear authorization.

Follow .neo-trellis/skills/prd.md for each expanded slice. Investigate
assumptions that could invalidate later work. Only for such risks, agree on a
representative trial and criteria to expand, adjust or stop. A full plan
may confirm conditional work up front. Missing or adverse evidence leaves
dependent work pending. Recheck affected dependencies and product checks.
Seek targeted confirmation and matching authorization for material changes
to outcomes, dependencies, shared contracts or acceptance.

## Record

Save the confirmed plan at \`.neo-trellis/plans/<id>/plan.md\` using a unique
ID. Keep the path stable and preserve unrelated files.

- Title, stable ID, revision, depth, status, goal and shared obligations.
- Confirmation, date, authorized scope and source, including later changes.
- One row per slice with ID, outcome, acceptance example, dependencies,
  linked PRD ID or pending, revision and status.
- Product scenarios, observed evidence, trial results, blockers and next slice.

Reserve PRD IDs before writing active files. Include parent and slice IDs in
each PRD. After interruption recover only missing, confirmed text from the
reviewed revisions. If unavailable, review the missing text. In full mode
verify the entire confirmed set on disk before starting. Re-read writes.

## Resume and deliver

List by plan headers. Resolve a named plan by ID or title, clarifying ambiguity.
Progress queries reconcile status without starting development. Resume only
when directed. Load the plan summary, current PRD, direct dependencies and
relevant contracts.

Check linked IDs under prds/active and prds/archive against parent, slice,
revision, status and acceptance evidence. Drafts, missing, ambiguous or
unverified records cannot prove delivery. Cancelled or superseded items need
a confirmed successor or scope change. Re-read before updating rows by ID,
preserve concurrent edits and repair stale rows from verified records.

Expand outline items through the PRD workflow. Implement only confirmed,
authorized slices with verified prerequisites. Verify, archive and
refresh its row. Report failed writeback separately. Record blockers and
continue independent authorized work.

For whole-product delivery run the agreed scenarios through actual entry
points. Record failures, fix in-scope defects and rerun affected checks.
Complete only when all agreed outcomes and product scenarios pass.
`;

export const PLAN_SKILL_MD = `---
name: neo-trellis-plan
description: Split multi-feature goals into PRDs or list, inspect, revise and resume a named delivery plan.
---

${PLAN_SKILL}`;
