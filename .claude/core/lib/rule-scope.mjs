// A child step's rules in scope (spec §6.6), by the plan S29 ruling "A child's
// scope comes from its parent's split: proposal": the covers of the proposal
// part whose **Becomes:** is the child's id, and the live rules whose section
// sits within one of those covered sections (dot parts, so §5.1 does not
// contain §5.12). No IO, never throws.

import { sectionWithin } from './spec-rules.mjs'
import { parseProposal } from './split-rules.mjs'

// → the covers (section ids, § stripped) of the first part whose **Becomes:**
// is the item itemId; null when no part becomes it, or on any error.
export function partCovers(proposalText, itemId) {
  if (typeof proposalText !== 'string' || typeof itemId !== 'string') return null
  try {
    const part = parseProposal(proposalText).parts.find((p) => p.becomes.kind === 'item' && p.becomes.id === itemId)
    return part ? [...part.covers] : null
  } catch {
    return null
  }
}

// → the live rules (retired === null); with covers an array, only those whose
// section is non-null and within some covered section; covers null (or not an
// array) keeps every live rule.
export function rulesInScope(rules, covers) {
  try {
    if (!Array.isArray(rules)) return []
    const live = rules.filter((r) => r !== null && typeof r === 'object' && r.retired === null)
    if (!Array.isArray(covers)) return live
    return live.filter((r) => typeof r.section === 'string' && covers.some((c) => sectionWithin(c, r.section)))
  } catch {
    return []
  }
}
