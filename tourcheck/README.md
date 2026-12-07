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

The level for the tour's highest point counts (above or below the bulletin's altitude limit).

## Acceptance criteria

- **AC-01:** Given a bulletin with level 3 above 2,000 m and level 2 below, when the leader checks a tour
  up to 2,400 m with a 35° slope, then the result is No-go and the reason names the level, the altitude band
  and the slope. With 29°, the result is Go.
- **AC-02:** Given there is no bulletin for the tour's region and date, when the leader checks the tour,
  then the result is "Cannot be verified" and never "Go".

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

Open `results/report.html` for the test report. The same tests run automatically in
GitHub Actions on every push and pull request (`.github/workflows/tests.yml`); the report is kept as
a build artifact for each commit.

## Web prototype (map, tours, time window)

`web/tourcheck-app.html` is our clickable prototype of the full app idea. It is one file and needs no
installation: open it in Chrome, Safari or Firefox. With internet it shows a real map
(OpenTopoMap/OpenStreetMap), routes along real paths (BRouter) and slopes from an elevation model
(Open-Meteo). Without internet the checks still work, with straight lines between the route points.

What it adds on top of the rule engine in `app/`:
- Go / No-go per hour (06:00–20:00) with a start window, a "be back by" time and a turnaround time
- example tours per region, own tours, 2-day tours with a night in a hut
- steep spots (30° or more) marked on the map, critical aspects from the bulletin
- extra rules **R-01b** (level 2: 40° or steeper in a critical aspect → No-go) and
  **W-02** (50 cm or more new snow in 3 days → No-go for ski tours) – not yet covered by the Robot tests
- UV index, 7-day comparison, alternatives, checklist, sharing, offline saving, reminders

Fixed test days: 12–14 Dec 2026 (same bulletins as in `data/bulletins`). All data is simulated.

## Project structure

```
app/rules.py            rule R-01 (the logic under test)
app/server.py           small web server (Python standard library)
app/static/index.html   user interface
data/bulletins/*.json   simulated bulletins (fixed test data)
data/tours.json         10 sample tours
tests/tourcheck.robot   data-driven acceptance tests (Robot Framework)
tests/TourCheckLibrary.py  test keywords
docs/                   issue, review comment and evidence record
web/tourcheck-app.html  clickable web prototype (map, tours, hourly check)
```

## Versions

- `v1` – first generated version (tag `v1`)
- see `docs/evidence-record.md` for the change history linked to the acceptance criteria
