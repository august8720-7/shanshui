#!/usr/bin/env python3
"""Build the standalone off-network viewer from tested uncropped canvas JPEGs."""
from pathlib import Path
from hashlib import sha256
from argparse import ArgumentParser
import base64,json
P=ArgumentParser(description=__doc__)
P.add_argument('--before',required=True,type=Path)
P.add_argument('--after',required=True,type=Path)
P.add_argument('--out',required=True,type=Path)
opt=P.parse_args()
data=lambda d: json.loads((d/'report.json').read_text())
before,after=data(opt.before),data(opt.after)
assert not (before['errors'] or after['errors'])
assert before['plan']==after['plan']
assert (before['W'],before['H'],before['Q'])==(after['W'],after['H'],after['Q'])
assert len(before['rows'])==len(after['rows'])==len(before['plan'])
words={
 'collar':('浴鹄湾 · 沿岸漫步','近看柳条之间的孔隙、路边的草与石，以及人物脚下。'),
 'crossing':('霁虹桥 · 廊桥近肩','比较阴影中的柱脚、石铺与近处水面。'),
 'lanes':('苏堤 · 午后','顺两边的长树影看冠幅、远近间隙和水面。'),
 'rocks':('平湖秋月 · 湖岸','近处驳岸的湿冷色与远处分层的湖色。'),
 'rings':('三潭印月 · 船上','看石塔本身、远岸的树林轮廓、破开的反光和山脊。'),
 'shade':('湖心亭 · 高位斜俯视','看树冠浓淡、近处斜影与亭子铺地。'),
 'plume':('宝石山 · 保俶塔','看坡上的林木逐层退远，比较塔身和后方天光。'),
 'evening':('集贤亭 · 夕照','看暖光下亭木、栈道、水中反射和对岸。'),
 'fish':('花港观鱼 · 水边','看波纹遮住和显出锦鲤，近处水线接到草木。'),
 'lotus':('曲院风荷 · 春','比较莲叶间的空隙、草木反光与木石。'),
 'freeze':('断桥 · 冬','看桥面、枝叶的霜色和冬季远山。积雪属于场景设定。'),
 'lamps':('白堤 · 月夜','看成排的树与灯，以及湖面边沿的夜色。'),
 'mist':('杨公堤 · 春日午后','看堤内外草木落到水边和拱桥借景，不是天气预报。'),
 'skyline':('吴山 · 城隍阁','看远近屋顶的对比、红柱檐口和城市背景。'),
 'chime':('南屏晚钟 · 石坪与屋面','同一个固定近景，观察入口石缝、檐瓦和原有钟楼。'),
 'steps':('双峰插云 · 坡上石坪','同一个固定近景，观察坡脚、台边厚度和石坪干湿变化。'),
}
def jpg(d,k,sha):
 b=(d/(k+'.jpg')).read_bytes()
 assert sha256(b).hexdigest()==sha and b.startswith(b'\xff\xd8'),k
 return base64.b64encode(b).decode('ascii')
entries=[]
for a,b in zip(before['rows'],after['rows']):
 k=a['id']
 for f in ['id','scene','season','time','t','mode','pos','type','lens','meters','pixels','active','gl']:
  assert a[f]==b[f],(k,f,a[f],b[f])
 assert a.get('inspection')==b.get('inspection'),k
 assert a['pixels']==[before['W'],before['H']]
 assert a['gl']==0 and a['loadErrors']==b['loadErrors']==[]
 title,note=words[k]
 entries.append(dict(id=k,title=title,note=note,a=jpg(opt.before,k,a['sha']),b=jpg(opt.after,k,b['sha']),w=a['pixels'][0],h=a['pixels'][1]))
s=Path(__file__).with_name('dot05-review.html.in').read_text()
assert s.count('__EVIDENCE__')==1
with opt.out.open('x',encoding='utf-8') as f:
 f.write(s.replace('__EVIDENCE__',json.dumps(entries,ensure_ascii=False,separators=(',',':'))))
print('PASS',len(entries),'raw paired views',sha256(opt.out.read_bytes()).hexdigest())
