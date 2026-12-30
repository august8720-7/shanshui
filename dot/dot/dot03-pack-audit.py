"""Package successful Dot03 captures, unretouched image files, and reproducible summaries.
Run after node dot/dot03-review.mjs. Python standard library only. Does not upload.
"""
from pathlib import Path
from html import escape
import hashlib
import json
import re
import sys
import zipfile

if not __debug__:
    raise RuntimeError('Run Python without -O.')
here=Path.cwd().resolve()
q=here/'QA03'
cap=q/'final'
evidence=here/'dot/evidence03'
destination=here/'exports/WestLake-Dot03-Proofs.zip'

def sha(b):
    return hashlib.sha256(b).hexdigest()

def load(p):
    return json.loads(p.read_text(encoding='utf-8'))

def text(data):
    return (json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode('utf-8')

def claim(name,source,expected=None):
    target='WestLake-Proofs/'+name
    if isinstance(source,Path):
        assert source.is_file() and not source.is_symlink()
        assert source.resolve().is_relative_to(here)
        b=source.read_bytes()
    elif isinstance(source,bytes):
        b=source
    else:
        b=source.encode('utf-8')
    assert target not in entries and re.fullmatch('[A-Za-z0-9_.-]+(/[A-Za-z0-9_.-]+)*',target)
    assert '..' not in target
    if name.endswith('.jpg'):
        assert b[:2]==b'\xff\xd8' and b[-2:]==b'\xff\xd9'
    else:
        s=b.decode('utf-8')
        assert not re.search(r'/workspace/|/home/|file:///|/tmp/|/Users/|C:\\Users\\|libfile_',s),name+' contains a local path'
    if expected:
        assert sha(b)==expected,(target,'Wrong content')
    entries[target]=b

def archive():
    sums={k:sha(v) for k,v in sorted(entries.items())}
    claim('SHA256SUMS.txt',''.join(h+'  '+k[16:]+'\n' for k,h in sums.items()))
    assert len(set(entries))==len(entries)
    assert not destination.exists(), 'Use a fresh output directory.'
    with zipfile.ZipFile(destination,'x') as z:
        for k,data in sorted(entries.items()):
            e=zipfile.ZipInfo(k,(2026,12,17,0,0,0))
            e.external_attr=0o100644<<16
            e.compress_type=zipfile.ZIP_STORED if k.endswith('.jpg') else zipfile.ZIP_DEFLATED
            z.writestr(e,data)
    with zipfile.ZipFile(destination) as z:
        assert z.testzip() is None
        assert all(sha(z.read(k))==v for k,v in sums.items())
    print('PASS',len(entries),'files /',sum(k.endswith('.jpg') for k in sums),'JPEGs. ZIP',destination.stat().st_size,'bytes, sha256',sha(destination.read_bytes()))

def button(href,title):
    return '<a href="'+escape(href,quote=True)+'">'+escape(title)+'</a>'

def thumb(href,title,label=''):
    return '<article><a href="'+href+'"><img loading="lazy" alt="" src="'+href+'">'+escape(title)+'</a><p>'+label+'</p></article>'

entries={}
if '--check-schema' in sys.argv:
    assert len('WestLake-Proofs/')==16
    for p in (q/'p52-preflight/cases').glob('*/take-*/*.json'):
        if p.name in ('session.json','report.json'):
            claim(p.parts[-3]+'/'+p.name,p)
    print('Checked early capture schema only; no archive was written.')
    sys.exit(0)
summary=load(evidence/'review.json')
counts=summary['plan']
video=summary['activity']
for name,d in summary['files'].items():
    assert d['sha256']==sha((here/'exports'/name).read_bytes())
for k in ('review.json','SCENES.md','LOOK.md','FOOTPATH.json'):
    claim(k,evidence/k)
claim('Build.json',cap/'build.json')
claim('Atlas/pairs.json',q/'pairs.json')
claim('Atlas/Dot02/report.json',q/'base/report.json')
claim('Atlas/Dot03/report.json',cap/'atlas/report.json')
claim('Places/report.json',cap/'places/report.json')
for i,d in enumerate(counts['atlas']):
    for j,(name,base) in enumerate((('Dot02',q/'base'),('Dot03',cap/'atlas'))):
        claim('Atlas/'+name+'/'+d['file'],base/d['file'],d['sha256'][j])
# Use the same programme notes generated from dot03-notes.mjs after the
# programme was verified. No duplicated user-visible itinerary to maintain.
regions=[]
actions={}
mark=''
key=''
for row in (evidence/'SCENES.md').read_text(encoding='utf8').splitlines():
    if row.startswith('## '):
        mark=row.removeprefix('## ');key=''
    if row.startswith('### ') and '·' in row:
        key=row.rsplit('·',1)[1].strip()
    if row.startswith('**试一试**'):
        assert key and key not in actions
        if not regions or regions[-1]['name']!=mark:
            regions.append({'name':mark,'first':key})
        actions[key]=(mark,row.removeprefix('**试一试**').strip())
assert len(regions)==6 and len(actions)==31
agenda='<nav class="areas" aria-label="按区域定位">'+''.join(button('#arrive-'+r['first'],r['name']) for r in regions)+'</nav>'
cards=[]
for i,d in enumerate(counts['mapPlaces']):
    file=d['id']+'.jpg'
    claim('Places/'+file,cap/'places'/file,d['sha256'])
    claim('Places/'+d['ui'],cap/'places'/d['ui'],d['screenHash'])
    title='{:02d}　{}'.format(i+1,d['name'])
    key=d['id']
    mark,step=actions[key]
    label='<div class="links">'+button('Places/'+file,'到达原片')+button('Atlas/Dot02/'+file,'同角 02')+button('Atlas/Dot03/'+file,'同角 03')+button('READ.html#note-'+key,'观感与局限')+'</div>'
    fragment='<article id="arrive-'+key+'"><a class="arrival" href="Places/'+d['ui']+'"><img loading="lazy" alt="" src="Places/'+d['ui']+'"><strong>'+escape(title)+'</strong><small>'+escape(mark)+'</small></a>'
    cards.append(fragment+'<p class="step">'+escape(step)+'</p>'+label+'</article>')
claim('CPU/cpu.json',q/'finalCPU/cpu.json')
for case in load(q/'finalCPU/cpu.json')['results']:
    name=case['id']+'.log'
    claim('CPU/'+name,q/'finalCPU'/name,case['sha256'])
for p in sorted((q/'verify-viewer').iterdir()):
    if p.suffix=='.jpg' or p.name=='report.json':
        claim('Viewer/'+p.name,p)
# Copy only successful browser batches; output.txt, ffconcat and shell state
# can contain absolute paths. Keep a portable action index instead.
aliases=[]
status={}
for k in load(cap/'build.json')['jobs']:
    raw=load(cap/'cases'/k/'ok.json')
    assert raw['job']==k
    status[k]={'sha256':raw['sha256'],'test':raw['digest'],'batches':[
       {n:o[n] for n in ['request','exit','elapsed','wait'] if n in o} for o in raw['batches']]}
claim('Runs.json',text(status))
for row in load(cap/'ui.json')['results']:
    k=row['id']
    serial=1+sum(o['id']==k for o in aliases)
    path='Controls/'+k+('-'+str(serial) if serial!=1 else '')+'/'
    sub=cap/row['directory']
    link='session.json' if k=='session' else 'report.json'
    aliases.append({'id':k,'test':'dot/dot03-'+row['code']+'.mjs','folder':path,'report':path+link})
    names=[p for p in sub.iterdir() if p.suffix=='.jpg' or p.name in ('session.json','stream.json','report.json')]
    for p in sorted(names):
        claim(path+p.name,p)
claim('Controls/index.json',text(aliases))
controls=[]
cues={
 'session':'原速录屏 · 逐帧原图','touch':'纵屏 · 同时移动和转身','pointer':'键鼠 · 跟随与转身',
 'map':'触屏 · 地图与地点','entrance':'无参数入口 · 操作提示','bar':'横屏 · 时间尺','hand':'小屏 · 时间尺',
 'bridges':'近肩 · 桥廊','gallery':'高位 · 桥廊','destination':'手机 · 集贤亭',
 'boat-land':'桥游与苏堤','east':'湖上与白堤','round':'浴鹄湾与环湖'}
frame_sheet='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{{name}} | 西湖漫游</title>
<style>
body{font:15px/1.7 system-ui,"Microsoft YaHei",sans-serif;color:#213f39;background:#f7f5ee;margin:4vw}
h1{font:500 clamp(25px,3.8vw,45px)/1.25 serif}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:24px}
article{min-width:0;overflow-wrap:anywhere}
img{display:block;width:100%;height:auto;margin:0 0 6px}
a{color:#125853;text-underline-offset:4px}p{max-width:48em}
</style><p><a href="../../OPEN.html#inputs">回到验收目录</a></p>
<h1>{{name}}</h1><p>点任一帧查看原尺寸。截帧来自浏览器，不是二次制图。连续录屏帧附相对时间，其余按测试文件名排列；触屏为浏览器模拟。</p>
<section>{{items}}</section></html>'''
for row in aliases:
    folder=row['folder']
    paths=[x[16:] for x in entries if x.startswith('WestLake-Proofs/'+folder) and x.endswith('.jpg')]
    priority=next((p for p in paths if '6469.6-shoulder-ui' in p),paths[len(paths)//2] if paths else '')
    name=cues[row['id']]
    label=button(row['report'],'数据')
    if paths:
        link=folder+'index.html'
        stamps={}
        if row['id']=='session':
            raw=json.loads(entries['WestLake-Proofs/'+row['report']])
            t0=raw['frames'][0]['t']
            stamps={x['file']:' · +%.3f 秒'%(x['t']-t0) for x in raw['frames']}
        film=[]
        for src in paths:
            key=src.split('/')[-1]
            title=key.removesuffix('.jpg')+stamps.get(key,'')
            film.append(thumb(key,title))
        page=frame_sheet.replace('{{name}}',escape(name)).replace('{{items}}',''.join(film))
        claim(link,page)
        label+='　'+button(link,'浏览原帧（%d）'%len(paths))
    if priority:
        controls.append(thumb(priority,name,label))
    else:
        controls.append('<article><p>'+escape(name)+'　'+label+'</p></article>')
# Readable, local-only versions of the field notes and all supplementary angles.
rows=[]
notes=(evidence/'LOOK.md').read_text(encoding='utf-8').splitlines()
for l in notes:
    if not l.startswith('| '):continue
    parts=[x.strip() for x in l.strip().strip('|').split('|')]
    if len(parts)==3 and parts[0]!='固定机位':
        rows.append(parts)
assert len(rows)==31
body=[]
for i,(name,detail,left) in enumerate(rows):
    place=counts['mapPlaces'][i];key=place['id']
    assert key==counts['atlas'][i]['key']
    links='　'.join([button('OPEN.html#arrive-'+key,'在图册里查看'),button('Atlas/Dot02/'+key+'.jpg','同机位 02'),button('Atlas/Dot03/'+key+'.jpg','同机位 03')])
    body.append('<article id="note-'+key+'"><h3>%02d　%s</h3>'%(i+1,escape(name))+'<p>'+escape(detail)+'</p><p class="note">'+escape(left)+'</p><p>'+links+'</p></article>')
foot=load(evidence/'FOOTPATH.json')
before,after=foot['unadjusted'],foot['adjusted']
walk='<p>同一场景、同一简化体盒，沿两条路线方案各自按不大于 9.7 厘米间距取样。局部避让前，{:,} 处样本中有 {} 个路线里程点出现几何重叠；避让后，{:,} 处样本中有 {} 个。里程点数不是独立事故或独立地物数量；这里不包含任意手动穿行。'.format(before['sampleCount'],before['distinctRouteStations'],after['sampleCount'],after['distinctRouteStations'])+button('FOOTPATH.json','原始统计与复验命令')+'</p>'
proof_style="""<style>
body{margin:4vw auto;padding:0 4vw;font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif;max-width:1200px;color:#173832;background:#f7f5ee}
a{color:#125853;text-underline-offset:4px}
h1,h2,h3{font:500 2em/1.25 serif}
h1{font-size:clamp(29px,5vw,60px)}
h3{font-size:1.24em;margin:12px 0}
p{max-width:48em}
.note{color:#715c48}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px 28px}
article{border-top:1px solid #afc1b7;min-width:0}
article p{font-size:15px}
article{scroll-margin-top:16px}
article:target{border-top:2px solid #a05523;background:#ecebdc;padding:0 12px;border-radius:3px}
article a{display:inline-block;padding:6px 0}
</style>"""
read_head='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>逐景观感与不足</title>'+proof_style
read_body=button('OPEN.html','回到验收目录')+'<h1>逐景观感与不足</h1><p>按地图入口顺序。第一段是这次看见的差异，棕色第二段是仍应保留的限制。每处可分开查看新到达界面和原机位对照。并非所有场景都已经达到相同精度。</p><section>'+''.join(body)+'</section>'
read_tail='<h2>柱栏避让</h2>'+walk+'<p>'+button('OPEN.html#compare','另外二十组视角')+'　'+button('LOOK.md','完整观察记录')+'　'+button('OPEN.html','验收目录')+'</p></html>'
claim('READ.html',read_head+read_body+read_tail)
special=[]
texts=[l.split('. ',1)[1] for l in notes if re.match(r'^[0-9]+[.] ',l)]
assert len(texts)==20
for i,q in enumerate(counts['atlas'][31:]):
    desc=texts[i]
    title,left=desc.split('：',1);title=title.strip('*')
    picture='Atlas/Dot03/'+q['file']
    capline=button('Atlas/Dot02/'+q['file'],'前版原片')+'　'+button(picture,'本版原片')+'<br>'+escape(left)
    special.append(thumb(picture,'%02d　%s'%(32+i,title),capline))
cover='Atlas/Dot03/ji--sunset.jpg'
assert 'WestLake-Proofs/'+cover in entries
hero='<figure><a href="'+cover+'"><img fetchpriority="high" alt="集贤亭伸入湖面，身后是傍晚的天光" src="'+cover+'"></a><figcaption>集贤亭　/　傍晚　·　固定机位原片</figcaption></figure>'
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>西湖漫游 · 原片与实测</title>
<style>
:root{background:#f6f4ec;color:#132f2e;font:16px/1.68 system-ui,"Microsoft YaHei",sans-serif;scroll-padding-top:64px}
*{box-sizing:border-box}
body{max-width:1500px;margin:auto;padding:3.2vw 4vw 12vw}
h1,h2{font-family:Georgia,"Songti SC","Noto Serif CJK SC",SimSun,serif;font-weight:500;letter-spacing:.075em;line-height:1.28;text-wrap:balance}
h1{font-size:clamp(36px,5.1vw,80px);margin:.17em 0 .3em}h2{font-size:clamp(26px,2.6vw,48px);margin:44px 0 20px;border-top:1px solid #abc1b9;padding-top:19px}
p{max-width:48em}a{color:#125853;text-decoration-thickness:1px;text-underline-offset:.27em}
main{display:grid;grid-template-columns:minmax(240px,4fr) minmax(350px,6fr);align-items:center;gap:4vw}
main p{margin:0 0 .8em}main .hint{font-size:14px;color:#52645c}
small,.tag,figcaption{font-size:13px;letter-spacing:.09em;color:#85502b}
.tag{font-weight:500;font-variant-numeric:tabular-nums;letter-spacing:.16em}
figure{margin:0}figure img{aspect-ratio:1.6}figcaption{text-align:right}
nav,.links{display:flex;align-items:center;gap:8px 1.5vw;flex-wrap:wrap}
nav a,.links a{padding:6px 0}
nav.toc{margin:1.7vw 0 0;gap:0 min(32px,2vw);padding:8px 0;position:sticky;top:0;background:#f6f4ec;z-index:2;border-block:1px solid #abc1b9}
nav.toc a{text-decoration:none;font-size:15px}
nav.toc a:first-child{font-weight:600}
nav.areas{margin:12px 0 22px}
nav.areas a{font-size:14px;text-decoration:none;padding:6px 12px;background:#e2ebe0;border-radius:3px}
nav.areas a:hover,nav.areas a:focus-visible{background:#1a5c4d;color:white}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:28px 23px}
article{min-width:0;overflow-wrap:anywhere;scroll-margin-top:17px}article *{font-size:14px}article>a:first-child{font-size:16px;font-weight:500}
article p{margin:.4em 0}article:target{outline:2px solid #bb672d;outline-offset:6px}
a.arrival{display:block;text-decoration:none}a.arrival strong{font-size:17px;font-weight:600}
a.arrival small{float:right;font-size:13px;margin:4px 0 0}a.arrival:after{content:"";display:block;clear:both}
img{object-fit:contain;display:block;background:#263d3d;width:100%;aspect-ratio:1.6;margin-bottom:9px}
img:hover{outline:2px solid #916343;outline-offset:2px}
a:focus-visible{outline:3px solid #bc6434;outline-offset:3px}
.links{gap:3px 15px}.links a{font-size:14px}
#places{border-top:none;margin-top:15px}
#inputs,#compare{margin-top:52px}
@media(max-width:900px){main{grid-template-columns:minmax(200px,5fr) minmax(300px,6fr);gap:18px}.toc .optional{display:none}}
@media(max-width:690px){:root{scroll-padding-top:12px}main{display:block}nav.toc{position:static;gap:0 15px}figure{margin-top:1em}h1{font-size:44px}body{padding:6vw 5vw 14vw}.links{gap:3px 14px}.links a{font-size:13px}.areas{gap:6px}.areas a{flex:1 0 132px;text-align:center}}
@media(prefers-contrast:more){:root{color:#0b1610;background:white}a{color:#082a20}nav.toc{background:white}}
</style>
<main><div><div class="tag">WEST LAKE　/　DOT 03</div>
<h1>西湖漫游</h1>
<p>从武状元坊走到霁虹桥，抬眼看一看灯笼和瓦当；傍晚去集贤亭，回望岸上的树影。</p>
<p class="hint">这里是游玩实拍和对照图。想自己走，另开 <b>WestLake-Dot03.html</b>。在里面按 V 看门楼，B 回高位，M 选地点。</p>
<a href="READ.html">逐景看变化和不足</a></div>"""+hero+"""</main>
<nav class="toc" aria-label="图册栏目"><a href="#places">31 处到达</a><a href="#inputs">实际操作</a><a href="#compare">另 20 个角度</a><a href="READ.html">观感与局限</a><a class="optional" href="SCENES.md">制作清单</a><a class="optional" href="review.json">数据摘要</a></nav>
<h2 id="places">从哪里出发？</h2>
<p>点图看实际到达界面，旁边的文字告诉你在可玩版里能试什么。31 处都在同一份断网单文件里通过地图按钮进入，固定场景时钟截帧。“到达原片”不带界面。“同角 02 / 03”才是一对可比的图，拍摄角度与这里的到达图不同。</p>"""+agenda+"""
<section id="arrivals">"""+''.join(cards)+"""</section>
<h2 id="inputs">键鼠、触屏与游线</h2>
<p>使用 Chromium 的软件 WebGL 2 渲染。这里的手机大小与触控均为模拟，不是实机帧率。三处桥廊定位图用规定里程取景；在其余路线操作中检查拖动、暂停和速度，不表示逐米完成七段实走。</p>
<p>录屏来自一次不中断的键鼠操作："""+str(video['frames'])+' 个浏览器原帧，约 '+str(round(video['wall'],2))+""" 秒。保留实际等待，没有补帧或配音；录屏中明显卡顿不是硬件流畅度的证明。</p>
<section>"""+''.join(controls)+"""</section>
<h2 id="compare">季节、时段和视角</h2>
<p>下图是本版的固定机位，不是新增景点。请按链接看同一机位的原图，或在单独的 51Views 文件里拖线比较。</p>
<section>"""+''.join(special)+"""</section>
<h2>证据怎么读</h2><p>Atlas 为原片与同角参数；Places 为首见机位与 UI；Controls 为操作原帧与记录；CPU 为几何、数据和功能断言；Viewer 为对照页布局检查。几何补细是因地制宜的美术推演，不是实景复原。没有对照片直接做像素修饰，也没有声称达到 3A。</p><p><a href="#places">回到到达图</a></p></html>"""
for p in re.findall(r'(?:src|href)="([^"]+)"',html):
    port=p.split('#',1)[0]
    if port:assert 'WestLake-Proofs/'+port in entries,p
claim('OPEN.html',html)
import posixpath
for name,data in entries.items():
    if not name.endswith('.html'):continue
    doc=data.decode('utf-8')
    for link in re.findall(r'(?:src|href)="([^"]+)"',doc):
        root,_,anchor=link.partition('#')
        resolved=posixpath.normpath(posixpath.join(posixpath.dirname(name),root)) if root else name
        assert resolved in entries,(name,link)
        if anchor:
            assert resolved.endswith('.html')
            assert entries[resolved].decode('utf-8').count('id="'+anchor+'"')==1,(name,link,'missing or ambiguous anchor')
archive()

