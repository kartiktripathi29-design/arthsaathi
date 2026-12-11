// Guard: the parked Phase-2 pages must use theme tokens (src/lib/tokens.ts), not raw colours,
// so they work in dark mode when Phase-2 is switched on. See docs/theming.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const PAGES = ['decide', 'dna', 'invest'].map(p => `src/app/dashboard/${p}/page.tsx`)
const RAW_COLOUR = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|['"](white|black)['"]/gi

for (const file of PAGES) {
  test(`${file} has no hardcoded colours`, () => {
    const hits = readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, i) => (line.match(RAW_COLOUR) || []).map(m => `${i + 1}: ${m}`))
    assert.deepEqual(hits, [], `raw colours found — use tokens from src/lib/tokens.ts`)
  })
}
