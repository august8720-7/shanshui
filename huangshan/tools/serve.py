"""Loopback-only preview. Offer only the public files and active Huangshan modules."""
import json
import hashlib
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import time
import threading
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from runpy import run_path
from urllib.parse import unquote, urlsplit
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
ZIP = ROOT.parent / "ShanShui-Overnight-RC03-PC.zip"
GALLERY_DIR = ROOT.parent / "shared/gallery"
ADDRESS = ("127.0.0.1", 8125)
BASE = "http://127.0.0.1:8125"
URL = BASE + "/huangshan/"
# This gallery handshake is also consumed by the local AUGust homepage.
# Keep its protocol stable and check the actual game version separately.
GALLERY = b"huangshan-L5-desktop"
KIND = b"huangshan-summit-1"
TYPES = {".js": "text/javascript", ".mjs": "text/javascript", ".webp": "image/webp",
         ".avif": "image/avif", ".bin": "application/octet-stream", ".gz": "application/gzip"}


class PreviewServer(ThreadingHTTPServer):
    # A browser can open six parallel connections for each of two tabs.
    # The Python 3.12 default backlog of five cannot cover that burst.
    request_queue_size = 64


# Reuse the double-click launcher's project and version check, without
# starting a Python process just to check an already running local preview.
lake_start = threading.Lock()
launcher = ROOT.parent / "tools/open_dot.py"
lake_ready = run_path(str(launcher))["ready"]


def ensure_lake():
    """Check the same project/version as the double-click launcher."""
    try:
        with lake_start:
            if lake_ready():
                return True
            return subprocess.run(
                [sys.executable, "-B", "-X", "utf8", str(launcher), "--no-browser"],
                cwd=ROOT.parent, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                timeout=18, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
            ).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def local_gallery(html):
    """Both covers are normal, reachable player cameras. Leave RC03 untouched."""
    pictures = iter([
        '<picture><img width="2560" height="1440" src="/shared/ridge.webp" '
        'fetchpriority="high" alt="西海峰林间，云雾绕过黄山松和栈道。"></picture>',
        '<picture><img width="2560" height="1440" src="/shared/lake.webp" '
        'fetchpriority="high" alt="长桥边的小船经过雷峰塔的倒影。"></picture>'
    ])
    html, count = re.subn(r"<picture>.*?</picture>", lambda _: next(pictures), html, flags=re.S)
    if count != 2:
        raise ValueError("原版入口构图已变化")
    html = html.replace("沿柳荫慢走，去集贤亭看一场日落。", "穿过柳荫和长廊，在长桥看雷峰夕照。")
    html = html.replace("拾级而上，回望松林间的层层山脊。", "从东门步行去白亭站，乘索道穿过群峰。")
    html = html.replace("封面为 AI 创作的意境图。", "封面取自游览中的远眺画面。")
    html = html.replace("两张封面为 AI 生成的风景意境图，并非实景照片或游玩截图。进入作品后看到的是浏览器实时渲染的 3D 场景。",
                        "两张封面来自本机游览画面。进入黄山按 V 选「西海 · 峰林」。进入西湖按 V 选「长桥公园」，点「看夕照」。"
                        "可用 U 收起界面，按 Esc 回到出发处。")
    css = """<style>
      #share{display:none!important}
      .scene.summit{--focus:71% 50%}
      .scene.water{--focus:70% 50%}
      .scene.water picture img{left:0;right:auto;width:100%}
      .scene::after{background:linear-gradient(0deg,rgba(6,25,23,.84),rgba(5,23,22,.56) 22%,
        rgba(6,24,25,.08) 55%,transparent 71%),radial-gradient(ellipse 84% 55% at 4% 83%,#0f201f60,transparent 98%)}
      @media(prefers-reduced-motion:reduce){.scene picture img{transition:none!important;transform:none!important}}
    </style>"""
    # Keep the return link across both scene visits in this tab only.
    back = """<script>
    (() => {
      let fromHome = new URLSearchParams(location.search).get('from') === 'august';
      try {
        if (fromHome) sessionStorage.setItem('gallery.august', '1');
        else fromHome = sessionStorage.getItem('gallery.august') === '1';
      } catch {}
      if (!fromHome) return;
      const brand = document.querySelector('.masthead .identity');
      const link = document.createElement('a');
      link.className = brand.className;
      link.href = 'http://127.0.0.1:8144/#work';
      link.style.textDecoration = 'none';
      link.setAttribute('aria-label', '返回 AUGust 作品');
      link.append(...brand.childNodes);
      link.querySelector('.subtitle').textContent = '← AUGust 作品';
      brand.replaceWith(link);
    })();
    </script>"""
    return html.replace("</head>", css + "</head>").replace("</body>", back + "</body>").encode("utf8")


