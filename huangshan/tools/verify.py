"""Verify the downloaded originals and the recovered Huangshan release without unpacking again."""
import hashlib
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
PACKAGES = {
    "Huangshan-V13.1-Source.zip": "a6afe3d9f27d0c0e0eadc7776973c076a39251ab0df19654bbc101f1da0c658e",
    "Huangshan-V14-Source.zip": "7351cc422d0af2318ffe3d15b1ce076b4d97336cad9d872f19dfecea4bbfe4e3",
    "Huangshan-V15-Visual-Source-C.zip": "10cdad0bc7470dbd385ea21d164a93ed60b9c602dbbfff2622c09702246db6c2",
    "ShanShui-Pages-2.5D-Release.zip": "b9fee6f14ac37dcb9011c981e2132800c75a8b93c9bd7696da10c80b4ed6c3ba"
}
ART = {
    "flagstone.js": "7afdeda92ba6b7d9a28f6b65ceb65368a8f8f2a3e432fc8dfa18604ad7923d80",
    "near-light.js": "c9020bfb930461c5c0aced94d2d050144b855ef044005442d8b5be342179d79b",
    "terrain-forest.js": "1083f5256c26b4bad18409bd92def05cb2506b97c7c68568e440594fc9318254",
    "terrain-scree.js": "034eddd15da2ee10d112248caf6fef694d9150dc752a98b06f5d9f689aae062b",
    "terrain.js": "50278070e0538e6567d85831669bd73590f14913c185cf67f6ebd38094ddca41"
}


def check(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f"File changed: {path}")


def verify_tree(archive, prefix, directory):
    count = 0
    with ZipFile(archive) as z:
        for name in z.namelist():
            if not name.startswith(prefix) or name.endswith("/"):
                continue
            path = ROOT / directory / name[len(prefix):]
            check(path, hashlib.sha256(z.read(name)).hexdigest())
            count += 1
    print(directory, count)
    return count


for name, digest in PACKAGES.items():
    check(ROOT.parent / "原包" / name, digest)
for name, digest in ART.items():
    check(ROOT / "visual" / name, digest)
release = ROOT.parent / "ShanShui-Overnight-RC03-PC.zip"
check(release, "b1abad05fcf9684395d0681d5f3769916894c304834be75e2d7da3fd8b1a7af0")
baseline = ROOT.parent / "原包" / "Huangshan-V15-Visual-Source-C.zip"
if verify_tree(baseline, "Huangshan-V15-Visual-Source-C/", "v15") != 179:
    raise ValueError("V15 archive incomplete")
if verify_tree(release, "huangshan/", "play") != 50:
    raise ValueError("RC03 archive incomplete")
check(ROOT / "source/h-interface.css", hashlib.sha256((ROOT / "play/experience-h-interface-7d4c4410d63a.css").read_bytes()).hexdigest())
print("PASS: 4 downloaded packages, 5 visual patches, V15, RC03, L2 CSS")
