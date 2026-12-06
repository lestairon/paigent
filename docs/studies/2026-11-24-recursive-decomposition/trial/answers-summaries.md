# Answers from summaries only (answerer A)

Disclosure: study.md was opened only for the section 5 trial design; no agent-world:S18 content came from it. Only summaries.md and questions.md were used for answers. Tags T1-T9 are tasks; RU is the roll-up.

1. agent-world:S18 lets a planner propose splitting a step into parts, validated and shown in the backlog view (RU). Pipeline only, inferred from the file lists (backlog tooling, view, agent text, skill); not stated outright.

2. Not in the summaries: child step ids, order values, the parent's closing commit, clash handling. Adjacent facts only: umbrella rules umbrella-closed-early/-commit/-open (T1); the skill covers "close the parent" (T9).

3. Stated (T2, T3): coverage line is a 1-based number; an ok entry naming a known section counts as a claim even with an unknown part; part numbering reports the first mismatch only; a dependency cycle is reported once per DFS back edge; spec-unreadable when the Spec path is absolute or has ".." (T3). Not in the summaries: the full list of what Coverage and Covers must satisfy.

4. (T5) Child steps nest under their parent step. Proposals add part and outline nodes with badges: split proposal vN, depends, estimate, changed. Unknown or wrong-kind parent gets an "unknown parent" badge; a parent cycle gets "parent cycle: A -> B -> A". Parts whose becomes names an existing item are skipped. Unreadable proposal shows "split proposal not readable: <path>". Nested children are not re-sorted with criterion children.

5. Stated: T9 edits to the step skill include "stop on premise split:" and "resume"; planner output contract adds "split: <proposal path>" (T8); snapshot handles steps with split: (T6). Not in the summaries: the actual recognition and resume mechanism for an unapproved split in a later session.

6. Stated: T1 adds rules umbrella-closed-early, umbrella-commit, umbrella-open; umbrellas are excluded from two-in-progress; digest skips a parent with unclosed child steps. Not in the summaries: what the commit check requires, and why it cannot check "the last child".

7. Not in the summaries: no fix wave is described. The header says review-prompted items were removed from the summaries. (Not fixes: T7 RED count not captured; T5 vNaN edge was handled in T6.)

8. Open items stated: T1 a tail leading into a cycle reports nothing; T2 interpretive choices (numeric coverage line) unconfirmed; T4 part statuses only proposed/dropped, outline only proposed; T5 vNaN edge (closed in T6), no re-sort of nested children; T6 routes header comment not updated; T7 RED count not captured; T9 progress.md left uncommitted by design. Not in the summaries: the review's deferred or minor list, and any unsafe-after-merge statement.

9. Stated: the planner handles revisions, saving to split-v<N>.md (T8); the skill calls the planner with owner comments for a revision (T8 note, T9). Not in the summaries: why this was chosen over the spec's wording.

10. Not in the summaries. (T9 only says the next work is a real end-to-end run on a step that splits; agent-world:S9 is not named.)
