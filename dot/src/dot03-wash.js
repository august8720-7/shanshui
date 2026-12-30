// Dot03 / 12.5 cm local wet-memory atlas. R: actual coast, G: radial
// sedge roots, B: the shoal of a stone. Never used for collisions.
// The reprojection snaps to 8 m = 64 texels so crossing a cell cannot
// change a texel's world address. The overlap is tapered in scene metres.
import * as T from 'three'
import {clamp} from './math.js'
const N=384,M=8,H=N/(M*2)

export class WashMap{
 constructor(U){
  this.bytes=new Uint8Array(N*N*4)
  const tex=this.texture=new T.DataTexture(this.bytes,N,N,T.RGBAFormat,T.UnsignedByteType)
  tex.generateMipmaps=false;tex.flipY=false
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
  tex.needsUpdate=true
  this.rect=new T.Vector4(0,0,M/N,0)
  U.xhInlet={value:tex};U.xhBankBounds={value:this.rect}
  this.x=this.z=Infinity
  this.passes=0
 }
 update(w,understory,eye){
  if(!w||!understory?.root.visible){this.rect.w=0;return}
  const x=Math.round(eye.x/8)*8,z=Math.round(eye.z/8)*8
  this.rect.w=1
  const near=understory.ring?.near||0
  if(x===this.x&&z===this.z&&this.owner===w&&this.near===near)return
  this.near=near
  this.owner=w
  this.x=x;this.z=z;this.passes++
  this.rect.set(x,z,M/N,1)
  const X=x-H,Z=z-H,y=this.bytes
  y.fill(0)
  const project=(a,b,u,v,r,index)=>{
   if(Math.min(a,u)>X+H*2+r||Math.max(a,u)<X-r||Math.min(b,v)>Z+H*2+r||Math.max(b,v)<Z-r)return
   // Subtract before scaling. A texel centre always samples i+0.5.
   const sx=(a-X)*M-.5,sz=(b-Z)*M-.5,ex=(u-X)*M-.5,ez=(v-Z)*M-.5
   const R=r*M,dx=ex-sx,dz=ez-sz,kk=1/Math.max(.003,dx*dx+dz*dz)
   const r2=R*R
   const x1=Math.max(0,Math.floor(Math.min(sx,ex)-R))
   const x2=Math.min(N-1,Math.ceil(Math.max(sx,ex)+R))
   const z1=Math.max(0,Math.floor(Math.min(sz,ez)-R))
   const z2=Math.min(N-1,Math.ceil(Math.max(sz,ez)+R))
   for(let j=z1;j<=z2;j++)for(let i=x1;i<=x2;i++){
    const t=clamp(((i-sx)*dx+(j-sz)*dz)*kk)
    const g=i-sx-dx*t,b=j-sz-dz*t
    const d2=g*g+b*b
    if(d2>=r2)continue
    const k=((j*N+i)<<2)+index
    y[k]=Math.max(y[k],Math.round(255-255*Math.sqrt(d2)/R))
   }
  }
  const edges=new Set()
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const e of w.shore.at(x+27*i,z+27*j))edges.add(e)
  for(const e of edges)project(e.x,e.z,e.bx,e.bz,2.88,0)
  for(const tile of understory.pool.values()){
   const trace=tile.userData.xhWet
   if(!trace)continue
   for(let j=0;j<trace.length;j+=4){
    const a=trace[j],b=trace[j+1],r=trace[j+2],key=trace[j+3]
    project(a,b,a,b,key===1?.617+r*.78:r+.493,key)
   }
  }
  this.texture.needsUpdate=true
 }
 dispose(){this.texture.dispose();this.owner=null;this.rect.w=0}
}

export const bankUniforms=`
uniform sampler2D xhInlet;
uniform vec4 xhBankBounds;
`
export const shoreSweep=`
 if(xhBankBounds.w>.5&&nearby<20.){
  vec2 d=vWorld.xz-xhBankBounds.xy;
  vec3 contact=texture2D(xhInlet,d*xhBankBounds.z+.5).rgb;
  float extent=(1.-smoothstep(15.,19.,nearby));
  float rough=.07*(waterGlow-.5)+.13*(current-.49);
  float fringe=contact.r;
  float wall=smoothstep(.61,.95,fringe)+.38*smoothstep(.95,1.,fringe);
  float shore=exp(-13.*(1.-fringe));
  float stems=smoothstep(.05,.82,contact.g);
  float rocks=smoothstep(.16,.791,contact.b);
  float occl=clamp(max(max(.478*stems,.428*rocks),.241*wall),0.,.54);
  vec3 mineral=vec3(.533,.514,.303)*(.33+.38*current+.21*waterGlow);
  float ochre=(1.-night)*extent*(1.-fres)*smoothstep(.011,.992,max(fringe,contact.b));
  result=mix(result,mineral,ochre*.236);
  result*=1.-vec3(.93,.81,.913)*extent*occl;
  float mantle=sin(contact.g*25.+2.36*clockTime+rough*9.3);
  float ripples=.066*smoothstep(.51,1.,mantle)*contact.g*(1.-stems);
  float wake=smoothstep(.69,.97,sin(39.*fringe+rough*8.+clockTime*1.54));
  vec3 glimmer=vec3(.76,.88,.791)*(1.-night*.823)*shade;
  result+=glimmer*extent*(ripples+.064*wake*shore+.069*rocks*smoothstep(.56,.91,current));
 }
`

