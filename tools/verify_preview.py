"""Check trusted preview routes, local version markers, and cache correctness."""
from http.client import HTTPConnection, HTTPException
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit
from pathlib import Path
from threading import Barrier
import argparse
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SITES = {
    8124: ("/shared/vista-controls.mjs", "/shared/vista-controls.css",
           "/?suite=1", "/shared/trace.mjs", "/shared/lake.webp", "/src/main.js", "/src/ui-r2.js", "/src/gardens-r2.js",
           "/src/dot03-scrub.js", "/src/wl-night/neighbors.js", "/src/wl-night/shore.js",
           "/desktop/arrival.js", "/desktop/frame.js", "/desktop/crossing.js", "/desktop/boarding.js",
           "/desktop/vista.js", "/desktop/branches.js", "/desktop/stroll.js", "/lake.bin",
           "/desktop/traffic.js", "/src/boats.js", "/src/dot03-current.js", "/src/dot03-people.js",
           "/src/focus.js", "/src/refined.js", "/src/dot03-canopy.js",
           "/desktop/outings.js", "/src/visitors.js", "/src/dot03-person.js", "/src/dot03-figures.js",
           "/src/dot03-clock.js", "/src/dot04-atlas.js", "/src/follow25.js", "/desktop/sight.js",
           "/src/explore.js", "/src/city.js", "/src/input.js", "/src/wl-night/overview.js",
           "/desktop/contacts.js", "/desktop/journal.js", "/desktop/banks.js", "/desktop/passage.css",
           "/desktop/courses.js", "/field/dot02-yuhu/works.js",
           "/desktop/islets.js", "/src/dot03-nursery.js", "/src/dot03-arrivals.js",
           "/desktop/return.js", "/src/wl-night/public.js",
           "/src/dot03-scull.js", "/desktop/wake.js", "/desktop/piers.js", "/desktop/clearance.js",
           "/src/dot03-lens.js", "/src/dot02-window.js", "/desktop/land.js", "/land/manifest.json",
           "/field/dot03-heritage/index.js", "/field/dot03-heritage/stripe.js",
           "/field/dot03-heritage/cedar.js", "/field/dot03-heritage/stone.js",
           "/src/wl-night/story.js", "/desktop/journal.js", "/desktop/jihong.webp"),
    8125: ("/", "/gallery.js", "/style.css", "/mark.svg", "/media/landscape.woff", "/media/OFL.txt",
           "/westlake/LICENSES.html", "/westlake/NOTICE.txt", "/westlake/fonts/OFL.txt",
           "/westlake/osm-local.json.gz", "/westlake/preview", "/westlake/preview-steps.webp",
           "/westlake/fallback-lake.jpg", "/huangshan/", "/shared/ridge.webp", "/shared/lake.webp", "/westlake/arrival-cover.webp",
           "/huangshan/summit.mjs", "/huangshan/ink.css", "/huangshan/wander.webp",
           "/huangshan/scripts.ttf", "/huangshan/OFL.txt", "/huangshan/THREE-LICENSE.txt",
           "/huangshan/earcut.txt", "/huangshan/sources.html", "/huangshan/trip.html",
           "/huangshan/public-geo.json", "/huangshan/scenic-local-data.json",
           "/huangshan/approaches.json", "/huangshan/atlas-base.json",
           "/huangshan/terrain-sentinel-map.webp") + tuple(
               "/huangshan/" + p.name for p in sorted((ROOT / "huangshan/play").glob("terrain-*"))
               if p.suffix in (".bin", ".webp"))
}


def request(port, path, method="GET", **headers):
    connection = HTTPConnection("127.0.0.1", port, timeout=10)
    try:
        connection.request(method, path, headers=headers)
        reply = connection.getresponse()
        return reply.status, dict(reply.getheaders()), reply.read()
    finally:
        connection.close()


