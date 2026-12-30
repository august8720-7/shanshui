// Purposefully drawn as a north-up inset, not over the oblique miniature.
// Do not connect a marker to a footway when a link is not in the data.
import {buildings} from './models-geometry.js'
import {hotelBounds} from './hotel-bounds.js'
import {stationBasis} from './lift-framing.js'
import {stationShapes} from './station-shapes.js'
import {bearingText} from './transit-policy.js'
const green='#1c5b49',paper='#fffdf5',red='#9f412e',teal='#185749',gold='#94551e'
const xs=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const tooltips={
 白亭站:'本地没有核实的站房外轮廓，故只画站点和索道方向。',
 九天峰站:'九天峰能否供游客上下还未核实。预演坐完全程，这里不作为步行起点。',
 云谷寺站:'两份 OSM 轮廓相叠，不能据此认定具体入口。',
 西海饭店:'一段步道与北楼投影重叠。实走预览会剖开模型，不代表有穿楼通道。',
 排云型旅:'先辨认丹霞峰下的酒店片区。别把图中圆点当正门，现场以酒店指引为准。'
}
export function neighbourhood({place,geo,line,network,edges,route},width=144){
 const origin=geo(place.lon,place.lat),access=place.access?geo(...place.access):null
 const rings=[],paths=[],cables=[]
 const shape=stationShapes[place.name]
 const inside=p=>Math.abs(p.x-origin.x)<.69*width&&Math.abs(p.z-origin.z)<.45*width
 const nearby=(points)=>points.some(inside)
 for(let [id,outline] of Object.entries(buildings)){
   const points=outline.map(([x,z])=>({x,z}))
   if(nearby(points))rings.push({id,points,active:hotelBounds[id]?.name===place.name})
 }
 if(line&&shape){
   const basis=stationBasis(line,place.name)
   for(let q of shape.forms)rings.push({id:q.id,points:q.outline.map(([x,z])=>basis.point(x,0,z)),active:true})
   // Drawing the measured plan trace is independent of movement or closure.
   cables.push({points:line.samples,off:!!(line.closed||line.sim)})
 }
 for(let e of edges){
   const points=e.points.map(g=>geo(...g))
   let usable=nearby(points)
   if(!usable){
     for(let j=1;j<points.length;j++){
       const a=points[j-1],b=points[j],dx=b.x-a.x,dz=b.z-a.z
       const v=Math.max(0,Math.min(1,((origin.x-a.x)*dx+(origin.z-a.z)*dz)/(dx*dx+dz*dz||1)))
       if(inside({x:a.x+dx*v,z:a.z+dz*v})){usable=true;break}
     }
   }
   if(usable)paths.push({id:e.way,points,off:!!network.excluded(e,route.blocked)})
 }
 return {origin,access,width,paths,rings,cables,gap:access?xs(origin,access):null}
}
function trace(c,points,to){c.beginPath();for(let p of points)c.lineTo(...to(p))}
function backdrop(c,terrain,sample,W,H){
 // Continuous local slope tint with light 10 m contours. Values come from
 // the same GLO-30 triangular surface as the 3D walkthrough.
 const px=3,rows=Math.ceil(H/px),cols=Math.ceil(W/px)
 const elev=Array.from({length:rows+1},(_,j)=>Float32Array.from({length:cols+1},(_,i)=>{
    const q=sample(px*i,px*j)
    return terrain(q.x,q.z)
 }))
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=elev[j],b=elev[j+1],h=a[i],dh=(a[i+1]-h)*.49+(b[i]-h)*.51
   const tint=Math.max(-11,Math.min(8,-dh*4.7))
   c.fillStyle='rgb('+(237+tint)+','+(238+tint)+','+(221+tint)+')'
   c.fillRect(i*px,j*px,px+.6,px+.6)
 }
 c.strokeStyle='#82957969';c.lineWidth=.58
 c.beginPath()
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=elev[j],b=elev[j+1]
   const u=[[i,j,a[i]],[i+1,j,a[i+1]],[i+1,j+1,b[i+1]],[i,j+1,b[i]]]
   const h=u.map(p=>p[2]),base=Math.ceil(Math.min(...h)/10)*10
   for(let level=base;level<=Math.max(...h);level+=10){
      let point=null
      for(let k=0;k<4;k++){
         let a=u[k],b=u[(k+1)%4]
         if((a[2]>=level)===(b[2]>=level))continue
         const t=(level-a[2])/(b[2]-a[2])
         const xy=[(a[0]+(b[0]-a[0])*t)*px,(a[1]+(b[1]-a[1])*t)*px]
         if(point){c.moveTo(...point);c.lineTo(...xy);point=null}else point=xy
      }
   }
 }
 c.stroke()
}
function diagram(canvas,record,height,blocked){
 const {origin,access,paths,cables,rings,width}=record
 const c=canvas.getContext('2d'),W=352,H=190,s=W/width
 canvas.width=W*3;canvas.height=H*3;c.scale(3,3)
 const screen=p=>[W/2+(p.x-origin.x)*s,H/2+(p.z-origin.z)*s]
 const sample=(x,y)=>({x:(x-W/2)/s+origin.x,z:(y-H/2)/s+origin.z})
 backdrop(c,height,sample,W,H)
 c.lineJoin='round';c.lineCap='round'
 for(let {points,active} of rings){
   trace(c,points,screen);c.closePath();c.fillStyle=active?'#ddc08bd9':'#c8c2b2ad';c.fill()
   c.lineWidth=active?1.36:1;c.strokeStyle=active?'#946937':'#9e9f8d';c.stroke()
 }
 for(let {points,off} of paths){
   trace(c,points,screen);c.strokeStyle=paper;c.lineWidth=5.45;c.stroke()
   c.strokeStyle=off?red:green;c.lineWidth=2.46;c.setLineDash(off?[4,3]:[]);c.stroke();c.setLineDash([])
 }
 for(let {points,off} of cables){
   trace(c,points,screen);c.strokeStyle=paper;c.lineWidth=4.49;c.stroke()
   c.strokeStyle=off?red:'#263e47';c.lineWidth=1.69;c.setLineDash(off?[5,4]:[]);c.stroke();c.setLineDash([])
   c.setLineDash([.1,14]);c.lineWidth=3.38;c.stroke();c.setLineDash([])
 }
 const [x,z]=screen(origin)
 c.beginPath();c.arc(x,z,6.34,0,Math.PI*2);c.fillStyle=paper;c.fill();c.lineWidth=1.45;c.strokeStyle='#90501d';c.stroke()
 c.beginPath();c.arc(x,z,3.47,0,Math.PI*2);c.fillStyle=gold;c.fill()
 if(access){
   const [u,v]=screen(access),r=5.73
   c.beginPath();c.moveTo(u,v-r);c.lineTo(u+r,v);c.lineTo(u,v+r);c.lineTo(u-r,v);c.closePath()
   c.fillStyle=blocked?red:teal;c.fill();c.strokeStyle='#fffef3';c.lineWidth=1.63;c.stroke()
 }
 c.fillStyle='#fffdf3e2';c.beginPath();c.roundRect(W-38,9,28,49,11);c.fill()
 c.fillStyle=green;c.font='600 14px system-ui';c.textAlign='center';c.fillText('北',W-24,27)
 c.beginPath();c.moveTo(W-24,31);c.lineTo(W-16,51);c.lineTo(W-24,47);c.lineTo(W-32,51);c.closePath();c.fill()
 const ds=width>174?50:20
 c.fillStyle='#fffdf3e8';c.beginPath();c.roundRect(7,H-29,s*ds+72,23,6);c.fill()
 c.lineWidth=1.62;c.strokeStyle=green;c.beginPath()
 c.moveTo(15,H-20);c.lineTo(15,H-16);c.lineTo(15+s*ds,H-16);c.lineTo(15+s*ds,H-20);c.stroke()
 c.textAlign='left';c.font='500 13px system-ui';c.fillStyle=green;c.fillText(ds+' 米',22+s*ds,H-12)
}
export function injectPlan(options,anchor,station){
 const {place,route,height}=options
 const held=route.policy.why(place.name)
 const button=document.createElement('button')
 button.id=station?'stationPlan':'hotelPlan'
 button.className='planPeek';button.type='button'
 button.setAttribute('aria-expanded','false')
 button.setAttribute('aria-controls','miniNorth')
 const label=station?'看接驳图':'酒店与步道'
 button.textContent=label
 if(station)anchor.append(button);else anchor.after(button)
 const holder=document.createElement('div')
 holder.id='miniNorth';holder.hidden=true
 holder.innerHTML='<canvas role="img" aria-label="'+place.name+'附近北向实绘步道及建筑轮廓，入口以现场为准"></canvas><div class="mapKeys"></div><p></p><div class="planEnd"><button class="planZoom">看更远</button><button class="planFinish">收起</button></div>'
 if(station)anchor.after(holder);else button.after(holder)
 const canvas=holder.querySelector('canvas')
 const planKeys=holder.querySelector('.mapKeys'),sub=holder.querySelector('p')
 const zoom=holder.querySelector('.planZoom'),end=holder.querySelector('.planFinish')
 let large=false
 function render(){
    let w=large?358:place.name==='北海宾馆'?202:place.gap&&place.gap<=4?84:144
    const record=neighbourhood(options,w)
    const {origin,access,gap,paths,cables}=record
    diagram(canvas,record,height,!!held)
    const off=paths.some(x=>x.off)||cables.some(x=>x.off)
    planKeys.innerHTML='<b>◉ 标记</b>'+(access?'<strong>◆ 步道点</strong>':'')+
      (paths.some(x=>!x.off)?'<span>━ 已绘步道</span>':'')+(off?'<em>┄ 受限</em>':'')
    let dir=access?bearingText(access.x-origin.x,access.z-origin.z):null
    sub.textContent=(access?'已绘步道点在标记'+dir.word+'侧，直线约 '+Math.round(gap)+' 米。':'无已核实的步行接入点。')+
       (tooltips[place.name]||'棕色为附近建筑轮廓。现场出入口与连接位置待核。')
    if(access&&held)sub.textContent+='此处不安排换乘或起步。'
    zoom.textContent=large?'看近处':'看更远'
    holder.dataset.metres=w
 }
 function show(makeVisible){
    button.textContent=makeVisible?'收起小图':label;holder.hidden=!makeVisible
    button.setAttribute('aria-expanded',String(makeVisible))
    if(!makeVisible)return
    render()
    const parent=holder.closest('aside'),bb=parent.getBoundingClientRect(),top=button.getBoundingClientRect().top-5
    const end=holder.getBoundingClientRect().bottom-bb.bottom+9
    if(end>0)parent.scrollTop+=Math.max(0,Math.min(end,top-bb.top-40))
 }
 button.onclick=()=>show(holder.hidden)
 zoom.onclick=()=>{large=!large;render()}
 end.onclick=()=>{show(false);button.focus({preventScroll:true})}
}

