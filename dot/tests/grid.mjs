import fs from 'node:fs'
import assert from 'node:assert/strict'
import {decode} from '../src/world.js'
import {simplifyGrid} from '../src/detail.js'
const {info}=decode(fs.readFileSync('public/lake.bin'))
const n=info.half*2
for(const tol of [1.86,4.83,7]){
 const now=performance.now()
 const geos=simplifyGrid(info,tol,128)
 console.log('DEM',Math.round(performance.now()-now),'ms',tol,geos.length,'tiles')
 const expected=new Set(info.blocked),edges=new Map()
 let count=0,area=0
 for(const geo of geos){
  const p=geo.getAttribute('position')
  const ids=geo.getIndex().array
  const x=i=>Math.round(p.getX(i)/info.step)+info.half,z=i=>Math.round(p.getZ(i)/info.step)+info.half
  const number=i=>z(i)*(n+1)+x(i)
  function edge(i,j){
   const a=number(i),b=number(j),key=Math.min(a,b)*1e6+Math.max(a,b)
   if(!edges.has(key))edges.set(key,1)
   else edges.delete(key)
  }
  for(let j=0;j<ids.length;j+=3){
   const a=ids[j],b=ids[j+1],c=ids[j+2]
   const A=((x(c)-x(a))*(z(b)-z(a))-(x(b)-x(a))*(z(c)-z(a)))*.5
   assert(A>0)
   edge(a,b);edge(b,c);edge(c,a)
   area+=A;count++
  }
 }
 console.log('triangles',count,'area cells',area,'expected',n*n-expected.size,'open edges',edges.size)
 assert.equal(area,n*n-expected.size)
 for(const [key] of edges){
  const a=Math.floor(key/1e6),b=key%1e6
  const x=a%(n+1),z=Math.floor(a/(n+1))
  if(b-a===1||b-a===n+1){
   if(z===0||z===n||x===0||x===n)continue
   const i=z*n+x
   assert.notEqual(expected.has(i),expected.has(i-(b-a===1?n:1)))
  }else{
   assert((x===0||x===n)&&b%(n+1)===x||(z===0||z===n)&&Math.floor(b/(n+1))===z,'T-junction at '+x+','+z)
  }
 }
}
console.log('PASS adaptive grid coverage and shared-edge continuity')
