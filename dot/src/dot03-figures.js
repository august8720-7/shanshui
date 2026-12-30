// 一径行人 · articulated shadows for the twelve local visitor slots.
// The shadow grid contains only candidate IDs, never a resampled copy
// of the scene depth. Each pixel is evaluated on the real path material,
// so there are no transparent floor cards across stairs, rails or water.
// An indexed tile is 2 m, stored as four unsigned bytes. A crowded cell
// uses sentinel 255 and the exact per-silhouette fallback for that cell.
import * as T from 'three'
const edge=64,unit=2,half=edge*unit*.5,limit=12
const temp=new T.Vector3()
const lower=v=>Math.max(0,Math.floor(v/unit))
const upper=v=>Math.min(edge-1,Math.floor(v/unit))
export class Procession{
 constructor(u){
  const pixels=new Uint8Array(edge*edge*4)
  const chart=new T.DataTexture(pixels,edge,edge,T.RGBAFormat)
  chart.generateMipmaps=false;chart.flipY=false;chart.unpackAlignment=1
  chart.minFilter=T.NearestFilter;chart.magFilter=T.NearestFilter
  chart.name='过客 · 投影索引';chart.needsUpdate=true
  this.index=chart;this.pixels=pixels
  this.bounds=new T.Vector4(0,0,1/(edge*unit),0)
  this.ray=new T.Vector2()
  this.rows=Array.from({length:limit*5},()=>new T.Vector4())
  this.enabled=true;this.busy=0
  u.xhPasserIndex={value:chart};u.xhPasserRect={value:this.bounds}
  u.xhPasserRay={value:this.ray};u.xhPasserRow={value:this.rows}
 }
 update(people,eye,u,detail){
  this.busy=0;this.bounds.w=0
  if(!this.enabled||!people?.root.visible||!people.occupied?.length||detail<58||u.night.value>.92)return
  const sun=u.lightDir.value,h=Math.max(.37,sun.y)
  const ray=this.ray.set(-sun.x/h,-sun.z/h)
  const minX=8*Math.round(eye.x/8)-half,minZ=8*Math.round(eye.z/8)-half
  const data=this.pixels
  data.fill(0)
  const rows=this.rows
  let n=0
  for(const a of people.occupied){
   if(n>=limit)break
   const x=a.q.x,z=a.q.z,y=a.floor
   if((x-eye.x)**2+(z-eye.z)**2>53**2)continue
   const slot=people.pool[a.slot],i=n*5
   slot.root.updateMatrixWorld(true)
   const scale=a.scale
   rows[i].set(x,y,z,scale)
   let left=0,right=0,near=0,far=0
   const point=(part,height,zOffset)=>{
    temp.set(0,height,zOffset).applyMatrix4(part.matrixWorld)
    const elevation=temp.y-y
    temp.x=temp.x-x+ray.x*elevation
    temp.z=temp.z-z+ray.y*elevation
    left=Math.min(left,temp.x);right=Math.max(right,temp.x)
    near=Math.min(near,temp.z);far=Math.max(far,temp.z)
   }
   const set=(out,A,B,v=0,q=0)=>{
    point(A,v,q);const ax=temp.x,az=temp.z
    point(B,v,q);out.set(ax,az,temp.x,temp.z)
   }
   const [l,r]=slot.legs,[la,ra]=slot.arms
   set(rows[i+1],l.shoe,r.shoe,-.047,-.037)
   set(rows[i+2],l.shin,r.shin)
   set(rows[i+3],la.forearm,ra.forearm,-.238,-.012)
   point(slot.torso,.87,0);const sx=temp.x,sz=temp.z
   point(slot.torso,1.612,-.024);rows[i+4].set(sx,sz,temp.x,temp.z)
   // The ray-projected contact region on slopes extends with the local
   // height tolerance, plus the widest penumbra seen from above.
   const rx=Math.abs(ray.x)*.68+.42,rz=Math.abs(ray.y)*.68+.42
   const x0=lower(x+left-rx-minX),x1=upper(x+right+rx-minX)
   const z0=lower(z+near-rz-minZ),z1=upper(z+far+rz-minZ)
   n++
   for(let k=z0;k<=z1;k++)for(let j=x0;j<=x1;j++){
    const key=(k*edge+j)*4
    if(data[key]===255)continue
    let p=0
    while(p<4&&data[key+p])p++
    if(p===4){data[key]=255;this.busy++}
    else data[key+p]=n
   }
  }
  if(n){this.bounds.set(minX,minZ,1/(edge*unit),n);this.index.needsUpdate=true}
 }
 dispose(){this.enabled=false;this.bounds.w=0;this.index.dispose()}
}
export const cast=`
#if defined(SURFACE) || defined(GRAIN)
uniform sampler2D xhPasserIndex;
uniform vec4 xhPasserRect,xhPasserRow[60];
uniform vec2 xhPasserRay;
float xhInkLimb(vec2 p,vec2 a,vec2 b,float r,float blur){
 vec2 v=b-a,w=p-a;
 float t=clamp(dot(v,w)/max(.00001,dot(v,v)),0.,1.);
 vec2 s=w-t*v;
 float inner=max(0.,r-blur);
 return 1.-smoothstep(inner*inner,(r+blur)*(r+blur),dot(s,s));
}
float xhPasserAt(vec3 p,int i){
 vec4 centre=xhPasserRow[i];vec3 d=p-centre.xyz;
 if(abs(d.y)>.68||dot(d.xz,d.xz)>46.)return 0.;
 vec2 q=d.xz+d.y*xhPasserRay;
 vec4 shoes=xhPasserRow[i+1],knees=xhPasserRow[i+2];
 vec4 fingers=xhPasserRow[i+3],spine=xhPasserRow[i+4];
 vec2 hip=spine.xy,cap=spine.zw,shoulder=mix(hip,cap,.58);
 float scale=centre.w;
 float f=1.-smoothstep(.28,.68,abs(d.y));
 float a=xhInkLimb(q,hip,shoulder,.186*scale,.127);
 a=max(a,xhInkLimb(q,mix(hip,cap,.78),cap,.131*scale,.127));
 a=max(a,.86*xhInkLimb(q,shoulder,fingers.xy,.087*scale,.106));
 a=max(a,.86*xhInkLimb(q,shoulder,fingers.zw,.087*scale,.106));
 a=max(a,xhInkLimb(q,hip,knees.xy,.086*scale,.087));
 a=max(a,xhInkLimb(q,hip,knees.zw,.086*scale,.087));
 a=max(a,xhInkLimb(q,knees.xy,shoes.xy,.069*scale,.066));
 a=max(a,xhInkLimb(q,knees.zw,shoes.zw,.069*scale,.066));
 return a*f;
}
float xhCrowdPath(vec3 p,float sh,float d){
 if(sh<.024||xhPasserRect.w<.5||d>47.)return 1.;
 vec2 uv=(p.xz-xhPasserRect.xy)*xhPasserRect.z;
 if(any(lessThan(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return 1.;
 vec4 ids=floor(texture2D(xhPasserIndex,uv)*255.+.5);
 if(ids.x<.5)return 1.;
 float a=0.;
 bool allSlots=ids.x>250.;
 int n=allSlots?int(xhPasserRect.w):4;
 for(int k=0;k<12;k++){
  if(k>=n)break;
  int id=allSlots?k:int(ids[min(k,3)])-1;
  if(id<0)break;
  a=max(a,xhPasserAt(p,id*5));
 }
 return 1.-.34*a*sh*(1.-smoothstep(27.,47.,d));
}
#endif
`

