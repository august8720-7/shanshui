"""Versioned production snapshot. No uploads, no destructive restore operation.
    py -3.12 field/backup.py --out E:/Lake/Milestone-01.zip
    py -3.12 field/backup.py --out E:/Lake/Milestone-01.zip --originals
    py -3.12 scripts/package.py verify E:/Lake/Milestone-01.zip
"""
from pathlib import Path
import argparse, hashlib, json, os, sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import package as pkg

def digest(file):
    with file.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def intake(folder,files,root=ROOT):
    """Even a *.tmp, *.blend1 or hidden subfolder that is part of a
    registered original capture must be saved with that batch.
    """
    if not folder.is_dir():return
    for f in sorted(folder.iterdir()):
        if not f.is_dir():continue
        record=f/'inventory.json'
        if f.is_symlink() or not record.is_file() or record.is_symlink():
            raise ValueError('Unfinished capture, please inspect '+str(f))
        entry=json.loads(record.read_text('utf-8-sig'))
        if entry['batch']!=f.name or entry['format']!=1:raise ValueError(record)
        expected={}
        for item in entry['items']:
            key=pkg.check_name(item['key'])
            if key in expected:raise ValueError(key)
            expected[key]=item
        source=f/'source'
        if source.is_symlink():raise ValueError(source)
        seen=set()
        for child in source.rglob('*'):
            if child.is_symlink() or not child.resolve().is_relative_to(root.resolve()):raise ValueError(child)
            if child.is_dir():continue
            key=child.relative_to(source).as_posix()
            item=expected.get(key)
            if not item or child.stat().st_size!=item['bytes'] or digest(child)!=item['sha256']:
                raise ValueError('Registered source changed. Inspect '+str(child))
            seen.add(key)
            pkg.add(files,child,child.relative_to(root).as_posix())
        if seen!=set(expected):raise ValueError('Missing source in '+str(f))
        pkg.add(files,record,record.relative_to(root).as_posix())
        print('PASS artist intake',entry['batch'],len(seen),'files')

def collect(args):
    files=pkg.snapshot(argparse.Namespace(with_masters=args.originals))
    intake(ROOT/'user-art/originals',files)
    if args.with_plays:pkg.add(files,ROOT/'play')
    if args.with_cache:pkg.add(files,ROOT/'win-cache')
    return files

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path)
    parser.add_argument('--plan',action='store_true')
    parser.add_argument('--originals',action='store_true')
    parser.add_argument('--with-plays',action='store_true')
    parser.add_argument('--with-cache',action='store_true')
    opt=parser.parse_args()
    out=opt.out.resolve() if opt.out else None
    if not opt.plan:
        if not out or out.suffix.lower()!='.zip':raise ValueError('Specify a new ZIP path')
        if out.exists():raise FileExistsError(out)
        if out.is_relative_to(ROOT) and not out.is_relative_to(ROOT/'snapshots'):
            raise ValueError('Choose snapshots/ or an external location')
    files=collect(opt)
    total=sum(p.stat().st_size for p in files.values())
    print(f'{len(files)} inputs, {total:,} bytes uncompressed')
    print('Workspace sources, authoring, user-art and field are included.')
    print('Project masters:',opt.originals,'Players:',opt.with_plays,'Offline deps:',opt.with_cache)
    print('External references, temporary files, renders, footage and exports need separate retention.')
    if opt.plan:return
    pkg.write_archive(out,files,'work-'+os.urandom(6).hex(),signed=False)
if __name__=='__main__':main()
