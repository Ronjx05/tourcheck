# TourCheck

Student prototype for *Werkzeuge und Methoden der Softwareentwicklung* (DHBW Mannheim).
Team: Ronja Ellwanger, Sarah Gehring, Viktoriia Furman.

TourCheck tells a ski touring group whether a planned tour is **Go**, **No-go** or
**Cannot be verified**, based on a (simulated) avalanche bulletin.

> Simulated data only. Not for real tour decisions.

## Rule R-01 (simplified)

| Situation | Result |
|---|---|
| Level 1–2 | Go |
| Level 3 and steepest slope below 30° | Go |
| Level 3 and slope 30° or steeper | No-go |
| Level 4–5 | No-go |
| No bulletin for region and date | Cannot be verified (never Go) |
| Slope outside 0–90° or highest point outside 1–4,810 m | Invalid input (never a result) |

The level for the tour's highest point counts (above or below the bulletin's altitude limit).

## Acceptance criteria

- **AC-01:** Given a bulletin with level 3 above 2,000 m and level 2 below, when the leader checks a tour
  up to 2,400 m with a 35° slope, then the result is No-go and the reason names the level, the altitude band
  and the slope. With 29°, the result is Go.
- **AC-02:** Given there is no bulletin for the tour's region and date, when the leader checks the tour,
  then the result is "Cannot be verified" and never "Go".
- **AC-03 (input validity, added after Session 4):** Given a slope outside 0–90° or a highest point outside
  1–4,810 m (TourCheck covers the Alps; Mont Blanc is the highest summit), when the leader checks the tour,
  then the result is "Invalid input" with a reason – never "Go".

## Setup

Requires Python 3.10 or newer.

```bash
pip install -r requirements.txt
```

## Run the app

```bash
python app/server.py
```

Open http://127.0.0.1:8000, choose a sample tour, set a date and click **Check tour**.
Bulletins exist for Allgäu on 2026-12-12, 12-13 and 12-14 and for Silvretta on 2026-12-12.
Any other date means "no bulletin".

## Verify (repeatable check)

```bash
robot --outputdir results tests
```

Expected result: **27 tests, 27 passed** (`tests/tourcheck.robot`: AC-01/AC-02, 11 cases;
`tests/verification_suite.robot`: equivalence classes and boundary values, 16 cases).
Open `results/report.html` for the test report. The same tests run automatically in
GitHub Actions on every push and pull request (`.github/workflows/tests.yml`); the report is kept as
a build artifact for each commit.

## Web prototype (map, tours, time window)

`web/tourcheck-app.html` is our clickable prototype of the full app idea. It is one file and needs no
installation: open it in Chrome, Safari or Firefox. With internet it shows a real map
(topo map from OpenTopoMap, standard map and satellite from Esri), routes along real paths (BRouter) and slopes from an elevation model
(Open-Meteo).

What it adds on top of the rule engine in `app/`:
- Go / No-go per hour (06:00–20:00) with a start window, a "be back by" time and a turnaround time
- example tours per region, own tours, 2-day tours with a night in a hut
- steep spots (30° or more) marked on the map, critical aspects from the bulletin
- extra rules **R-01b** (level 2: 40° or steeper in a critical aspect → No-go) and
  **W-02** (50 cm or more new snow in 3 days → No-go for ski tours) – tested manually in the browser, not yet in Robot Framework
- UV index, 7-day comparison with week before / after, alternatives, checklist, sharing, offline saving, reminders
- compact result: verdict, hourly bar and key values first; explanation and alternatives fold out
- in the tour view the result appears only after "Check tour"; the tour panel can be dragged or folded

Fixed test days: 12–14 Dec 2026 (same bulletins as in `data/bulletins`). All data is simulated.

## Project structure

```
app/rules.py            rule R-01 (the logic under test)
app/server.py           small web server (Python standard library)
app/static/index.html   user interface
data/bulletins/*.json   simulated bulletins (fixed test data)
data/tours.json         10 sample tours
tests/tourcheck.robot   data-driven acceptance tests for AC-01 and AC-02 (Robot Framework)
tests/verification_suite.robot  Session 4 suite: equivalence classes, boundary values, AC-03
tests/TourCheckLibrary.py  test keywords
docs/                   issues, review comment, evidence record
docs/course/            group hand-ins: Lecture 4 traceability matrix, Lecture 5 release decision
.github/workflows/tests.yml  GitHub Actions: runs all Robot suites on every push
web/tourcheck-app.html  clickable web prototype (map, tours, hourly check)
```


## Web prototype: source code and build

The web prototype is one self-contained file, `web/tourcheck-app.html`, so it opens with a double click and works without a server.
It is built from the source files in `web/src/`:

| File | Content |
|---|---|
| `web/src/logic.js` | Decision rules (R-01, R-01b, W-01, W-02, AC-02, AC-03), time window, turnaround time |
| `web/src/tours.js` | Example tours and simulated bulletins and weather |
| `web/src/app.js` | Pages (Home, Tours, Profile), map, result panel, input checks |
| `web/src/style.css`, `web/src/body.html` | Layout and page structure |
| `web/src/vendor/leaflet/` | Leaflet 1.9.4 map library (BSD-2-Clause licence) |

To rebuild the app after a change:

```bash
python web/build.py
```

GitHub Actions runs the same command on every push and fails if `web/tourcheck-app.html` does not match its sources.
All changes to the web prototype are listed with their commits in `docs/web-changelog.md`.

## Versions

| Version | What it is |
|---|---|
| `v2.0-demo` (commit `8887a23`) | **Demo version for 16.12.2026** – AC-01, AC-02 and AC-03 pass (27/27 tests); clearer web prototype |
| commit `50ca51d` | Fallback: the verified change (Issue #2) with boundary regression checks, 27/27 tests, before the web prototype improvements |
| commit `0fae4a1` | Before the change: verification suite added, 4 of 22 tests fail (Issue #2) |
| `v1` (local history) | First generated version with Issue #1 – see `docs/evidence-record.md` |

The change history is linked to the acceptance criteria in `docs/evidence-record.md`.
