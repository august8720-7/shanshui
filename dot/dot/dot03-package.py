"""WestLake Dot03: deterministic source archive + three reversible migrations.

Run from the Dot03 checkout. Pass read-only extracted Park01/Dot01/Dot02 roots.
Only the named new output directory is created. No old checkout is modified.
Python >=3.10, Node.js >=24, Git >=2.30. No network or npm install needed.
"""
import argparse
import difflib
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
import zipfile

p=argparse.ArgumentParser(description=__doc__)
for key in ('park01','dot01','dot02','out'):
    p.add_argument('--'+key,required=True,type=Path)
p.add_argument('--trial',action='store_true',help='allow absent final review files in a rehearsal')
args=p.parse_args()
here=Path.cwd().resolve()
sources={'Park01':args.park01.resolve(),'Dot01':args.dot01.resolve(),'Dot02':args.dot02.resolve()}
out=args.out.resolve()
if not __debug__:
    raise RuntimeError('Run Python without -O; content checks are mandatory.')
if any(out==root or root in out.parents for root in sources.values()):
    raise RuntimeError('Output must not be inside any source baseline.')
assert len(set([here,*sources.values()]))==4
assert (here/'src/dot03-pockets.js').is_file()
assert not out.exists(), 'Use a new output directory.'
skip={'.build','node_modules','QA','QA03','.git','exports','dist','__pycache__','.cache','.vite','.idea','.vscode'}
protected=('authoring/','assets/','public/','scripts/','pipeline/','blender_addon/','dot/vendor/','dot/evidence/')
blobs=('.blend','.glb','.bin','.geojson','.lock','.pbf','.tif','.tiff','.webp','.png','.jpg')
fixed={'dot/baseline.json','dot/Dot02.sha256.json','package-lock.json','package.json'}
key='dot/Dot03.sha256.json'
def read(f):
    return json.loads(f.read_text(encoding='utf-8'))
