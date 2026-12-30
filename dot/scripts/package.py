"""WestLake archive builder, local backup and verifier. Standard Python 3.11+.

Each release zip unpacks to the SAME WestLake/ folder, with an independent file list.
The regular release uses an explicit allow-list. For ongoing artist work, use
snapshot to include all artist revisions, new assets and arbitrary project files.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'WestLake/'
RELEASE = json.loads((ROOT/'assets/release.json').read_text('utf-8-sig'))
SOURCES = json.loads((ROOT/'assets/sources.json').read_text('utf-8-sig'))['files']
EXPECTED = {x['path']:x['sha256'] for x in SOURCES}
STORED = {'.zip','.whl','.tgz','.exr','.hdr','.tif','.blend','.glb','.jpg','.jpeg','.png','.pbf','.webp','.gz','.mp4','.bin','.woff2'}
FILE_NAMES = RELEASE['parts']


def check_name(key):
    k=PurePosixPath(key)
    unsafe=any(re.fullmatch(r"(?i:con|prn|aux|nul|com[0-9]|lpt[0-9])",q.split('.')[0]) or
               q.endswith(('.', ' ')) or q in {'.','..',''} or re.search(r'[<>:"\\|?*\x00-\x1f]',q)
               for q in key.split('/'))
    if k.is_absolute() or unsafe:
        raise ValueError('Not a portable path: '+repr(key))
    return key


def add(files, path, name=None):
    if not path.exists() or path.is_symlink():
        raise FileNotFoundError('Missing file or symlink: '+str(path))
    key=check_name(name or path.relative_to(ROOT).as_posix())
    if path.is_file():
        if key in files and files[key] != path:
            raise ValueError('Two sources for '+key)
        files[key]=path
    elif path.is_dir():
        for i in sorted(path.iterdir()):
            if i.name in {'__pycache__','.DS_Store','.git','node_modules','.venv','.build','Thumbs.db'}:
                continue
            if i.suffix in {'.part','.pyc','.tmp'} or re.search(r'\.blend[0-9]+$',i.name):
                continue
            add(files,i,key+'/'+i.name)


def content(part, opts):
    files={}
    core=part in {'core','windows'}
    studio=part in {'studio','windows'}
    groups={part} if part!='windows' else {'core','source','studio'}
    for x in SOURCES:
        if x['pack'] in groups:
            add(files, ROOT/x['path'])
    if core:
        for key in ['README.md','Windows-开始.cmd','docs','play','checks/replay.json','checks/exr-transfer.txt',
                    'checks/verification.json','checks/windows-wheels.json','requirements-windows.lock','src','scripts','pipeline','tests','public',
                    'assets','blender_addon','.gitattributes','.gitignore','package.json','package-lock.json',
                    'eslint.config.js','vite.config.js','index.html','requirements.txt','requirements-lock.txt',
                    'authoring/links.json','authoring/history','authoring/base/'+RELEASE['base'],
                    'authoring/inputs/'+RELEASE['geometry'],'authoring/scenes/'+RELEASE['assembly']+'.blend']:
            add(files,ROOT/key)
        add(files,ROOT/'authoring/scenes'/(RELEASE['tour']+'.blend'))
        for tag in RELEASE['webMaterialPacks']:
            add(files,ROOT/'webpacks'/tag)
        for key,vs in RELEASE['variants'].items():
            for name in vs:
                add(files,ROOT/'authoring/assets'/key/(name+'.blend'))
    if studio:
        add(files,ROOT/'authoring/base'/RELEASE['studio'])
        add(files,ROOT/'authoring/scenes'/(RELEASE['studioAssembly']+'.blend'))
        add(files,ROOT/'authoring/scenes'/(RELEASE['studioTour']+'.blend'))
        add(files,ROOT/'authoring/scenes/WestGallery.blend')
    if part=='web4k':
        # Optional derived web pack, independent of the default material manifest.
        folder=ROOT/'webpacks/hi4k'
        meta=json.loads((folder/'pack.json').read_text('utf-8'))
        if meta.get("size")!=4096 or len(meta['images'])!=26:
            raise ValueError('Expected a complete 4096 texture pack')
        for key,sha in meta['images'].items():
            with (folder/check_name(key)).open('rb') as fh:
                if hashlib.file_digest(fh,'sha256').hexdigest()!=sha:
                    raise ValueError(key)
        add(files,folder)
    if part=='win-cache':add(files,ROOT/'win-cache')
    if part=='history':
        for n in ('v1','v2hd','R1','R1HD'):
            add(files,ROOT/'authoring/base'/n)
        for n in ('WestLake','WestLake-HD','YuhuDemo','Walk-01','Studio-01'):
            add(files,ROOT/'authoring/scenes'/(n+'.blend'))
        add(files,ROOT/'authoring/inputs/Lake01')
        add(files,ROOT/'history')
    if part in {'film','filmHD'}:
        folder=Path(opts.frames or ROOT/'footage'/part)
        clock=json.loads((folder/'timeline.json').read_text(encoding='utf-8-sig'))
        count=sum(round(row[1]*clock['fps']) for row in clock['seq'])
        for i in range(count):
            p=folder/f"{i:05}.jpg"
            if not p.exists() or p.stat().st_size<5000:raise ValueError(str(p))
            add(files,p,'footage/'+part+'/'+p.name)
        for n in ['score.wav','timeline.json','chapters.ffmeta']:
            add(files,folder/n,'footage/'+part+'/'+n)
        for file in sorted((folder/'titles').glob('shot*.png')):
            add(files,file,'footage/'+part+'/titles/'+file.name)
    if part=='renders':
        if not opts.shots:raise ValueError('--shots requires render directory names')
        for name in opts.shots:
            if not re.fullmatch('[A-Za-z0-9_-]+',name):raise ValueError(name)
            folder=ROOT/'renders'/name
            for k in ['inputs.json','shot.json','shot.png','shot.exr']:
                add(files,folder/k)
    if not files:
        raise ValueError('Empty package '+part)
    return files


def snapshot(opts):
    files={}
    omit={'.build','.git','.venv','node_modules','dist','renders','footage','exports','__pycache__','snapshots'}
    if not opts.with_masters:omit.add('masters')
    omit.update({'win-cache','history','play'})
    for p in sorted(ROOT.iterdir()):
        if p.name in omit or p.name.startswith('dist-') or p.name.startswith('.env') or p.suffix in {'.zip','.tmp'}:
            continue
        add(files,p)
    return files


def info(name, deflate=False):
    item=zipfile.ZipInfo(PREFIX+check_name(name),date_time=(2026,12,12,0,0,0))
    item.create_system=3
    item.external_attr=0o100644<<16
    item.compress_type=zipfile.ZIP_DEFLATED if deflate else zipfile.ZIP_STORED
    return item


def write_archive(out, files, part, signed=True):
    if out.exists():raise FileExistsError('Keep the existing archive. Choose a new output location: '+str(out))
    out.parent.mkdir(exist_ok=True,parents=True)
    lines=[]
    seen=set()
    print('Packing',out.name,len(files),'files',flush=True)
    # Reserve the destination with exclusive creation. On failure keep the
    # incomplete archive under a different temporary name for inspection.
    with tempfile.NamedTemporaryFile(prefix=out.stem+'-',dir=out.parent,suffix='.part',delete=False) as f:
        stage=Path(f.name)
    with zipfile.ZipFile(stage,'w',allowZip64=True) as archive:
        for key,file in sorted(files.items()):
            if key.casefold() in seen:raise ValueError('Windows case collision '+key)
            seen.add(key.casefold())
            stat=file.stat()
            h=hashlib.sha256()
            item=info(key,file.suffix.lower() not in STORED)
            item.file_size=stat.st_size
            with archive.open(item,'w',force_zip64=stat.st_size>=2000000000) as dst,file.open('rb') as src:
                while data:=src.read(1024*1024):
                    h.update(data)
                    dst.write(data)
            if file.stat().st_mtime_ns!=stat.st_mtime_ns:raise ValueError('Changed while packing '+key)
            sha=h.hexdigest()
            if signed and key in EXPECTED and sha!=EXPECTED[key]:raise ValueError('Original changed '+key)
            lines.append(sha+'  '+key+'\n')
        key='checks/'+part+'.sha256'
        if key in files:raise ValueError(key)
        archive.writestr(info(key,True),''.join(lines).encode('utf-8'))
    verify_archive(stage)
    try:
        os.link(stage,out)
    except FileExistsError:
        raise
    except OSError:
        import shutil
        with stage.open('rb') as src,out.open('xb') as dst:
            shutil.copyfileobj(src,dst,1024*1024)
    stage.unlink()
    print('Ready',out.name,out.stat().st_size,'bytes',flush=True)


def records(raw):
    rows={}
    for line in raw.decode('utf-8-sig').splitlines():
        sha,k=line.split('  ',1)
        if not re.fullmatch('[0-9a-f]{64}',sha) or k in rows:raise ValueError(line)
        rows[check_name(k)]=sha
    return rows


def verify_archive(file):
    with zipfile.ZipFile(file,'r') as archive:
        listing=archive.namelist()
        if not listing or not listing[-1].startswith(PREFIX+'checks/') or not listing[-1].endswith('.sha256'):
            raise ValueError('Missing final integrity record')
        manifest=records(archive.read(listing[-1]))
        if sorted(listing[:-1])!=sorted(PREFIX+k for k in manifest):
            raise ValueError('File list differs '+str(file))
        for k,h in manifest.items():
            with archive.open(PREFIX+k) as src:
                if hashlib.file_digest(src,'sha256').hexdigest()!=h:raise ValueError(k)
    print('PASS ZIP CRC and SHA-256',len(manifest),flush=True)


def check_installed():
    files=sorted((ROOT/'checks').glob('*.sha256'))
    if not files:raise ValueError('No installed checks/*.sha256 lists')
    failed=[]
    for fp in files:
        table=records(fp.read_bytes())
        count=0
        for k,h in table.items():
            p=ROOT/k
            if p.is_file():
                with p.open('rb') as f:
                    if hashlib.file_digest(f,'sha256').hexdigest()==h:count+=1;continue
            failed.append(k)
        print(fp.name,str(count)+'/'+str(len(table)))
    if failed:
        raise SystemExit('Missing or edited (not overwritten):\n'+'\n'.join(sorted(set(failed))))
    print('PASS all installed checksums')


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    sub=ap.add_subparsers(dest='op',required=True)
    pack=sub.add_parser('release')
    pack.add_argument('parts',nargs='+',choices=list(FILE_NAMES))
    pack.add_argument('--out',type=Path,default=ROOT.parent/'delivery')
    pack.add_argument('--frames',type=Path)
    pack.add_argument('--shots',nargs='+')
    backup=sub.add_parser('snapshot')
    backup.add_argument('output',type=Path)
    backup.add_argument('--with-masters',action='store_true')
    check=sub.add_parser('verify')
    check.add_argument('zips',type=Path,nargs='*')
    opt=ap.parse_args()
    if opt.op=='release':
        for part in opt.parts:
            write_archive(opt.out/FILE_NAMES[part],content(part,opt),part)
    elif opt.op=='snapshot':
        if opt.output.suffix.lower()!='.zip':raise ValueError('Use a new .zip file')
        write_archive(opt.output,snapshot(opt),'backup-'+os.urandom(5).hex(),signed=False)
    elif opt.zips:
        for path in opt.zips:verify_archive(path)
    else:check_installed()
if __name__=='__main__':main()
