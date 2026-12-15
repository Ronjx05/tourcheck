# Issue #3: The "Check input" message is too small

**Linked criterion:** AC-03 (impossible input → "Invalid input", in the web app "Check input") · quality scenario Q-01 (first-time users understand the result)
**Found by:** Sarah Gehring, review of the web prototype from a first-time user's view, 14.12.2026
**Severity:** medium – the app never says "Go" here, but a user who misses the message may think the tour was checked

## Steps to reproduce (before the change, commit `c100ae3`)
1. Open `web/tourcheck-app.html`, Home page: Allgäu, 12 Dec 2026, highest point 2,400 m.
2. Enter a steepest slope of −1° and click **Check tour**.

## Expected
A clear message that is hard to miss and names the wrong value and the allowed range.

## Actual
Only a small grey "Check input" badge with a general hint that lists all allowed ranges ("Enter a date, a slope between 0° and 90°, a highest point between 1 and 4,810 m (Alps) and a duration."). It did not say which value was wrong.

## Change
Commit `ef5f9b0` ("Web app: clearer input errors"): a highlighted box names each wrong value and the allowed range, for example "Steepest slope −1° is not possible – a slope cannot be below 0°.", and the wrong field is outlined in red. Listed in `docs/web-changelog.md`.

## Result
Retest on the current version (15.12.2026, by hand in the browser): 5,000 m shows the box "Highest point 5,000 m is too high" (Viktoriia's reproduction, `docs/reproduction.md`); −1° shows the box naming the slope. Passed.
Rules, tests and data are unchanged; Robot Framework does not test the web app, so this was checked by hand in the browser.