def sha(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()
def snapshot(root,ignore=()):
    table={}
    for path,dirs,files in os.walk(root):
        dirs[:]=sorted(n for n in dirs if n not in skip and not (Path(path)/n).is_symlink())
        for k in sorted(files):
            f=Path(path)/k
            rel=f.relative_to(root).as_posix()
            if rel in ignore or k.startswith('.env') or k in {'.DS_Store','desktop.ini','Thumbs.db'}:
                continue
            assert not f.is_symlink(),rel
            assert not k.lower().endswith(('.key','.p12','.pem','.pem.txt','.ini','.pyc')),rel
            assert ' ' not in rel and '\n' not in rel and '\t' not in rel,rel
            table[rel]=sha(f)
    return dict(sorted(table.items()))
def emit(data):
    return (json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
def check(command,root,quiet=False):
    q=subprocess.run(command,cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if q.returncode or not quiet:
        print(*command[:3],q.stdout.decode('utf-8','replace').strip()[:680],flush=True)
    q.check_returncode()
def dup(src,dst,files):
    for k in sorted(files):
        b=dst/k;b.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(src/k,b)
def patch_file(before,after,old,new,target):
    rows=[]
    touched=[]
    assert set(old)<=set(new)
    for k,v in sorted(new.items()):
        if old.get(k)==v:
            continue
        touched.append(k)
        exists=k in old
        left='a/'+k if exists else '/dev/null'
        right='b/'+k
        rows.append('diff --git a/'+k+' b/'+k+'\n')
        if not exists:
            rows.append('new file mode 100644\n')
        a=(before/k).read_bytes().decode('utf-8').splitlines(True) if exists else []
        b=(after/k).read_bytes().decode('utf-8').splitlines(True)
        for line in difflib.unified_diff(a,b,fromfile=left,tofile=right,n=3):
            rows.append(line if line.endswith('\n') else line+'\n\\ No newline at end of file\n')
    target.write_bytes(''.join(rows).encode('utf-8'))
    return touched
def archive(z,name,data):
    i=zipfile.ZipInfo(name,(2026,12,17,0,0,0))
    i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16
    z.writestr(i,data,compresslevel=6)

current=snapshot(here,[key])
old={name:snapshot(root) for name,root in sources.items()}
if not args.trial:
    assert all(f in current for f in ('DOT03.md','dot/evidence03/review.json','dot/dot03-viewer.html'))
assert old['Park01']=={**read(here/'dot/baseline.json'),'dot/baseline.json':current['dot/baseline.json']}, 'Unexpected Park01 source'
assert old['Dot02']=={**read(here/'dot/Dot02.sha256.json'),'dot/Dot02.sha256.json':current['dot/Dot02.sha256.json']},'Unexpected Dot02 source'
for name,before in old.items():
    assert set(before)<=set(current),'Removed existing files in '+name
    for k,v in before.items():
        if k.startswith(protected) or k.endswith(blobs) or k in fixed:
            assert current[k]==v,'Protected file changed: '+k
for name,digest in current.items():
    if old['Dot02'].get(name)==digest:
        continue
    assert not name.endswith('.log'), name
    s=(here/name).read_text(encoding='utf-8')
    for token in ['/workspace/'+'scratch/', '/home/'+'agent/', '/tmp/'+'chromium','Bearer '+'eyJ']:
        assert token not in s,'Remove local-only path or token from '+name
assert sum(k.endswith('.glb') for k in current)==32
out.mkdir(parents=True)
(out/'Upgrade').mkdir()
(out/'Dot03.sha256.json').write_bytes(emit(current))
full={**current,key:sha(out/'Dot03.sha256.json')}
manifest={'schema':1,'files':len(current),'packageEntries':len(full),'unchangedGLBs':32,'sources':{}}
archive_path=out/'WestLake-Dot03-Source.zip'
with TemporaryDirectory(dir=out) as d:
    stage=Path(d)/'WestLake-Dot03'
    dup(here,stage,current)
    shutil.copyfile(out/'Dot03.sha256.json',stage/key)
    assert snapshot(stage)==full
    check(['node','dot.mjs','check-dot03'],stage)
    for name,src in sources.items():
        q=out/'Upgrade'/(name+'-to-Dot03.patch')
        touched=patch_file(src,stage,old[name],full,q)
        assert touched
        with TemporaryDirectory(dir=out) as test:
            r=Path(test);dup(src,r,old[name])
            assert snapshot(r)==old[name]
            git=['git','-c','core.autocrlf=false','-c','apply.whitespace=nowarn','apply']
            check(git+['--check',str(q)],r,True)
            check(git+[str(q)],r,True)
            assert snapshot(r)==full,'Forward mismatch: '+name
            check(['node','dot.mjs','check-dot03'],r,True)
            check(git+['--reverse','--check',str(q)],r,True)
            check(git+['--reverse',str(q)],r,True)
            assert snapshot(r)==old[name],'Reverse mismatch: '+name
            if name=='Park01':
                check(['node','dot.mjs','check'],r,True)
            if name=='Dot02':
                check(['node','dot.mjs','check-dot02'],r,True)
        changed=sum(k in old[name] for k in touched)
        manifest['sources'][name]={'files':len(old[name]),'changed':changed,'added':len(touched)-changed,'sha256':sha(q),'forwardBytesIdentical':True,'reverseBytesIdentical':True}
        print(name,manifest['sources'][name],flush=True)
    instructions="""西湖漫游 Dot03 · 可编辑工程

只想游玩：请另取单文件 WestLake-Dot03.html，保存到电脑后用桌面 Chrome 或 Edge 打开。
要继续制作：将本 ZIP 解压到全新文件夹，打开 WestLake-Dot03 里的 DOT03.md。
想定位某一组件：双击 WestLake-Dot03/dot/WORKSHOP.html，可直接查 31 处人文层与 65 个分件。
在该项目根目录启动 PowerShell（建议 Node.js 24 LTS），不必联网或 npm 安装：
  node dot.mjs check-dot03
  node dot.mjs dev 3000
再打开 http://127.0.0.1:3000/ 。退出服务按 Ctrl+C。
逐帧验收表可用 Excel 打开 WestLake-Dot03/dot/evidence03/FRAME-LEDGER.csv。
测量说明与局限在同目录 README.md。以上文件不代表真实定位、现场测绘或显卡性能认证。
不要用 npm run dev 取代这个含 31 处入口的校验方式。

Upgrade 仅供从无修改旧副本迁移。不熟悉 Git 时优先用完整目录，不需要再打补丁。
完整副本已含所有升级；不要继续叠加补丁。请保留旧版本和当前手工原件，切勿直接覆盖它们。
附带的三份补丁互为替代，分别从 Park01、Dot01、Dot02 直达 Dot03，仅选匹配的一份。
例如在一份未修改的 Dot02 副本中，先用 node dot.mjs check-dot02 核验，然后依次执行：
  git apply --check ../Upgrade/Dot02-to-Dot03.patch
  git apply ../Upgrade/Dot02-to-Dot03.patch
  node dot.mjs check-dot03
若使用原始 Park01，首条校验为 node dot.mjs check，补丁改用 Park01-to-Dot03.patch。
回退建议直接打开保留的旧目录。仅在未继续制作的升级副本中，可用同一补丁反向还原：
  git apply --reverse --check ../Upgrade/Dot02-to-Dot03.patch
  git apply --reverse ../Upgrade/Dot02-to-Dot03.patch
路径根据文件夹实际摆放调整。任一检查不通过时立即停止，另存后手工合并，不要强制覆盖。
各路径均在独立空目录按完整文件树实施了升级和撤销，逐文件 SHA-256 一致，见 Upgrade/checks.json。
校验清单不校验自身；Dot03 保留两份旧清单供旧版对应命令使用，不应以重写旧清单的方式消除差异。

内容边界：这里沿用 Park01 交接快照。含两份 Stone02 工程、32 个 GLB 和本轮可编辑组件；
未包含原来大型归档中的完整 GIS、全湖 Blender 总装、各级源材质和全部模型制作历史。
渲染结合已有高程、道路、模型与程序艺术补绘，不是测绘复原，也不能代替现实导航。
"""
    with zipfile.ZipFile(archive_path,'x') as z:
        archive(z,'READ_FIRST.txt',instructions.encode('utf-8-sig'))
        archive(z,'Upgrade/checks.json',emit(manifest))
        for f in sorted((out/'Upgrade').glob('*.patch')):
            archive(z,'Upgrade/'+f.name,f.read_bytes())
        for k in sorted(full):
            archive(z,'WestLake-Dot03/'+k,(stage/k).read_bytes())
with zipfile.ZipFile(archive_path) as z:
    assert not z.testzip()
    assert all(hashlib.sha256(z.read('WestLake-Dot03/'+f)).hexdigest()==h for f,h in full.items())
    assert len(z.namelist())==len(full)+5
manifest.update(size=archive_path.stat().st_size,sha256=sha(archive_path))
(out/'source.json').write_bytes(emit(manifest))
print('PASS',manifest['files'],manifest['size'],manifest['sha256'])

