import { describe, expect, it } from 'vitest'

import { summarizeCacheError } from '@/search/publishedIdSetCache'

// Seam: log-safe cache error summaries (src/search/publishedIdSetCache.ts).
// Invariant: SDK error messages embed the full Redis command, id lists
// included; summaries written to logs must not contain source ids. In Mongo
// mode those ids are 24-hex ObjectId strings, not numbers.
describe('summarizeCacheError id scrubbing', () => {
  it('scrubs Mongo ObjectId id lists out of SDK error messages', () => {
    const message =
      'UpstashError: command was: ["set","search:published-id-set:v1",' +
      '"{\\"posts\\":[\\"665f1a2b3c4d5e6f7a8b9c0d\\",\\"665f1a2b3c4d5e6f7a8b9c0e\\"],' +
      '\\"issuances\\":[],\\"reports\\":[]}","ex",60]'
    const summary = summarizeCacheError(new Error(message))
    expect(summary.message).not.toContain('665f1a2b3c4d5e6f7a8b9c0d')
    expect(summary.message).not.toContain('665f1a2b3c4d5e6f7a8b9c0e')
  })
})
