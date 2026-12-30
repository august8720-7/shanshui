"""Assemble a new, standalone Park01 Windows distribution.
Run from a clean copy. Use field/backup.py to back up later artwork.
"""
import argparse, sys, re, json, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
sys.path.insert(0,str(ROOT))
import package as pkg
from extensions import release as craft

NAME='西湖工程-Windows完整版.zip'
PLAYER='西湖漫游-互动.html'
def content():
    files=pkg.content('windows',None)
    for n in ['web4k','win-cache']:
        files.update(pkg.content(n,None))
    files.update(craft.content(ROOT/'play/WestLake-Craft.html'))
    for key in ['先读我.txt','Windows-布景.cmd','field','authoring/scenes/Studio-Park01.blend',
                'authoring/scenes/Tour-Park01.blend','authoring/field/Park01','play/WestLake-Park.html']:
        pkg.add(files,ROOT/key)
    doc=json.loads((ROOT/'authoring/field/Park01/field.json').read_text('utf8'))
    assert not doc['untracked'] and len(doc['assets'])==14 and len(doc['parts'])==6
    lock=dict(doc['files'])
    for row in doc['assets'].values():
        for part in [row['near'],row['far']]:
            lock['authoring/field/Park01/'+part['path']]=part['sha256']
    for key,digest in lock.items():
        with files[key].open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()!=digest:raise ValueError(key)
    for entry in pkg.SOURCES:
        if entry['pack'] in ('core','studio','source'):assert entry['path'] in files
    cmd=files['Windows-布景.cmd'].read_bytes()
    assert b'\n' not in cmd.replace(b'\r\n',b'')
    code=cmd.decode('utf8')
    labels=set(re.findall(r'^:(\w+)',code,re.M))
    assert not set(re.findall(r'\bgoto (\w+)',code,re.I))-labels
    choice=re.search(r'choice.exe /C (\w+) ',code)[1]
    block=code[code.index('choice.exe'):code.index(':play\r\n')]
    actions=re.findall(r'if errorlevel (\d+) goto (\w+)',block)
    assert [int(k) for k,a in actions]==list(range(len(choice),0,-1))
    assert dict(zip(choice,[a for k,a in reversed(actions)]))==dict(zip(
        'WHATEPDIFQ',['play','help','artist','tour','desk','panel','doctor','dependencies','files','quit']))
    assert len(files)==len({p.casefold() for p in files})
    print('PASS PKG',len(files),'files',len(lock),'verified source and model links. Windows menu targets and CRLF verified.',flush=True)
    return files
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--out',type=Path,default=ROOT.parent/'delivery')
    p.add_argument('--check',action='store_true')
    o=p.parse_args()
    files=content()
    if not o.check:pkg.write_archive(o.out/NAME,files,'park01')
