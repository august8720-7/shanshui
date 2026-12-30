"""Run the local acceptance suite without changing global PATH or the originals."""
from pathlib import Path
from datetime import datetime
import argparse
import os
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--portable", action="store_true", help="从独立源码副本复验两地，不核对本机存档")
    parser.add_argument("--full", action="store_true", help="另跑长程与画面检查")
    parser.add_argument("--gallery", action="store_true", help="百景定位、东门全程 1080p 实录与逐帧分析")
    parser.add_argument("--detail", action="store_true", help="另测相机跟随和车厢高度")
    parser.add_argument("--long", action="store_true", help="另做后山三十分钟实走及西湖连续游线")
    args = parser.parse_args()
    if args.portable and (args.full or args.gallery or args.detail or args.long):
        parser.error("--portable 单独使用，不能与原件验收或长测选项混用。")
    if not args.portable and not (ROOT / "ShanShui-Overnight-RC03-PC.zip").is_file():
        sys.exit("原件验收需要本机保存的历史压缩包与提交。在独立源码副本中，请运行 验收山水之间.cmd --portable。")
    local = Path(r"D:\AI\envs\node\node.exe")
    node = str(local) if local.is_file() else shutil.which("node")
    if not node:
        sys.exit("请先检查本机 Node.js 24 环境。")
    env = os.environ.copy()
    env["PATH"] = str(Path(node).parent) + os.pathsep + env.get("PATH", "")
    for key in ("FILM", "HS_OPTIONS", "HS_CDP", "COMPARE", "SAMPLE_PLAN", "LAKE_PORT"):
        env.pop(key, None)

    def run(exe, *parts):
        print("▶", *parts, flush=True)
        subprocess.run([exe, *parts], cwd=ROOT, env=env, check=True)

    def test(tool, name, *args):
        run(node, "huangshan/tools/" + tool + ".cjs", tag + "-" + name, *args)

    tag = datetime.now().strftime("summit-%Y%m%d-%H%M%S")
    run(sys.executable, "-B", "-X", "utf8", "tools/open_suite.py", "--no-browser")
    run(sys.executable, "-B", "-X", "utf8", "tools/verify_preview.py", tag + "-resources")
    if args.portable:
        run(node, "huangshan/tools/build-summit.cjs")
        run(node, "huangshan/tools/summit-properties.mjs", tag + "-limits")
        run(node, "dot/tests/h09w-carry.mjs")
        test("gallery-test", "gallery")
        test("summit-check", "live")
        run(node, "dot/tests/h09w-journey.mjs")
        print("独立源码验收完成（未核对历史原包）", tag)
        return
    run(sys.executable, "-B", "-X", "utf8", "huangshan/tools/verify.py")
    for part in ("build-engine.cjs", "check-origin.cjs", "test-collision.mjs"):
        run(node, "huangshan/tools/" + part)
    for part in ("h09w-verify.mjs", "h09w-carry.mjs"):
        run(node, "dot/tests/" + part)
    # Historical lake/berth checks stay on the original West Lake entry.
    # Mountain coverage now targets the independent client and its own DOM.
    run(node, "huangshan/tools/build-summit.cjs")
    run(node, "huangshan/tools/summit-properties.mjs", tag + "-limits")
    run(node, "huangshan/tools/invariants.mjs", tag + "-properties")
    run(node, "huangshan/tools/stamp-race.mjs", tag + "-stamps")
    test("l4-test", "checks", "--lake")
    test("journal-test", "journal")
    test("summit-check", "live")
    if args.full:
        for tool, name in (("play-test", "play"), ("flow-test", "flow"), ("input-mix", "input"),
                           ("vista-test", "vista"), ("desktop-test", "desktop"), ("interleave", "interleave"),
                           ("transitions", "changes"), ("return-test", "return")):
            test(tool, name, "--lake")
        for tool, name in (("detour-test", "detours"), ("gallery-test", "gallery"),
                           ("traffic-test", "traffic"), ("footfall", "feet"), ("lake-cover", "cover"),
                           ("land-test", "recovery")):
            test(tool, name)
        run(node, "dot/tests/h09w-journey.mjs")
        test("loading", "load", "1")
        test("summit-clearance", "gorge")
        run(node, "huangshan/tools/summit-routing.mjs", tag + "-routing")
        test("summit-footing", "soles")
        test("summit-actions", "mixed")
        test("summit-passage", "sight")
        test("summit-depth", "depth")
        test("summit-motion", "tracking", "--images", "sweep")
        test("endurance", "walk", "mountain", "60", "--fine")
        test("enter-mountain", "east", "east", "--clock")
    if args.gallery:
        test("summit-audit", "sample", *(["--linger"] if args.long else []))
        test("enter-mountain", "film", "east", "--film", "--clock")
        test("motion-check", "film")
        test("playback", "playback", "huangshan/.build/" + tag + "-film/tour.mp4")
    if args.detail and not args.full:
        test("summit-motion", "tracking", "--images", "sweep")
    if args.long:
        test("circuit", "cycles", "20")
        test("endurance", "hill", "mountain", "1800")
        test("endurance", "lake", "lake", "600")
        test("endurance", "loop", "loop", "1800")
        test("stillness", "idle", "lake", "600")
        test("stillness", "summit-idle", "summit", "600")
    print("完成", tag)


if __name__ == "__main__":
    main()
