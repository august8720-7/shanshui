// Lake/wind *appearance* only. This authored field is computed from the
// playable water mask. It is not measured depth, meteorology or routing.
import * as T from 'three'
const gridSize=384,extent=6144,maxFetch=1320
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export function lakeFetch(w,n=gridSize){
 const step=extent/n
 const mask=new Uint8Array(n*n)
 let wet=0
 for(let j=0;j<n;j++){
  const z=(j+.5)*step-extent*.5
  for(let i=0;i<n;i++){
   const v=Number(w.lake((i+.5)*step-extent*.5,z))
   mask[i+j*n]=v;wet+=v
  }
 }
 // Prefix passes measure fetch, not width around a signed-distance circle.
 // A causeway shadows the water immediately downwind; a bank behind the
 // eye cannot dim every bay just because its shoreline is close.
 const pass=(dx,dz)=>{
  const out=new Uint8Array(mask.length)
  const increment=step*Math.hypot(dx,dz)*255/maxFetch
  // Hold the exact metres accumulate in a separate field to avoid
  // cumulative rounding bias from quantising each intermediate cell.
  const count=new Uint16Array(mask.length)
  for(let J=0;J<n;J++)for(let I=0;I<n;I++){
   const j=dz>0?J:n-1-J
   const i=dx>0?I:n-1-I
   const u=i-dx,v=j-dz,k=i+j*n
   if(!mask[k])continue
   const q=u>=0&&u<n&&v>=0&&v<n?count[u+v*n]:0
   count[k]=1+q
   out[k]=Math.round(Math.min(255,(q+.5)*increment))
  }
  return out
 }
 const a=pass(1,1),b=pass(-1,-1),e=pass(1,0),f=pass(-1,0),d=pass(-1,1),g=pass(1,-1)
 const pixels=new Uint8Array(mask.length*4)
 let calm=0,exposed=0
 for(let i=0;i<mask.length;i++){
  const k=i*4
  if(!mask[i])continue
  // Neighbouring azimuths steer a gradual penumbra around headlands.
  const north=.57*a[i]+.245*d[i]+.185*e[i]
  const south=.57*b[i]+.245*g[i]+.185*f[i]
  const width=(e[i]+f[i])*.5
  pixels[k]=Math.round(north)
  pixels[k+1]=Math.round(south)
  pixels[k+2]=Math.round(width)
  pixels[k+3]=255
  if((north+south)*.5<31)calm++
  if((north+south)*.5>151)exposed++
 }
 return {pixels,n,step,wet,calm,exposed}
}
export function breezeTexture(w,n=gridSize){
 const data=lakeFetch(w,n)
 const tex=new T.DataTexture(data.pixels,n,n,T.RGBAFormat,T.UnsignedByteType)
 tex.name='写意水域 · 风程及沿岸遮风'
 tex.generateMipmaps=true;tex.flipY=false;tex.needsUpdate=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
 return {texture:tex,summary:{n,step:data.step,wet:data.wet,calm:data.calm,exposed:data.exposed,bytes:data.pixels.length}}
}
// Exact CPU companion used only to verify the supported atlas samples.
export function breezeAt(data,x,z){
 const i=Math.floor((x/extent+.5)*data.n),j=Math.floor((z/extent+.5)*data.n)
 if(i<0||j<0||i>=data.n||j>=data.n)return [0,0,0,0]
 return Array.from(data.pixels.subarray((i+j*data.n)*4,(i+j*data.n)*4+4),x=>clamp(x/255))
}
