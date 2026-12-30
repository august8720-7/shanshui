/* Public Huangshan atlas. ODbL local metres and signed DEM-derived artwork.
   No geolocation, private route state, map tiles, analytics, or remote fonts. */
const $=id=>document.getElementById(id)
const NS='http://www.w3.org/2000/svg'
const sv=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n}
const el=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n}
const icon=name=>{const s=sv('svg',{'aria-hidden':'true'});s.append(sv('use',{href:'#i-'+name}));return s}
const titles={gate:'出入口',station:'索道站',peak:'山峰',lift:'索道／地轨',trail:'步道',hotel:'住宿',sight:'景点',vignette:'小景',service:'服务'}
const icons={gate:'gate',station:'lift',peak:'mountain',lift:'lift',trail:'track',hotel:'house',service:'pin',sight:'pin',vignette:'pin'}
const describe={gate:{'黄山东大门':'东海索道方向 · 交通停靠点','黄山南大门':'汤口方向','黄山北大门':'松谷方向','黄山西大门':'钓桥庵方向'},lift:{'东海索道':'白亭站到十八罗汉峰站','太平索道':'松谷站到丹霞站','云谷索道':'云谷寺站到白鹅岭站','玉屏索道':'慈光阁站到玉屏站','西海地轨':'排云溪站到天海站'},sight:{'迎客松':'玉屏楼旁的黄山松','西海大峡谷':'看陡壁与谷底的高差','飞来石':'光明顶西北侧的奇石'},peak:{'光明顶':'山脊开阔，俯看群峰','莲花峰':'山体主峰之一','始信峰':'北海近松林与峰石','丹霞峰':'西海片区的山峰'}}
const gates=new Map(Object.entries({east:'黄山东大门',south:'黄山南大门',north:'黄山北大门',west:'黄山西大门'}))
const gateKeys=new Map([...gates].map(([key,name])=>[name,key]))
const recs=['东海索道','迎客松','光明顶','西海大峡谷','始信峰','莲花峰','丹霞峰','排云亭','天都峰','飞来石','石笋矼','玉屏索道','云谷索道','太平索道','西海地轨']
const recommended=new Map(recs.map((n,i)=>[n,i]))
const peaks=new Set(['光明顶','莲花峰','始信峰','丹霞峰','天都峰'])
const anchors=new Set(['西海大峡谷','排云型旅'])
const landmarks=new Set(['迎客松','西海大峡谷','排云型旅','排云亭','汤口镇','新国线换乘中心'])
const srctest=/^(node|way|relation)\/\d+$/
const activeQuery=new URLSearchParams(location.search)
let framed=false
if(activeQuery.get('embed')==='1'&&self!==parent&&location.origin!=='null'){try{framed=parent.location.origin===location.origin}catch{}}
document.documentElement.toggleAttribute('data-embedded',framed)
const emit=(type,payload={})=>{if(framed)parent.postMessage({type:'huangshan-atlas:'+type,...payload},location.origin)}
const wrap=$('stage'),markHost=$('pins'),gfx=$('geo'),trails=$('routes'),sky=$('skyways')
const hplate=$('herePin'),relief=$('relief'),more=$('sources')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
const num=v=>typeof v==='number'&&Number.isFinite(v)
const safeLocale=(a,b)=>a.localeCompare(b,'zh-CN')
const readNorm=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replace(/[\s·・-]+/g,'')
const mzone=()=>matchMedia('(max-width:740px)').matches
const overlap=(a,b,g=2)=>a[0]<b[2]+g&&a[2]>b[0]-g&&a[1]<b[3]+g&&a[3]>b[1]-g
const m2s=(x,z)=>[W/2+(x-view.x)*view.k,H/2+(z-view.z)*view.k]
const s2m=(u,v)=>[(u-W/2)/view.k+view.x,(v-H/2)/view.k+view.z]
let dataset=[],by=new Map(),data=null,namedLines=[],heights={},here=null,lastHere=null
let view={x:0,z:0,k:.04},imageBounds,homeFrame,k0=.04,W=1,H=1,ready=false
let pendingDraw=0,anim=0,selected=null,query='',entryHash=''
function path(points){return points.map(([x,z],i)=>(i?'L':'M')+x.toFixed(2)+' '+z.toFixed(2)).join('')}
function at(points,pos=.5){
 let d=[0];for(let i=1;i<points.length;i++)d.push(d[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 const dist=pos*d.at(-1)
 let a=0;while(a<d.length-2&&d[a+1]<dist)a++
 const f=(dist-d[a])/(d[a+1]-d[a]||1)
 return [points[a][0]+f*(points[a+1][0]-points[a][0]),points[a][1]+f*(points[a+1][1]-points[a][1])]
}
function rings(seq,host,isLine){
 const frag=document.createDocumentFragment()
 const curves=seq.map(line=>({line,shape:path(line.xz)}))
 for(const {line,shape} of curves)frag.append(sv('path',{d:shape,class:'outline','data-layer':line.kind==='trail'?'trail':isLine?'lift':'trail'}))
 for(const {line,shape} of curves){
   const cls=(isLine?'cable':'trail')+((line.id==='xihai')?' rail':(line.id==='xuanyuan')?' guide':line.id==='east'?' east':'')
   frag.append(sv('path',{d:shape,class:cls,'data-type':line.type||line.kind,'data-layer':line.kind==='trail'?'trail':isLine?'lift':'trail'}))
 }
 host.append(frag)
}
function windowBox(){
 const r=wrap.getBoundingClientRect(),prev=k0,xz=ready?[view.x,view.z]:null
 W=Math.max(10,r.width);H=Math.max(10,r.height)
 const pad= W<540?21:43
 k0=Math.min(Math.max(10,W-2*pad)/(homeFrame[2]-homeFrame[0]),Math.max(10,H-2*pad)/(homeFrame[3]-homeFrame[1]))
 if(ready)commit(toView(xz[0],xz[1],view.k*k0/prev))
 else home(false)
}
function es(){return [k0*.80,Math.min(1.50,k0*38)]}
function toView(x,z,k){
 const [mn,mx]=es(),[x0,z0,x1,z1]=imageBounds
 k=clamp(k,mn,mx)
 function a(v,v0,v1,len){
   const half=(len/2-12)/k
   return 2*half>v1-v0?(v0+v1)*.5:clamp(v,v0+half,v1-half)
 }
 return {x:a(x,x0,x1,W),z:a(z,z0,z1,H),k}
}
function commit(v){view=v;if(!pendingDraw)pendingDraw=requestAnimationFrame(paint)}
function camera(v,time=235){
 cancelAnimationFrame(anim)
 if(!time||reduced.matches){commit(v);return}
 const prev=view,t0=performance.now()
 function move(t){
   const q=clamp((t-t0)/time,0,1),r=1-(1-q)**3
   commit({x:prev.x+(v.x-prev.x)*r,z:prev.z+(v.z-prev.z)*r,k:prev.k*Math.exp(Math.log(v.k/prev.k)*r)})
   if(q<1)anim=requestAnimationFrame(move)
 }
 anim=requestAnimationFrame(move)
}
function home(smooth=true){
 camera(toView((homeFrame[0]+homeFrame[2])*.5,(homeFrame[1]+homeFrame[3])*.5,k0),smooth?235:0)
}
function zoom(u,v,f){
 cancelAnimationFrame(anim)
 const [a,b]=es(),k=clamp(view.k*f,a,b),[x,z]=s2m(u,v)
 commit(toView(x-(u-W/2)/k,z-(v-H/2)/k,k))
}
function minWide(p,zoom){return Math.min(es()[1],p.kind==='gate'?Math.max(k0*2.05,.089):Math.max(k0*3.4,zoom||.165))}
function focus(p){
 if(!p)return
 if(p.line){
   const a=p.xz.map(q=>q[0]),b=p.xz.map(q=>q[1]),x0=Math.min(...a),x1=Math.max(...a),z0=Math.min(...b),z1=Math.max(...b)
   const k=Math.min((W-88)/Math.max(125,x1-x0),(H-145)/Math.max(125,z1-z0),.65)
   camera(toView((x0+x1)/2,(z0+z1)/2,Math.max(k,1.1*k0)));return
 }
 camera(toView(p.xz[0],p.xz[1],Math.max(view.k,minWide(p))))
}
function brief(p){
 if(p===null)return ''
 if(p.kind==='gate')return (describe.gate[p.name]||'出入口参考')+(Number.isInteger(heights[p.name])?' · 约 '+heights[p.name]+' 米':'')
 if(Number.isInteger(heights[p.name]))return [titles[p.kind],p.region,'地形约 '+heights[p.name]+' 米'].filter(Boolean).join(' · ')
 return [titles[p.kind],p.region].filter(Boolean).join(' · ')
}
function short(p){return p.kind==='gate'?p.name.replace(/^黄山/,''):p.name}
const widthCanvas=document.createElement('canvas').getContext('2d')
function sizeLabel(name){
 if(!widthCanvas)return 14+12*name.length
 widthCanvas.font='690 12px "Songti SC","Noto Serif CJK SC",STSong,SimSun,serif'
 return Math.ceil(widthCanvas.measureText(name).width)+18
}
function pin(p){
 const b=el('button',undefined,{type:'button',class:'pin','data-kind':p.kind,'data-place':p.name,'aria-pressed':'false','aria-label':p.name,tabindex:'-1'})
 const mark=el('span',undefined,{class:'mark','aria-hidden':'true'})
 if(['gate','lift','peak'].includes(p.kind))mark.append(icon(icons[p.kind]))
 if(anchors.has(p.name)){b.dataset.focus='west';mark.append(icon(icons[p.kind]||'pin'))}
 const tag=el('span',short(p),{class:'tag','aria-hidden':'true'})
 b.append(mark,tag);b.hidden=true
 b.onclick=()=>choose(p,false,true)
 return b
}
function hudBoxes(){
 const r=wrap.getBoundingClientRect(),q=['.compass','.layerButton','.capBack','.controls','.scale','.mapCredit','#layerLegend']
 return q.flatMap(k=>{const b=wrap.querySelector(k).getBoundingClientRect();return b.width&&b.height?[[b.left-r.left-4,b.top-r.top-4,b.right-r.left+4,b.bottom-r.top+4]]:[]})
}
function priority(p){return p===selected?-40:p.kind==='gate'?-34:anchors.has(p.name)?-27:p.kind==='lift'?-18:p.name==='迎客松'?-15:peaks.has(p.name)?-13:landmarks.has(p.name)?-11:recommended.has(p.name)?-5:p.rank||0}
function paint(){
 pendingDraw=0;if(!data)return
 gfx.setAttribute('transform','translate('+W/2+' '+H/2+') scale('+view.k+') translate('+(-view.x)+' '+(-view.z)+')')
 const zRatio=view.k/k0,wide=W>=575
 wrap.dataset.overview=String(zRatio<1.8)
 const held=[]
 const queryKey=readNorm(query)
 // Keep quick gate and cable markers visible when searching; results share exact geometry.
 let visible=dataset.flatMap(p=>{
   if(p.line&&!layer(p)&&p!==selected)return []
   const known=(p===selected||p.kind==='gate'||p.kind==='lift'||peaks.has(p.name)||landmarks.has(p.name))
   if(!known&&queryKey&&score(p,queryKey)>=100)return []
   const [x,y]=m2s(...p.xz0)
   if(x<10||y<11||x>W-10||y>H-11)return []
   if(!known&&zRatio<1.45&&p.rank>1)return []
   return [{x,y,p,known}]
 }).sort((a,b)=>priority(a.p)-priority(b.p)||safeLocale(a.p.name,b.p.name))
 const origin=hudBoxes()
 const own=here?m2s(here.x,here.z):null
 if(own&&own[0]>10&&own[0]<W-10&&own[1]>16&&own[1]<H-15){
   hplate.hidden=false;hplate.style.left=own[0]+'px';hplate.style.top=own[1]+'px'
   hplate.title=here.name?'模拟当前位置：'+here.name:'模拟当前位置'
   const text=hplate.lastElementChild
   const mark=here.name?'在此 · '+short(by.get(here.name)):'在此'
   if(text.textContent!==mark)text.textContent=mark
   const half=Math.max(17,text.offsetWidth*.5)
   origin.push([own[0]-half,own[1]-23,own[0]+half,own[1]+14])
 }else hplate.hidden=true
 for(const e of visible){
   const {x,y,p,known}=e,R=p.kind==='gate'||p.kind==='lift'||p===selected?21:wide?15:17
   const bounds=[x-R,y-R,x+R,y+R]
   if((p!==selected&&origin.some(b=>overlap(b,bounds,0)))||held.some(q=>Math.hypot(q.x-x,q.y-y)<Math.max(q.R,R)*1.04))continue
   e.R=R;e.big=(p===selected||anchors.has(p.name)||p.kind==='gate'||p.kind==='lift'||p.kind==='peak'&&(zRatio>2.0||wide))
   e.named=(p===selected||anchors.has(p.name)||p.kind==='gate'||p.kind==='lift'||p.name==='光明顶'||p.name==='迎客松'||zRatio>1.85&&(known||p.rank<2)||zRatio>3.8||(wide&&known)||!!queryKey)
   held.push(e)
 }
 const dots=held.map(({p,x,y,R})=>({p,side:[x-R*.57,y-R*.57,x+R*.57,y+R*.57]}))
 const labels=[]
 const shown=new Set()
 for(const item of held){
   const {p,x,y,R,big,named}=item,b=p.button,tag=p.tag
   const dot=[x-R*.55,y-R*.55,x+R*.55,y+R*.55]
   if(p!==selected&&p.kind!=='gate'&&labels.some(a=>overlap(dot,a,0)))continue
   shown.add(p)
   b.hidden=false;b.style.left=x.toFixed(2)+'px';b.style.top=y.toFixed(2)+'px'
   b.setAttribute('aria-pressed',String(p===selected));b.toggleAttribute('data-big',big)
   const hasH=Number.isInteger(heights[p.name])&&p.kind==='peak'&&wide&&zRatio<1.9&&p.name==='光明顶'
   const name=short(p)+(hasH?' · 地形 '+heights[p.name]+'米':'')
   if(tag.textContent!==name)tag.textContent=name
   const s=sizeLabel(name),h=25,pad=big?13:12
   const opts=[
    ['e',[x+pad,y-h/2,x+pad+s,y+h/2]],
    ['w',[x-pad-s,y-h/2,x-pad,y+h/2]],
    ['n',[x-s/2,y-pad-h,x+s/2,y-pad]],
    ['s',[x-s/2,y+pad,x+s/2,y+pad+h]],
    ['ne',[x+pad,y-pad-h,x+pad+s,y-pad]],
    ['nw',[x-pad-s,y-pad-h,x-pad,y-pad]],
    ['se',[x+pad,y+pad,x+pad+s,y+pad+h]],
    ['sw',[x-pad-s,y+pad,x-pad,y+pad+h]]
   ]
   // Gate names have priority over lesser dots; their leader always starts
   // at the recorded gate position. Other names avoid all nearby targets.
   const occupied=origin.concat(labels,dots.filter(a=>a.p!==p&&(!anchors.has(p.name)&&p.kind!=='gate'||a.p.kind==='gate'||a.p===selected||anchors.has(p.name)&&anchors.has(a.p.name))).map(a=>a.side))
   const choice=named?opts.find(([,q])=>q[0]>5&&q[1]>5&&q[2]<W-5&&q[3]<H-5&&!occupied.some(a=>overlap(a,q,1))):null
   b.toggleAttribute('data-label',!!choice)
   if(choice){b.dataset.dir=choice[0];labels.push(choice[1])}
 }
 for(const p of dataset)if(!shown.has(p))p.button.hidden=true
 const n=[10,20,25,50,100,200,250,500,750,1000,1500,2000,2500,5000,7500,10000].filter(m=>m*view.k<84).at(-1)||10
 const sc=$('scale')
 if(!sc.firstChild)sc.append(el('span'),el('div',undefined,{class:'bar'}))
 sc.firstChild.textContent=n>=1000?n/1000+' 公里':n+' 米'
 sc.lastChild.style.width=Math.round(n*view.k)+'px'
 const [mn,mx]=es()
 $('zoomIn').disabled=view.k>mx-.000001;$('zoomOut').disabled=view.k<mn+.000001
 $('zoomLevel').textContent=zRatio.toFixed(1)+'×'
}
function layer(l){return (l.kind==='trail'?$('trails'):$('lifts')).checked}
function showLayers(){for(const [host,kind] of [[sky,'lift'],[sky,'trail'],[trails,'trail']])for(const p of host.querySelectorAll('[data-layer='+kind+']'))p.style.display=(kind==='trail'?$('trails'):$('lifts')).checked?'':'none';commit(view)}
function codeHref(k,v){const p=new URLSearchParams();p.set(k,v);return './index.html#'+p}
function validatedFragment(source){
 const p=new URLSearchParams(source.slice(1)),o=new URLSearchParams()
 const add=(k,v)=>{if(v!==null&&v!==undefined&&v!=='')o.set(k,v)}
 const fmt=v=>/^\d{1,6}(\.\d{1,2})?$/.test(v||'')
 const n=p.get('start')
 if(gates.has(n)){add('start',n);return {hash:'#'+o,at:gates.get(n)}}
 const lens=['iso','eye'].includes(p.get('lens'))?p.get('lens'):p.get('eye')==='1'?'eye':null
 const token=p.get('walk')
 if(token){
   const a=token.split(',')
   if(a.length>=2&&a.length<=4&&a.every(n=>by.has(n)||/^路口\d{3}$/.test(n))){
     add('walk',a.join(','));if(fmt(p.get('d')))add('d',p.get('d'));add('lens',lens)
     return {hash:'#'+o,at:a.find(n=>by.has(n))}
   }
 }
 const ride=p.get('ride'),r=namedLines.find(l=>l.kind==='lift'&&(l.id===ride||l.name===ride))
 if(r){
   add('ride',r.name);if(fmt(p.get('at')))add('at',p.get('at'));if(p.get('down')==='1')add('down','1')
   return {hash:'#'+o,at:r.name}
 }
 const place=p.get('place')
 if(by.has(place)){add('place',place);add('lens',lens);return {hash:'#'+o,at:place}}
 return {hash:'',at:null}
}
function applyEntry(){
 const entry=validatedFragment(location.hash)
 entryHash=entry.hash
 for(const id of ['headBack','mapBack','backWorld'])$(id).href='./index.html'+entryHash
 const p=by.get(entry.at)
 choose(p||null,!!p,false)
}
function backLink(){
 if(framed)emit('close')
 else location.href='./index.html'+entryHash
}
function selectHref(p){
 if(gateKeys.has(p.name)){const g=gateKeys.get(p.name);return {kind:'start',value:g,label:['west','north'].includes(g)?'查看位置':'从这里出发'}}
 if(p.name==='排云型旅')return {kind:'place',value:p.name,label:'从附近步道开始'}
 if(p.name==='西海大峡谷')return {kind:'place',value:p.name,label:'查看三维'}
 if(p.kind==='lift'||p.kind==='trail'){
   const look=p.kind==='trail'?'十八罗汉峰站':p.name==='西海地轨'?'天海站':p.ends.at(-1)
   return {kind:'place',value:look,label:'看三维站点'}
 }
 return {kind:'place',value:p.name,label:'进入漫游'}
}
function showDetail(p){
 const info=$('mapInfo'),detail=$('detail')
 info.hidden=detail.hidden=!p
 if(!p){commit(view);return}
 const x=selectHref(p)
 const open=$('openPlace'),ns=$('detailSource')
 open.href=codeHref(x.kind,x.value);open.dataset.kind=x.kind;open.dataset.value=x.value
 $('openTitle').textContent=x.label
 $('pickedName').textContent=short(p)
 $('pickedMeta').textContent=gateKeys.has(p.name)&&Number.isInteger(heights[p.name])?'地形约 '+heights[p.name]+' 米':brief(p)
 $('detailName').textContent=p.name;$('detailMeta').textContent=brief(p)
 $('detailNote').textContent=p.name==='黄山东大门'?'东门方向的交通停靠点，不是检票口。实际通行以景区通知为准。':
    ['west','north'].includes(gateKeys.get(p.name))?'本演示只展示门区位置，未核实接入步道。可从附近明确标出的路线开始模拟。':
    p.name==='排云型旅'?'公开酒店位置参考；漫游从附近步道开始，不指实际出入口。':
    p.name==='西海大峡谷'?'这是峡谷片区标记，不是入口。实际开放和通行以景区公告为准。':
    (p.how||'公开地理线路参考，不代表运营。')+(p.kind==='gate'?' · 仅设定模拟出发点。':'')
 ns.hidden=!srctest.test(p.object||'')
 if(!ns.hidden)ns.href='https://www.openstreetmap.org/'+p.object
}
function choose(p,jump=true,rewrite=true){
 selected=p
 const detailWasHidden=$('mapInfo').hidden
 showDetail(p)
 if(ready&&detailWasHidden!==$('mapInfo').hidden)windowBox()
 for(const b of document.querySelectorAll('[data-focus-place]'))b.setAttribute('aria-pressed',String(b.dataset.focusPlace===p?.name))
 for(const b of $('placeList').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.listPlace===p?.name))
 for(const a of $('gatePicks').querySelectorAll('a'))a.setAttribute('aria-current',String(a.dataset.start===gateKeys.get(p?.name)))
 if(rewrite){
   const u=new URL(location.href),s=new URLSearchParams()
   if(p)s.set(gateKeys.has(p.name)?'start':'place',gateKeys.get(p.name)||p.name)
   u.hash=s.toString()
   try{history.replaceState(null,'',u)}catch{}
 }
 if(jump&&p)focus(p);else commit(view)
}
function score(p,q){
 if(!q)return recommended.get(p.name)??(100+(p.rank||0))
 const name=readNorm(p.name),region=readNorm(p.region),alts=(p.aliases||[]).map(readNorm)
 if(p.name==='石笋矼')alts.push('石笋坑','石笋岗')
 if(name===q)return 0
 if(alts.includes(q))return 1
 if(name.startsWith(q))return 2
 if(name.includes(q))return 3
 if(alts.some(x=>x.includes(q)))return 4
 if(region.includes(q))return 5
 if(readNorm(titles[p.kind]).includes(q))return 6
 return 100
}
function list(){
 const q=readNorm(query)
 return dataset.filter(p=>q?score(p,q)<100:p.kind!=='gate').sort((a,b)=>score(a,q)-score(b,q)||a.rank-b.rank||safeLocale(a.name,b.name))
}
function updateList(){
 const seq=list(),f=document.createDocumentFragment()
 $('listTitle').textContent=readNorm(query)?'搜索结果':'从这些地方逛起'
 $('results').textContent=seq.length+' 项'
 if(!seq.length)f.append(el('p','没找到匹配地点，试试“东门”“光明顶”或“索道”。',{class:'empty'}))
 for(const p of seq){
   const b=el('button',undefined,{type:'button','data-kind':p.kind,'data-list-place':p.name,'aria-pressed':String(p===selected)})
   const im=el('span',undefined,{class:'kindIcon','aria-hidden':'true'});im.append(icon(icons[p.kind]||'pin'))
   const mid=el('span');mid.append(el('strong',p.name),el('small',describe[p.kind]?.[p.name]||brief(p)||'地图参考点'))
   const arr=icon('chevron');arr.classList.add('rightIcon')
   b.append(im,mid,arr);b.onclick=()=>fromList(p);f.append(b)
 }
 $('placeList').replaceChildren(f);$('placeList').scrollTop=0
}
function fromList(p){
 choose(p,true,true)
 if(mzone()){
   if(document.activeElement===$('query'))$('query').blur()
   wrap.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
 }
}
let points=new Map(),pinch=null,dragging=false,blockedClick=false,anchorX=0,anchorY=0
function captures(id){try{wrap.setPointerCapture(id)}catch{}}
function changePinch(){
 if(points.size!==2){pinch=null;return}
 const r=wrap.getBoundingClientRect(),[a,b]=[...points.values()],u=(a.x+b.x)/2-r.left,v=(a.y+b.y)/2-r.top
 pinch={d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),base:[...s2m(u,v),view.k]}
}
function mapGestures(){
 const exit='.mapTop, .controls, .mapInfo, .layerLegend, .mapCredit, .load'
 wrap.addEventListener('wheel',e=>{
   if(e.target.closest(exit))return
   e.preventDefault()
   const r=wrap.getBoundingClientRect(),v=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?H:1)
   zoom(e.clientX-r.left,e.clientY-r.top,Math.exp(-.0021*clamp(v,-210,210)))
 },{passive:false})
 wrap.addEventListener('pointerdown',e=>{
   if(e.button!==0||points.size>=2||e.target.closest(exit))return
   cancelAnimationFrame(anim)
   points.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(points.size===1){
     anchorX=e.clientX;anchorY=e.clientY;dragging=false;blockedClick=false
     if(!e.target.closest('.pin'))captures(e.pointerId)
   }else{
     for(const key of points.keys())captures(key)
     changePinch();dragging=blockedClick=true
   }
 })
 wrap.addEventListener('pointermove',e=>{
   const prev=points.get(e.pointerId);if(!prev)return
   points.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(points.size===2){
     if(!pinch)changePinch()
     const [a,b]=[...points.values()],r=wrap.getBoundingClientRect(),u=(a.x+b.x)/2-r.left,v=(a.y+b.y)/2-r.top
     const k=clamp(pinch.base[2]*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,...es())
     commit(toView(pinch.base[0]-(u-W/2)/k,pinch.base[1]-(v-H/2)/k,k))
   }else{
     if(!dragging&&Math.hypot(anchorX-e.clientX,anchorY-e.clientY)<4)return
     if(!dragging)captures(e.pointerId)
     commit(toView(view.x-(e.clientX-prev.x)/view.k,view.z-(e.clientY-prev.y)/view.k,view.k))
   }
   dragging=blockedClick=true;wrap.dataset.drag='true'
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture'])wrap.addEventListener(name,e=>{
   if(!points.delete(e.pointerId))return
   pinch=null;if(!points.size){dragging=false;wrap.dataset.drag='false'}
 })
 wrap.addEventListener('pointerleave',e=>{if(points.size===1&&!wrap.hasPointerCapture(e.pointerId)&&!dragging)points.delete(e.pointerId)})
 wrap.addEventListener('click',e=>{
    if(blockedClick&&e.detail>0&&e.target.closest('.pin')){e.preventDefault();e.stopImmediatePropagation();blockedClick=false}
 },true)
 wrap.addEventListener('keydown',e=>{
   if(e.target!==wrap||e.altKey||e.ctrlKey||e.metaKey)return
   const p={ArrowLeft:[-56,0],ArrowRight:[56,0],ArrowUp:[0,-56],ArrowDown:[0,56]}
   if(p[e.key]){
     cancelAnimationFrame(anim);const [x,z]=p[e.key]
     commit(toView(view.x+x/view.k,view.z+z/view.k,view.k))
   }else if(e.key==='+'||e.key==='=')zoom(W/2,H/2,1.38)
   else if(e.key==='-')zoom(W/2,H/2,1/1.38)
   else if(e.key==='0'||e.key==='Home')home()
   else return
   e.preventDefault();e.stopPropagation()
 })
}
function showLegend(on){$('mapLayers').setAttribute('aria-expanded',String(on));$('layerLegend').hidden=!on;commit(view)}
function topActions(){
 for(const a of $('gatePicks').querySelectorAll('a'))a.onclick=e=>{
   if(framed&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){e.preventDefault();emit('pick',{kind:'start',value:a.dataset.start})}
 }
 if(!framed&&self!==parent)for(const a of document.querySelectorAll('#headBack,#mapBack,#backWorld,#openPlace,#gatePicks a'))a.target='_top'
 for(const id of ['headBack','mapBack','backWorld'])$(id).onclick=e=>{
   if((!framed&&self!==parent)||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
   e.preventDefault();backLink()
 }
 $('openPlace').onclick=e=>{
   if(!framed||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
   e.preventDefault();emit('pick',{kind:e.currentTarget.dataset.kind,value:e.currentTarget.dataset.value})
 }
 document.querySelectorAll('[data-sources]').forEach(a=>a.onclick=e=>{
    e.preventDefault();if(!more.open)more.showModal()
 })
 $('closeSources').onclick=()=>more.close()
 more.addEventListener('click',e=>{
   if(e.target!==more)return
   const r=more.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)more.close()
 })
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.defaultPrevented||more.open||e.target.closest('input[type=search]'))return
   if(!$('layerLegend').hidden){e.preventDefault();showLegend(false);$('mapLayers').focus()}
   else if(framed){e.preventDefault();emit('close')}
 })
}
function bind(){
 topActions();mapGestures()
 $('clearMap').onclick=()=>choose(null,false,true)
 $('mapLayers').onclick=()=>showLegend($('layerLegend').hidden)
 $('zoomIn').onclick=()=>zoom(W/2,H/2,1.44)
 $('zoomOut').onclick=()=>zoom(W/2,H/2,1/1.44)
 $('showAll').onclick=()=>{choose(null,false,true);home()}
 for(const b of document.querySelectorAll('[data-focus-place]'))b.onclick=()=>{const pt=by.get(b.dataset.focusPlace);if(pt)fromList(pt)}
 $('jumpHere').onclick=()=>{
   if(!here)return
   const k=Math.max(view.k,k0*3.45,.10);camera(toView(here.x,here.z,k))
 }
 $('searchForm').onsubmit=e=>{e.preventDefault();const p=list()[0];if(p)fromList(p)}
 $('query').oninput=e=>{query=e.target.value;updateList();commit(view)}
 $('query').addEventListener('keydown',e=>{
   if(e.key==='Escape'&&e.target.value){query=e.target.value='';updateList();commit(view);e.preventDefault();e.stopPropagation()}
 })
 for(const id of ['trails','lifts'])$(id).onchange=showLayers
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>windowBox()).observe(wrap)
 else window.addEventListener('resize',windowBox)
 windowBox();ready=true
 window.addEventListener('hashchange',()=>{
   if(location.hash==='#sources'){if(!more.open)more.showModal();return}
   applyEntry()
 })
 window.addEventListener('message',e=>{
   if(!framed||e.origin!==location.origin||e.source!==parent)return
   const a=e.data
   if(!a||typeof a!=='object'||a.type!=='huangshan-atlas:here'||!num(a.x)||!num(a.z))return
   const [x,z,xx,zz]=imageBounds
   if(a.x<x||a.x>xx||a.z<z||a.z>zz)return
   const v=typeof a.name==='string'?a.name:''
   const k=v.length<55?([...gates.values()].find(n=>n.endsWith(v)&&v.length===3)||gates.get(v)):null
   const name=by.has(v)?v:k||''
   if(lastHere&&Math.hypot(a.x-lastHere.x,a.z-lastHere.z)<1.25&&name===lastHere.name)return
   lastHere=here={x:a.x,z:a.z,name}
   $('jumpHere').hidden=false;commit(view)
 })
}
fetch('./public-geo.json',{credentials:'same-origin'}).then(r=>{
 if(!r.ok)throw Error('公开数据 '+r.status);return r.json()
}).then(d=>{
 data=d;imageBounds=d.bounds;namedLines=d.lines
 dataset=d.points.map(p=>({...p,xz0:p.xz})).concat(d.lines.map((l,i)=>({...l,xz0:at(l.xz,[.49,.53,.5,.48,.5,.56][i]),rank:l.kind==='lift'?0:1,line:true})))
 by=new Map(dataset.map(p=>[p.name,p]))
 const [x,z,xx,zz]=imageBounds
 Object.entries({x,y:z,width:xx-x,height:zz-z}).forEach(([a,v])=>relief.setAttribute(a,v))
 const locationCloud=dataset.map(p=>p.xz0).concat(namedLines.flatMap(l=>l.xz),d.trails.flatMap(t=>t.xz))
 const X=locationCloud.map(p=>p[0]),Z=locationCloud.map(p=>p[1]),pad=510
 homeFrame=[Math.max(x,Math.min(...X)-pad),Math.max(z,Math.min(...Z)-pad),Math.min(xx,Math.max(...X)+pad),Math.min(zz,Math.max(...Z)+pad)]
 rings(d.trails,trails,false);rings(d.lines,sky,true)
 const frag=document.createDocumentFragment()
 for(const p of dataset){p.button=pin(p);p.tag=p.button.lastChild;frag.append(p.button)}
 markHost.append(frag)
 $('loadMsg').hidden=true;$('amount').textContent=dataset.length+' 项'
 updateList();bind()
 applyEntry()
 if(location.hash==='#sources'&&!more.open)more.showModal()
 emit('ready')
 fetch('./public-elevation.json',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(h=>{
   if(!h||!h.metres||typeof h.metres!=='object')return
   heights=Object.fromEntries(Object.entries(h.metres).filter(([name,m])=>by.has(name)&&Number.isInteger(m)&&m>=0&&m<4000))
   updateList();showDetail(selected);commit(view)
 }).catch(()=>{})
}).catch(e=>{
 const status=$('loadMsg');status.textContent='暂时未能加载地图。你仍可选模拟入口，或'
 status.append(el('a','查看景区官方导览 ↗',{href:'https://hsgwh.huangshan.gov.cn/bzzx/jqdt/9333422.html',target:'_blank',rel:'noopener noreferrer'}))
 $('results').textContent='地图未加载'
 topActions();console.error('Atlas unavailable',e)
})
