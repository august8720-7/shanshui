/* Display-only extension. The routing table HS_FIELD.p, HS_FIELD.net and the two
 * guide images are read-only inputs. Pixel references never enter world space. */
(function(root){
'use strict'
const F=root.HS_FIELD,{rows,alerts}=root.HS_GAZETTE
const by=new Map(rows.map(o=>[o.name,o]))
const names=rows.map(o=>o.name)
const positions={figure2:Object.create(null),paper:Object.create(null)}
const extras=Object.create(null),aliases=new Map(),lookup=new Map()
const clean=s=>String(s||'').normalize('NFKC').toLowerCase().replaceAll('雲','云').replace(/[\s@·＠｜•—()]/g,'')
const native=name=>Object.hasOwn(F.p,name)||root.HS_PLAN.names.includes(name)
for(const o of rows){
 if(o.paper)positions.paper[o.name]=o.paper
 if(o.figure)positions.figure2[o.name]=o.figure
 if(!native(o.name)&&o.geom==='point'){
   extras[o.name]={c:[o.x,o.z],type:o.kind==='vignette'?'sight':o.kind,d:o.hint,r:o.area,closed:o.closed?alerts[o.risk][1]:''}
 }
 const terms=new Set([o.name,o.figTitle,...o.alias.split(' ')].filter(Boolean).map(clean))
 lookup.set(o.name,[...terms])
 for(const t of terms)if(!aliases.has(t))aliases.set(t,o.name)
}
for(const o of rows)aliases.set(clean(o.name),o.name)
const viewPlaces={...F.p,...extras}
const axis=F.net.find(e=>e.w===1454160712)
const isAxis=n=>!!axis&&['axis','along'].includes(by.get(n)?.geom)
const source=(name,mode)=>positions[mode]?.[name]
const best=(name,mode='relief')=>source(name,mode)?mode:by.get(name)?.geom==='guide'?(source(name,'figure2')?'figure2':'paper'):'relief'
const badge=(name,mode)=>{
 const o=by.get(name)
 if(!o)return ''
 if(mode==='figure2')return '图 2 · '+(o.figTitle||o.name)+'｜非导航'
 if(mode==='paper')return '官图 · '+(o.paperTitle||o.name)+(o.adjacent?'附近':'')
 return ''
}
function meta(name){
 const o=by.get(name);if(!o)return
 const kind={peak:'山峰',hotel:'住宿',station:'站点',service:'服务',sight:'景点',vignette:'小景',gate:'入口',lift:'索道'}[o.kind]
 const text=o.geom==='guide'?'仅图示':o.geom==='along'?'沿线范围':o.geom==='axis'?'步道线位':kind
 const note=[o.hint,o.how].filter(Boolean)
 if(o.adjacent)note.push('官图所指为「'+o.paperTitle+'」附近，并非同一地物的精确定位')
 const risk=alerts[o.risk]||alerts['']
 return {title:name,type:o.area+' · '+text,desc:note.map(s=>s.replace(/[。；]$/,'')).join('。')+'。',
   status:(o.closed?risk[0]+' · ':'')+risk[1],section:o.area==='东海'?'east':'sources'}
}
function decorate(name,choose){
 const get=id=>document.getElementById(id),host=get('pointBooks')
 host.replaceChildren();host.hidden=true
 const o=by.get(name);if(!o)return
 const home=get('pointHere'),three=get('point3')
 if(o.geom==='guide'){home.hidden=true;three.textContent='查看对照卡'}
 else if(isAxis(name)){home.textContent='看步道范围';three.textContent='三维看沿线 ↗'}
 if(!native(name))get('pointGo').hidden=true
 const add=(label,mode)=>{
   const b=document.createElement('button')
   b.type='button';b.textContent=label;b.dataset.source=mode
   b.onclick=()=>{get('point').close();choose(mode,name)}
   host.append(b)
 }
 if(o.paper)add(o.adjacent?'官图对照附近':'在官图上看','paper')
 if(o.figure)add('在图 2 上看','figure2')
 host.hidden=!host.childElementCount
}
// Also expose small landmarks at zooms where their text cannot fit. One
// dot per screen cell; "查找地点" still includes the suppressed items.
const allPoints=rows.filter(o=>o.geom==='point')
function marks(c,point,w,h,overlay,k){
 const used=[],pitch=k<.055?6.4:k<.14?7:8.5
 for(const o of allPoints){
   if(o.closed&&!overlay.closure||!overlay.more&&o.kind==='hotel'&&o.name!=='排云型旅')continue
   if(!overlay.more&&o.kind==='service'&&k<.18)continue
   const xy=point([o.x,o.z]),[x,y]=xy
   if(x<5||y<5||x>w-5||y>h-5||used.some(([p])=>(p[0]-x)**2+(p[1]-y)**2<pitch*pitch))continue
   c.beginPath();c.arc(x,y,k<.035?1.6:k<.08?2:2.45,0,Math.PI*2)
   c.strokeStyle='#fffdf1f5';c.lineWidth=2.35;c.stroke()
   c.fillStyle=o.closed?'#a13e27':o.kind==='service'?'#796249':'#286a55';c.fill()
   used.push([xy,o.name])
 }
 return used
}
function symbols(mode,point,x,y,zoom,pin){
 const sheet=positions[mode]
 if(!sheet)return ''
 let r=zoom<.6?7:zoom<1?10:14,n=''
 if(pin&&sheet[pin]&&Math.hypot(...point(sheet[pin]).map((v,i)=>v-(i?y:x)))<12)return pin
 for(const key of Object.keys(sheet)){
   const [a,b]=point(sheet[key]),d=Math.hypot(x-a,y-b)
   if(d<r){r=d;n=key}
 }
 return n
}
function highlight(ctx,point,name,mode){
 const o=by.get(name);if(!o)return
 if(mode==='relief'&&isAxis(name)){
   ctx.save();ctx.beginPath()
   axis.p.forEach((p,i)=>{const [x,y]=point(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)})
   ctx.lineWidth=11;ctx.lineJoin='round';ctx.lineCap='round'
   ctx.strokeStyle='rgba(252,186,73,.45)';ctx.stroke()
   ctx.setLineDash([4,6]);ctx.strokeStyle='#7b4a19';ctx.lineWidth=2;ctx.stroke();ctx.restore()
   return
 }
 const anchor=mode==='relief'?viewPlaces[name]?.c:source(name,mode)
 if(!anchor)return
 const [x,y]=point(anchor)
 ctx.save();ctx.beginPath();ctx.arc(x,y,mode==='relief'?11:22,0,Math.PI*2)
 ctx.fillStyle='rgba(249,184,67,.15)';ctx.fill()
 ctx.lineWidth=5.5;ctx.strokeStyle='#fffdf6';ctx.stroke()
 ctx.lineWidth=2.8;ctx.strokeStyle=mode==='figure2'?'#164f47':o.closed?'#963a21':'#176b58'
 if(mode==='paper'&&o.adjacent)ctx.setLineDash([5,4])
 ctx.stroke();ctx.restore()
}
root.HS_PAPER_BOOK={names,by,positions,extras,viewPlaces,axis,isAxis,source,best,badge,meta,marks,clean,
 resolve:n=>aliases.get(clean(n)),terms:n=>lookup.get(n)||[],symbols,highlight,decorate,native}
})(window)
