"""A metre-grid land-use raster for ground materials, demarcating parks and the urban core."""
import pickle,gzip,json
from pathlib import Path
import shapely as geom
from affine import Affine
from rasterio.features import rasterize
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
base=root.parent/'scratch/gis'
def read(k):
    with open(base/(k+'.pkl'),'rb') as src:return pickle.load(src)
bands=[[] for _ in range(6)]
def paint(group,shape,value):
    bands[group].append((shape,value))
for i,t,g in read('lines')+read('polys'):
    if g.geom_type=='LineString':
        if not g.is_ring:continue
        g=geom.Polygon(g)
    if g.area<6 or g.bounds[0]>3080 or g.bounds[2]<-3080 or g.bounds[1]>3080 or g.bounds[3]<-3080:continue
    land,fun,nat,amenity=[t.get(q,'') for q in ['landuse','leisure','natural','amenity']]
    if land in ('commercial','retail','construction','industrial','railway','residential'):
        paint(0,g,227 if land!='residential' else 194)
    if amenity in ('university','college','school','hospital','kindergarten'):paint(0,g,178)
    if fun in ('garden','pitch','park'):paint(1,g,128)
    if land in ('grass','meadow','orchard','allotments') or nat in ('grassland','heath'):paint(2,g,124)
    if land in ('forest','orchard') or nat in ('wood','scrub'):paint(2,g,14 if nat!='scrub' else 44)
    if amenity in ('bus_station','place_of_worship') or fun=='track':paint(3,g,198)
    if amenity=='parking' or t.get('surface') in ('concrete','asphalt','paving_stones') or t.get('area:highway'):paint(3,g,235)
    if nat=='water':paint(4,g,128)
with gzip.open(root/'public/lake.bin','rt',encoding='utf8') as f:info=json.load(f)
for role,h,shape,name in info['houses']:
    coords=np.asarray(shape).reshape(-1,2)*.01
    if np.max(abs(coords))>3120:continue
    poly=geom.Polygon(coords)
    if poly.area<25:continue
    paint(5,poly.buffer(2.2 if role in [1,2] else 4.5,quad_segs=1),237)
    paint(5,poly,255)
shapes=sum(bands,[])
grid=rasterize(shapes,out_shape=(6144,6144),transform=Affine(1,0,-3072,0,1,-3072),fill=128,dtype='uint8')
img=Image.fromarray(grid).resize((3072,3072),Image.Resampling.BOX)
img.save(root/'public/materials/cover.png',optimize=True)
print('Land cover',len(shapes),'raster shapes, 2 m pixels')
