"""Bake the normal-map derivatives from frozen 1K OpenGL masters. No network is required."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import json,hashlib,sys
root=Path(__file__).resolve().parents[1]
out=root/'public/materials'
masters=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'masters'
names=json.loads((root/'assets/materials.json').read_text('utf-8'))['textures']
def create_normal(item):
    alias,name=item
    meta=json.loads((masters/'catalog'/(name+'.json')).read_text('utf-8'))['nor_gl']['1k']['jpg']
    asset=masters/'art'/meta['url'].split('/')[-1]
    with asset.open('rb') as f:
        if hashlib.file_digest(f,'md5').hexdigest()!=meta['md5']:raise ValueError('Original differs '+str(asset))
    im=Image.open(asset).convert('RGB')
    size=640 if alias in ('stone','slab') else 512 if alias in ('wood','tile','bark','cobble','wall') else 384
    target=out/(alias+'_n.jpg')
    im.resize((size,size),Image.Resampling.LANCZOS).save(target,quality=85,optimize=True,subsampling=0)
    print(name,target.name,target.stat().st_size,flush=True)
if __name__=='__main__':
    out.mkdir(exist_ok=True,parents=True)
    with ThreadPoolExecutor(4) as pool:list(pool.map(create_normal,names.items()))
