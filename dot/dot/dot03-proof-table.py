"""Create / verify the source release's coverage table, without contacting a service.
Python 3.10+ and Node 24, using only the local source release and its recorded data.
Run with --check to compare the shipped table against its inputs.
"""
from pathlib import Path
import csv,io,json,re,sys
from subprocess import check_output
if not __debug__:raise SystemExit('Run without -O.')
base=Path(__file__).resolve().parent
out=base/'evidence03'
check='--check' in sys.argv[1:]
def read(name):
    return json.loads((out/name).read_text(encoding='utf8'))
def emit(name,val):
    q=out/name
    if check:assert q.read_bytes()==val,name
    else:
        with open(q,'xb') as f:f.write(val)
proof=read('review.json')
plan=proof['plan']
ref=plan['atlas']
arr=plan['mapPlaces']
foot=read('FOOTPATH.json')
device=read('browser/device-example.json')
independent=[read('browser/'+mode+'.json') for mode in ('large','touch','large-tour','touchtour')]
assert all(q['SHA256']==proof['files']['WestLake-Dot03.html']['sha256'] for q in independent)
assert all(not q['errors'] and not q['network'] and not q['queryString'] and q['off'] for q in independent)
assert all(flag for row in independent for label,flag in row['checks'])
assert all(f['gpu']==0 and not f['over'] for row in independent for f in row['frames'])
qcols=sum(len(row['checks']) for row in independent)
qshots=sum(len(row['frames']) for row in independent)
assert qcols==44 and qshots==12
# Read the embedded, escaped snapshot as data; never execute the DOM.
s=(base/'WORKSHOP.html').read_text(encoding='utf-8')
snap=json.loads(re.search(r'<script id="snapshot" type="application/json">(.*?)</script>',s,re.S)[1])
loc={q['key']:q for q in snap['rows']}
labels=json.loads(check_output(['node','--input-type=module','-e',
    "import {shots,districts} from './dot03-shots.mjs';console.log(JSON.stringify(shots.map(v=>({...v,zone:districts[v.district]}))))"],cwd=base).decode('utf8'))
assert len(ref)==len(labels)==51 and len(loc)==len(arr)==31
assert [p['key'] for p in labels]==[v['key'] for v in ref]
assert [p['id'] for p in arr]==[v['key'] for v in ref[:31]]
assert device['softwareDetected'] and len(device['samples'])==device['summary']['observations']
assert all(s['stored']>0 and s['expanded']>=s['stored'] for s in loc.values())
def num(q):return f'{q:,}'
def pct(q):return f'{100*(q[1]/q[0]-1):+.2f}%'
def total(items,key):
    return [sum(row[key][k] for row in items) for k in (0,1)]
def totals(s):
    return {k:total(s,k) for k in ('calls','triangles')}
def tableline(title,s):
    u=totals(s)
    return '| '+' | '.join([title,str(len(s))]+[f'{num(q[0])} → {num(q[1])}（{pct(q)}）' for q in u.values()])+' |'
def terse(s):
    return str(s).replace('\r',' ').replace('\n',' / ').strip()
def safe(s):
    if not isinstance(s,str):return s
    q=terse(s)
    if q.startswith(('=','+','-','@')):return "'"+q
    return q
q=io.StringIO(newline='')
writer=csv.writer(q,lineterminator='\r\n')
writer.writerow(['对照序号','分类','区域','画面','主要地点或全湖','对照原图文件','到达 UI 原图（不同机位）','到达项目 X 米','到达项目 Z 米','初始方式','到达视角键提示','02 多通道绘制调用','03 多通道绘制调用','调用差','02 多通道提交三角面','03 多通道提交三角面','三角面差','新增人文层 ID','该层分件数','该层可撤接触数','该层挂接与分件源模块','原帧 02 SHA256','原帧 03 SHA256','看点'])
for i,(shot,entry) in enumerate(zip(labels,ref)):
    kind='固定地点' if i<31 else '补充机位'
    layer=loc.get(shot['anchor'])
    place=arr[i] if i<31 else None
    a,b=entry['calls'];c,d=entry['triangles']
    files=sorted({fn for e in [layer]+layer['fittings'] for fn in e['sources']}) if layer else []
    line=[i+1,kind,shot['zone'],shot['title'],layer['title'] if layer else '全湖',entry['file'],
          *([place['ui'],*place['point'],place['mode'],place['button']] if place else ['']*5),
          a,b,b-a,c,d,d-c,
          layer['key'] if layer else '',len(layer['fittings']) if layer else '',len(layer['contacts']) if layer else '',
          ' / '.join(files),*entry['sha256'],shot['note']]
    assert len(line)==24
    writer.writerow(list(map(safe,line)))
