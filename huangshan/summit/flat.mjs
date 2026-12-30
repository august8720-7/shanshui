// A separate camera, sharing the same journey and cartography. This path
// needs no graphics device and has no dependency on the original map player.
import {paintAtlas,projection,prepare,extent,sheets} from './paper.mjs'
import {turn,clamp,walkable} from './routes.mjs'

export function paperLens(canvas,trip){
 const {marks,roads}=prepare(trip)
 const g=canvas.getContext('2d',{alpha:false})
 let x=0,z=0,zoom=1,dirty=true,follow=true,drawTime=-1,shot,old=null
 const saved=()=>({heading:0,tilt:1.5,range:400,angle:0,offset:0,zoomLevel:zoom,weather:'day',quality:'auto'})
 const view={
   flat:true,weather:'day',over:false,mode:'',names:[],index:()=>-1,heading:0,resize,frame,
   save:saved,restore:q=>{if(Number.isFinite(q?.zoomLevel))zoom=clamp(q.zoomLevel,.3,5)},
   zoom:n=>{zoom=clamp(zoom*Math.exp(-n*.208),.32,4.8);dirty=true},
   reset(){follow=true;zoom=1;dirty=true},
   drag(dx,dy){if(old){follow=false;x-=dx/old.scale;z-=dy/old.scale;dirty=true}},
   tap(u,v){
     if(!shot)return
     const mark=shot.hits.find(b=>b.l<=u&&u<=b.r&&b.t<=v&&v<=b.b)
     if(mark){view.choose(trip.index.get(mark.v.name));return}
     if(Math.hypot(u-shot.player.x,v-shot.player.y)<24){view.reset();return}
     const p=old.world(u,v),q=trip.graph.nearest(p.x,p.z,22,true)
     if(q&&!q.edge.limited&&walkable(q.edge)&&!q.edge.stop)trip.go({...q,name:trip.guide.locate(q.edge,q.d,1)})
   }
 }
 function resize(){
   const ratio=clamp(devicePixelRatio,1,2)
   canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio)
   g.setTransform(ratio,0,0,ratio,0,0);dirty=true
 }
 function frame(now){
   if(!dirty&&now-drawTime<40)return
   const p=trip.position(),w=innerWidth,h=innerHeight
   if(!dirty&&old&&old.x===x&&old.z===z&&Math.hypot(old.p.x-p.x,old.p.z-p.z)*old.scale<.48&&Math.abs(turn(old.p.heading,p.heading))<.01)return
   if(follow){x=p.x;z=p.z}
   const mode=trip.current.edge.mode
   const span=mode==='lift'?4260:mode==='bus'?2210:942
   const k=Math.min(5.1,Math.max(w/(extent[2]-extent[0]),h/(extent[3]-extent[1]),w/span*zoom))
   const bound=(s,a,b,len)=>clamp(s,a+len/k*.5,b-len/k*.5)
   x=bound(x,extent[0],extent[2],w);z=bound(z,extent[1],extent[3],h)
   const proj=projection(x,z,k,w,h)
   shot=paintAtlas(g,proj,{trip,marks,roads,small:false,eye:p.heading})
   old={...proj,p}
   dirty=false;drawTime=now
 }
 resize();addEventListener('resize',resize)
 sheets(()=>dirty=true)
 trip.onChange(e=>{
   dirty=true
   if(['plan','start','resume','manual','fork'].includes(e))follow=true
 })
 return view
}
