import assert from 'node:assert/strict'
import {model} from '../scripts/studio.mjs'
import {trackLandings} from '../src/dot03-landings.js'
import {pavingGap} from '../src/dot03-gutter.js'
const {R,w}=model()
const land=trackLandings(w,R.scene)
const point=[-794.9396,-1018.6127]
const old=[w.floor(...point),w.walkable(...point)]
const g=pavingGap(w,R,land)
assert.ok(g&&g.root.visible)
R.scene.add(g.root)
const {left,right,upper,lower}=g
const mesh=g.root.children[0],pos=mesh.geometry.getAttribute('position')
let checks=0
for(let k=0;k<pos.count;k++){
 const x=pos.getX(k),z=pos.getZ(k),offset=pos.getY(k)-w.ground(x,z)
 assert(offset>.01399&&offset<.0371)
 assert(x>left-.0001&&x<right+.0001&&z<=upper.at(x)+.018&&z>=lower.at(x)-.018)
 assert(!w.lake(x,z));checks++
}
for(const [x,z] of [point,[-794.9148,-1018.5839]]){
 assert(x>left&&x<right&&z>lower.at(x)&&z<upper.at(x))
 assert.equal(w.path(x,z),null)
}
assert.deepEqual([w.floor(...point),w.walkable(...point)],old)
const w2=Object.create(w)
w2.paths=w.paths.slice()
w2.paths[3496]={...w2.paths[3496],w:2.1}
assert.equal(pavingGap(w2,R,land),null)
g.host.root.visible=false;g.update()
assert(!g.root.visible)
g.host.root.visible=true;g.update()
assert(g.root.visible)
R.refined={entries:new Map([['xiling',{active:{sha256:'changed'}}]])}
g.update();assert(!g.root.visible)
g.dispose()
assert.equal(g.root.parent,null)
console.log('PASS Xiling recessed stone joint: sampled uncovered points at rest, no route changes, protected host and replacement',{checks,left,right})

