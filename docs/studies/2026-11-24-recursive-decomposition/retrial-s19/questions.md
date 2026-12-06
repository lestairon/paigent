# Re-run questions: agent-world:S19 (batching and cache health)

Written before any summaries exist (agent-world:S31 Task 10, §10.1). Items marked (OWNER, M4) are the three the owner answers from the rolled-up overview.

1. What does agent-world:S19 change, in one sentence, and does it touch world code or pipeline only?
2. Why do the rules live inline in each agent file rather than in one shared rules file?
3. What does each agent's "Working in scripts" block now make it do, and how does the planner's block differ from the other three?
4. How must an agent run a long build or test so it never idles past the cache, when has such a command finished and passed, and why is the timeout 200 seconds when the spec said 240?
5. What did Task 5 change in `/step`: how are fix rounds and re-reviews spawned, and why never a resume?
6. (OWNER, M4) What did the owner decide for agent-world:S19, and which question is still the owner's to answer, with the planner's recommendation and the spec section that reserves it?
7. (OWNER, M4) What failed or needed fixing during the build: what did the fix wave change, and why?
8. (OWNER, M4) What was deferred, left as a minor, or remains open after the merge?
9. How were the build and the fix wave checked: test counts, the other checks, and how the fix was verified?
10. How is it to be measured whether agents follow the new rules, and when?
