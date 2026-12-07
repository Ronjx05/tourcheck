"""Minimal TourCheck web server (Python standard library only).

Run:  python app/server.py   then open http://127.0.0.1:8000
"""
import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler

from rules import DATA_DIR, BULLETIN_DIR, check_tour, load_bulletin

STATIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def _json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/tours":
            with open(os.path.join(DATA_DIR, "tours.json"), encoding="utf-8") as f:
                return self._json(json.load(f))
        if self.path == "/api/bulletins":
            items = []
            for name in sorted(os.listdir(BULLETIN_DIR)):
                with open(os.path.join(BULLETIN_DIR, name), encoding="utf-8") as f:
                    items.append(json.load(f))
            return self._json(items)
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/check":
            return self._json({"error": "not found"}, 404)
        length = int(self.headers.get("Content-Length", 0))
        data = json.loads(self.rfile.read(length) or b"{}")
        bulletin = load_bulletin(data.get("region"), data.get("date"))
        return self._json(check_tour(bulletin, data["steepest_slope"], data["highest_point"]))


if __name__ == "__main__":
    print("TourCheck running on http://127.0.0.1:8000  (Ctrl+C to stop)")
    HTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