emit('FRAME-LEDGER.csv',q.getvalue().encode('utf-8-sig'))
assert totals(ref[:31])==plan['counts']['places31']
assert totals(ref[31:])==plan['counts']['remaining20']
assert totals(ref)==plan['counts']['all51']
lines=['# 西湖漫游 Dot03 · 复核入口','',
 '这次覆盖了原有 31 处入口，保留 7 条游线和 14 个手工模型槽。**覆盖不等于每处都已达到 3A 成品质量。** 目前影响最大的两点是近看仍有程序化痕迹、实际设备的帧时间未知。','',
 '1. 看效果：到单独交付的 51Views 页面拖动分界线。先看第 01 组武状元坊，接着看第 41 组集贤亭夕照。地标排在前 31 组，其余 20 组是主题机位。','2. 看实际游玩：单独打开游戏，按 M 点一个地点。在证明包 OPEN.html 看对应到达页。到达截图和对照原图不共用一个机位。','3. 要换一件：打开 [西湖作坊](../WORKSHOP.html)，搜地名或分件，查源文件、挂接关系和范围。要处理多处，按 [验收表](FRAME-LEDGER.csv) 的区域、几何负荷和模块字段筛选。','',
 '## 项目里真正测了什么','',
 f"- [复核摘要](review.json)：{len(ref)} 对固定机位原片，{len(arr)} 个地图按钮到达，{len(plan['controls'])} 类交互，{len(plan['routes'])} 条游线，{proof['cpu']['passed']} 项离线检查，{len(plan['viewerChecks'])} 个对照器界面状态。",
 f"- [步道记录](FOOTPATH.json)：相同装配与简化体积下，原路线 {num(foot['unadjusted']['sampleCount'])} 个位置中有 {num(foot['unadjusted']['distinctRouteStations'])} 个里程点出现几何重叠。调整后 {num(foot['adjusted']['sampleCount'])} 个位置剩 {num(foot['adjusted']['distinctRouteStations'])} 个。它不是事故次数，也不能推断所有自由走位都没有穿插。",
 f"- [独立入口复核](browser/test.cjs)：原文件改成带中文、空格和 # 的本地路径，无查询参数，禁用网络。390×844 触屏模拟和 1366×768 桌面各用两组操作。{qshots} 帧，{qcols} 条断言；12 张原片已按每个报告里的 SHA-256 校验，源码包仅收录脚本和记录，不重复嵌入这些图片。",
 '- [人文开关](heritage-switches.json)：将 31 个整层依次独立装配、关闭。再把它们合计 65 个分件按所属层逐个关闭，核对余下分件和几何计数、接触状态，再恢复默认装配。这里测试的是构件，不是画面或帧率。','',
 '## 做了多少绘制工作','',
 '固定机位记录里各通道的提交量相加，同一图形经过多个通道可能重复计数。不是全场唯一三角形数，也不是耗时、画质分或性能提升。图册的原帧为 1440×900。分区只按前 31 组统计。','',
 '| 范围 | 机位 | 绘制调用 02 → 03 | 三角面提交 02 → 03 |','|---|---:|---:|---:|']
for district in dict.fromkeys(x['zone'] for x in labels[:31]):
    lines.append(tableline(district,[v for v,n in zip(ref[:31],labels[:31]) if n['zone']==district]))
lines += [tableline('31 处小计',ref[:31]),tableline('另 20 个角度',ref[31:]),tableline('51 组合计',ref)]
lines += ['','### 如果要继续优化','',
 '以下按新版单个机位的三角面提交量排序，优先找重镜头的原因。**不是按美感排名**。建议先在同一台实际显卡上捕捉这些镜头，再逐项关掉人文补细、树冠和倒影检查影响；不要仅靠几何数量推断瓶颈。','',
 '| 对照号 | 画面 | 03 调用 | 03 三角面 | 三角面相对 02 |','|---:|---|---:|---:|---:|']
for i in sorted(range(len(ref)),key=lambda n:-ref[n]['triangles'][1])[:6]:
    v=ref[i]
    lines.append(f"| {i+1:02d} | {labels[i]['title']} | {num(v['calls'][1])} | {num(v['triangles'][1])} | {pct(v['triangles'])} |")
s=device['summary']
assert '558×307' in s['renderSizes']
lines+=['','## 流畅度：先用本机实测','',
 f"附带的 [样本 JSON](browser/device-example.json) 来自 Chromium / SwiftShader **软件绘制**，不是 Windows 显卡。浴鹄湾自动画质，960×529 视口，内部缓冲已降至 558×307。排除预热后的 {s['elapsedMs']/1000:.2f} 秒内记录 {s['observations']} 次观测，平均 {s['drawsPerSecond']} 次绘制提交/秒，中位间隔 {s['medianMs']} 毫秒，95 分位 {s['p95Ms']} 毫秒。这台环境明显卡顿，该样本只证明检查流程可用。它不是硬件基准、屏幕帧率或提交到显示的延迟。",
 '','在自己的电脑上，按 [开玩说明](../../DOT03.md) 里的本机检查流程，用相同窗口、游线和时段分别测自动与高画质。建议先看慢帧间隔、遮挡恢复和接管手感，再决定分档。','',
 '## 怎样处理验收表','',
 '[FRAME-LEDGER.csv](FRAME-LEDGER.csv) 为 UTF-8 带 BOM 的 CSV。到达点是游戏坐标，不是经纬度。后 20 组缺失到达点是有意留空；这些图属于其他镜头。它们按主要地点列出可查的模块，不表示整处物件都入画。同一地点可能出现在多组，不可将重复的分件、接触列相加。','',
 '其他资料：[逐景试法](SCENES.md) · [原片观察](LOOK.md) · [制作、替换与复验](../DOT03-WORKSHOP.md)','']
emit('README.md',('\n'.join(lines)).encode('utf8'))
print('Reviewed',len(ref),'measured views,',len(loc),'declared locations;',qcols,'independent checks.')

