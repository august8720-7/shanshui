"""Add a return link and a lazily shown real-frame preview without touching the game bundle."""
from argparse import ArgumentParser
from pathlib import Path
from PIL import Image
import hashlib,json,shutil
p=ArgumentParser(description=__doc__)
p.add_argument('--from',dest='base',type=Path,required=True)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--still',type=Path,required=True)
p.add_argument('--report',type=Path,required=True)
a=p.parse_args()
assert a.base.is_dir() and not a.out.exists() and not a.report.exists()
assert (a.base/'LICENSES.html').is_file()
def snap(r):return {q.relative_to(r).as_posix():hashlib.sha256(q.read_bytes()).hexdigest() for q in sorted(r.rglob('*')) if q.is_file()}
old=snap(a.base)
assert 'fallback-lake.jpg' not in old
shutil.copytree(a.base,a.out)
html=a.out/'index.html'
s=html.read_text()
style="""<style>
.public-boot-actions{display:none}
/* Short screens move just the showcase link outside the map top edge. */
@media (max-height:550px){.public-location-row .public-location-back{position:absolute;left:152px;top:45px}}
#load:has(#status button){overflow:auto;padding:12px;}
#load:has(#status button) .loading-inner{width:min(418px,100%);gap:10px;padding:8px;box-sizing:border-box}
#load:has(#status button) .loadbrand{font-size:clamp(29px,8vw,46px)}
#load:has(#status button) .bar{display:none}
#load:has(#status button) #status{letter-spacing:.035em}
#load:has(#status button) #status button{margin-top:9px}
#load:has(#status button) .public-boot-actions{display:block;color:#25463d}
.public-boot-actions nav,.public-no-script nav{display:flex;justify-content:center;gap:9px;flex-wrap:wrap}
.public-boot-actions a,.public-no-script a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:2px 13px;border-radius:24px;background:#fbfff3;color:#2a5449;font:600 13px/1.17 system-ui,sans-serif;text-underline-offset:.22em}
.public-boot-actions figure{width:min(330px,100%);margin:8px auto 0}
.public-boot-preview{aspect-ratio:1.72;border-radius:10px;background-color:#dce8dc;background-position:center;background-size:cover}
#load:has(#status button) .public-boot-preview{background-image:url('./fallback-lake.jpg')}
.public-boot-actions figcaption{margin-top:5px;font-size:10px;text-align:center}
.public-no-script{position:fixed;inset:0;z-index:99;display:grid;place-content:center;text-align:center;background:#ecf0e8;color:#1b493a;padding:16px}
@media (max-height:430px){.public-boot-actions figure{display:none}#load:has(#status button) .public-boot-preview{background-image:none}}
</style>"""
oldStatus='<div id="status">正在展开湖山</div>'
newStatus=oldStatus+'''
    <section class="public-boot-actions" aria-label="无法启动时的返回和资料">
     <nav aria-label="备用入口"><a href="../">返回作品集</a><a href="./LICENSES.html">资料与许可</a></nav>
     <figure><div class="public-boot-preview" role="img" aria-label="西湖漫游中的集贤亭运行画面"></div><figcaption>集贤亭 · 游戏画面　© OpenStreetMap contributors</figcaption></figure>
    </section>'''
oldNo='<noscript>请在浏览器中开启 JavaScript 和 WebGL 2 以漫游西湖。</noscript>'
newNo='<noscript><div class="public-no-script"><p>漫游西湖需要启用 JavaScript 和 WebGL 2。</p><nav><a href="../">返回作品集</a><a href="./LICENSES.html">资料与许可</a></nav></div></noscript>'
assert s.count('</head>')==s.count(oldStatus)==s.count(oldNo)==1
html.write_text(s.replace('</head>',style+'\n</head>').replace(oldStatus,newStatus).replace(oldNo,newNo))
im=Image.open(a.still)
assert im.size==(1024,640),im.size
# Only crop the rendered pavilion/surroundings; the image is not invented.
im=im.convert('RGB').crop((166,79,901,507))
im.thumbnail((696,405),Image.Resampling.LANCZOS)
im.save(a.out/'fallback-lake.jpg',quality=87,subsampling=1,optimize=True)
new=snap(a.out)
assert set(old).issubset(new) and {k for k in old if old[k]!=new[k]}=={'index.html'}
assert set(new)-set(old)=={'fallback-lake.jpg'}
items=[(q,(a.out/q).stat().st_size) for q in new]
manifest=''.join(new[k]+' '+k+'\n' for k in sorted(new)).encode()
info={'changed':['index.html'],'added':['fallback-lake.jpg'],'assetCount':len(items),
 'totalBytes':sum(n for k,n in items),'largest':max(items,key=lambda kv:kv[1]),'indexSHA256':new['index.html'],
 'previewSHA256':new['fallback-lake.jpg'],'manifestSHA256':hashlib.sha256(manifest).hexdigest(),
 'allGameJSAndCSSUnchanged':True,'normalModeImageNotRequested':True,
 'frameSource':{'kind':'actual Chromium software WebGL capture','sourceWidth':1024,'sourceHeight':640,'crop':[166,79,901,507]}}
a.report.write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
print(info)
