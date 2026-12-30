// 【推断】以原桥面分段和支承中心为依据，在木桩外补水线石础与承托。
// The editable and refined meshes share the same supports. No alteration
// of path width, navigability, vertical survey, or archived GLB is needed.
import * as T from 'three'
import {Model} from '../src/mesh.js'
import {deckPoint} from '../src/landscape.js'
import {shade,rng} from '../src/math.js'

export function bridgeFootings(R,w){
  const model=new Model(),piers=model.mat('stone'),ledge=model.mat('slab')
  const path=w.paths.find(p=>p.name==='霁虹桥')
  if(!path)return
  const pillars=[],r=rng(41975)
  for(const e of path.segments){
    const count=Math.ceil(e.len/5.45),angle=Math.atan2(e.dz,e.dx)
    for(let j=0;j<count;j++){
      const at=j*e.len/count
      const [u,deck,v]=deckPoint(w,e,at)
      if(deck<.61)continue
      const under=deck-.354
      ledge.box(u,under-.131,v,.59,.264,path.w-.19,0xc2bcac,angle,1.42)
      for(const side of [-1,1]){
        const [x,y,z]=deckPoint(w,e,at,side*(path.w*.5-.36))
        if(!w.lake(x,z))continue
        const height=y-.54,light=r(.85,1.05)
        const col=shade(0xb9b5aa,light)
        piers.box(x,(height-.2)*.5,z,.53,height+.2,.63,col,angle,1.07)
        ledge.box(x,height-.08,z,.76,.236,.817,shade(0xd2cbbb,light),angle,1.26)
        ledge.box(x,height-.206,z,.606,.117,.73,shade(0xb1af9e,light),angle,1.33)
        piers.box(x,.027,z,.589,.189,.69,shade(0x657165,light),angle,.91)
        piers.box(x,.148,z,.543,.067,.646,shade(0x868978,light),angle,.85)
        pillars.push({x,z})
      }
    }
  }
  if(!pillars.length)return
  const group=model.build(R.mats,'霁虹桥 · 水线石础（示意）')
  R.scene.add(group)
  // Static local distance field. The same mask works from eye height, in
  // reflections and from the high follow view without iterating piers per pixel.
  const extent=112,n=1024,s=n/extent
  const x0=Math.floor(Math.min(...pillars.map(p=>p.x)))-6
  const z0=Math.floor(Math.min(...pillars.map(p=>p.z)))-6
  const raw=new Uint8Array(n*n*2)
  for(const {x,z} of pillars){
    const a=(x-x0)*s-.5,b=(z-z0)*s-.5
    for(let j=Math.floor(b)-17;j<=b+17;j++)for(let i=Math.floor(a)-17;i<=a+17;i++){
      if(i<0||j<0||i>=n||j>=n)continue
      const k=(j*n+i)*2,dx=(i-a)/s,dz=(j-b)/s
      const fall=Math.max(0,1-Math.hypot(dx,dz)/1.72)
      if(raw[k]>=255*fall)continue
      raw[k]=255*fall
      raw[k+1]=Math.max(0,Math.min(255,128-(dx*.354+dz*.935)*73))
    }
  }
  const field=new T.DataTexture(raw,n,n,T.RGFormat)
  field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true
  const m=R.water.material
  m.uniforms.hsPierField={value:field}
  m.uniforms.hsPierArea={value:new T.Vector3(x0,z0,1/extent)}
  const marker='float hazeAmount='
  if(m.fragmentShader.split(marker).length!==2)throw Error('桥影水面接口已变更')
  m.fragmentShader='uniform sampler2D hsPierField;uniform vec3 hsPierArea;\n'+m.fragmentShader.replace(marker,`
    vec2 pierUV=(vWorld.xz-hsPierArea.xy)*hsPierArea.z;
    vec2 pier=textureLod(hsPierField,clamp(pierUV,0.,1.),0.).rg;
    float toe=pier.r;
    float spread=1.-smoothstep(.07,.34,length(fwidth(vWorld.xz)));
    float leading=smoothstep(.38,.68,pier.g);
    float phase=dot(vWorld.xz,vec2(4.11,10.86))-clockTime*3.87;
    float broken=sin(phase+2.2*swell+6.7*n.z+toe*5.7+sin(vWorld.x*6.6-clockTime));
    float rim=smoothstep(.12,.79,toe)*spread*(.19+.81*leading);
    result*=1.-.31*smoothstep(.562,.84,toe);
    result+=vec3(.124,.151,.14)*rim*smoothstep(.56,.99,broken)*(.23+.7*swell)*(1.-night*.7);
    float hazeAmount=`)
}
