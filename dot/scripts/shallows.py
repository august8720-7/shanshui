"""Bake the distance from each water pixel to its nearest bank, for reflection shading.
This is a distance field in the scene coordinate system, not a bathymetric survey.
"""
import gzip,json
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon
import rasterio as rio
from rasterio.features import rasterize
from affine import Affine
from scipy.ndimage import distance_transform_edt
root=Path(__file__).resolve().parent.parent
data=json.loads(gzip.decompress((root/'public/lake.bin').read_bytes()))
coast=[]
for pool in data['water']:
    poly=[np.array(f).reshape((-1,2))*.01 for f in pool]
    coast.append(Polygon(poly[0],poly[1:]))
n=2048
tr=Affine.translation(-3072,-3072)*Affine.scale(3,3)
wet=rasterize(((p,1) for p in coast),out_shape=(n,n),transform=tr,dtype='uint8')
metres=3*distance_transform_edt(wet)
field=np.rint((1-np.exp(-metres/74))*255).astype('uint8')
out=root/'public/materials/shallows.png'
with rio.open(out,'w',driver='PNG',height=n,width=n,count=1,dtype='uint8',zlevel=8) as f:f.write(field,1)
print(out,out.stat().st_size)
