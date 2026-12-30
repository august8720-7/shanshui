"""Make the evidence register from actual runs, not screenshots alone."""
from argparse import ArgumentParser
from pathlib import Path
from urllib.parse import urlparse,unquote
import csv,hashlib,json
p=ArgumentParser(description=__doc__)
for key in ('game','visibility','native','touch','output'):
 p.add_argument('--'+key,required=True,type=Path)
p.add_argument('--arrivals',required=True,type=Path,action='append')
p.add_argument('--additional',type=Path,action='append',default=[])
p.add_argument('--supplement',type=Path)
p.add_argument('--allow-partial',action='store_true')
p.add_argument('--replace-ids',default='',help='Only these IDs may use a later actual test snapshot')
args=p.parse_args()
def read(file):return json.loads(file.read_text())
def sha(file):return hashlib.sha256(file.read_bytes()).hexdigest()
def subset(j,keys):return {k:j[k] for k in keys if k in j}
def artifact(uri):
 a=urlparse(uri)
 q=Path(unquote(a.path)) if a.scheme=='file' else Path(uri)
 assert q.is_file(),q.name
 return dict(filename=q.name,sha256=sha(q),bytes=q.stat().st_size)
def verify_scene(raw, folder):
 assert not raw['errors'] and not raw.get('requests')
 for k in raw['report']:
  assert k['gl']==0 and k['hit'] and sha(folder/k['name'])==k['sha256']
 return [subset(r,('id','address','button','at','mode','camera','gl','active','name','sha256','mapMarker')) for r in raw['report']]
g=args.game
a=[read(f) for f in args.arrivals]
sites={}
arrivalInputs=[];allowed=set(args.replace_ids.split(','))-{''};used=set()
for spec,meta in zip(args.arrivals,a):
 got=verify_scene(meta,spec.parent);stage=artifact(meta['file'])
 for r in got:
  if r['id'] in sites:
   assert r['id'] in allowed and r['id'] not in used,'Duplicated arrival checks'
   used.add(r['id'])
  sites[r['id']]={**r,'testedBuild':stage['sha256']}
 arrivalInputs.append(dict(input=stage,size=[meta['W'],meta['H']],quality=meta['q'],ids=[r['id'] for r in got]))
assert used==allowed
assert (args.allow_partial or len(sites)==31) and len(sites)<=31
v=read(args.visibility)
assert len(v['results'])>=3 and not v['errors']
assert all(not x['duplicate'] and x['shadeMode']==0 and x['error']==0 for x in v['results'])
desktop=read(args.native)
assert not desktop['errors'] and not desktop['requests']
assert all(ok for what,ok in desktop['checks'])
assert any(r['fullscreen'] and r['immersion'] for r in desktop['records'])
touch=read(args.touch)
assert not touch['errors'] and touch['noQuery']
assert all(r['errors']==0 for r in touch['results'])
frame=read(Path('qa04/final-framing.json'))
assert frame['passed'] and frame['cases']==6240 and frame['roughStepSamples']==1045 and frame['canopyTakeover']
maps=read(Path('qa04/maps-cpu/report.json'))
assert maps['cases']==84
layout=read(Path('qa04/layout-i9/report.json'))
assert len(layout)==56 and all(not l['out'] and not l['covered'] for l in layout)
short=read(Path('qa04/short-frame-i8.json'))['points']
assert sum(x['sample'] for x in short)==5440
assert not any(x['over'] or x['hidden'] for x in short)
vis=[subset(r,('t','tour','roi','panel','hi','diff','pixels','shadeMode','duplicate','error','byMap','camera','player','canopy')) for r in v['results']]
counts={
 'worldSites':31,'testedOfflineArrivals':len(sites),'routes':7,
 'protectedSlots':14,'protectedGLBFiles':32,'protectedBlender':2,
 'cpuFrustumStates':frame['cases'],'cpuHeadingAndTakeoverStates':frame['roughStepSamples'],
 'cssScreenCases':len(layout),'mapScaleAndRelativePosition':maps['cases'],
 'shortPortraitShoeProjectionCases':sum(q['sample'] for q in short),
 'nativeChecks':len(desktop['checks']),'touchStates':len(touch['results']),
}
given=next(r for r in frame['summary'] if r['id']=='yuhu' and abs(r['aspect']-16/9)<.0001)
given=subset(given,('n','old','after','medianGain','minY','maxY'))
notes={
 'build':'WestLake Dot04 · Park01',
 'artifact':{'name':g.name,'bytes':g.stat().st_size,'sha256':sha(g)},
 'counts':counts,'arrivals':{'stages':arrivalInputs,'sites':list(sites.values())},
 'visibility':{'input':artifact(v['target']),'size':[v['W'],v['H']],'quality':v['q'],'observations':vis},
 'realControls':{'native':{'input':artifact(desktop['target']),'checks':desktop['checks']},
                 'touch':{'input':artifact(touch['base']),'states':touch['results']}},
 'shortPortraitProjection':[{k:row[k] for k in ['id','width','h','cardTop','max','min','sample','hidden']} for row in short],
 'lookAheadComparison':given,
 'limits':['Chromium with SwiftShader and simulated touch; no physical Windows GPU or handset performance claim.',
           'Frustum and HUD projection are mathematical checks, not proof of exact real foliage visibility.',
           'The project uses existing terrain and authored scenery, not a field survey, photo scan or evidence of AAA quality.'],
}
for k in args.additional:
 x=read(k)
 assert isinstance(x,dict) and x.get('label') and x.get('scope')
 notes.setdefault('additional',[]).append(x)
