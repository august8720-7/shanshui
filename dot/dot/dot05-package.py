"""Package a verified Dot05 working copy plus one reversible Dot04 patch.

Run from the Dot05 project root. Input baseline is an independent,
original Dot04 extraction. Output must not exist. Never writes baseline.
Uses only Python 3.10+, Git and Node.js. This does not publish a site.
"""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
import difflib,hashlib,json,os,shutil,subprocess,zipfile
p=ArgumentParser(description=__doc__)
p.add_argument('--dot04',required=True,type=Path)
p.add_argument('--out',required=True,type=Path)
p.add_argument('--trial',action='store_true')
args=p.parse_args()
if not __debug__:raise SystemExit('Assertions required')
here=Path.cwd().resolve();prior=args.dot04.resolve();out=args.out.resolve()
assert here!=prior and prior not in here.parents and here not in prior.parents
assert not out.exists() and prior not in out.parents and out!=prior
key='dot/Dot05.sha256.json'
beforeKey='dot/Dot04.sha256.json'
assert (prior/'DOT04.md').is_file() and (here/'src/dot05-atmosphere.js').is_file()
skip={'.build','node_modules','QA','QA03','qa04','QA05','.git','exports','dist','__pycache__','.cache','.vite','.idea','.vscode','win-cache'}
protected=('authoring/','assets/','public/','scripts/','pipeline/','blender_addon/','dot/vendor/','dot/evidence/','dot/evidence03/','dot/evidence04/')
hold={'dot/baseline.json','dot/Dot02.sha256.json','dot/Dot03.sha256.json',beforeKey,'package-lock.json','package.json','DOT03.md','DOT02.md','START_HERE.md'}
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def snapshot(base,ignore=()):
 result={}
 for path,dirs,files in os.walk(base):
  dirs[:]=sorted(n for n in dirs if n not in skip and not (Path(path)/n).is_symlink())
  for k in sorted(files):
   f=Path(path)/k; rel=f.relative_to(base).as_posix()
   if rel in ignore or k.startswith('.env') or k in {'.DS_Store','desktop.ini','Thumbs.db'}:
    continue
   assert not f.is_symlink() and not k.lower().endswith(('.key','.p12','.pem','.ini','.pyc')),rel
   assert ' ' not in rel and '\n' not in rel and '\t' not in rel,rel
   result[rel]=sha(f)
 return dict(sorted(result.items()))
def encode(v):
 return (json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
def withSelf(manifest,value):
 return {**manifest,key:value}
def run(c,path):
 r=subprocess.run(c,cwd=path,check=True,text=True,stdout=subprocess.PIPE)
 if r.stdout:print(r.stdout.strip()[:660],flush=True)
def add(z,name,body):
 i=zipfile.ZipInfo(name,(2026,12,17,0,0,0))
 i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16
 z.writestr(i,body,compresslevel=6)
def bytes_for(f):
 return f.read_bytes()
old=snapshot(prior)
assert old=={**json.loads((prior/beforeKey).read_text()),beforeKey:sha(prior/beforeKey)}
known=snapshot(here,[key])
assert set(old)<=set(known)
assert all(known[k]==value for k,value in old.items() if k in hold or k.startswith(protected))
assert len([k for k in known if k.endswith('.glb')])==32
assert len([k for k in known if k.endswith('.blend')])==2
assert not any(k.startswith('qa04/') or k.startswith('exports/') for k in known)
if not args.trial:
 assert all(k in known for k in ['DOT05.md','dot/evidence05/README.md','dot/evidence05/results.json'])
 assert json.loads((here/'dot/evidence05/results.json').read_text())['build'].startswith('WestLake Dot05')
patch=[]
entries=[]
manifest=encode(known);manifestSha=hashlib.sha256(manifest).hexdigest()
new=withSelf(known,manifestSha)
for name,h in sorted(new.items()):
 if old.get(name)==h:continue
 entries.append(name)
 exists=name in old
 patch.append('diff --git a/'+name+' b/'+name+'\n')
 if not exists:patch.append('new file mode 100644\n')
 a=('a/'+name) if exists else '/dev/null'
 aa=(prior/name).read_bytes().decode('utf-8').splitlines(True) if exists else []
 bb=(manifest if name==key else bytes_for(here/name)).decode('utf-8').splitlines(True)
 patch.extend(t if t.endswith('\n') else t+'\n\\ No newline at end of file\n'
              for t in difflib.unified_diff(aa,bb,fromfile=a,tofile='b/'+name,n=3))
payload=''.join(patch).encode('utf-8')
out.mkdir(parents=True)
p=out/'Dot04-to-Dot05.patch';p.write_bytes(payload)
(out/'Dot05.sha256.json').write_bytes(manifest)
with TemporaryDirectory(dir=out) as d:
 trial=Path(d)
 for k in old:
  b=trial/k;b.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(prior/k,b)
 assert snapshot(trial)==old
 run(['git','apply','--check',str(p)],trial)
 run(['git','apply',str(p)],trial)
 assert snapshot(trial)==new
 run(['node','dot.mjs','check-dot05'],trial)
 run(['git','apply','--reverse','--check',str(p)],trial)
 run(['git','apply','--reverse',str(p)],trial)
 assert snapshot(trial)==old
 run(['node','dot.mjs','check-dot04'],trial)
upgrade={'from':'Dot04','to':'Dot05','testedWholeTreeBothDirections':True,'changes':entries,'patchSha256':sha(p),
         'frozenOldManifestSHA256':sha(prior/beforeKey),'assetModesPreserved':32}
readme=(here/'dot/DOT05-PACKAGE.txt').read_bytes()
art=out/'WestLake-Dot05-Source.zip'
with zipfile.ZipFile(art,'x') as z:
 add(z,'READ_FIRST.txt',readme)
 add(z,'Upgrade/Dot04-to-Dot05.patch',payload)
 add(z,'Upgrade/checks.json',encode(upgrade))
 for k,d in sorted(new.items()):
  v=manifest if k==key else (here/k).read_bytes()
  assert hashlib.sha256(v).hexdigest()==d,k
  assert not Path(k).is_absolute() and '..' not in Path(k).parts
  add(z,'WestLake-Dot05/'+k,v)
with zipfile.ZipFile(art) as z:
 assert z.testzip() is None and len(z.namelist())==len(new)+3
 assert len({k.lower() for k in z.namelist()})==len(z.namelist())
assert snapshot(here,[key])==known and snapshot(prior)==old
desc={'format':1,'files':len(known),'unchangedGLBs':32,'unchangedBlender':2,'bytes':art.stat().st_size,'sha256':sha(art),'upgrade':upgrade}
(out/'source.json').write_bytes(encode(desc))
print('PASS',len(known),'files.',art.stat().st_size,sha(art))