def tabs(port=8125, rounds=8, per_tab=6):
    """Replay two local tabs loading ordinary assets, including a refresh.

    Verify the bytes, not only that a TCP connection can be made. Record
    any failure without retry. Each tab starts fresh at the next round.
    """
    paths = [p for p in SITES[8125] if p.startswith("/huangshan/") and not p.endswith(".bin")]
    workers = 2 * per_tab
    result = dict(rounds=rounds, sockets=workers, requests=0, errors=[], reused=0)

    def browse(index, gate):
        conn = HTTPConnection("127.0.0.1", port, timeout=8)
        name = paths[index % len(paths)]
        etag = None
        count = 0
        try:
            gate.wait(timeout=12)
            for method, code in (("GET", 200), ("HEAD", 200), ("GET", 304)):
                headers = {"If-None-Match": etag} if code == 304 else {}
                conn.request(method, name, headers=headers)
                reply = conn.getresponse()
                body = reply.read()
                assert reply.status == code, (name, method, reply.status)
                if not count:
                    assert body and len(body) == int(reply.getheader("Content-Length"))
                    etag = '"' + hashlib.sha256(body).hexdigest() + '"'
                    socket = conn.sock
                else:
                    assert not body
                    assert socket is not None and conn.sock is socket, "connection not reused"
                assert reply.getheader("ETag") == etag
                count += 1
            return count, None
        except (OSError, HTTPException, AssertionError, ValueError) as error:
            return count, [index, name, str(error)]
        finally:
            conn.close()

    with ThreadPoolExecutor(max_workers=workers) as pool:
        for n in range(rounds):
            gate = Barrier(workers)
            jobs = [pool.submit(browse, n*workers+j, gate) for j in range(workers)]
            for job in jobs:
                count, error = job.result()
                result["requests"] += count
                result["reused"] += max(0, count-1)
                if error:
                    result["errors"].append(error)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("tag", nargs="?")
    args = parser.parse_args()
    rows = []
    for port, paths in SITES.items():
        for path in paths:
            status, headers, data = request(port, path)
            assert status == 200 and len(data) == int(headers["Content-Length"]) > 0, (port, path)
            if port == 8124 and path == "/?suite=1":
                head = data.split(b"<title>", 1)[0]
                assert b'rel="preload" href="/fonts/brush.ttf" as="font"' in head
                assert b'rel="preload" href="/shared/lake.webp" as="image"' in head
            digest = hashlib.sha256(data).hexdigest()
            etag = '"' + digest + '"'
            assert headers["ETag"] == etag and "no-cache" in headers["Cache-Control"]
            code, meta, body = request(port, path, "HEAD")
            assert code == 200 and not body and int(meta["Content-Length"]) == len(data)
            code, _, body = request(port, path, **{"If-None-Match": etag})
            assert code == 304 and not body
            code, meta, body = request(port, path, **{"If-None-Match": '"previous"'})
            assert code == 200 and data == body
            rows.append(dict(path=path, port=port, bytes=len(data), digest=digest))
    for port, probe, target in ((8124, "/desktop-version.txt", b"westlake-L5-desktop"),
                                (8125, "/local-version.txt", b"huangshan-L5-desktop"),
                                (8125, "/mountain-version.txt", b"huangshan-summit-1")):
        code, headers, body = request(port, probe)
        assert code == 200 and body == target and headers["Cache-Control"] == "no-store"
    code, headers, _ = request(8125, "/westlake/")
    location = urlsplit(headers["Location"])
    assert code == 302 and location.hostname == "127.0.0.1" and location.port == 8124
    assert location.query == "suite=1"
    code, _, data = request(8125, "/huangshan/")
    assert code == 200 and b'src="./summit.mjs"' in data and b'experience-h-' not in data
    for path in ("/huangshan/experience-h-37f74c352493.js", "/huangshan/experience-h-controls-a9cc42e7b846.js",
                 "/huangshan/h-experience.mjs", "/huangshan/summit/main.mjs", "/huangshan/source/engine-hooks.json",
                 "/huangshan/../AGENTS.md", "/huangshan/%2e%2e/%2egit/config", "/huangshan/inputs.json"):
        assert request(8125, path)[0] == 404, path
    sessions = tabs()
    if args.tag:
        assert re.fullmatch(r"[a-zA-Z0-9_-]+", args.tag)
        folder = ROOT / "huangshan/.build" / args.tag
        folder.mkdir(exist_ok=True, parents=True)
        (folder / "resources.json").write_text(json.dumps(rows, indent=2), encoding="utf8")
        (folder / "connections.json").write_text(json.dumps(sessions, indent=2), encoding="utf8")
    assert not sessions["errors"], sessions
    assert sessions["requests"] == sessions["rounds"] * sessions["sockets"] * 3
    print("PASS:", sessions["requests"], "requests over two simultaneous local tabs")
    print("PASS:", len(rows), "resources, HEAD, 304, changed entity, versions, redirect")


if __name__ == "__main__":
    main()
