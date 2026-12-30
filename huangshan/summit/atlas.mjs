import {clamp,turn,title} from './routes.mjs'
import {projection,bounds,prepare,paintAtlas,keyMap,extent,satExtent,sheets} from './paper.mjs'

// Clip the viewport to the supplied relief. Panning never exposes a
// rectangular void, and never silently recentres on a different location.
function limits(w,h,aerial){
 const [x,z,X,Z]=aerial?satExtent:extent
 return {x,z,X,Z,min:Math.max(w/(X-x),h/(Z-z)),max:4.52}
}
function canvas(el,w,h){
 const scale=clamp(window.devicePixelRatio,1.5,2)
 if(el.width!==Math.round(w*scale)||el.height!==Math.round(h*scale)){
   el.width=Math.round(w*scale);el.height=Math.round(h*scale)
 }
 const ctx=el.getContext('2d',{alpha:false})
 ctx.setTransform(scale,0,0,scale,0,0)
 return ctx
}
export function atlasUI(trip){
 const {marks,roads}=prepare(trip)
 const data={trip,marks,roads,small:true}
 let pending=true,previous=0,eye=0,origin=null
 const inset=document.querySelector('#inset')
 const load=sheets(()=>{pending=true;redraw()})
 let redraw=()=>{}
 const sizes={trail:277,approach:212,platform:169,bus:906,lift:1590}
 function mini(now,angle){
   eye=angle
   if(!pending&&now-previous<66)return
   const w=inset.clientWidth,h=inset.clientHeight
   if(!w||!h)return
   const p=trip.position(),edge=trip.current.edge
   const span=edge.id==='court'?169:sizes[edge.mode]
   const scale=w/span
   if(!pending&&origin&&origin.w===w&&origin.h===h&&origin.scale===scale&&
      Math.hypot(origin.x-p.x,origin.z-p.z)*scale<.45&&
      Math.abs(turn(origin.eye,eye))+Math.abs(turn(origin.heading,p.heading))<.021)return
   previous=now;pending=false
   const proj=projection(p.x,p.z,scale,w,h)
   origin={...p,w,h,scale,eye}
   paintAtlas(canvas(inset,w,h),proj,{...data,eye})
 }
 function mount(el,select){
   let view,point,preview,shot,line,drag=null,aerial=false
   const by=id=>document.getElementById(id)
   const keyMapButton=by('contextMap'),locator=by('locator'),pin=by('pinPulse'),edgeLink=by('nextEdge')
   const dimensions=()=>[el.clientWidth,el.clientHeight]
   function apply(x,z,scale){
     const [w,h]=dimensions()
     if(!w||!h)return
     const l=limits(w,h,aerial)
     const k=clamp(scale,l.min,Math.max(l.max,l.min))
     const u=w*.5/k,v=h*.5/k
     view=projection(clamp(x,l.x+u,l.X-u),clamp(z,l.z+v,l.Z-v),k,w,h)
     draw()
   }
   function draw(){
     if(!view||!el.clientWidth)return
     const key=view.scale>Math.min(view.w/6300,view.h/4910)&&view.w>552
     const edgeRect=placeNext()
     shot=paintAtlas(canvas(el,view.w,view.h),view,{...data,eye,small:false,aerial,selected:point,preview,key,line,edgeRect})
     by('localMap').setAttribute('aria-pressed',String(key))
     by('outline').setAttribute('aria-pressed',String(!key&&view.scale<=view.w/13200))
     el.dataset.playerVisible=String(shot.here)
     keyMapButton.hidden=!key
     if(key){
       const link=keyMapButton.firstElementChild
       keyMap(canvas(link,link.clientWidth,link.clientHeight),trip,{...view,w:link.clientWidth,h:link.clientHeight,
         world:view.world,fullWidth:view.w,fullHeight:view.h},roads)
     }
     const {player,here}=shot
     pin.hidden=!here;pin.style.left=player.x+'px';pin.style.top=player.y+'px'
     locator.hidden=here
     if(!here)locator.firstElementChild.style.transform='rotate('+Math.atan2(player.x-view.w/2,view.h/2-player.y)+'rad)'
     by('findHere').classList.toggle('outside',!here)
   }
   function placeNext(){
     const meta=trip.describe(),target=point||meta.node
     edgeLink.hidden=true
     if(!target||!point&&trip.arrived||view.w<342)return
     const p=view.screen(target.x,target.z)
     const {w,h}=view
     if(p.x>12&&p.y>12&&p.x<w-12&&p.y<h-12)return
     const dx=p.x-w/2,dy=p.y-h/2
     const t=Math.min((w/2-116)/Math.abs(dx||.001),(h/2-79)/Math.abs(dy||.001))
     const x=clamp(w/2+dx*t,96,w-103)
     let y=clamp(h/2+dy*t,85,h-74)
     if(x>w-214)y=clamp(y,201,h-77)
     if(x>w-165&&y>h-191)y=h-206
     const label=point?point.tag||point.name:meta.via
     edgeLink.hidden=false
     edgeLink.lastElementChild.textContent=title(label)
     edgeLink.firstElementChild.style.transform='rotate('+Math.atan2(dx,-dy)+'rad)'
     edgeLink.style.left=x+'px';edgeLink.style.top=y+'px'
     edgeLink.title='查看 '+title(label)
     edgeLink.onclick=()=>focus(target)
     return {l:x-92,t:y-21,r:x+92,b:y+21}
   }
   function whole(){
     const selectLine=preview||trip.trail()
     const bounds=[trip.position(),...(point?[point]:[]),...selectLine.flatMap(q=>q.path)]
     fit(bounds)
   }
   redraw=draw
   function focus(at=trip.position(),scale=null){
     const [w,h]=dimensions(),k=scale||Math.min(w/924,h/740)
     apply(at.x,at.z,k)
   }
   function fit(items,marginX=98,marginY=85){
     const b=bounds(items),[w,h]=dimensions()
     const dx=Math.min(marginX,w*.179),dy=Math.min(marginY,h*.221)
     apply((b.l+b.r)/2,(b.t+b.b)/2,Math.min((w-2*dx)/Math.max(381,b.r-b.l),(h-2*dy)/Math.max(313,b.b-b.t)))
   }
   function overview(){
     fit([{x:-5145,z:-4850},{x:8630,z:5260},trip.position()],81,93)
   }
   function open(near=false){
     point=null;line=null;preview=null;drag=null
     if(near)focus();else overview()
   }
   function show(q,route){
     const key=q.destination||q.name
     line=q.line
     point=marks.find(v=>v.name===key)||{...q,tag:q.tag||q.name}
     if(!Number.isFinite(point.x))return
     preview=route?.steps.map((s,i)=>({mode:s.edge.mode,illustration:s.edge.illustration,path:[
       s.edge.at(s.start),...s.edge.pts.filter(p=>s.sign*(p.d-s.start)>0&&s.sign*(s.end-p.d)>0).sort((a,b)=>s.sign*(a.d-b.d)),s.edge.at(s.end)]}))
     if(line&&!route)preview=[{mode:line.kind,path:line.xz,limited:true}]
     if(!route&&!line)preview=[]
     whole()
   }
   function zoom(f,x=view.w/2,y=view.h/2){
     const a=view.world(x,y),l=limits(view.w,view.h,aerial),s=clamp(view.scale*f,l.min,l.max)
     apply(a.x-(x-view.w*.5)/s,a.z-(y-view.h*.5)/s,s)
   }
   const xy=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
   const inside=(b,x,y)=>b&&b.l<=x&&x<=b.r&&b.t<=y&&y<=b.b
   function hit(x,y){
     if(inside(shot.playerTag,x,y)||Math.hypot(x-shot.player.x,y-shot.player.y)<20)return 'you'
     return shot.hits.find(v=>inside(v,x,y))
   }
   el.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*.00248,-1,1)),...xy(e))}
   el.onpointerdown=e=>{
     if(e.button!==0)return
     el.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,view,moved:false}
   }
   el.onpointermove=e=>{
     if(!drag){
       el.style.cursor=hit(...xy(e))?'pointer':'grab'
       return
     }
     if(drag.id!==e.pointerId)return
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y
     if(!drag.moved&&Math.hypot(dx,dy)<4)return
     drag.moved=true;el.style.cursor='grabbing'
     apply(drag.view.x-dx/view.scale,drag.view.z-dy/view.scale,view.scale)
   }
   el.onpointerup=e=>{
     if(!drag||drag.id!==e.pointerId)return
     const tap=!drag.moved;drag=null;el.style.cursor='grab'
     if(!tap)return
     const [x,y]=xy(e),q=hit(x,y)
     if(q==='you'){focus();return}
     if(q){select(trip.index.get(q.v.name)||q.v);return}
     const pos=view.world(x,y)
     // Only a visible, walkable line may be used to choose an exact point.
     // Never reinterpret a tap on an adjacent closed line as permission.
     const pt=trip.graph.nearest(pos.x,pos.z,Math.min(29,10/view.scale),true)
     if(pt&&!pt.edge.limited&&['trail','approach'].includes(pt.edge.mode)){
       const p=pt.edge.at(pt.d)
       const tag=pt.edge.label||trip.guide.locate(pt.edge,pt.d,1)
       select({name:'沿途选点',tag,kind:'trail',region:tag,target:{...pt,name:tag},x:p.x,z:p.z,xz:[p.x,p.z]})
     }else zoom(1.829,x,y)
   }
   el.onpointercancel=el.onlostpointercapture=()=>{drag=null;el.style.cursor='grab'}
   el.onkeydown=e=>{
     const keys={ArrowDown:[0,1],ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
     if(keys[e.code]){
       const [x,y]=keys[e.code]
       apply(view.x+x*106/view.scale,view.z+y*106/view.scale,view.scale)
     }else if(e.key==='+'||e.key==='=')zoom(1.6)
     else if(e.key==='-')zoom(.625)
     else if(e.code==='Home')focus()
     else if(e.code==='Digit0')overview()
     else return
     e.preventDefault()
   }
   keyMapButton.onclick=overview;locator.onclick=()=>focus()
   addEventListener('resize',()=>{if(el.clientWidth&&view)apply(view.x,view.z,view.scale)})
   return {open,show,zoom,focus,overview,draw,whole,layer:()=>{
      aerial=!aerial;if(aerial)load()
      apply(view.x,view.z,view.scale);return aerial
   },get view(){return view},get shot(){return shot}}
 }
 return {mini,mount,marks,refresh:()=>pending=true}
}
