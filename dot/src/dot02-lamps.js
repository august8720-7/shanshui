// The anchors come from the actual lantern geometry, including loaded GLBs.
// This deliberately does not relabel, replace or write to an artist's mesh.
// A small cluster of local lights affects the neighbouring stone, plants,
// wood, walls and water. Reflection and direct views share the same emitters.
import * as T from 'three'
const budget=12
const known=new WeakMap()
function anchors(geo){
 if(known.has(geo))return known.get(geo)
 const pos=geo.getAttribute('position'),sets=[],v=new T.Vector3()
 // Walk each contiguous tiny sphere or tube in the original primitive.
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i)
  let prev=sets.at(-1)
  if(!prev||prev.test.distanceToSquared(v)>1.00){
   prev={test:v.clone(),bounds:new T.Box3()};sets.push(prev)
  }
  prev.bounds.expandByPoint(v)
 }
 const lights=sets.map(({bounds})=>{
  const p=bounds.getCenter(new T.Vector3())
  const span=bounds.getSize(new T.Vector3()).length()
  return {p,gain:Math.min(1.3,Math.max(.18,span*.97))}
 })
 known.set(geo,lights)
 return lights
}
export class NightLamps{
 constructor(){
  this.pools=Array.from({length:budget},()=>new T.Vector4(0,0,0,0))
  this.eye=new T.Vector3(-10000,-10000,-10000)
 }
 update(R,eye,time,high,full){
  const u=R.uniforms
  if(high||!u.night.value){u.lightCount.value=0;this.last=NaN;return}
  if(!full&&!R.invalidate&&Math.abs(time-this.last)<.18&&this.eye.distanceToSquared(eye)<.64)return
  this.last=time;this.eye.copy(eye)
  const pick=[],v=new T.Vector3()
  R.scene.traverseVisible(o=>{
   if(!o.geometry||o.isInstancedMesh||o.material!==R.mats.lantern)return
   o.updateWorldMatrix(true,false)
   const s=o.geometry.boundingSphere
   if(s&&v.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(eye)>46+s.radius*o.matrixWorld.getMaxScaleOnAxis())return
   for(const {p,gain} of anchors(o.geometry)){
    v.copy(p).applyMatrix4(o.matrixWorld)
    const d=v.distanceToSquared(eye)
    if(d>46*46)continue
    if(pick.some(a=>a.v.distanceToSquared(v)<.18))continue
    pick.push({v:v.clone(),d,gain})
   }
  })
  pick.sort((a,b)=>a.d-b.d)
  const n=Math.min(budget,pick.length)
  for(let i=0;i<n;i++){
   const {v,gain}=pick[i]
   this.pools[i].set(v.x,v.y,v.z,gain)
  }
  u.lightCount.value=n
 }
}
export const lampGLSL=`
uniform vec4 lightPoints[12];
uniform int lightCount;
vec3 localLights(vec3 p,vec3 n,vec3 eye,float wet){
 if(lightCount==0)return vec3(0.);
 float sum=0.;
 for(int i=0;i<12;i++){
  if(i>=lightCount)break;
  vec3 a=lightPoints[i].xyz-p;
  float d=dot(a,a);
  if(d>95.)continue;
  vec3 l=a*inversesqrt(.002+d);
  float scattered=.23+.77*max(dot(l,n),0.);
  float sheen=pow(max(dot(reflect(-eye,n),l),.0),mix(12.,29.,wet));
  sum+=(scattered+sheen*(.18+wet*3.6))*lightPoints[i].w*(1.-smoothstep(13.,95.,d))/(1.+.24*d);
 }
 return vec3(.962,.534,.191)*(1.-exp(-1.08*sum));
}`
