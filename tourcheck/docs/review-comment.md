# Review comment (linked to AC-01)

**Reviewer:** Viktoriia Furman · **Driver:** Ronja Ellwanger · **Version:** tag `v1` (commit ba6a16a)

**Scenario:** Bulletin Allgäu 2026-12-12 (level 3 above 2,000 m, level 2 below). Tour up to 2,400 m.

**Observed:**
- 35° → No-go, reason "level 3 above 2,000 m, slope 35° ≥ 30°" ✔
- 29° → Go ✔
- Exactly 30° → No-go ✔ (boundary)

**Comment:** AC-01 is met. Open point: the reason text uses "≥ 30°" but the UI does not explain what
level 3 means. Consider adding the level name ("considerable") for first-time users (quality scenario).

**Still unverified:** behaviour for a date without a bulletin (AC-02) → see Issue #1.
