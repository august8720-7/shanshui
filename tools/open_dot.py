"""Start the local editable West Lake project without changing the user's environment."""
import json
import shutil
import subprocess
import sys
import time
import webbrowser
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:8124/"


def ready():
    try:
        with urlopen(URL + "local-version.json", timeout=0.5) as response:
            if json.load(response) != {"project": "westlake", "version": "H09W"}:
                return False
        with urlopen(URL + "desktop-version.txt", timeout=0.5) as response:
            return response.read(100) == b"westlake-L5-desktop"
    except (OSError, ValueError):
        return False


def main():
    if not ready():
        node = Path(r"D:\AI\envs\node\node.exe")
        exe = str(node) if node.is_file() else shutil.which("node")
        if not exe:
            sys.exit("没有找到 Node.js，请检查本机的 Node.js 24 环境。")
        server = subprocess.Popen(
            [exe, "dot.mjs", "dev", "8124"], cwd=ROOT / "dot",
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        for _ in range(50):
            if ready():
                break
            if server.poll() is not None:
                sys.exit("开发服务启动失败，请检查 8124 端口是否被占用。")
            time.sleep(0.2)
        else:
            sys.exit("西湖开发服务没有就绪，请在 dot 目录运行 node dot.mjs dev 8124 查看原因。")
    print(URL, flush=True)
    if "--no-browser" not in sys.argv:
        webbrowser.open(URL)


if __name__ == "__main__":
    main()
