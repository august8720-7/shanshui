"""Extract roads, shorelines, buildings and POIs from a regional OpenStreetMap PBF."""
from pathlib import Path
import sys, osmium as o, pickle, shapely as shp, time
root=Path(__file__).resolve().parent.parent
data=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'scratch/gis'
started=time.time()
geographic='--native' in sys.argv
if geographic:
    import json,gzip
    from shapely.geometry import mapping
from coordinates import geographic as to_enu
def project(lon,lat):
    if geographic:return lon,lat
    x,north,_=to_enu(lon,lat)
    return round(x,2),round(-north,2)
def inbounds(loc):
    return loc.valid() and loc.lon>120.04 and loc.lon<120.226 and loc.lat>30.18 and loc.lat<30.305
def tags(obj):
    return {k:v for k,v in obj.tags if not (':' in k and k.split(':')[0] in ('name','alt_name','addr'))}
def write(group,items):
    print(group,len(items),'%.2fs'%(time.time()-started),flush=True)
    if geographic:
        # Optional QGIS interchange with native lon/lat, no simplification or
        # projection. The complete unmodified source PBF remains separate.
        keep={'name','bridge','building','building:levels','height','levels','natural',
              'water','wetland','leisure','landuse','tourism','historic','highway','man_made',
              'width','surface','layer','tunnel','barrier','amenity','type','place','railway','waterway'}
        layer={'pts':'nodes','lines':'ways','polys':'relations'}[group]
        with gzip.GzipFile(filename=str(data/(layer+'.geojson.gz')),mode='xb',mtime=0) as f:
            f.write(b'{"type":"FeatureCollection","features":[')
            for i,(gid,t,g) in enumerate(items):
                feature={'type':'Feature','id':gid,'properties':{k:v for k,v in t.items() if k in keep},'geometry':mapping(g)}
                if i:f.write(b',')
                f.write(json.dumps(feature,ensure_ascii=False,separators=(',',':')).encode('utf-8'))
            f.write(b']}')
    else:
        with open(data/(group+'.pkl'),'wb') as f:pickle.dump(items,f)
class Collector(o.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.pts=[];self.lines=[];self.polys=[]
    def node(self,n):
        if n.tags and inbounds(n.location):
            self.pts.append((n.id, tags(n),shp.Point(project(n.lon,n.lat))))
    def way(self,w):
        if w.tags and len(w.nodes)>1 and inbounds(w.nodes[0].location):
            try:
                coords=[project(n.lon,n.lat) for n in w.nodes]
                self.lines.append((w.id, tags(w),shp.LineString(coords)))
            except o.InvalidLocationError: pass
    def area(self,a):
        if a.from_way() or not a.tags:return
        try:
            for out in a.outer_rings():
                if not any(inbounds(n.location) for n in out):continue
                p=shp.Polygon([project(n.lon,n.lat) for n in out],[[project(n.lon,n.lat) for n in inner] for inner in a.inner_rings(out)])
                self.polys.append((a.orig_id(), tags(a),p))
        except o.InvalidLocationError: pass
pbf=data/'zhejiang.osm.pbf'
print('Extract date',o.FileProcessor(pbf).header.get('osmosis_replication_timestamp'),flush=True)
c=Collector()
c.apply_file(str(pbf),locations=True)
write('pts',c.pts);write('lines',c.lines);write('polys',c.polys)
