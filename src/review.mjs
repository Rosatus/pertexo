export const REVIEW_SKILL = `# Review a direction

For outside assessments, open redesigns, disputed constraints or recurring
outcome gaps. Skip routine fixes and code reviews. Review alone is read-only.

## First look

Use the current goal, binding limits and raw evidence. Locate samples through
routes or neutral navigation only. Give a brief preliminary finding before
opening history. State what you observed, what remains unknown and what
you would try starting today. Stop here for a blind-only request.

Disclose prior exposure. A single context cannot guarantee independence.
Only with explicit authorization and host support may a separate reviewer
receive the goal, boundaries and samples without prior verdicts. After
compaction recover the phase and first finding, or disclose the gap and
reassess the sample.

## Check the history

Read the map, all applicable scopes, contracts and relevant tests or code.
Report disputed claims with source, scope and revision. Distinguish promises
from chosen methods. Repetition adds no evidence. Preserve unclear obligations.

Explain what changed your assessment. Compare keeping the current choice
with an alternative under the same constraints. Suggest the smallest useful
trial and what would rule it out. For authorized changes only, resolve
contract conflicts first. If replacing a method-specific assertion, show
that a regression still fails the replacement test. Verify the user outcome
separately. Never weaken tests or silently change a contract.
`;

export const REVIEW_SKILL_MD = `---
name: neo-trellis-review
description: Assess direction or inherited decisions from raw evidence before history. Skip routine fixes and code reviews.
---

${REVIEW_SKILL}`;
