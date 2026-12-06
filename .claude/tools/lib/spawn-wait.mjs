// The spawn-wait verdict, pure: no IO, never throws. Used by .claude/tools/spawn-wait.mjs.
// Two report shapes reach the orchestrator (returns study, plan 2026-11-25-orchestrator-cost-and-review-gaps):
//   hand-back: the Agent call returns the agent's final message to the calling script; the agent has
//     already written its marker, so the wait ends at once (assumption A2).
//   notification: the Agent call returns at launch and the final message arrives later as a task
//     notification; a spawn-wait script running meanwhile ends in the same turn (assumption A1).
// Either way the marker says "the agent is done" and the report file says what it did.
import { basename } from 'node:path'
import { blockSections } from '../../core/lib/ledger-blocks.mjs'

// A report has a summary when at least one "## Summary" block holds a did: line.
export function hasSummary(text) {
  if (typeof text !== 'string') return false
  return blockSections(text, 'Summary').some((b) => b.some((l) => /^(?:[-*]\s+)?did:/.test(l)))
}

// markerText null: the marker is not there yet. reportFresh: the report was written at or after the
// spawn (fix rounds append to files that already hold a summary, so a block alone proves nothing).
export function waitLine({ marker, markerText, report, reportText, reportFresh, waitedMs }) {
  const name = basename(String(marker))
  if (markerText === null || markerText === undefined) {
    return { code: 3, line: 'WAITING ' + name + ' after ' + (waitedMs / 1000).toFixed(1) + ' s' }
  }
  if (reportFresh && hasSummary(reportText)) {
    const word = String(markerText).trim().split(/\s+/)[0]
    return { code: 0, line: word + ' ' + name + ' ' + report }
  }
  return { code: 1, line: 'LOST ' + name + ' ' + report }
}
