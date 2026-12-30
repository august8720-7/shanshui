import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {decode} from '../src/world.js'
import {prepareFocus} from '../src/focus.js'
import {fitBerths,mountShore} from '../src/wl-night/shore.js'
const w=decode(readFileSync(new URL('../public/lake.bin',import.meta.url)));prepareFocus(w)
const docks=fitBerths(w),bits=[-140,-90,-34,0,34,90,140]
const nullDom={setAttribute(){},addEventListener(){},querySelector(){return {textContent:''}}}
global.document={createElement:()=>({...nullDom}),getElementById:()=>({append(){}})}
let transitions=0;const rows=[]
for(const d of docks.filter(a=>['ping','chang-n','yuhu'].includes(a.id)))
 for(const hz of [30,60,120])
  for(const deg of bits)
   for(const breakOn of ['release','side','orbit','new-click','route']){
    const dt=1/hz,p={x:d.x-(d.setback+2)*d.nx,z:d.z-(d.setback+2)*d.nz}
    const keys=new Set(['KeyW']),f={yaw:d.angle+deg*Math.PI/180,
     clearance:{reset(){}},trail:{cancel(){}}};f.orbitGoal=f.yaw
    const ex={p,keys,stick:{x:0,y:0},mode:'boat',boatDir:d.angle,yaw:d.angle,bodyDir:d.angle,speed:0,velocity:0,
     follow:f,guide:{clear(){}},response:{reset(){}},currentArea:()=>({title:d.name}),stopRoute(){this.route=null},
     pilot:{root:{position:{clone:()=>({})}}},avatar:{root:{}},emit(){},updateCamera(){},checkVisits(){},notice(){}}
    const game={w,ex,R:{},ui:{},night:{},time:0},shore=mountShore(game);game.night.shore=shore
    assert.equal(shore.walkHeading(),undefined)
    let seen=false
    for(let i=1;i<=20*hz;i++){
     game.time=i*dt;shore.tick(dt,game.time)
     if(shore.state==='step'){seen=true;assert.equal(shore.walkHeading(),undefined)}
     if(seen&&shore.state==='idle'&&ex.mode==='walk')break
    }
    assert(seen&&shore.state==='idle'&&ex.mode==='walk')
    assert.equal(shore.walkHeading(),d.angle)
    assert.equal(ex.follow.yaw,f.yaw)
    if(breakOn==='release')keys.clear()
    if(breakOn==='side')ex.stick.x=.41
    if(breakOn==='orbit')f.orbitGoal+=.22
    if(breakOn==='new-click')ex.target={x:d.land.x+2,z:d.land.z+3}
    if(breakOn==='route')ex.route={id:'sample'}
    assert.equal(shore.walkHeading(),undefined)
    keys.add('KeyW');ex.stick.x=0;ex.target=null;ex.route=null
    assert.equal(shore.walkHeading(),undefined)
    transitions++
    rows.push({dock:d.id,hz,deg,reset:breakOn})
   }
assert.equal(transitions,315)
assert.equal(rows.length,315)
console.log('Verified '+transitions+' stern→walk intent cases, release/side/orbit/new target/route reset')
