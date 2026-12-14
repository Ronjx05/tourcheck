# Web prototype – change log

Every change to the web prototype (`web/tourcheck-app.html`, sources in `web/src/`), oldest first.
The rule engine (`app/rules.py`) and the Robot Framework tests have their own history in the same repository.

| Commit | Change | Why |
|---|---|---|
| `dc7eb62` | First AI-generated web prototype (uploaded) | Lecture 3: first runnable prototype for F-01 (Allgäu, 12 Dec 2026) |
| `5b3ed66` | Home page and tour check reject a highest point above 4,810 m | Issue #2 / AC-03: impossible inputs gave "Go" |
| `7511982` | Week navigation ("Week before" / "Week after") in the 7-day comparison | Team feedback (Viktoriia): compare earlier and later days |
| `4ac5137` | Short result with fold-out details; tour view checks only on "Check tour"; draggable tour panel; satellite map; page animation; old alternatives cleared on "Check input" | Usability review by the team: too much text, results appeared without a click |
| `96ba2b0` | Compact result panel: key values (avalanche level, steepest slope, weather, UV) with Go/No-go; explanation and alternatives fold out | Result column was much longer than the input column |
| `d3c0318` | Folded tour panel shows only a title; moves only while pressed | Panel moved on mouse-over and could still be scrolled when folded |
| `9fbbf9d` | Standard map from Esri instead of CARTO | CARTO tiles now need an API key (only a watermark was shown) |
| `7b83da0` | Sliding highlight in the tab bar; folded panel slides to the screen edge | Team feedback on the navigation |
| `ef5f9b0` | Clear input errors: highlighted box naming each wrong value and the allowed range; wrong field outlined in red | Feedback (Sarah): the "Check input" message was too small |
| this commit | Source files in `web/src/`, `web/build.py`, build check in GitHub Actions | Reproducibility: another team can rebuild and review the app |

Rules, tests and sample data were not changed by any of the web prototype changes after `50ca51d`; all 27 Robot Framework tests pass on every commit listed here.
