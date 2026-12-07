"""Robot Framework keywords for TourCheck rule R-01."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))
from rules import check_tour, load_bulletin_file  # noqa: E402


class TourCheckLibrary:
    def __init__(self):
        self.last = None

    def check_tour_with_bulletin(self, bulletin_file, steepest_slope, highest_point):
        self.last = check_tour(load_bulletin_file(bulletin_file), steepest_slope, highest_point)
        return self.last

    def result_should_be(self, expected):
        actual = self.last["result"]
        if actual != expected:
            raise AssertionError(f"Expected result '{expected}' but got '{actual}' (reason: {self.last['reason']})")

    def reason_should_contain(self, *parts):
        reason = self.last["reason"]
        missing = [p for p in parts if p not in reason]
        if missing:
            raise AssertionError(f"Reason '{reason}' does not contain {missing}")
