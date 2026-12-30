// Dot03 · the amber arrow is the **actual** in-game X/Z, never a suggested
// pin or the centre of an attraction. A label may move to avoid controls.
// Past stamps are retained unmodified, including those from earlier versions.
const aliases={
 wuzhuang:'武状元牌坊 武状元坊 牌楼 起点 南入口', yuhu:'浴鹄湾公园 浴湖湾 赤山埠', baybridge:'霁虹桥 霁虹长桥',lang:'霁虹桥西廊 长廊',
 su:'苏公堤 苏堤六桥 苏堤春晓',stele:'苏堤 御碑',renfeng:'苏堤 仁风亭',duan:'断桥残雪 白堤',bai:'白堤 断桥',moon:'三潭印月 西湖十景 三塔',
 chang:'长桥双投桥 小南湖',lei:'雷峰塔 夕照',bao:'保俶塔 宝石山',lotus:'曲院风荷 荷花',ping:'平湖秋月 孤山',
 fish:'花港观鱼 红鱼池 锦鲤',willow:'柳浪闻莺 柳树',wushan:'吴山 城隍阁',fountain:'湖滨 音乐喷泉',
 peaks:'双峰插云 双峰',island:'小瀛洲 湖心岛',xiling:'西泠桥 孤山',yue:'岳庙 岳王庙 岳飞',court:'子久草堂 浴鹄湾',
 hu:'湖心亭',ji:'集贤亭 湖滨',bell:'南屏晚钟 钟楼','field-gate':'浴鹄湾 站台 公交车','field-map':'浴鹄湾 导览图 看板'
}
const normalized=text=>String(text||'').toLocaleLowerCase().replace(/[\s•·.。、，,（）()／/、_-]/g,'')
export function matches(row,q){
 const full=normalized([row.title,row.detail,aliases[row.id]||''].join(' '))
 return String(q||'').trim().split(/\s+/u).every(token=>full.includes(normalized(token)))
}
export function filterAtlas(ui,input,places){
 const query=input.value.trim(),list=document.querySelector('#list')
 const picks=places.filter(p=>matches(p,query)),all=new Set(picks.map(p=>p.id))
 for(const node of list.querySelectorAll('button[data-place]'))node.hidden=!all.has(node.dataset.place)
 for(const node of list.querySelectorAll('h4'))node.hidden=!!query
 document.querySelector('#spot-count').textContent=query?picks.length+' 处':places.length+' 景'
 document.querySelector('#spot-empty').hidden=picks.length>0
 ui.atlas.filter=query?all:null
 ui.atlas.hover=all.size===1?picks[0]?.id:null
 ui.atlas.draw()
 list.scrollTop=0
 return picks
}
export function wireFinder(ui,places){
 const input=document.querySelector('#spot-search')
 input.addEventListener('input',()=>filterAtlas(ui,input,places))
 input.addEventListener('keydown',e=>{
  if(e.isComposing)return
  if(e.code==='Escape'&&input.value){
   e.stopPropagation();e.preventDefault();input.value='';filterAtlas(ui,input,places);return
  }
  if(e.code==='Enter'&&input.value.trim()){
   e.preventDefault()
   const rows=filterAtlas(ui,input,places)
   if(rows.length===1)ui.go(rows[0].id)
   else if(rows.length)document.querySelector('#list [data-place]:not([hidden])')?.focus()
  }
 })
 document.querySelector('#list').addEventListener('pointerleave',()=>{
  if(!ui.atlas.hover||ui.atlas.filter?.size===1)return
  ui.atlas.hover=null;ui.atlas.draw()
 })
}
export function locateLabel(ctx,W,H,player,boxes,caption,small=false){
 const {x,y}=player
 if(x<0||y<0||x>W||y>H)return null
 const text=caption
 const w=Math.ceil(ctx.measureText(text).width)+(small?16:19),h=small?24:28
 const possible=[[0,-h-15],[-w*.5-14,-h*.5],[w*.5+14,-h*.5],[0,13],[w*.5+8,-h-11],[-w*.5-8,-h-11]]
 const body={left:x-14,top:y-16,right:x+14,bottom:y+12}
 boxes.push(body)
 for(const [dx,dy] of possible){
  const left=x+dx-w*.5,top=y+dy,right=left+w,bottom=top+h
  if(left<4||top<4||right>W-4||bottom>H-5)continue
  if(boxes.some(r=>left<r.right+2&&right>r.left-2&&top<r.bottom+2&&bottom>r.top-2&&r!==body))continue
  const box={left,top,right,bottom}
  boxes.push(box)
  return {...box,title:text,cx:left+w*.5,cy:top+h*.5,width:w,height:h}
 }
 return null
}
export function paintPosition(g,tag,X,Y){
 if(!tag)return
 const {left,top,cx,cy,width,height,title}=tag
 g.save()
 g.lineCap='round'
 g.strokeStyle='#fff5db';g.lineWidth=3
 g.beginPath();g.moveTo(X,Y);g.lineTo(cx,cy);g.stroke()
 g.strokeStyle='#af4924';g.lineWidth=1.2;g.stroke()
 g.beginPath();g.roundRect(left,top,width,height,8)
 g.fillStyle='#a54725';g.shadowBlur=3;g.shadowOffsetY=1;g.shadowColor='#58301c4b'
 g.fill();g.shadowColor='transparent';g.strokeStyle='#fffaec';g.stroke()
 g.fillStyle='#fffce9';g.fillText(title,cx,cy+.5)
 g.restore()
}