def summit_client():
    """Build only from the new client entry. Rebuild on an input change."""
    local = Path(r"D:\AI\envs\node\node.exe")
    node = str(local) if local.is_file() else shutil.which("node")
    if not node:
        raise FileNotFoundError("请检查本机 Node.js 24 环境。")
    builder = ROOT / "tools/build-summit.cjs"
    lock = threading.Lock()
    inputs, previous, data = [], None, b""

    def fingerprint(files):
        return [(s.st_size, s.st_mtime_ns) for s in (f.stat() for f in files)]

    def client():
        nonlocal inputs, previous, data
        with lock:
            if not inputs or fingerprint(inputs) != previous:
                result = subprocess.run([node, str(builder), "--pipe"], cwd=ROOT.parent,
                    stdout=subprocess.PIPE, check=True, timeout=40,
                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                meta, payload = result.stdout.split(b"\n", 1)
                files = [builder] + [ROOT.parent / name for name in json.loads(meta)]
                if not payload or not all(f.resolve().is_relative_to(ROOT.parent) for f in files):
                    raise RuntimeError("黄山运行文件范围不正确")
                inputs, previous, data = files, fingerprint(files), payload
        return data

    client()
    return client


def serve():
    # No old player code, raw authoring tree or developer endpoints are mounted.
    public = {}
    skin, terrain = ROOT / "summit", ROOT / "play"
    for name in ("index.html", "sources.html", "ink.css", "wander.webp", "scripts.ttf",
                 "OFL.txt", "approaches.json", "atlas-base.json"):
        public["/huangshan/" + name] = skin / name
    public["/huangshan/trip.html"] = skin / "index.html"
    public["/huangshan/earcut.txt"] = ROOT.parent / "dot/node_modules/earcut/LICENSE"
    public["/huangshan/terrain-sentinel-map.webp"] = ROOT / "v15/site/terrain-sentinel-map.webp"
    for name in ("scenic-local-data.json", "public-geo.json", "THREE-LICENSE.txt"):
        public["/huangshan/" + name] = terrain / name
    for asset in terrain.glob("terrain-*"):
        if re.fullmatch(r"terrain-[a-z-]+\.(?:webp|bin)", asset.name):
            public["/huangshan/" + asset.name] = asset
    for name in ("lake.webp", "ridge.webp"):
        public["/shared/" + name] = ROOT.parent / "shared" / name
    engine = summit_client()
    # Serve the same gallery and licence links in a clean checkout. Never
    # mount the project directory, the private archives or the editable models.
    for name in ("index.html", "gallery.js", "style.css", "mark.svg",
                 "media/landscape.woff", "media/OFL.txt", "westlake/LICENSES.html",
                 "westlake/osm-local.json.gz", "westlake/arrival-cover.webp",
                 "westlake/preview.html", "westlake/preview-steps.webp",
                 "westlake/fallback-lake.jpg"):
        public["/" + name] = GALLERY_DIR / name
    for name in ("NOTICE.txt", "fonts/OFL.txt", "fonts/brush.ttf", "mark.svg"):
        public["/westlake/" + name] = ROOT.parent / "dot/public" / name
    # Keep older local preview links available when RC03 is present.
    other = set()
    if ZIP.is_file():
        with zipfile.ZipFile(ZIP) as z:
            other = {"/" + n for n in z.namelist() if n.startswith(("media/", "westlake/"))
                     or n in ("index.html", "gallery.js", "style.css", "mark.svg")}

    class Page(BaseHTTPRequestHandler):
        # The entire GET/HEAD surface has explicit lengths, including
        # redirects. 304 responses carry no body. Allow one browser to
        # reuse its sockets for the module graph, then expire idle ones.
        protocol_version = "HTTP/1.1"
        timeout = 15
        disable_nagle_algorithm = True

        def do_GET(self):
            path = unquote(urlsplit(self.path).path)
            if path in ("/huangshan", "/westlake"):
                self.send_response(302)
                self.send_header("Location", path + "/")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if path.endswith("/"):
                path += "index.html"
            if path == "/westlake/index.html":
                if not ensure_lake():
                    self.send_response(503)
                    msg = ('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
                           '<title>西湖漫游</title><p>西湖未能启动，请检查本机 Node.js 和 8124 端口。</p>'
                           '<a href="/">返回山水之间</a>　<a href="/westlake/">重试</a></html>').encode()
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Content-Length", str(len(msg)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    if self.command != "HEAD":
                        self.wfile.write(msg)
                    return
                self.send_response(302)
                self.send_header("Location", "http://127.0.0.1:8124/?suite=1")
                self.send_header("Content-Length", "0")
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                return
            if path in ("/huangshan/trip", "/huangshan/sources", "/westlake/preview"):
                path += ".html"
            if path == "/local-version.txt":
                data = GALLERY
            elif path == "/mountain-version.txt":
                data = KIND
            elif path == "/huangshan/summit.mjs":
                data = engine()
            elif path in public and public[path].is_file() and not public[path].is_symlink():
                data = public[path].read_bytes()
            elif path in other:
                with zipfile.ZipFile(ZIP) as z:
                    data = z.read(path[1:])
            else:
                return self.send_error(404)
            if path == "/index.html":
                data = local_gallery(data.decode("utf8"))
            # Validate on each navigation. Edited sources always win, even
            # when a replacement has the same name and length.
            etag = '"' + hashlib.sha256(data).hexdigest() + '"'
            version = path in ('/local-version.txt', '/mountain-version.txt')
            if not version and self.headers.get("If-None-Match") == etag:
                self.send_response(304)
                self.send_header("ETag", etag)
                self.send_header("Cache-Control", "private, no-cache")
                self.end_headers()
                return
            self.send_response(200)
            mime = TYPES.get(Path(path).suffix) or mimetypes.guess_type(path)[0] or "application/octet-stream"
            self.send_header("Content-Type", mime + ("; charset=utf-8" if mime.startswith("text/") else ""))
            self.send_header("Cache-Control", "no-store" if version else "private, no-cache")
            self.send_header("ETag", etag)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(data)
        do_HEAD = do_GET

    with PreviewServer(ADDRESS, Page) as server:
        server.serve_forever()


def ready():
    try:
        with urlopen(BASE + "/mountain-version.txt", timeout=0.5) as reply:
            return reply.read(100) == KIND
    except OSError:
        return False


if __name__ == "__main__":
    if "--serve" in sys.argv:
        serve()
    elif not (GALLERY_DIR / "index.html").is_file() and not ZIP.is_file():
        sys.exit("缺少选景页，请检查 shared/gallery 目录是否完整。")
    else:
        if not ready():
            server = subprocess.Popen([sys.executable, "-B", "-X", "utf8", __file__, "--serve"],
                                      creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                                      stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                                      stderr=subprocess.DEVNULL, start_new_session=os.name != "nt")
            for _ in range(125):
                if ready():
                    break
                if server.poll() is not None:
                    sys.exit("黄山启动失败，请检查 8125 端口或运行 python huangshan/tools/serve.py --serve。")
                time.sleep(0.2)
            else:
                sys.exit("黄山本机服务未就绪。")
        print(URL)
        if "--no-browser" not in sys.argv:
            webbrowser.open(URL)
