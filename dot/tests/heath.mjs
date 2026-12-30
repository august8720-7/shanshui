import assert from 'node:assert/strict'
import {heath} from '../src/dot03-heath.js'
import {turf} from '../src/dot02-light.js'
import {baseFS} from '../src/shaders.js'
import {noiseTexture} from '../src/textures.js'
import {rng,mix} from '../src/math.js'
const f=heath(turf)
assert(baseFS.includes(f));assert.notEqual(f,turf)
assert.equal(heath('manually replaced'),'manually replaced')
assert.equal((f.match(/vec3 seeds=/g)||[]).length,1)
// Actual seeded noise at mip 0. Mimic the shader's mip 2.5 by two box
// reductions plus a linear blend. This is a diagnostic of the *seed*
// repetition, not of the rendered image or quality of the grass.
const tex=noiseTexture(256)
const mips=[tex.image.data]
for(let level=1;level<=3;level++){
 const edge=256>>level,mip=new Float32Array(edge*edge*4),src=mips.at(-1)
 for(let i=0;i<edge;i++)for(let j=0;j<edge;j++){
  const from=(i*2+j*4*edge)*4
  for(let k=0;k<3;k++){
   const row=from+k
   mip[(i+j*edge)*4+k]=(src[row]+src[row+4]+src[row+edge*8]+src[row+4+edge*8])*.25
  }
 }
 mips.push(mip)
}
function sample(u,v,c,m=0){
 const E=256>>m,B=E-1,p=mips[m],x=u*E-.5,z=v*E-.5
 const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
 const ref=(s,t)=>p[((s&B)+(t&B)*E)*4+c]/255
 return mix(mix(ref(i,j),ref(i+1,j),a),mix(ref(i,j+1),ref(i+1,j+1),a),b)
}
function plate(x,z,sw){
 const u=.86453*x+.50257*z,v=.86453*z-.50257*x
 const coarse=(c)=>{
  const i=u*.0193+sample(x*.0011,z*.0011,1)*.12,j=v*.0193+sample(x*.0011,z*.0011,2)*.12
  return (.5*(sample(i,j,c,2)+sample(i,j,c,3))-.5)*.782*sw
 }
 const a=coarse(0),b=coarse(1)
 const seed=sample(x*.165+a,z*.165+b,2)
 const thread=sample(u*.0781-a*.331,v*.2227-b*.331,0)
 return mix(seed,thread,.281*sw)
}
function correlation(du,dv,sw){
 const N=18000,r=rng(131019)
 let a=0,b=0,aa=0,bb=0,ab=0
 for(let i=0;i<N;i++){
  const x=r(-2240,1550),z=r(-1800,1340),u=plate(x,z,sw),v=plate(x+du,z+dv,sw)
  a+=u;b+=v;aa+=u*u;bb+=v*v;ab+=u*v
 }
 a/=N;b/=N
 return (ab/N-a*b)/Math.sqrt((aa/N-a*a)*(bb/N-b*b))
}
for(const d of [[1/.165,0],[0,1/.165],[1/.165,1/.165],[2/.165,0]]){
 const old=correlation(...d,0),now=correlation(...d,1)
 assert(Math.abs(1-old)<1e-8&&Math.abs(now)<.43)
 console.log('sample',d,old,now)
}
tex.dispose()
console.log('PASS grass-domain repetition diagnostic, not an image metric')

