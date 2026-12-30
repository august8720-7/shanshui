"""Start both private, loopback-only previews and open the original gallery."""
from pathlib import Path
import subprocess
import sys
import webbrowser
from urllib.request import urlopen


def launch():
    root = Path(__file__).resolve().parents[1]
    for script in ("tools/open_dot.py", "huangshan/tools/serve.py"):
        subprocess.run([sys.executable, "-B", "-X", "utf8", str(root / script),
                        "--no-browser"], cwd=root, check=True)
    url = "http://127.0.0.1:8125/"
    with urlopen(url + "westlake/", timeout=8) as reply:
        if "suite-return" not in reply.read().decode("utf-8"):
            sys.exit("西湖端口仍在运行旧预览，请关闭旧预览服务再启动。")
    print(url)
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)


if __name__ == "__main__":
    launch()
