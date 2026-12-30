"""Replay the frozen sources without touching any checked-in game file, art file or master.
Usage: python scripts/preprocess.py [--geo-only] [--native] [--compare]
The last path printed is a new staging directory. Promote only inspected derivatives.
"""
from pathlib import Path
import os,sys,subprocess,shutil,hashlib,gzip,tempfile,json,argparse
root=Path(__file__).resolve().parents[1]
def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--geo-only',action='store_true')
    ap.add_argument('--native',action='store_true',help='Also emit native WGS84 GeoJSON layers')
    ap.add_argument('--compare',action='store_true',help='Exit nonzero if runtime data differs')
    ap.add_argument('--masters',default=str(root/'masters'))
    opt=ap.parse_args()
    masters=Path(opt.masters).resolve()
    temp=root/'.build'
    temp.mkdir(exist_ok=True)
    stage=Path(tempfile.mkdtemp(dir=temp,prefix='gis-'))
    print('Staging under',stage,flush=True)
    project=stage/'project'
    gis=stage/'scratch/gis'
    cache=project/'public'
    gis.mkdir(parents=True)
    (cache/'materials').mkdir(parents=True)
    # Make all older standalone tools operate on a new tree.
    for f in ['scripts','src','assets']:
        shutil.copytree(root/f,project/f,ignore=shutil.ignore_patterns('__pycache__'))
    for name in ['dem.tif','zhejiang.osm.pbf']:
        shutil.copyfile(masters/'geo'/name,gis/name)
    tile='S2A_51RTP_20261130_0_L2A'
    import rasterio
    import numpy as np
    from rasterio.windows import Window
    with rasterio.open(masters/'sentinel'/(tile+'_TCI.tif')) as t:
        win=Window(1400,4100,2300,2300)
        original=t.read(window=win)
        if (masters/'sentinel'/(tile+'.tif')).exists():
            with rasterio.open(masters/'sentinel'/(tile+'.tif')) as src:
                if not (t.crs==src.crs and t.window_transform(win)==src.transform and np.array_equal(original,src.read())):
                    raise ValueError('The saved window does not match its source georeferencing and pixels.')
        with rasterio.open(gis/(tile+'.tif'),'w',driver='GTiff',height=win.height,width=win.width,count=3,
                dtype='uint8',crs=t.crs,transform=t.window_transform(win),compress='DEFLATE')as ds:ds.write(original)
    env={**os.environ,'OPENBLAS_NUM_THREADS':'1','PYTHONUTF8':'1','PYTHONHASHSEED':'0','PROJ_NETWORK':'OFF'}
    def run(*args):
        print('Run',*args,flush=True)
        subprocess.run(args,cwd=project,check=True,env=env)
    if opt.native:run(sys.executable,'scripts/extract.py',gis,'--native')
    for name in ['extract','prepare','satellite','cover','shallows']:run(sys.executable,'scripts/'+name+'.py')
    if not opt.geo_only:
        run(sys.executable,'scripts/relief.py',masters)
        run('node','scripts/materials.mjs',masters/'art')
        run('node','scripts/canopies.mjs')
        fonts=cache/'fonts'
        fonts.mkdir()
        shutil.copyfile(masters/'font/OFL.txt',fonts/'OFL.txt')
        run(sys.executable,'-m','fontTools.subset',masters/'font/MaShanZheng-Regular.ttf',
            '--text=西湖漫游杭州全图览 ','--name-IDs=0,1,2,3,4,5,6,14','--notdef-outline','--layout-features=*','--output-file='+str(fonts/'brush.ttf'))
    report={}
    for p in sorted(cache.rglob('*')):
        if not p.is_file() or p.name.endswith('.aux.xml'):continue
        k=p.relative_to(cache).as_posix()
        ref=root/'public'/k
        a=digest(p);b=digest(ref) if ref.is_file() else None
        same=a==b
        if not same and b and k=='lake.bin':
            same=gzip.decompress(p.read_bytes())==gzip.decompress(ref.read_bytes())
        if not same and b and p.suffix in ['.webp','.jpg','.png']:
            from PIL import Image
            same=np.array_equal(np.asarray(Image.open(p)),np.asarray(Image.open(ref)))
        if not same and b and p.suffix=='.ttf':
            from fontTools.ttLib import TTFont
            def outlines(fn):
                f=TTFont(fn)
                return {u:f['glyf'][g].compile(f['glyf']) for u,g in f.getBestCmap().items()}
            same=outlines(p)==outlines(ref)
        report[k]={'sha256':a,'reference':b,'identicalContent':same}
        if not same:print('REVIEW',k)
    (stage/'replay.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    diff=[k for k,v in report.items() if not v['identicalContent']]
    print('Compared',len(report),'outputs including geometry. Different:',diff,flush=True)
    print('Staged public tree',cache,flush=True)
    if diff and opt.compare:raise SystemExit(2)
if __name__=='__main__':main()
