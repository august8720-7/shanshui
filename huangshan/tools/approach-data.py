"""Derive metre geometry from the five local OSM extracts.
OSM source links, attribution and datum travel with approaches.json. No
user IDs, personal metadata, edit history or external imagery enter the map.
Pass the input directory and an unused output directory on the command line.
"""
from pathlib import Path
import sys,math,json,xml.etree.ElementTree as ET
def pos(lon,lat):return (round((lon-118.16)*96300,3), round((30.14-lat)*110900,3))
def read(osm):
    nodes={}
    ways={}
    names={}
    for entry in ET.parse(osm).getroot():
        k=entry.get('id')
        if not k:continue
        t={o.get('k'):o.get('v') for o in entry.findall('tag')}
        if entry.tag=='node':
            nodes[k]=pos(float(entry.get('lon')),float(entry.get('lat')))
            if t:names[k]=t
        elif entry.tag=='way':
            ways[k]=([o.get('ref') for o in entry.findall('nd')],t)
    return nodes,ways,names

folder=Path(sys.argv[1])
base=Path(sys.argv[2])
outlines={}
base.mkdir(exist_ok=True)
derived={'source':'© OpenStreetMap contributors · https://www.openstreetmap.org/copyright · ODbL 1.0','date':'2026-12-30','ways':{},'refs':{},'sources':{}}
for f,ids in {
 'north':[288295147,1408394998,1408394997,1356869466,214868363],
 'south':[37095166,60095498,839197573,839197572,60095486,297010898,1077418155,1077418156,133585973,704767868,704767869,137223206,214865667,1356871171,64621362,713332461],
 'east':[1454160703,1454160705,1265451250,1454160704,1454160720],
 'centre':[64621375,64621394],
 'top':[1454160711,1454160712],
}.items():
    filename=folder/(f+'.osm')
    nodes,ways,tags=read(filename)
    area=ET.parse(filename).getroot().find('bounds')
    bounds=','.join(area.get(k) for k in ('minlon','minlat','maxlon','maxlat'))
    derived['sources'][f]='https://api.openstreetmap.org/api/0.6/map?bbox='+bounds
    for key,(ids0,props) in ways.items():
        if key in outlines or props.get('access') in ('private','no'): continue
        kind=None
        if props.get('building'): kind='b'
        if props.get('natural')=='water' or props.get('water'): kind='l'
        if props.get('waterway') in ('river','stream','canal'): kind='r'
        if props.get('highway') in ('primary','secondary','tertiary','residential','unclassified','service'): kind='h'
        if props.get('amenity')=='parking': kind='p'
        if not kind: continue
        path=[nodes[q] for q in ids0]
        if kind in ('l','b','p') and (path[0]!=path[-1] or len(path)<4): continue
        if not any(-6500<x<9800 and -5800<z<6000 for x,z in path): continue
        outlines[key]=[kind,[[round(x,1),round(z,1)] for x,z in path]]
    for i in ids:
        refs,t=ways[str(i)]
        assert not t.get('access') in ['private','no']
        if i==1454160720:
            refs=[k for k in refs if 7850<nodes[k][0]<8930]
        if i==1408394997:refs=refs[:refs.index('1505238938')+1]
        if i==1454160712:refs=refs[-2:]
        derived['ways'][i]={'type':t.get('highway') or t.get('waterway') or t.get('aerialway') or 'building',
                           'nodes':[int(refs[0]),int(refs[-1])],'xz':[nodes[q] for q in refs]}
        print(i,len(refs),refs[0],refs[-1],round(sum(math.dist(nodes[a],nodes[b]) for a,b in zip(refs,refs[1:]))))
    for code in [11959686877,1505238938,13336074170,3008484541,6705630059,1374360919]:
        if str(code) in nodes:derived['refs'][code]=nodes[str(code)]

def save(name,data):
    path=base/name
    text=json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n'
    if path.exists():
        assert text==path.read_text(encoding='utf8'), 'output exists and differs'
    else:
        path.write_text(text,encoding='utf8',newline='\n')
save('approaches.json',derived)
save('atlas-base.json',outlines)
print(len(outlines),'background features')
