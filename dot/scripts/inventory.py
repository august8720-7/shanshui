"""Index the exact inputs of this release. Verifying the archive only needs Python >=3.11.
Re-indexing from a new complete source tree additionally needs requirements-lock.txt.
Never overwrite a signed list in place. Use an explicit new --out for each snapshot.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "masters"
DEFAULT = ROOT / 'assets/sources.json'
PACKS = {'source': [], 'studio': [], 'ultra1': ['wood', 'beam', 'tile'],
         'ultra2': ['slab', 'stone', 'cobble'], 'ultra3': ['wall', 'road', 'rock'],
         'ultra4': ['bark', 'grass'], 'ultra5': ['sky']}

def load(p):
    return json.loads(p.read_text('utf-8-sig'))

def digest(path, kind='sha256'):
    with path.open('rb') as f:
        return hashlib.file_digest(f, kind).hexdigest()

def poly_index():
    idx = {}
    def scan(item):
        if isinstance(item, dict):
            if {'url', 'size', 'md5'} <= item.keys():
                idx[item['url'].split('/')[-1]] = item
            else:
                for i in item.values():
                    scan(i)
        if isinstance(item, list):
            for i in item:
                scan(i)
    for j in (BASE/'catalog').glob('*.json'):
        scan(load(j))
    return idx

def dimensions(p):
    if p.suffix == '.tif':
        import rasterio
        with rasterio.Env(GDAL_PAM_ENABLED='NO'), rasterio.open(p) as src:
            return dict(sizePx=[src.width,src.height], crs=str(src.crs), transform=list(src.transform)[:6],
                        bands=src.count, dataType=list(src.dtypes))
    if p.suffix == '.jpg':
        from PIL import Image
        with Image.open(p) as im:
            return dict(sizePx=list(im.size))
    if p.suffix == '.hdr':
        with p.open('rb') as f:
            m=re.search(rb'[-+]Y ([0-9]+) [-+]X ([0-9]+)', f.read(4096))
        return dict(sizePx=[int(m[2]),int(m[1])], colorSpace='scene linear')
    if p.suffix == '.exr':
        import OpenEXR
        f=OpenEXR.File(str(p),header_only=True)
        lo,hi=f.header()['dataWindow']
        return dict(sizePx=[int(q) for q in hi-lo+1],colorSpace='sRGB' if '_diff_' in p.name else 'Non-Color')
    return {}

def generate():
    data = load(ROOT/'assets/materials.json')
    poly = poly_index()
    res = []
    for p in sorted(BASE.rglob('*')):
        if not p.is_file() or p.name.startswith('.'):
            continue
        section = p.relative_to(BASE).parts[0]
        row = dict(path=p.relative_to(ROOT).as_posix(), pack='source',
                   bytes=p.stat().st_size, sha256=digest(p), **dimensions(p))
        if section in ('art','studio','ultra'):
            m=poly[p.name]
            if p.stat().st_size != m['size'] or digest(p,'md5')!=m['md5']:
                raise ValueError('Unexpected Poly Haven bytes '+str(p))
            key=next((k for k,v in data['textures'].items() if p.name.startswith(v+'_')),None)
            if p.suffix=='.hdr':
                key='sky'
            if section=='ultra':
                row['pack']=next(k for k,v in PACKS.items() if key in v)
            if section=='studio':
                row['pack']='studio'
            row.update(source=m['url'], license='CC0-1.0', upstreamMD5=m['md5'], material=key or 'candidate')
            if section=='ultra' and (row['sizePx'][0]<8192 if key!='sky' else row['sizePx'][0]<16384):
                raise ValueError('Incomplete resolution '+str(p))
        elif section=='catalog':
            row.update(source='https://api.polyhaven.com/files/'+p.stem,license='Poly Haven API metadata')
        elif section=='geo':
            if p.suffix=='.pbf':
                row.update(source='https://download.geofabrik.de/asia/china/zhejiang-latest.osm.pbf',
                           asOfUTC='2026-12-11T21:21:20Z',mutableURL=True,license='ODbL-1.0')
            else:
                d='Copernicus_DSM_COG_10_N30_00_E120_00_DEM'
                row.update(source=f'https://copernicus-dem-30m.s3.amazonaws.com/{d}/{d}.tif',license='Copernicus DEM GLO-30')
        elif section=='sentinel':
            j=p.with_name(p.name.split('.')[0].removesuffix('_TCI')+'.stac.json')
            meta=load(j)
            row.update(acquisitionUTC=meta['properties']['datetime'],license='Copernicus Sentinel')
            if p.suffix=='.json':
                row.update(source=next(x['href'] for x in meta['links'] if x['rel']=='self'),type='STAC Item (JSON)')
            else:
                row.update(source=meta['assets']['visual']['href'],type='True Color Image')
                if not p.name.endswith('_TCI.tif'):
                    row.update(windowColRowWH=[1400,4100,2300,2300],type='lossless pixel window')
        elif section=='font':
            row['license']='OFL-1.1'
            if p.name.startswith('brush'):
                row.update(source='masters/font/MaShanZheng-Regular.ttf',type='fontTools subset')
            else:
                row.update(source='https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/'+p.name)
        elif section=='wgs84':
            row.update(source='masters/geo/zhejiang.osm.pbf',script='scripts/extract.py --native',
                       type='filtered GeoJSON (gzip)',crs='EPSG:4326',license='ODbL-1.0')
        elif section=='audio':
            row.update(source='scripts/film.mjs + scripts/score.py + scripts/finish.mjs',type='project score or timing')
        else:
            raise ValueError('Please describe source '+str(p))
        res.append(row)
    return dict(schema=1,root='WestLake',attribution='public/NOTICE.txt',files=res)

def verify(manifest,required=None):
    data=load(manifest)
    if data['schema']!=1:
        raise ValueError('Unknown inventory')
    errors=[]
    matched=0
    for key in PACKS:
        part=[x for x in data['files'] if x['pack']==key]
        if not part:
            raise ValueError('No entries '+key)
        if not any((ROOT/x['path']).exists() for x in part) and not (required and key in required):
            print('Not installed:',key)
            continue
        for row in part:
            f=ROOT/row['path']
            if not f.is_file() or f.stat().st_size!=row['bytes'] or digest(f)!=row['sha256']:
                errors.append(row['path'])
        print(key, len(part), 'files', sum(x['bytes'] for x in part),'bytes')
        matched+=len(part)
    if errors:
        raise SystemExit('Incorrect or missing source files:\n'+'\n'.join(errors))
    print('PASS SHA-256',matched,'/',len(data['files']),'master files')
    if not matched:
        print('Core includes the list only. Extract the source and material packs for actual files.')

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('action',choices=['index','verify'],default='verify',nargs='?')
    ap.add_argument('--out',type=Path,help='New list file for index, or existing list file for verify')
    ap.add_argument('--all',action='store_true',help='Require all source and texture packs')
    ap.add_argument('--require',action='append',choices=list(PACKS))
    args=ap.parse_args()
    p=args.out or DEFAULT
    if args.action=='index':
        if p.exists():
            raise FileExistsError('Keep existing list, use --out with a new filename')
        doc=generate()
        with p.open('x',encoding='utf-8',newline='\n') as out:
            json.dump(doc,out,ensure_ascii=False,indent=2)
            out.write('\n')
        print('Indexed',len(doc['files']),'files',p)
    else:
        verify(p,PACKS if args.all else args.require)
if __name__=='__main__':
    main()
