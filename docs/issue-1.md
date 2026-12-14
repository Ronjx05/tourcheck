# Issue #1 – Missing bulletin is treated as level 1 and shows "Go"

**Linked criterion:** AC-02 (no bulletin → "Cannot be verified", never "Go")
**Found by:** local Robot Framework run on tag `v1` (commit ba6a16a), 07.12.2026: 9 of 11 tests pass, the 2 AC-02 tests fail.
**Note:** `v1` and the fix (74c2a7a, merge fd3d0bc) are in our local repository. GitHub Actions was added later, so there is no Actions run for this issue. On GitHub the AC-02 tests pass in every run.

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
