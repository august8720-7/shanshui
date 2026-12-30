import {shoeLevel} from './dot03-landings.js'
import * as T from 'three'
import {clamp} from './math.js'
export const contactUniforms=()=>({
 xhSoleLeft:{value:new T.Vector4()},xhSoleRight:{value:new T.Vector4()},
 xhTraveller:{value:new T.Vector4(0,0,0,0)},xhStepAxis:{value:new T.Vector4()}
})
const sample=new T.Vector3()
export function contactUpdate(R,h,w,p,level,yaw){
 const u=R.uniforms
 if(!u?.xhTraveller)return
 if(!h?.root.visible||!h.custom){
  u.xhTraveller.value.w=0
  return
 }
 h.root.updateMatrixWorld(true)
 for(const {side,shoe} of h.legs){
  const foot=side<0?u.xhSoleLeft.value:u.xhSoleRight.value
  sample.set(0,-.051,-.042).applyMatrix4(shoe.matrixWorld)
  const y=shoeLevel(w,sample.x,sample.z,w.floor(sample.x,sample.z))
  foot.set(sample.x,Math.abs(y-level)<.284?y:level,sample.z,1-clamp((sample.y-y-.006)*3.58))
 }
 u.xhTraveller.value.set(p.x,level,p.z,1)
 const light=u.lightDir.value
 u.xhStepAxis.value.set(Math.sin(yaw),-Math.cos(yaw),-light.x/Math.max(.37,light.y),-light.z/Math.max(.37,light.y))
}
// A contact shadow tied to the moving shoes, evaluated on actual scene
// surfaces. The softer projected silhouette replaces a stationary ghost
// on static shadow maps between updates. No billboard or depth-offset hack.
export const personShade=`
uniform vec4 xhSoleLeft,xhSoleRight,xhTraveller,xhStepAxis;
float xhFoot(vec3 p,vec4 s){
 vec2 d=p.xz-s.xz;
 float a=dot(d,xhStepAxis.xy);
 float v=abs(p.y-s.y);
 float r=max(0.,dot(d,d)-.687*a*a);
 return (1.-smoothstep(.0,.026,r))*s.w*(1.-smoothstep(.02,.124,v));
}
float xhLimb(vec2 p,vec2 a,vec2 b,float r){
 vec2 v=b-a,w=p-a;
 float u=clamp(dot(w,v)/max(.0001,dot(v,v)),0.,1.);
 vec2 d=w-u*v;
 return 1.-smoothstep(r*r*.11,r*r*1.42,dot(d,d));
}
float xhTravellerShade(vec3 p,float light,float nightFactor){
 if(xhTraveller.w<.5)return 1.;
 vec3 d=p-xhTraveller.xyz;
 float ru=dot(d.xz,d.xz);
 if(ru>25.||abs(d.y)>.67)return 1.;
 float contact=0.;
 if(ru<.96){
  float l=xhFoot(p,xhSoleLeft),r=xhFoot(p,xhSoleRight);
  contact=.37*max(l,r)+.092*exp(-12.2*ru)*(1.-smoothstep(.04,.25,abs(d.y)));
 }
 vec2 v=xhStepAxis.zw;
 vec2 q=d.xz+d.y*v;
 vec2 pelvis=v*.881,shoulder=v*1.373;
 float legs=max(xhLimb(q,xhSoleLeft.xz-xhTraveller.xz,pelvis,.128),xhLimb(q,xhSoleRight.xz-xhTraveller.xz,pelvis,.128));
 float trunk=xhLimb(q,pelvis,shoulder,.291);
 float cap=xhLimb(q,v*1.48,v*1.68,.184);
 float shade=.334*max(legs,max(trunk,cap))*light*(1.-nightFactor);
 return (1.-contact)*(1.-shade);
}
`

