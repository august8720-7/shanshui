"""Select actual gameplay frames and prepare the Dot04 proof viewer plan."""
from argparse import ArgumentParser
from pathlib import Path
import hashlib,json
p=ArgumentParser(description=__doc__)
p.add_argument('--arrivals',required=True,type=Path,action='append')
p.add_argument('--output',required=True,type=Path)
p.add_argument('--close',default=Path('qa04/first-31/31-shoulder.png'),type=Path)
p.add_argument('--visibility',default=Path('qa04/visibility-i3'),type=Path)
p.add_argument('--fullscreen',default=Path('qa04/full-map-live/back-to-walk.jpg'),type=Path)
p.add_argument('--global-map',default=Path('qa04/full-map-live/full-lake.jpg'),type=Path)
p.add_argument('--touch',default=Path('qa04/mobile-i7/near.jpg'),type=Path)
p.add_argument('--allow-partial',action='store_true')
p.add_argument('--replace-ids',default='',help='Only these IDs may use a later actual test snapshot')
p.add_argument('--wuzhuang-proof',type=Path,help='Later real frame, separate from the original 31-click pass')
p.add_argument('--island',type=Path,help='Later matched Ruan Gong Dun whole frame')
a=p.parse_args()
assert not a.output.exists()
def form(short,title,explain,new,old=None,*,left='',right='',limit='',type='',split=None):
 d=dict(short=short,title=title,explain=explain,b=str(new),left=left,right=right,limit=limit)
 if old:d['a']=str(old)
 if type:d['type']=type
 if split is not None:d['split']=split
 for k in ('a','b'):
  if k in d:assert Path(d[k]).is_file(),d[k]
 return d
photos={};allowed=set(a.replace_ids.split(','))-{''};used=set()
for meta in a.arrivals:
 for row in json.loads(meta.read_text())['report']:
  if row['id'] in photos:
   assert row['id'] in allowed and row['id'] not in used
   used.add(row['id'])
  assert row['gl']==0 and row['hit']
  f=meta.parent/row['name']
  assert hashlib.sha256(f.read_bytes()).hexdigest()==row['sha256']
  photos[row['id']]=dict(title=row['address'],path=str(f))
assert used==allowed
if a.wuzhuang_proof:
 v=json.loads((a.wuzhuang_proof/'report.json').read_text())
 gate=next(k for k in v['results'] if k['t']=='wuzhuang' and k.get('byMap'))
 assert gate['hi']>=30 and gate['error']==0 and not v['errors']
 photos['wuzhuang']=dict(title='武状元坊',path=str(a.wuzhuang_proof/'wuzhuang-hud.jpg'))
gallery=list(photos.values())
assert not a.allow_partial and len(gallery)==31 or a.allow_partial and len(gallery)>0
plate='保留一段能看见脚下和下一弯的路；不是材质变更的固定镜位对照。两边都是相同季节、时间、地点的实际渲染。'
cases=[
 form('前路','浴鹄湾 31 米：下一弯看得见',
      '沿着实际游线取景，旅人留在画面下方，给还没走到的岸边和弯道多留一点位置。',
      a.visibility/'31-hud.jpg','qa04/baseline-31/31-high.png',
      left='原来 · 朝北',right='现在 · 朝前',limit=plate,split=0),
 form('人物','同一机位，正视旅人的轮廓',
      '解掉颈前挂带和外露零件，留下贴合衣物的肩带和完整鞋子。这里没有修改建筑、地形或人物站位。',
      a.close,'qa04/baseline-31/31-shoulder.png',
      left='原行装',right='收拢后的行装',limit='两张都来自可玩的西湖，近肩镜位一致；没有磨皮或重画。',split=0),
 form('树冠','浴鹄湾 44 米：树下也能找到人',
      '最早的前望镜头反而被一棵树挡住。现在预看前面的树冠，必要时稍偏转，并收住最靠近镜头的零散枝叶；树本身仍在。',
      a.visibility/'44-hud.jpg','qa04/first-31/44-high.png',
      left='第一次试做 · 被树挡住',right='校准后 · 人物在场',limit='进到有屋顶的真廊道，仍可以切近肩从廊下看。',split=0),
 form('全屏','全屏，让风景占住画面',
      '按 F 进入全屏，画面尽量给西湖，转镜、调进度和找路仍在。按 U 可以进一步收起界面。',
      a.fullscreen,right='浴鹄湾 · 全屏漫步',limit='Chromium 中按键实测的全屏；不能进入原生全屏时会保留页面沉浸。',type='solo'),
 form('全湖地图','走到哪里，放回全湖看',
      '地图沿用工程的原位置和步行线。小图跟随人，点开可以看全湖、选景点；不换景点就关闭，回到原地和原进度。',
      a.global_map,right='全湖图 · 路线和当前位置',limit='预览的是漫游项目底图，不用于现实导航。',type='solo'),
 form('触控','手指拖进度，抬手就能继续',
      '小图找到自己，底部拖进度，轻点近肩／平视。窄屏不复制桌面版的一大块控制面板。',
      a.touch,right='390 × 844 · 触摸模拟',limit='这是同一游戏的模拟触屏画面，不是实体手机性能测试。',type='solo portrait')
]
if a.island:
 cases.insert(3,form('湖岸','阮公墩：从林间看见湖岸',
     '人物站在原地，抬一点视线、稍微拉远。在能看见草地与人物的同时，让湖水出现在前方。',
     a.island,'qa04/coverage-i7/ruan-ui.jpg',left='先前 · 林中空地',right='校准 · 岛与湖',
     limit='同地同季节，镜位变化，不重画岸线或移动景点。',split=0))
plan={'cases':cases,
      'galleryTitle':f'{len(gallery)} 处景点的实际进场画面。每张都从全湖地图点击该地点进入，可点开放大。拍摄属于测试阶段，不冒充实景或宣传插图。',
      'gallery':gallery,
      'limits':['人物、前路、全屏及地图图证来自多个有散列记录的验收阶段；这些画面来自游戏，没有重新画一张替代。',
                '未经用户 Windows 实体显卡或真实手机的性能测试；远处楼群、枝叶和城市地物仍有程序化差异。',
                '这不是地理测绘、实景扫描或全湖 3A 成品。全部原点位、手工件、游线和旧工程可继续使用。']}
a.output.write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
print(len(cases),'views;',len(gallery),'arrival stills')
