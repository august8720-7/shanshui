"""Fetch or verify the upstream sources. Originals are byte copies. Never resize in this tree.
Usage: python scripts/masters.py catalog | source | studio | ultra | verify
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys,os,requests,hashlib,json,time
root=Path(__file__).resolve().parents[1]
base=Path(os.environ.get('XIHU_MASTERS',root/'masters')).resolve()
catalog=base/'catalog'
catalog.mkdir(parents=True,exist_ok=True)
registry=json.loads((root/'assets/materials.json').read_text('utf-8'))
textures=registry['textures']
skies=registry['skies']
tile='S2A_51RTP_20261130_0_L2A'
sentinel='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/51/R/TP/2026/11/'+tile+'/TCI.tif'
font='https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf'
def ok(p,meta):
    if not p.is_file():return False
    if 'size' in meta and p.stat().st_size!=meta['size']:return False
    if 'md5' in meta:
        with p.open('rb') as f:return hashlib.file_digest(f,'md5').hexdigest()==meta['md5']
    return p.stat().st_size>1024
def fetch(t):
    path,meta=t
    if ok(path,meta):return
    if path.exists():raise ValueError('Existing source failed validation. Kept untouched: '+str(path))
    path.parent.mkdir(parents=True,exist_ok=True)
    p=path.with_suffix(path.suffix+'.part')
    for attempt in range(3):
        try:
            with requests.get(meta['url'],stream=True,timeout=(24,180)) as response:
                response.raise_for_status()
                with p.open('wb') as f:
                    for chunk in response.iter_content(262144):
                        f.write(chunk)
            if not ok(p,meta):raise IOError('size or digest mismatch')
            if path.parent==catalog:json.loads(p.read_text('utf-8'))
            if path.exists():raise FileExistsError(path)
            p.rename(path)
            print('Verified',path.name,round(path.stat().st_size/1e6,2),'MB',flush=True)
            return
        except (requests.RequestException,OSError) as exc:
            print('Retry',attempt+1,path.name,str(exc)[:220],flush=True)
            if attempt==2:raise
            time.sleep(1.4*(attempt+1))
def files(profile):
    if profile=='catalog':
        for name in [*textures.values(),*skies]:
            yield catalog/(name+'.json'),{'url':'https://api.polyhaven.com/files/'+name}
    if profile=='source':
        yield base/'font/MaShanZheng-Regular.ttf',{'url':font}
        yield base/'sentinel'/(tile+'_TCI.tif'),{'url':sentinel,'size':352372951}
    if profile not in ['studio','ultra','runtime']:return
    detail={'studio':'4k','ultra':'8k','runtime':'1k'}[profile]
    folder=base/('art' if profile=='runtime' else profile)
    for alias,name in textures.items():
        meta=json.loads((catalog/(name+'.json')).read_text('utf-8'))
        for maptype in (['Diffuse','nor_gl'] if profile=='runtime' else ['Diffuse','nor_gl','Rough','Displacement','AO']):
            if maptype not in meta:continue
            choices=meta[maptype]
            res=detail if detail in choices else max([k for k in choices if k.endswith('k')],key=lambda s:int(s[:-1]))
            ext='jpg' if profile=='runtime' else 'exr' if 'exr' in choices[res] else 'png'
            m=choices[res][ext]
            yield folder/m['url'].split('/')[-1],m
    for name in skies:
        meta=json.loads((catalog/(name+'.json')).read_text('utf-8'))['hdri']
        res={'studio':'8k','ultra':'16k','runtime':'2k'}[profile]
        if not res in meta:res=max((k for k in meta if k.endswith('k')),key=lambda s:int(s[:-1]))
        m=meta[res]['hdr']
        yield folder/m['url'].split('/')[-1],m
def run(tasks):
    errors=[]
    with ThreadPoolExecutor(max_workers=3) as pool:
        futures=[pool.submit(fetch,t) for t in tasks]
        for f in futures:
            try:f.result()
            except Exception as exc:errors.append(str(exc))
    if errors:raise RuntimeError(errors)
if __name__=='__main__':
    op=sys.argv[1] if len(sys.argv)>1 else 'verify'
    if op=='verify':
        for name in ['catalog','source','runtime','studio','ultra']:
            if name in ('studio','ultra') and not (base/name).exists():continue
            for p,meta in files(name):
                if not ok(p,meta):raise ValueError(p)
            print(name,'verified')
    elif op in ('catalog','source','studio','ultra','runtime'):
        if op not in ['catalog','source']:run(files('catalog'))
        todo=list(files(op))
        print(op,len(todo),'files',sum(m.get('size',0) for p,m in todo)//1000000,'MB')
        run(todo)
    else:raise SystemExit('Use catalog, source, runtime, studio, ultra or verify')
