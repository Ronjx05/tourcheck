# Issue #1 – Missing bulletin is treated as level 1 and shows "Go"

**Linked criterion:** AC-02 (no bulletin → "Cannot be verified", never "Go")
**Found by:** Robot Framework run on tag `v1` (GitHub Actions run: <link>)

## Steps to reproduce
1. Start the app on tag `v1`.
2. Choose any tour, e.g. Ponten (Allgäu, 2,045 m, 29°).
3. Set a date without a bulletin, e.g. 2026-12-20, and click **Check tour**.

## Expected
Result "Cannot be verified" with the reason "no bulletin for region and date".

## Actual
Result "Go" with the reason "level 1 no bulletin, slope 29°".

## Why it matters
A wrong "Go" is the most costly failure: the group may enter avalanche terrain without any data.

## Failing tests
- `AC-02 no bulletin, never Go`
- `AC-02 no bulletin, flat tour`
