import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {model} from '../scripts/studio.mjs'
const {w,ex,R}=model()
// This original test proves the historic centred camera. Dot04's forward
// rail variant is covered separately in the new framing regression suite.
R.classicFrame=ex.follow.classic=true
let t=0
const dt=1/45
const tick=(n=1)=>{for(let i=0;i<n;i++){ex.tick(dt,t+=dt);assert(w.walkable(ex.p.x,ex.p.z))}}
const close=(a,b,e=.001)=>Math.abs(a-b)<e
ex.goto('wuzhuang');ex.setFollow()
assert(ex.inFollow&&ex.pilot.root.visible&&!ex.avatar.root.visible)
const bearing=()=>R.camera.rotation.y
const yaw=bearing()
const initial={...ex.p},before=R.camera.position.clone()
ex.keys.add('KeyW');tick(12);ex.keys.clear()
assert(ex.p.z<initial.z&&close(ex.p.x,initial.x))
assert(R.camera.position.distanceTo(before)>0&&close(yaw,bearing()))
ex.keys.add('KeyD');tick(6);ex.keys.clear()
assert(ex.p.x>initial.x&&close(yaw,bearing()))
ex.rotate(730,70);tick()
assert(close(yaw,bearing()))
const span=ex.follow.span
ex.zoom(196);tick(33)
assert(ex.follow.liveSpan>span&&close(ex.follow.liveSpan,ex.follow.span,.05))
const center=()=>{
 const p=ex.follow.target.clone().project(ex.displayCamera)
 assert(close(p.x,0)&&close(p.y,0),'follow center')
 assert(ex.pick(R.w/2,R.h/2),'center ground pick')
}
center()
ex.toggleProjection();assert(ex.displayCamera.isOrthographicCamera);center()
ex.toggleProjection();assert(ex.displayCamera.isPerspectiveCamera);center()
ex.goto('wuzhuang')
const start={...ex.p},route=ex.trips.yuhu
let distance=0,lastFloor=w.floor(ex.p.x,ex.p.z),bridged=0
function towards(p){
 for(let i=0;i<180;i++){
  const dx=p.x-ex.p.x,dz=p.z-ex.p.z,d=Math.hypot(dx,dz)
  if(d<.044)return
  ex.stick.x=dx/d;ex.stick.y=-dz/d
  const prev={...ex.p}
  tick()
  const floor=w.floor(ex.p.x,ex.p.z)
  distance+=Math.hypot(ex.p.x-prev.x,ex.p.z-prev.z)
  if(w.path(ex.p.x,ex.p.z,true))bridged++
  assert(close(ex.pilot.root.position.y,floor+.004))
  assert(Math.abs(floor-lastFloor)<.54,'ground transition discontinuity')
  lastFloor=floor
 }
 assert.fail('route blocked '+JSON.stringify(p))
}
towards(route.at(211))
for(let d=211.45;d<=444.01;d+=.45)towards(route.at(d))
ex.stick.x=ex.stick.y=0;tick(35)
assert(ex.gait<.003,'steady idle')
assert(distance>224&&distance<259&&bridged>500)
const stop={...ex.p}
assert(Math.hypot(stop.x+1009.23,stop.z-1746.8)<1.2,'Jihong Bridge finish')
const out=new Vector3()
ex.displayCamera.getWorldDirection(out)
assert(out.y<-.75&&out.z<-.5)
ex.viewAir();assert(!ex.inFollow&&!ex.pilot.root.visible)
ex.switch('walk');assert(ex.inFollow&&close(ex.p.x,stop.x)&&close(ex.p.z,stop.z))
ex.switch('boat');assert(ex.mode==='boat'&&!ex.inFollow&&!ex.pilot.root.visible)
ex.switch('walk');assert(ex.mode==='walk')
ex.toggleView();assert(ex.third&&!ex.inFollow)
console.log('PASS Wuzhuang → Jihong: '+distance.toFixed(1)+'m; heading, zoom, both projections, traversable deck, idle, boat and air',start,stop)
