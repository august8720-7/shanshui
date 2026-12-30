// Lake lights · aerial-only footprint radiance. Warm pools follow the existing
// path segments. Softer cool flecks touch the existing built frontages.
// These are artistic cues, not actual lamp positions, traffic or vegetation.
// Never bake onto the source imagery. No new geometry and no per-frame Canvas.
import * as T from 'three'
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const extent=6144
function jitter(id){
 let v=id|0
 v=Math.imul(v^v>>>16,0x7feb352d);v=Math.imul(v^v>>>15,0x846ca68b)
 return ((v^v>>>16)>>>0)/4294967296
}
export function cityGlow(w,edge=1536){
 const pixels=new Uint8Array(edge*edge*2),m=edge/extent,corner=edge*.5-.5
 const counts={roads:0,walks:0,bridges:0,arteries:0,fronts:0,buildings:0}
 // Compact non-tiling kernels. Neighbouring streets do not add up to a
 // glaring overexposed pad. Keep the biggest contributor per channel.
 const glow=(x,z,r,warm,cool)=>{
  const u=x*m+corner,v=z*m+corner,h=r*m
  const i0=Math.max(0,Math.ceil(u-h)),j0=Math.max(0,Math.ceil(v-h))
  const i1=Math.min(edge-1,Math.floor(u+h)),j1=Math.min(edge-1,Math.floor(v+h))
  if(i0>i1||j0>j1)return false
  const f=1/(h*h)
  for(let j=j0;j<=j1;j++){
   const row=j*edge,dy=(v-j)*(v-j)*f
   for(let i=i0;i<=i1;i++){
    const d=(i-u)*(i-u)*f+dy
    if(d>=1)continue
    const k=(i+row)*2,strength=(1-d)*(1-d)/(1+7*d)
    pixels[k]=Math.max(pixels[k],Math.round(warm*strength))
    pixels[k+1]=Math.max(pixels[k+1],Math.round(cool*strength))
   }
  }
  return true
 }
 for(const p of w.paths){
  const road=p.type===1,wide=road&&p.w>=7.49,causeway=p.type===2
  const bridge=p.type>=3&&!!p.name,path=p.type===0&&p.w>=3.8
  if(!(road||causeway||bridge||path)||!p.len)continue
  const seed=11+p.id*979,a=jitter(seed),b=jitter(seed+141)
  if(path&&(a<.57||p.len<82))continue
  const gap=wide?25+14*b:causeway?26.5:bridge?21:road?31+22*b:46+34*b
  const power=wide?191+58*a:causeway?218:bridge?187:road?89+70*a:33+32*a
  const r=wide?19.4:causeway?15.7:bridge?15.8:road?14.3:10.3
  const key=causeway?'walks':bridge?'bridges':wide?'arteries':'roads'
  let offset=gap*(.07+.84*jitter(seed+9)),light=0
  if((bridge||causeway)&&p.len<gap)offset=.5*p.len
  for(const seg of p.segments){
   const {x,z,bx,bz,len,d}=seg
   if(len<1e-6)continue
   const dx=(bx-x)/len,dz=(bz-z)/len
   for(;offset<d+len;offset+=gap){
    const along=clamp(offset-d,0,len),j=jitter(seed+2513*++light)
    const side=(light&1?1:-1)*clamp(p.w*.312,.55,5)
    const u=x+along*dx,v=z+along*dz
    const lamp=power*(.694+.306*j)
    const cool=road?lamp*(.11+.51*b):lamp*.092
    const drawn=glow(u-dz*side,v+dx*side,r,lamp,cool)
    if(drawn)counts[key]++
    if(wide&&p.w>=11)glow(u+dz*side,v-dx*side,r*.91,lamp*.54,cool*.63)
   }
   if(wide||causeway){
    // Very dim reflected light on the deck, behind the spaced lights.
    // The subdivision is in metres, not in authored segment numbers.
    const n=Math.ceil(len/9.3)
    for(let i=0;i<n;i++){
     const k=len*(i+.5)/n
     glow(x+dx*k,z+dz*k,wide?18:11,wide?50:36,wide?24:7)
    }
   }
  }
 }
 for(let i=0;i<w.houses.length;i++){
  const h=w.houses[i]
  if(h.feature||!h.f||h.f.length<6)continue
  const seed=1393+i*817,a=jitter(seed),b=jitter(seed+153)
  if(a<.17)continue
  const floor=clamp(h.h/24,.19,1),span=Math.max(h.x1-h.x0,h.z1-h.z0)
  if(span<5)continue
  // A diffuse base bounce and a few non-periodic points along actual
  // facades. Anchors on tiny garages and rural buildings stay subdued.
  const warm=b<.56,amp=(.55+.45*a)*(.48+floor*.52)
  const r=clamp(span*.79,11,48)
  if(!glow(h.x,h.z,r,(warm?27:12)*amp,(warm?14:42)*amp))continue
  counts.buildings++
  for(let k=0;k<h.f.length;k+=2){
   const j=(k+2)%h.f.length,x=h.f[k],z=h.f[k+1],dx=h.f[j]-x,dz=h.f[j+1]-z
   if(dx*dx+dz*dz<78)continue
   const t=jitter(seed+944*k+191)
   if(t<.21)continue
   const at=.18+.69*jitter(seed+181*k+914)
   const scale=(.48+.52*t)*amp
   if(glow(x+dx*at,z+dz*at,11+4*t,(warm?136:62)*scale,(warm?47:175)*scale))counts.fronts++
  }
 }
 return {pixels,counts,edge}
}
export class CityLight{
 constructor(u){
  this.strength=u.xhDusk={value:0}
  this.sampler=u.xhWindows={value:null}
  this.enabled=true
 }
 update(w,altitude,night,small=false){
  const lit=this.enabled&&w&&night>.89&&altitude>172
  this.strength.value=lit?clamp((altitude-172)/543,0,1):0
  if(!lit||this.handle)return
  const {pixels,counts,edge}=cityGlow(w,small?1024:1536)
  const tex=new T.DataTexture(pixels,edge,edge,T.RGFormat)
  tex.name='湖城灯火 · 高空'
  tex.generateMipmaps=true;tex.flipY=false
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  this.stats=counts
  this.sampler.value=this.handle=tex
 }
 dispose(){
  this.handle?.dispose()
  this.handle=this.sampler.value=null;this.strength.value=0
 }
}
export const lampDistrict=`
 #if defined(SURFACE) || defined(HOUSE)
 if(xhDusk>.0001){
  vec2 uvGlow=vWorld.xz/6144.+.5;
  float fade=1.-smoothstep(.441,.498,max(abs(uvGlow.x-.5),abs(uvGlow.y-.5)));
  vec2 emit=texture2D(xhWindows,uvGlow).rg*fade;
  vec3 street=vec3(1.,.646,.263)*emit.r+vec3(.457,.692,.886)*emit.g*.682;
  float up=abs(n.y);
  #ifdef HOUSE
   col+=street*xhDusk*(.18+.095*up);
  #else
   col+=street*xhDusk*(.41+.534*up);
  #endif
 }
 #endif
`
