// Geometric test for the procedural jacket. Winding must agree with
// shading, both sides of the UV seam coincide and every sleeve strip
// must have positive triangle area, in every player wardrobe.
import assert from 'node:assert/strict'
import * as T from 'three'
import {shoulder,wrist} from '../src/dot03-sleeves.js'
const stats={points:0,triangles:0,minAreaMM:Infinity,minCos:1,seams:0,rolls:0,studs:0}
for(const season of ['summer','winter','spring','autumn'])for(const side of [-1,1])for(const sew of [shoulder,wrist]){
 const points=[],normals=[],uv=[],ind=[],s={
  ind,orb(){stats.studs++},
  vertex(p,n,col,u,v){
   assert.ok([...p,...n,u,v].every(Number.isFinite))
   assert.ok(Math.abs(Math.hypot(...n)-1)<1e-6)
   const id=points.length
   points.push(new T.Vector3(...p));normals.push(new T.Vector3(...n));uv.push([u,v])
   return id
  }
 }
 sew(s,{hem:0xdbad69,shell:0x253443},season,side)
 if(season==='summer'&&sew===wrist){assert.equal(points.length,0);continue}
 const ends=uv.map(([u],i)=>u===1?i:-1).filter(i=>i>=0)
 const starts=uv.map(([u],i)=>u===0?i:-1).filter(i=>i>=0)
 assert.equal(starts.length,ends.length)
 assert(starts.length>16)
 for(const [i,a] of starts.entries()){
  const b=ends[i]
  assert.ok(points[a].distanceTo(points[b])<1e-9)
  assert.ok(normals[a].distanceTo(normals[b])<1e-9)
  const j=starts[i-1]
  if(j!==undefined&&ends[i]-a===ends[i-1]-j){
   for(let k=0;k<b-a;k++)assert.ok(points[a+k].y>points[j+k].y,'ordered rings')
  }
  stats.seams++
 }
 for(let i=0;i<ind.length;i+=3){
  const [a,b,c]=ind.slice(i,i+3)
  const n=points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a]))
  const area=n.length()*5e5
  const direction=normals[a].clone().add(normals[b]).add(normals[c]).normalize()
  const cos=n.normalize().dot(direction)
  if(!(area>.1&&cos>.09))console.log('bad',season,sew.name,side,i/3,a,b,c,area,cos)
  stats.minAreaMM=Math.min(stats.minAreaMM,area)
  stats.minCos=Math.min(stats.minCos,cos)
  stats.triangles++
 }
 stats.points+=points.length
 if(season==='summer')stats.rolls++
}
assert.equal(stats.studs,6)
assert.equal(stats.rolls,2)
assert(stats.minAreaMM>.1)
assert(stats.minCos>.09)
console.log('PASS sleeve windings, UV seams, folded strip order',stats)

