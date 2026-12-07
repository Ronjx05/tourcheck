"""Rule R-01 for TourCheck (simplified, simulated data only).

Level 1-2 -> Go
Level 3   -> Go only if the steepest slope is below 30 degrees, otherwise No-go
Level 4-5 -> No-go
The level that applies to the tour's highest point counts.
"""
import json
import os

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
BULLETIN_DIR = os.path.join(DATA_DIR, "bulletins")

GO = "Go"
NO_GO = "No-go"
CANNOT_VERIFY = "Cannot be verified"


def load_bulletin(region, date):
    """Return the bulletin for region and date, or None if there is none."""
    for name in os.listdir(BULLETIN_DIR):
        with open(os.path.join(BULLETIN_DIR, name), encoding="utf-8") as f:
            bulletin = json.load(f)
        if bulletin["region"] == region and bulletin["date"] == date:
            return bulletin
    return None


def load_bulletin_file(file_name):
    """Load a bulletin by file name (used by the tests). 'NONE' means no bulletin."""
    if file_name.upper() == "NONE":
        return None
    with open(os.path.join(BULLETIN_DIR, file_name), encoding="utf-8") as f:
        return json.load(f)


def check_tour(bulletin, steepest_slope, highest_point):
    """Return {"result": ..., "reason": ...} for one tour."""
    steepest_slope = float(steepest_slope)
    highest_point = float(highest_point)

    if bulletin is None:
        # Fail-safe (AC-02): without a bulletin we cannot be sure, so never Go.
        return {"result": CANNOT_VERIFY, "reason": "no bulletin for region and date"}

    limit = bulletin["altitude_limit"]
    if highest_point > limit:
        level = bulletin["level_above"]
        band = f"above {limit:,} m"
    else:
        level = bulletin["level_below"]
        band = f"below {limit:,} m"

    slope_txt = f"{steepest_slope:g}°"
    if level <= 2:
        return {"result": GO, "reason": f"level {level} {band}, slope {slope_txt}"}
    if level == 3:
        if steepest_slope < 30:
            return {"result": GO, "reason": f"level 3 {band}, slope {slope_txt} < 30°"}
        return {"result": NO_GO, "reason": f"level 3 {band}, slope {slope_txt} ≥ 30°"}
    return {"result": NO_GO, "reason": f"level {level} {band}"}
