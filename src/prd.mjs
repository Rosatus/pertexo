export const PRD_SKILL = `# Product requirements

Use for user-provided PRDs, requests to clarify and document product scope,
or the lifecycle of an identified PRD. Skip ordinary tasks without PRD intent.
Respond in the user's language. For direction assessments use
.neo-trellis/skills/review.md before history.

## Clarify and confirm

For linked slices follow .neo-trellis/skills/plan.md and reuse parent decisions.
Suggest a plan if outcomes are independently deliverable. Check the map,
relevant modules and code yourself. Reuse settled answers. Ask only questions
that change behavior, scope or acceptance, in dependency order. Recommend
options with tradeoffs. Wait for decisions or explicit delegation.

Keep discussion in chat or mark an optional \`.neo-trellis/prds/drafts/<id>/prd.md\`
as draft. Resolve or explicitly defer blockers. Show the complete PRD for review.

- Title, stable ID, revision, status, parent and slice IDs if linked.
- Problem, users, observable outcome, scope and exclusions.
- Behavior, edge cases, compatibility and user-required methods with scope
  and source. Distinguish replaceable proposals, delegated choices and gaps.
- Numbered, verifiable criteria and evidence per criterion, initially pending.
  If later work depends on a risky assumption, agree on a representative trial
  and criteria to expand, adjust or stop. Reuse the parent trial.

Get explicit confirmation of this revision. Do not infer confirmation from
silence or a request to develop. Reuse exact individual or group approval.
For revisions, present the full text or affected changes tied to the full PRD.

## Deliver

Record the user's confirmation, date and scope. Reserve a unique ID across
drafts, active and archive. Reuse it on revision. Reserve linked IDs in the plan.
Write \`.neo-trellis/prds/active/<id>/prd.md\`, re-read and report the path.
Preserve unrelated files. Remove obsolete drafts only after verifying content.

If authorized, proceed within scope and parent readiness checks. Otherwise
stop at the document. Verify trials before scaling. Recheck affected dependencies
on contrary evidence and continue unaffected authorized work. Reconfirm
material changes to scope, required methods, behavior or acceptance. Keep
routine choices flexible. After a reset reload only identified work. An
active file or its recency never authorizes resumption.

## Verify and archive

Record actual evidence for each criterion, including failures and limitations.
Separate tests, observed experience and required user acceptance. Keep unmet,
blocked or pending criteria active. Never relax criteria to match code.
If checks pass but the outcome fails, revisit the assumption via review.md.

On completion record status, date, summary and evidence. Promote only lasting
obligations or evidenced lessons within scope. Cancellation or supersession
requires explicit user direction, a distinct status, reason and any successor.

Move the complete bundle from \`prds/active/<id>/\` to \`prds/archive/<id>/\`
under .neo-trellis. Check path containment, reject symlinks and collisions,
preserve attachments, update incoming links and verify the destination.
Report its path or distinguish archival failure from delivery. Refresh the
parent row by ID after each transition. Continue only within authorization.
Product acceptance remains separate.
`;

export const PRD_SKILL_MD = `---
name: neo-trellis-prd
description: Clarify and confirm product requirements or revise, implement, verify, cancel or archive an identified PRD. Skip ordinary fixes and feature requests without PRD intent.
---

${PRD_SKILL}`;
