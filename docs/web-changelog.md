# Web prototype – change log

Every change to the web prototype (`web/tourcheck-app.html`, sources in `web/src/`), oldest first.
The rule engine (`app/rules.py`) and the Robot Framework tests have their own history in the same repository.

| Commit | Change | Why | Checked by |
|---|---|---|---|
| `dc7eb62` | First AI-generated web prototype (uploaded; moved to the repository root in `3a2b9aa`) | Lecture 3: first runnable prototype for F-01 (Allgäu, 12 Dec 2026) | by hand in the browser (Ronja) |
| `5b3ed66` | Home page and tour check reject a highest point above 4,810 m | Issue #2 / AC-03: impossible inputs gave "Go" | by hand: 5,000 m → Check input (Ronja) |
| `7511982` | Week navigation ("Week before" / "Week after") in the 7-day comparison | Team feedback (Viktoriia): compare earlier and later days | by hand in the browser (Ronja) |
| `4ac5137` | Short result with fold-out details; tour view checks only on "Check tour"; draggable tour panel; satellite map; page animation; old alternatives cleared on "Check input" | Usability review by the team: too much text, results appeared without a click | by hand in the browser (Ronja) |
| `96ba2b0` | Compact result panel: key values (avalanche level, steepest slope, weather, UV) with Go/No-go; explanation and alternatives fold out | Result column was much longer than the input column | by hand in the browser (Ronja) |
| `d3c0318` | Folded tour panel shows only a title; moves only while pressed | Panel moved on mouse-over and could still be scrolled when folded | by hand in the browser (Ronja) |
| `9fbbf9d` | Standard map from Esri instead of CARTO | CARTO tiles now need an API key (only a watermark was shown) | by hand in the browser (Ronja) |
| `7b83da0` | Sliding highlight in the tab bar; folded panel slides to the screen edge | Team feedback on the navigation | by hand in the browser (Ronja) |
| `ef5f9b0` | Clear input errors: highlighted box naming each wrong value and the allowed range; wrong field outlined in red | Feedback (Sarah): the "Check input" message was too small | by hand in the browser (Ronja; reported by Sarah) |
| `8887a23` | Source files in `web/src/`, `web/build.py`, build check in GitHub Actions | Reproducibility: another team can rebuild and review the app | GitHub Actions build check |

"By hand" means the cases in the README section "Check the web prototype" were clicked through in the browser. Robot Framework does not test the web prototype.
Rules, tests and sample data (`app/`, `tests/`, `data/`) have not changed since `50ca51d`; every push since then has 27 of 27 Robot Framework tests passing in GitHub Actions.
