import {ordinary} from './boundaries.js'
import {meters} from './transit-policy.js'
import {hotelSpecs} from './hotel-schema.js'
// Every wing resolves to its existing parent POI. The Guangming lodge is
// not an independent routing point; it opens the summit context.
const hotelNames=new Map(hotelSpecs.map(([id,title])=>[id,title.split(' · ')[0].replace('白云宾馆一号楼','白云宾馆').replace('光明顶山庄','光明顶')]))
// Resolve a real trail on each side of the clicked point. Do NOT snap to the
// nearest place by straight-line distance or infer a missing connector.
export function roadContext({network,route,by},road,along){
 const {blocked,policy}=route,navigable=e=>!network.excluded(e,blocked)
 if(!navigable(road.e))return {restricted:true}
 function side(origin){
   const queue=new Map([[origin,0]]),seen=new Set(),options=[]
   while(queue.size&&options.length<7){
     let cur=null,best=Infinity
     for(let [k,d] of queue)if(d<best){cur=k;best=d}
     queue.delete(cur);seen.add(cur)
     if(ordinary(by.get(cur))&&!policy.why(cur))options.push({name:cur,d:best})
     for(let link of network.adj.get(cur)||[]){
       if(link.road===road||seen.has(link.b)||!navigable(link.road.e))continue
       const d=best+link.road.length
       if(d<(queue.get(link.b)??Infinity))queue.set(link.b,d)
     }
   }
   return options
 }
 const left=side(road.e.a),right=side(road.e.b)
 const pairs=[]
 for(let a of left)for(let b of right){
   if(a.name!==b.name)pairs.push({cost:a.d+b.d,names:[a.name,b.name]})
 }
 for(let {names} of pairs.sort((a,b)=>a.cost-b.cost)){
   const r=policy.plan(names)
   const index=r?._roads.indexOf(road)??-1
   if(index<0)continue
   const leg=r.legs[index]
   const d=leg.d+(leg.a===road.e.a?along:road.length-along)
   const opposite=policy.plan([names[1],names[0]])
   const matches=opposite?._roads.includes(road)&&opposite.at(opposite.length-d).distanceTo(r.at(d))<.21
   return {names,r,d,opposite:matches?opposite:null}
 }
 return {restricted:false}
}
const roadTerms={steps:'石阶',cliff:'栈道',walk:'步道',bridge:'桥面'}
const minmax=(x,a,b)=>Math.min(b,Math.max(a,x))
export function pickScene(opts){
 const {T,canvas,camera,ctl,sites,cable,network,route,by,height,choose,inspect,canPick,showRoad}=opts
 const ray=new T.Raycaster(),uv=new T.Vector2(),v=new T.Vector3(),point=new T.Vector3()
 const painted=new Map()
 let start=null
 function visibleTo(p){
   const eye=camera.position,d=eye.distanceTo(p)
   const steps=Math.min(1600,Math.ceil(d/1.84))
   for(let k=1;k<steps;k++){
      const t=k/steps
      const x=eye.x+(p.x-eye.x)*t,z=eye.z+(p.z-eye.z)*t
      if(height(x,z)>eye.y+(p.y-eye.y)*t+.53)return false
   }
   return true
 }
 // Identifiers are attached to the model, not guessed from screen space.
 function identify(o){
   const m=o.userData
   if(m.role==='contact'||m.cosmetic&&m.role!=='trim'&&!m.landmark)return
   let name=m.station||m.landmark||hotelNames.get(m.occluderId)
   if(!name&&m.occluderId&&String(m.occluderId).startsWith('station:'))name=m.occluderId.slice(8)
   if(!name&&Number.isInteger(m.line))name=cable.lines[m.line]?.name
   if(!name)return
   if(!by.has(name)&&!cable.lines.some(l=>l.name===name)&&!inspect(name)){
      const trimmed=name.split(/\s·\s|《|（/)[0]
      if(!by.has(trimmed)&&!inspect(trimmed))return
      return trimmed
   }
   return name
 }
 function meshHit(){
   if(ctl.getDistance()>3800)return null
   let nearest=null
   ray.setFromCamera(uv,camera);ray.far=4000
   const test=o=>{
     if(!o.isMesh||!o.visible)return
     const name=identify(o)
     if(!name)return
     if(o.isInstancedMesh)o.computeBoundingSphere()
     const hit=ray.intersectObject(o,false)[0]
     if(hit&&(!nearest||nearest.distance>hit.distance)&&visibleTo(hit.point))nearest={name,hit:hit.point,distance:hit.distance}
   }
   sites.group.traverseVisible(test)
   cable.group.traverseVisible(test)
   return nearest
 }
 function nodes(road,coarse){
   if(!coarse)return road.pts
   if(!painted.has(road)){
      const out=[],src=road.pts
      for(let i=0;i<src.length;i++){
         const q=src[i]
         if(!i||i===src.length-1||q.d-out.at(-1).d>7.2)out.push(q)
      }
      painted.set(road,out)
   }
   return painted.get(road)
 }
 function lineHit(x,y,W,H,kind,radius){
   const dist=ctl.getDistance()
   if(kind==='rail'&&!cable.group.visible||kind==='walk'&&!network.group.visible)return null
   if(kind==='rail'&&dist<345||kind==='walk'&&dist>14600)return null
   const items=kind==='rail'?cable.lines:network.roads
   let best=null
   for(let item of items){
      const path=kind==='rail'?item.samples:nodes(item,dist>510)
      let a=null,ax=0,ay=0
      for(let b of path){
         v.set(b.x,b.y,b.z).project(camera)
         if(v.z<=-1||v.z>=1||Math.abs(v.x)>2.2||Math.abs(v.y)>2.2){a=null;continue}
         const bx=(v.x+1)*W*.5,by=(1-v.y)*H*.5
         if(a&&Math.max(ax,bx)+radius>=x&&Math.max(ay,by)+radius>=y&&Math.min(ax,bx)-radius<=x&&Math.min(ay,by)-radius<=y){
             const dx=bx-ax,dy=by-ay,projection=minmax(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1)
             const gap=(x-(ax+dx*projection))**2+(y-(ay+dy*projection))**2
             if(gap<radius*radius&&(!best||gap<best.gap)){
                point.set(a.x+(b.x-a.x)*projection,a.y+(b.y-a.y)*projection,a.z+(b.z-a.z)*projection)
                if(kind==='rail'||visibleTo(point)){
                   best={kind,item,gap,point:point.clone(),d:kind==='rail'?null:a.d+(b.d-a.d)*projection}
                }
             }
         }
         a=b;ax=bx;ay=by
      }
   }
   return best
 }
 function pick(clientX,clientY,coarse=false){
    const r=canvas.getBoundingClientRect(),W=r.width,H=r.height
    const x=clientX-r.left,y=clientY-r.top
    uv.set(x/W*2-1,1-y/H*2)
    if(opts.onMapDot?.(clientX,clientY,coarse))return true
    const mesh=meshHit()
    if(mesh){choose(mesh.name);return true}
    const rail=lineHit(x,y,W,H,'rail',coarse?13:8)
    if(rail){choose(rail.item.name);return true}
    let walk=lineHit(x,y,W,H,'walk',coarse?11:7)
    if(walk){showRoad(walk,roadContext(opts,walk.item,walk.d));return true}
    return false
 }
 let fingers=new Set()
 canvas.addEventListener('pointerdown',e=>{
   fingers.add(e.pointerId)
   start=fingers.size===1&&e.button===0&&canPick()?{x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now()}:null
 })
 canvas.addEventListener('pointermove',e=>{
   if(!start||start.id!==e.pointerId)return
   if(Math.hypot(start.x-e.clientX,start.y-e.clientY)>5.8)start=null
 })
 canvas.addEventListener('pointerup',e=>{
    fingers.delete(e.pointerId)
    const last=start;start=null
    if(!last||last.id!==e.pointerId||performance.now()-last.t>910||!canPick())return
    if(Math.hypot(last.x-e.clientX,last.y-e.clientY)>5.8)return
    pick(e.clientX,e.clientY,e.pointerType!=='mouse')
 })
 for(let code of ['lostpointercapture','pointercancel'])canvas.addEventListener(code,e=>{
    fingers.delete(e.pointerId);if(start?.id===e.pointerId)start=null
 })
 addEventListener('blur',()=>{fingers.clear();start=null})
 return pick
}
export function roadInfo(hit,context){
 const {item}=hit,kind=roadTerms[item.e.type]||'步道'
 const title='<h2>'+kind+' · '+meters(item.length)+'</h2>'
 if(context.restricted)return title+'<p class="note">'+(typeof item.e.closed==='string'?item.e.closed:item.e.closed?'冬季管制或通行待核。':'你已在路线预演中模拟关闭此段。')+' 此处不提供起步或穿越。</p><p>图上红色虚线标记的是管制或被排除的绘制段，不一定与现场拦截点重合。</p><a href="./winter-check.html">查看冬季核验 ↗</a>'
 if(!context.r)return title+'<p class="note">这段有绘制记录，但无法确认两侧的连通关系，不从中间安排起步。</p><p>所有道路均为行前认路示意，不是定位或现场导航。</p>'
 const {names,r,d,opposite}=context
 const b=(n,idx,distance)=>'<button data-way="'+idx+'"><b><i class="wayArrow" aria-hidden="true">↑</i>往'+n+'</b><small>余 '+meters(distance)+'　›</small></button>'
 const relevant=r._roads.some(x=>x.e.way===713332494)?'<p class="note">西海饭店以北，路径与旧楼轮廓重叠。预览会打开剖面，不代表实地有通道。</p>':''
 return title+'<p>圆点是你选的起步处。箭头随视角旋转，表示此处沿路走的方向。仅供预演。</p><div class="walkHere">'+
    (opposite?b(names[0],0,d):'')+b(names[1],1,r.length-d)+'</div>'+relevant+
    '<p class="subtle">上方长度指点选的整段；下方是两地间完整走法。</p>'+
    '<div class="row"><button id="showPass">'+names[0]+' → '+names[1]+'　›</button></div>'+
    '<p>此段最大局部坡度估算 '+item.grade+'%，高程格网约 30 米，不能还原每一级台阶。大雪、结冰或临时封路时按景区指引调整。</p>'
}

