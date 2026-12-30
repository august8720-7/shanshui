"""Build a clean West Lake public-play runtime in isolation; never publish."""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
import gzip,hashlib,json,re,shutil,struct,subprocess
p=ArgumentParser(description=__doc__)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--audit',type=Path,required=True)
p.add_argument('--portfolio-back',action='store_true',help='Add a relative link to the combined showcase; not for a standalone deployment at /')
p.add_argument('--reviewed-i9-gate',action='store_true',help='Keep the independently tested I9 arrival composition when reviewing a navigation-only change')
arg=p.parse_args()
root=Path.cwd().resolve()
out=arg.out.resolve();audit=arg.audit.resolve()
assert not out.exists() and not audit.exists()
assert (root/'node_modules/vite').is_dir()
sha=lambda v:hashlib.sha256(v).hexdigest()
fix=lambda s:s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def inplace(file,old,new):
 text=file.read_text()
 assert text.count(old)==1,(file.name,old)
 file.write_text(text.replace(old,new))
out.parent.mkdir(parents=True,exist_ok=True)
with TemporaryDirectory(prefix='xihu-public-build-',dir=out.parent) as temp:
 sandbox=Path(temp)
 for folder in ('src','field','assets','scripts','pipeline','public','extensions','authoring'):
  shutil.copytree(root/folder,sandbox/folder,ignore=shutil.ignore_patterns('__pycache__','.git','.env*','*.blend','*.blend1','*.bak','*.tmp'))
 for file in ('index.html','vite.config.js','package.json','package-lock.json'):
  shutil.copyfile(root/file,sandbox/file)
 (sandbox/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
 if arg.reviewed_i9_gate:
  inplace(sandbox/'src/dot03-arrivals.js',
    " // Map arrival only: offset from the willow crown on the foot-to-eye ray.\n wuzhuang:[25.9,43.2,-30,7.22,'看门楼'],",
    " wuzhuang:[25.9,39.2,-10,7.22,'看门楼'],")
 main=sandbox/'src/main.js'
 inplace(main,"const params=new URLSearchParams(location.search)\nconst pilot=window.__wetlandPilot===true||!!window.__embedded",
  """const params=new URLSearchParams(location.search)
const publicPresets=new Set(['view','camera','time','season','tour','quality','mode'])
for(const key of [...params.keys()])if(!publicPresets.has(key))params.delete(key)
const pilot=true""")
 inplace(main,"const liveProbe=params.get('studio')==='live'\nconst studio=params.has('studio')&&!liveProbe","const studio=false")
 inplace(main," if(studio||liveProbe||import.meta.env.DEV)window.dev=Object.assign(game,{view,paint,frame})\n","")
 templates=sandbox/'src/templates.js'
 inplace(templates,'<div class="osm">© OpenStreetMap contributors</div>',
          '<div class="osm"><a href="./LICENSES.html" target="_blank" rel="noopener" aria-label="地图署名、资料与许可">© OpenStreetMap contributors</a></div>')
 inplace(templates,'<small>© OpenStreetMap contributors · Copernicus DEM / Sentinel-2</small>',
          '<small><a href="./LICENSES.html" target="_blank" rel="noopener" aria-label="地图资料与许可">© OpenStreetMap contributors · Copernicus DEM / Sentinel-2</a></small>')
 inplace(templates,'部分材质与天空来自 Poly Haven（CC0）。</p></details>',
          '部分材质与天空来自 Poly Haven（CC0）。</p><p><a href="./LICENSES.html" target="_blank" rel="noopener">查看资料许可和下载衍生地图数据</a></p></details>')
 if arg.portfolio_back:
  old=next(line.strip() for line in templates.read_text().splitlines() if line.strip().startswith('<button class="location" data-act="map"'))
  inplace(templates,old,'<div class="public-location-row">'+old+'<a class="public-location-back" href="../" aria-label="返回作品集" title="返回作品集">作品集</a></div>')
  inplace(templates,'<details><summary>模型与资料来源</summary>', '<p class="public-showcase-return"><a href="../">返回作品集</a></p><details><summary>模型与资料来源</summary>')
 style=sandbox/'src/style.css'
 with style.open('a') as f:
  f.write('\n.osm a,.chart-visual small a{color:inherit;text-decoration:none;pointer-events:auto} .osm a:hover,.chart-visual small a:hover{text-decoration:underline}\n')
  if arg.portfolio_back:
   f.write('\n.public-location-row{display:flex;align-items:center;gap:7px;margin-top:7px}.public-location-row .location{margin-top:0}.public-location-back{display:inline-flex;align-items:center;justify-content:center;min-width:46px;min-height:34px;color:inherit;pointer-events:auto;font:600 11px/1.12 system-ui,sans-serif;text-decoration:underline;text-underline-offset:.22em}#app.immersion .public-location-row{margin-top:0}.public-showcase-return{margin:8px 0 12px}.public-showcase-return a{display:inline-flex;align-items:center;min-height:44px;color:#27594b;text-underline-offset:.22em;padding:3px 5px}@media(max-width:720px){.public-location-row{margin-top:4px;gap:5px}.public-location-back{min-height:33px;font-size:10px}}\n')
 public=sandbox/'public'
 # Publish only the transformed local OSM geometry independently. Do not
 # make the runtime terrain and art buffers part of this data download.
 original=json.loads(gzip.decompress((public/'lake.bin').read_bytes()))
 assert set(original)=={'water','cut','blocked','step','half','height','jetties','paths','houses','trees','wet'}
 def coords(line):
  assert len(line)%2==0 and all(isinstance(x,int) and abs(x)<600000 for x in line)
  return [[line[i]*.01,line[i+1]*.01] for i in range(0,len(line),2)]
 def polygons(a):
  return [[coords(r) for r in poly] for poly in a]
 vector={
    'about':'OSM-derived game-local geometry only; not a basemap or navigation dataset',
    'license':'ODbL 1.0','licenseURL':'https://opendatacommons.org/licenses/odbl/1-0/',
    'attribution':'© OpenStreetMap contributors','attributionURL':'https://www.openstreetmap.org/copyright',
    'readCoordinates':'local metric X east, Z south; not GPS and unrelated to absolute coordinates in this file',
    'water':polygons(original['water']),
    'paths':[dict(kind=t,width=w,rise=r,points=coords(line),label=name) for t,w,r,line,name in original['paths']],
    'buildings':[dict(kind=t,nominalModelHeight=h,ring=coords(line),label=name) for t,h,line,name in original['houses']],
    'piers':[coords(ring) for ring in original['jetties']],
    'wetland':[coords(ring) for ring in original['wet']]
 }
 # Claims describe the payload; route surfaces stay in the actual game.
 payload=json.dumps(vector,ensure_ascii=False,separators=(',',':')).encode()
 assert 'latitude' not in vector and 'height' not in vector and 'trees' not in vector
 (public/'osm-local.json.gz').write_bytes(gzip.compress(payload,compresslevel=8,mtime=0))
 licenseText="""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>西湖漫游｜资料来源与地图许可</title>
<style>
:root{background:#edf1e9;color:#153c32;font:16px/1.64 system-ui,"Microsoft YaHei",sans-serif;color-scheme:light}
*{box-sizing:border-box}body{margin:0}main{width:min(800px,100%);padding:30px clamp(18px,5vw,58px) 50px;margin:auto}h1{font-size:clamp(28px,5vw,48px);line-height:1.22;margin-top:18px}h2{font-size:22px;line-height:1.35;margin:28px 0 8px}p{margin:0 0 12px}a{color:#176254;text-underline-offset:.18em}a:focus-visible{outline:2px solid #176254;outline-offset:3px}small{display:block;margin-top:30px}
</style></head><body><main>
<a href="./">返回西湖漫游</a><h1>资料来源与地图许可</h1>
<p>西湖漫游采用公开地理数据和项目自制的景物、人物、音频与指引。外形和距程有艺术加工，不能用于现实路线导航、航行或测绘。</p>
<h2>OpenStreetMap</h2>
<p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>。本项目所用的 OpenStreetMap 及其衍生线面几何按 <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a> 提供。</p>
<p><a href="./osm-local.json.gz" download="westlake-osm-local.json.gz">获取西湖局部 ODbL 衍生线面</a>。这是 gzip 压缩的 UTF-8 JSON，以场景内的米为单位，含游戏用道路、水面、建筑轮廓；不含 GPS、原始地理资料、行政界线、高程网格或完整地理底模。下载不需要账号。</p>
<h2>卫星和高程</h2>
<p>Contains modified Copernicus Sentinel data (2026). 卫星图使用改造后的 Sentinel-2 L2A，2026-11-30，S2A_51RTP_20261130_0_L2A。</p>
<p>本试玩使用 Copernicus WorldDEM-30 加工所得的表面高程。原版权声明见本包的 <a href="./NOTICE.txt">NOTICE</a>。</p><p>根据法律或授权负责 Copernicus 计划的机构，不对使用 Copernicus WorldDEM-30 承担责任。本试玩并非上述机构的官方项目，也未得到其背书。若再分发这些高程数据，须继续附带原署名与责任声明。</p>
<p><a href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM">Copernicus DEM 资料</a>、<a href="https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice">Sentinel 资料说明</a>。</p>
<h2>其他素材与软件</h2>
<p>部分纹理和天空由 <a href="https://polyhaven.com/license">Poly Haven</a> 依据 CC0 提供。浏览器字体 Ma Shan Zheng 的子集使用 <a href="./fonts/OFL.txt">SIL Open Font License 1.1</a>。原有软件库、数据来源和许可全文见 <a href="./NOTICE.txt">完整署名文件</a>。</p>
<small>本入口仅发布试玩的浏览器运行件。原始工程和编辑器未包括。</small>
</main></body></html>
"""
 (public/'LICENSES.html').write_text(licenseText)
 subprocess.run(['node','field/cli.mjs','build','Park01','--out',str(out)],cwd=sandbox,check=True)
assert (out/'LICENSES.html').is_file()
assert 'href="./lake.bin"' not in (out/'LICENSES.html').read_text()
assert (out/'NOTICE.txt').read_bytes()==(root/'public/NOTICE.txt').read_bytes()
assert (out/'lake.bin').read_bytes()==(root/'public/lake.bin').read_bytes()
sources=json.loads((root/'assets/sources.json').read_text())['files']
wood=next(k for k in sources if k['path']=='masters/art/rough_wood_diff_1k.jpg')
probe={}
for glb in (out/'models').rglob('*.glb'):
 b=glb.read_bytes()
 magic,v,full,h,kind=struct.unpack('<4s4I',b[:20])
 assert magic==b'glTF' and v==2 and full==len(b) and kind==0x4E4F534A
 header=b[20:20+h]
 assert not re.search(rb'[/\\](home|workspace|users|appdata|documents)[/\\]|[A-Z]:\\\\|@gmail\.com|https?://',header,re.I)
 j=json.loads(header)
 assert not any('uri' in k for k in j.get('buffers',[])+j.get('images',[]))
 for image in j.get('images',[]):
  q=j['bufferViews'][image['bufferView']]
  start=20+h+8+q.get('byteOffset',0)
  item=b[start:start+q['byteLength']]
  if glb.parent.name=='field-map':
   assert image['name']=='guide' and sha(item)=='930d2270593416086791f64806b9c40365e4ab84a51c94265fad68fc3f5d0726'
   probe[glb.parent.name]=dict(sha256=sha(item),classification='project-authored guide; derived from own ODbL map; reviewed original 2048×1280 graphic')
  elif glb.parent.name=='yuhu-jihong':
   assert image['name']=='rough_wood_diff_1k' and sha(item)==wood['sha256']
   probe[glb.parent.name]=dict(sha256=sha(item),classification='Poly Haven CC0 original byte match',source=wood['source'])
  else:raise AssertionError('Review the added texture: '+glb.parent.name)
assert len(probe)==2
bundle='\n'.join(p.read_text() for p in (out/'assets').glob('*.js'))
assert 'window.dev=' not in bundle and 'studio=live' not in bundle
assert '/workspace/' not in bundle and 'sourcesContent' not in bundle
assert not any(k.suffix.lower() in {'.map','.blend','.py','.zip','.csv','.md'} for k in out.rglob('*') if k.is_file())
assert not any(k.is_symlink() for k in out.rglob('*'))
proof={'models':len(list((out/'models').rglob('*.glb'))),'embeddedImages':probe,
       'debugEntry':False,'sourceExport':False,'portfolioBack':arg.portfolio_back,'reviewedI9Gate':arg.reviewed_i9_gate,'noExternalModelURIs':True,'geodata':{'file':'osm-local.json.gz','fields':list(vector),'bytes':(out/'osm-local.json.gz').stat().st_size,'mainWorldIsARenderAssetNotALinkedDownload':True},'attributions':['ODbL 1.0','Copernicus DEM GLO-30','Copernicus Sentinel','Poly Haven CC0-1.0','Ma Shan Zheng OFL 1.1'],
       'dataNotice':'Interactive map links to LICENSES.html. Anonymous download only exposes ODbL-derived local-metre vectors; no terrain or full scene download.'}
audit.write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
print('PASS public-payload scope',proof)
