"""Optional build kit for Windows x64. Read official locked URLs and validate every archive.
This step can run on a connected Linux/macOS computer. There is no installer here.
"""
import base64, hashlib, json, tarfile, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import urllib.request
import zipfile

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'win-cache'

def entries():
    js=json.loads((ROOT/'package-lock.json').read_text('utf-8'))['packages']
    for lib,v in js.items():
        if not lib or ('os' in v and 'win32' not in v['os']) or ('cpu' in v and 'x64' not in v['cpu']):
            continue
        if not v['resolved'].startswith('https://registry.npmjs.org/') or not v['integrity'].startswith('sha512-'):
            raise ValueError(lib)
        digest=base64.b64decode(v['integrity'][7:]).hex()
        name=v['resolved'].split('/')[-1]
        yield CACHE/'npm'/(digest[:20]+'-'+name),v['resolved'],'sha512',digest
    for spec in json.loads((ROOT/'checks/windows-wheels.json').read_text('utf-8')):
        if not spec['url'].startswith('https://files.pythonhosted.org/'):
            raise ValueError(spec['filename'])
        yield CACHE/'wheels'/spec['filename'],spec['url'],'sha256',spec['sha256']

def check(path,algorithm,expected):
    with path.open('rb') as f:
        assert_hash=hashlib.file_digest(f,algorithm).hexdigest()
    if assert_hash!=expected:
        raise ValueError('Digest mismatch '+str(path))
    if algorithm=='sha512':
        with tarfile.open(path,'r:gz') as t:
            if not any(n.count('/')==1 and n.endswith('/package.json') for n in t.getnames()):raise ValueError(path)
    else:
        with zipfile.ZipFile(path) as z:
            if z.testzip():raise ValueError('Wheel integrity check failed')
    return path.stat().st_size

def ensure(args):
    path,url,algorithm,expected=args
    if not path.is_file() and len(sys.argv)>1 and sys.argv[1]=='download':
        path.parent.mkdir(parents=True,exist_ok=True)
        part=path.with_suffix('.part')
        with urllib.request.urlopen(url,timeout=70) as stream,part.open('wb') as f:
            while data:=stream.read(1024*1024):f.write(data)
        check(part,algorithm,expected)
        if path.exists():raise FileExistsError(path)
        part.rename(path)
    return check(path,algorithm,expected)

if __name__=='__main__':
    jobs=sorted(set(entries()))
    with ThreadPoolExecutor(max_workers=5) as pool:
        sizes=list(pool.map(ensure,jobs))
    print('PASS',len(jobs),'official compressed packages',sum(sizes),'bytes',flush=True)
