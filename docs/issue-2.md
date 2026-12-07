# Issue #2: Impossible inputs give "Go"

**Linked criterion:** input validity (risk scenario from the Session 4 verification suite) · related to AC-01
**Found by:** Robot Framework, `tests/verification_suite.robot` (TC-08 to TC-11), Session 4, 07.12.2026
**Severity:** high – a wrong "Go" is the most costly failure of TourCheck

## Steps to reproduce
1. Bulletin `allgaeu_2026-12-12.json` (level 3 above 2,000 m, level 2 below).
2. Call `check_tour` with a steepest slope of −1° and a highest point of 2,400 m.

## Expected
"Invalid input". A slope must be 0–90°, the highest point 1–4,810 m (TourCheck only covers the Alps; Mont Blanc is the highest summit).

## Actual
| Case | Input | Result |
|---|---|---|
| TC-08 | −1°, 2,400 m | Go ("slope −1° < 30°") |
| TC-09 | 91°, 1,500 m | Go |
| TC-10 | 20°, 0 m | Go |
| TC-11 | 20°, 5,000 m | Go |

The web prototype already rejects −1°, 91° and 0 m on the Home page, but also accepts 5,000 m.

## Proposed change
Validate both inputs in `check_tour` and on the web prototype's Home page, and return "Invalid input" with a reason. Keep TC-08 to TC-11 as regression tests.
