import {strict as assert} from 'node:assert'
import {LeafMould} from '../src/dot03-humus.js'
import {rng} from '../src/math.js'
const a=new LeafMould({})
const r=rng(20931)
const cells=new Map(),v={at:1,all:[]}
cells.set(1,v)
for(let i=0;i<3000;i++)v.all.push({x:r(-150,150),z:r(-150,150),kind:i%6,width:r(.4,2.6)})
const hills={root:{visible:true},cache:cells,serial:1}
a.update({x:0,z:0},hills,null,95)
const frame=a.data.slice()
assert(frame.some(k=>k>0))
a.update({x:2.41,z:.93},hills,null,95)
assert.equal(a.updates,1)
a.update({x:8.01,z:0},hills,null,95)
assert.equal(a.updates,2)
let exact=0
for(let j=0;j<384;j++)for(let i=16;i<384;i++)for(let k=0;k<2;k++){
 const id=(j*384+i)*2+k
 assert.equal(frame[id],a.data[id-32]);exact++
}
a.update({x:8.01,z:0},hills,null,40)
assert.equal(a.rect.w,0)
a.dispose()
console.log('PASS local soil, exact bytes after eight-metre move',{exact})
