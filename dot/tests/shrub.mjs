import {strict as assert} from 'node:assert'
import {rng} from '../src/math.js'
import {bush} from '../src/trees.js'
import {Model} from '../src/mesh.js'
let shrubberies=0,triangles=0,maxDrift=0,texturePanels=0
for(const n of [6,7,9,10])for(let k=0;k<100;k++){
 const r=rng(15388+k*127),x=r(-1780,1780),y=r(-.3,120),z=r(-2370,1670)
 const width=r(.61,1.82),h=r(.37,1.29)
 const A=rng(7851+k),B=rng(7851+k)
 const m=new Model()
 bush(new Model(),x,y,z,width,h,A,k%4,n,null)
 bush(m,x,y,z,width,h,B,k%4,n)
 assert.equal(A(),B())
 assert.equal(m.sheets.foliage.pos.length/3,12*n)
 const g=m.sheets.foliage
 assert(g.nor.every(Number.isFinite))
 assert(g.ind.every(i=>i>=0&&i<12*n))
 for(let j=0;j<n;j++){
  const base=j*12*3
  const a=base+3,b=base+12,c=base+30
  const lineY=g.pos[b+1]-(g.pos[a+1]+g.pos[c+1]*.5)/1.5
  maxDrift=Math.max(maxDrift,lineY)
  // Each sheet has genuinely folded edges at the crown.
  const s=g.pos[base+31]-(g.pos[base+28]+g.pos[base+34])*.5
  assert(s>.01)
  texturePanels++
 }
 triangles+=Object.values(m.sheets).reduce((t,b)=>t+b.ind.length/3,0)
 shrubberies++
}
console.log('PASS folded shrub blades, original placement RNG sequence',{shrubberies,texturePanels,triangles,maxDrift})

