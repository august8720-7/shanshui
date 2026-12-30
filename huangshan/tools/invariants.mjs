// Deterministic examples and property probes, separate from the historical checks.
// This is finite testing. It does not certify the safety of real-world travel.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {decode} from '../../dot/src/world.js'
import {prepareFocus} from '../../dot/src/focus.js'
import {rng} from '../../dot/src/math.js'
import {onBank,clearChannel,fitBerths,pickApproach,shoreLimits,mountShore} from '../../dot/src/wl-night/shore.js'
import {forkHere,nextFork,departure,pointSegment,trailLabel} from '../source/h-graph.mjs'
import {landscapeLens} from '../source/h-locomotion.mjs'
import {Vector3,Scene,Group,Matrix4} from '../../dot/node_modules/three/build/three.module.js'
import {sharedFrame} from '../../dot/desktop/frame.js'
import {boardingLeg} from '../../dot/desktop/boarding.js'
import {stableShoulder,approachRate} from '../source/h-passing.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const seed=20261227,rand=rng(seed),report={seed}
const w=decode(readFileSync(join(root,'dot/public/lake.bin')));prepareFocus(w)
const docks=fitBerths(w)
assert.equal(docks.length,20)
const add=(a,b,m)=>({x:a.x+b.nx*m,z:a.z+b.nz*m})
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const noop=()=>{}
const element={setAttribute:noop,addEventListener:noop,querySelector:()=>({textContent:''})}
global.document={createElement:()=>({...element}),getElementById:()=>({append:noop})}
const results=[]
let offered=0,blocked=0,walked=0,halts=0
for(const d of docks){
  assert(onBank(w,d),d.id)
  assert(w.walkable(d.land.x,d.land.z,.26))
  assert(w.navigable(d.float.x,d.float.z,shoreLimits.boatMargin))
  assert(gap(d.land,d.float)>d.setback)
  for(let i=0;i<720;i++){
    const side=rand(-3.7,3.7),away=rand(-.2,21)
    const at=add(d.float,d,-away)
    at.x+=side*d.nz;at.z-=side*d.nx
    const angle=d.angle+rand(-.93,.93),intent={forward:rand(-.4,1),side:rand(-.49,.49)}
    const choice=pickApproach(w,[d],at,angle,intent)
    if(choice){
      offered++
      assert.equal(choice,d)
      assert(intent.forward>=.22&&Math.abs(intent.side)<=.28)
      assert(Math.abs(side)<=shoreLimits.boatLateral+.00001)
      assert(gap(at,d.float)<=shoreLimits.dockSearch&&clearChannel(w,at,d.float))
    }else blocked++
  }
  // Traverse each of the 20 actual berths under uniform and irregular
  // time steps. Assert that a cancellation never moves the boat to land.
  let completed=0
  for(let test=0;test<60;test++){
    const from=add(d.float,d,-rand(.45,2.3))
    if(!clearChannel(w,from,d.float))continue
    const keys=new Set(['KeyW'])
    const follow={yaw:d.angle,orbitGoal:d.angle,clearance:{reset:noop},trail:{cancel:noop}}
    const ex={p:from,keys,stick:{x:0,y:0},mode:'boat',boatDir:d.angle,yaw:d.angle,bodyDir:d.angle,
      speed:rand(0,2),velocity:0,follow,guide:{clear:noop},response:{reset:noop},currentArea:()=>({title:d.name}),
      stopRoute(){this.route=null},pilot:{root:{position:{clone:()=>({})}}},avatar:{root:{}},
      emit:noop,updateCamera:noop,checkVisits:noop,notice:noop}
    const game={w,ex,R:{},ui:{},night:{},time:0}
    const shore=mountShore(game)
    game.night.shore=shore
    const cancel=test%5===0,brakeAt=rand(.09,.24)
    let finished=false,wasStep=false
    for(let i=0;i<2200&&game.time<16;i++){
      const dt=test%4===3?rand(.004,.044):1/[30,60,120][test%4]
      game.time+=dt
      if(cancel&&game.time>brakeAt)keys.clear()
      shore.tick(dt,game.time)
      assert(Number.isFinite(ex.p.x+ex.p.z))
      if(shore.state==='step'){
        wasStep=true
        assert(gap(ex.p,d.float)<d.setback+2.5)
        assert.equal(shore.walkHeading(),undefined)
      }else if(ex.mode==='walk'){
        assert(wasStep&&w.walkable(ex.p.x,ex.p.z,.26),d.id)
        assert(gap(ex.p,d.land)<.01)
        assert.equal(shore.walkHeading(),cancel?undefined:d.angle)
        completed++;walked++;finished=true;break
      }else {
        assert(w.navigable(ex.p.x,ex.p.z,shoreLimits.boatMargin))
        if(cancel&&!keys.size&&shore.state==='idle'){halts++;finished=true;break}
      }
    }
    assert(finished,d.id+' '+test)
  }
  assert(completed>=1,d.id)
  results.push({id:d.id,completed})
}
report.berths={results,offered,blocked,walked,halts}
// These synthetic starts cover both sides of the ramp and the limits of
// the click and keyboard paths. They do not assert those starts are legal.
// The live controller must still authorize a transfer before using the leg.
const transfers={docks:docks.length,starts:0,samples:0,maxOriginError:0,maxExcess:0,maxNormal:0}
for(const d of docks){
  const scale=Math.hypot(d.nx,d.nz)
  transfers.maxNormal=Math.max(transfers.maxNormal,scale)
  for(const u of [.19,.22,.4,.509,.51,.511,1.26,2.38,2.52,2.806,3.4,4.57]){
    for(const v of [-2.19,-.52,-.47,-.455,-.28,0,.28,.455,.47,.52,2.19]){
      const start={x:d.x+d.nx*u+d.nz*v,z:d.z+d.nz*u-d.nx*v}
      const leg=boardingLeg(d,start)
      assert(leg.from>=leg.join&&Number.isFinite(leg.yaw))
      const sample=axis=>{
        const q=add(d,d,axis)
        assert(Number.isFinite(leg.project(axis,q)+q.x+q.z))
        return q
      }
      const error=gap(sample(leg.from),start)
      transfers.maxOriginError=Math.max(error,transfers.maxOriginError)
      assert(error<1e-8)
      const bow=1.66-d.setback
      assert(gap(sample(bow),d.bow)<1e-8)
      let m=leg.from,q=start
      for(let j=1;j<=64;j++){
        const axis=leg.from+(bow-leg.from)*j/64
        const next=sample(axis)
        const excess=gap(next,q)-(m-axis)*Math.max(1,scale)
        assert(excess<1e-8,d.id+' discontinuity')
        transfers.maxExcess=Math.max(transfers.maxExcess,excess)
        transfers.samples++
        m=axis;q=next
      }
      transfers.starts++
    }
  }
}
report.boarding=transfers
let forks=0,camera=0,locations=0
// A seek may start at either end, including after following the same path
// in reverse. Do not call a road junction a named scenic stop.
for(const a of ['十八罗汉峰站','路口006'])for(const b of ['石笋矼','路口050']){
  const route={stops:[{name:a,d:0},{name:'路口109',d:67.02},{name:b,d:70.91}]}
  for(let i=0;i<=2000;i++){
    const d=70.91*((i*773)%2001)/2000
    const label=trailLabel({route,d})
    assert(!label.includes('路口'))
    if(a==='十八罗汉峰站')assert.equal(label===a,d<2)
    if(b==='石笋矼')assert.equal(label===b,route.stops.at(-1).d-d<2)
    locations++
  }
}
for(let i=0;i<12000;i++){
  const gap=rand(1,125),d=i%3===0?gap:i%3===1?gap-rand(.00001,.9999):gap+rand(.00001,.9999)
  const exit=()=>[1,2,3,4].slice(0,rand()<.5?3:4)
  const a={d:gap,exits:exit()},b={d:gap+3,exits:exit()}
  const cursor={d,route:{stops:[{d:0,exits:[]},a,b]}}
  assert.equal(nextFork(cursor),d<gap?a:b)
  if(d===gap)assert.equal(forkHere(cursor),a)
  const u=rand(-1200,1200),v=rand(-1200,1200)
  const qa={x:u,y:0,z:v,d:0},qb={x:u+rand(-2,2),y:2,z:v+rand(1,5),d:6}
  const p=pointSegment(u+rand(-4,4),v+rand(-4,4),qa,qb)
  assert(p.t>=0&&p.t<=1&&p.at.d>=0&&p.at.d<=6)
  assert(departure({length:6,at:d=>d?qb:qa},{degree:rand(0,360)}).length>2)
  forks++
}
const terrain=landscapeLens({height:(x,z)=>Math.sin(x*.13)*3+Math.cos(z*.1)*4})
for(let i=0;i<3500;i++){
  const p=new Vector3(rand(-15,15),rand(-3,4),rand(-15,15)),copy=p.clone()
  const c=new Vector3(rand(-25,25),rand(-12,17),rand(-25,25)),e=new Vector3()
  const h=rand(5,70),aspect=rand(.9,2.6),dist=4*h
  terrain.frame(e,c,p,rand(-50,50),rand(.32,.98),h,aspect,dist)
  assert(p.equals(copy));assert(Math.abs(e.distanceTo(c)-dist)<.00001)
  const forward=e.clone().sub(c).normalize(),right=new Vector3(forward.z,0,-forward.x).normalize()
  const up=forward.clone().cross(right),off=p.clone().add(new Vector3(0,.86,0)).sub(c)
  assert(Math.abs(right.dot(off))<.62*h*aspect&&Math.abs(up.dot(off))<.62*h)
  camera++
}
// Tilted near planes above a rising bank, tested independently of the
// controller. Include the aspect and slope of the Ciguang corner regression.
let edges=0
for(let j=0;j<1400;j++){
  const half=j===0?24.387:rand(5,74),width=half*(j===0?16/9:rand(.88,2.9))
  const angle=j===0?.523:rand(.4,1.19)
  const c=Math.cos(angle),s=Math.sin(angle)
  const base=Math.max(18,1.43*Math.hypot(width,half))
  const bank=(s-rand(.17,.28))/c
  const slope=rand(-.14,.14)
  const peak=half*c-s*base+bank*(half*s+base*c)+Math.abs(slope)*width
  const lift=peak-(j===0?1.3:rand(-10,16))
  const h=(x,z)=>x*slope+bank*z
  const m=[1,0,0,0,0,c,-s,0,0,s,c,0,0,lift,0,1]
  const p=[1/width,0,0,0,0,1/half,0,0,0,0,-2/94000,0,0,0,-1,1]
  const depth=landscapeLens({height:h}).depthMargin(m,p)
  assert(Number.isFinite(depth)&&depth>=Math.max(18,1.43*Math.hypot(1/p[0],1/p[5])))
  for(const x of [-width,width]){
    assert(lift-half*c+depth*s-h(x,half*s+depth*c)>1.99,'bank crosses near plane')
  }
  edges++
}
// Compare each actually visible matrix against composition from the source
// transforms. Exercise hiding, moving ancestors, static matrices, identity
// resets and reparenting; the old state must never leak onto the next draw.
const context={scene:new Scene()},nodes=[context.scene]
sharedFrame(context)
const pick=n=>nodes[Math.floor(rand()*n)]
for(let i=0;i<89;i++){
  const o=new Group()
  pick(nodes.length).add(o);nodes.push(o)
}
let transforms=0,restored=0
function reference(o,parent){
  if(!o.visible){o.userData.wasHidden=true;return}
  if(o.userData.wasHidden){restored++;o.userData.wasHidden=false}
  const local=o.matrixAutoUpdate?new Matrix4().compose(o.position,o.quaternion,o.scale):o.matrix
  const expected=o!==nodes[0]&&!o.matrixWorldAutoUpdate?o.userData.staticWorld:parent.clone().multiply(local)
  assert(o.matrixWorld.elements.every((x,i)=>Math.abs(x-expected.elements[i])<1e-9))
  transforms++
  for(const child of o.children)reference(child,expected)
}
for(let step=0;step<1800;step++){
  const i=Math.floor(rand(1,nodes.length)),o=nodes[i]
  if(step%11===0)pick(i).add(o)
  if(step%7===0)o.visible=!o.visible
  if(step%30===29)for(const child of nodes)child.visible=true
  if(step%9===0){
    o.matrixWorldAutoUpdate=!o.matrixWorldAutoUpdate
    if(!o.matrixWorldAutoUpdate){
      o.userData.staticWorld=new Matrix4().makeTranslation(rand(-4,4),0,rand(-5,3))
      o.matrixWorld.copy(o.userData.staticWorld)
    }
  }
  o.matrixAutoUpdate=step%13!==0
  if(!o.matrixAutoUpdate)o.matrix.makeRotationY(rand(-1,1))
  if(step%3===0){
    o.position.set(rand(-3,3),rand(-2,2),rand(-5,5))
    o.rotation.set(rand(-2,2),rand(-4,4),rand(-1,1));o.scale.setScalar(rand(.54,1.2))
  }else{o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1)}
  context.scene.position.x=step%17===0?1:0
  context.preparePasses()
  reference(context.scene,new Matrix4())
}
assert(transforms>12000&&restored>10,JSON.stringify({transforms,restored}))
const steady=stableShoulder()
let waiting=0
for(let n=0;n<70;n++){
  const at={r:{width:rand(1.7,3)},d:rand(2,100)}
  const previous=steady(at,{x:rand(-.45,.45),z:rand(-.45,.45)},true,0)
  for(const dir of [-1,1]){
    let d=at.d-dir*4
    for(let j=0;j<132;j++){
      const dt=rand(.003,.148)
      const location=steady(at,{x:rand(-.47,.47),z:rand(-.47,.47)},j%7===0,dt)
      assert.equal(location.x,previous.x);assert.equal(location.z,previous.z)
      const rate=approachRate({d,sign:dir},at.d,0,.95)
      d+=dt*dir*rate*1.18
      assert((at.d-d)*dir>1.305)
      waiting++
    }
    assert.equal(approachRate({d,sign:dir},at.d,1.6,.75),.75)
  }
}
report.routes={forks,locations,camera,edges,transforms,restored,waiting};report.pass=true
if(process.argv[2]){
  const tag=process.argv[2]
  assert(/^[\w-]+$/.test(tag))
  const dir=join(root,'huangshan/.build',tag)
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,'properties.json'),JSON.stringify(report,null,2))
}
console.log(JSON.stringify(report))
