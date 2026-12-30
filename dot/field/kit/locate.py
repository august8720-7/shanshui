"""Read OSM information points in the two areas without touching the source PBF.
Usage: python field/kit/locate.py exports/markers2.json
"""
import json,sys,hashlib,osmium
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from coordinates import geographic
p=ROOT/'masters/geo/zhejiang.osm.pbf'
wanted={4427428624,4427429072,4427429073,4427429074,4427429089,6448047078,12730744380,12730744381,12730744382,12730744383}
points={}
for feat in osmium.FileProcessor(str(p),osmium.osm.NODE).with_filter(osmium.filter.IdFilter(wanted)):
    pos=[feat.location.lon,feat.location.lat]
    points[feat.id]=dict(id=feat.id,pos=pos,grid=geographic(*pos)[:2],tags=dict(feat.tags))
    print(feat.id,dict(feat.tags))
if set(points)!=wanted:raise ValueError('Expected OSM information points are missing in this data release')
with p.open('rb') as f:sha=hashlib.file_digest(f,'sha256').hexdigest()
out={'license':'© OpenStreetMap contributors, ODbL 1.0 · https://www.openstreetmap.org/copyright',
    'source':p.relative_to(ROOT).as_posix(),'sha256':sha,'nodes':list(points.values())}
with Path(sys.argv[1]).open('x',encoding='utf-8',newline='\n') as f:json.dump(out,f,ensure_ascii=False,indent=2)