if args.supplement:
 summary=read(args.supplement)
 assert isinstance(summary,dict) and summary
 notes['independentChecks']=summary
root=args.output
assert not root.exists()
root.mkdir(parents=True)
(root/'results.json').write_text(json.dumps(notes,ensure_ascii=False,indent=2)+'\n')
with (root/'ARRIVALS.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['地点','内部编号','项目 X 米','项目 Z 米','视角','入口按钮','WebGL 错误','图像文件','SHA-256'])
 for q in sites.values():w.writerow([q['address'],q['id'],*q['at'],q['mode'],q['button'].replace('\n',' / '),q['gl'],q['name'],q['sha256']])
pathAverage=given['after'] if 'after' in given else None
text=f"""# 西湖漫游 Dot04 验收记录

浏览器中打开《西湖漫游 Dot04》后，默认停在武状元坊。点「走到霁虹桥」看前向跟随，V 切近肩，F 进入全屏，M 打开全湖图，Esc 或关闭按钮回到原地。T 可把自己转过的镜头重新指向前方。

- **全湖**：保留 31 处景点、7 条路线、14 个可替换槽、32 个旧 GLB 和两份原 Stone02 工程。{len(sites)} 处经过相应阶段版离线真实地图点击到达；名单、截图原文件散列和阶段版载于 ARRIVALS.csv 与 results.json。
- **人物与前路**：31、44、49 米三个实际画面检测真实网格在画面内可见。不是以矩形里有人就宣称无遮挡；进入有实体屋顶的廊道仍可按 V 看廊下。
- **操作**：桌面原生 F 全屏、开图、等候、分别按钮和 Esc 关图，原位、进度、视角、播放/暂停及控件焦点由实际交互验证。触摸另用模拟设备进场、拖线路、开合全湖图再切近肩。相应文件版本分别记录，不混作最终硬件试测。
- **短屏**：窄屏 UI 56 组布局；另以四种短竖屏、四条步行线、两类跟随镜位投影 5,440 次，测脚点与导览卡的关系。软件没有把这个统计当环境真实遮挡。
- **手工件**：新目录做了完整迁移与反向撤回；Park01、Dot03 原目录不改。测试由锁定场景、脚本和截图构成，不许用重新渲染图片冒充程序画面。

技术明细见 [results.json](./results.json)。仅使用 Chromium 软件 WebGL 及模拟触屏，没有 Windows 实体 GPU 或真实手机帧率测试。远处城区、部分草木和光照仍是程序化景观，不是照片、扫描、测绘或全湖 3A 成品。
"""
(root/'README.md').write_text(text)
print(counts)
print('Stages and screenshot integrity verified; exact hashes in results.json.')
