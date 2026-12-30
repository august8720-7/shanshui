// Real wave vectors are advected in lake metres. The old two-dimensional
// foam decal is only retained as a light fallback in the economy renderer.
// The signed wake vector carries displacement from nearby boat transforms.
import * as T from 'three'
import {breezeSample,waterRelight05} from './dot05-water.js'

export class LakeCurrents{
 constructor(U){
  const vectors=()=>Array.from({length:4},()=>new T.Vector4())
  this.hulls=vectors();this.pulses=vectors();this.U=U
  Object.assign(U,{
   wakeCount:{value:0},wakeHulls:{value:this.hulls},wakePulse:{value:this.pulses},
   pondCount:{value:0},pondPulse:{value:vectors()},rippleDetail:{value:1},xhTide:{value:1},
   mirrorPass:{value:0}
  })
 }
 update(R,fleet,wildlife,eye,time,ride){
  const u=this.U
  u.rippleDetail.value=R.moving||R.quality==='eco'?0:1
  let n=0
  const put=(root,big,v,phase)=>{
   const p=root.position,dir=-root.rotation.y
   this.hulls[n].set(p.x,p.z,Math.sin(dir),-Math.cos(dir))
   this.pulses[n].set(big?2.46:.98,Math.min(1.22,Math.abs(v)/(big?1.2:1.52)),phase,Math.sin(1.79*time+phase))
   n++
  }
  if(eye.y<125&&u.rippleDetail.value){
   if(ride)put(fleet.user.root,false,ride.speed,0)
   const local=[]
   for(const p of fleet.ships){
    if(!p.root.visible)continue
    const d=(p.root.position.x-eye.x)**2+(p.root.position.z-eye.z)**2
    if(d<130**2)local.push({p,d})
   }
   local.sort((a,b)=>a.d-b.d)
   for(const {p} of local){
    if(n===4)break
    put(p.root,p.big,p.ampl*p.omega*Math.cos(p.omega*time+p.phase),p.phase)
   }
  }
  u.wakeCount.value=n
  n=0
  const pond=wildlife?.pond
  if(pond?.root.visible&&u.rippleDetail.value){
   for(let i=0;i<4;i++){
    const mesh=pond.pools[i]
    if(!mesh?.count)continue
    const mat=mesh.instanceMatrix.array,j=16*Math.min(mesh.count-1,1+i)
    u.pondPulse.value[n++].set(mat[j+12],mat[j+14],time*(.49+.053*i)+i*.38,1.04+i*.07)
   }
  }
  u.pondCount.value=n
 }
}

export const waterNormal=`
uniform int wakeCount,pondCount;
uniform vec4 wakeHulls[4],wakePulse[4],pondPulse[4];
uniform float rippleDetail;
uniform vec3 lodEye;
vec2 hydroWake(vec2 p,float t,out float foam){
 foam=0.;
 vec2 turn=vec2(0.);
 for(int i=0;i<4;i++){
  if(i>=wakeCount)break;
  vec4 pose=wakeHulls[i],data=wakePulse[i];
  vec2 a=pose.zw,b=vec2(-a.y,a.x),q=(p-pose.xy)/data.x;
  float d=-dot(q,a),s=dot(q,b),u=abs(s);
  if(d< -4.7||d>23.||u>10.)continue;
  float shape=length(vec2(u,d*.254));
  float rim=exp(-abs(shape-1.)*12.);
  float bank=u-max(.14,.74+.294*d);
  float arch=sin(10.*bank-2.66*t+data.z)*exp(-1.48*abs(bank));
  float wake=arch*smoothstep(-3.4,2.3,d)*(1.-smoothstep(3.8,22.,d))*data.y;
  float paddle=length(vec2(d-5.-.47*data.w,s-1.54-.61*data.w));
  float eddy=sin(19.*paddle-6.*t)*exp(-1.84*paddle)*step(data.x,1.12);
  turn+=b*(wake*.053+rim*.021)*sign(s)+a*(eddy*.047-wake*.017);
  foam+=rim*(.11+.13*data.y)+max(0.,wake)*.23+max(.0,eddy)*.16;
 }
 for(int i=0;i<4;i++){
  if(i>=pondCount)break;
  vec4 k=pondPulse[i];
  vec2 d=p-k.xy;
  float r=length(d),life=fract(k.z);
  float phase=(r-life*k.w);
  float ring=cos(phase*41.)*exp(-11.*abs(phase))*(1.-life)*smoothstep(.0,.36,life);
  turn+=d/max(.012,r)*ring*.059;
  foam+=max(.0,ring)*.16;
 }
 return turn;
}
vec3 currentNormal(vec2 p,float dist,float bank,float fetch05,out float foam){
 float t=clockTime;
 // Distinct directions keep four bands of ripples from translating as one
 // painted texture. Long waves remain coherent across the reflected skyline.
 vec2 dir=mat2(.82,.572,-.572,.82)*p;
 vec2 c=texture2D(waveMap,dir*vec2(.024,.043)+t*vec2(.0027,.0071)).rg-.5;
 vec2 a=texture2D(waveMap,p*vec2(.084,.145)+t*vec2(.014,.023)).rg-.5;
 vec2 b=texture2D(waveMap,vec2(-dir.y,dir.x)*vec2(.22,.19)-t*vec2(.036,.021)).br-.5;
 float phase=dot(dir,vec2(1.65,.41))+.28*sin(dot(dir,vec2(.73,1.6))+.73*t)-1.44*t;
 float secondPhase=dot(dir,vec2(1.87,4.1))-2.17*t;
 vec2 periods=vec2(cos(phase),sin(secondPhase));
 if(xhView05.x>.5){
  // Integrate unresolved periodic normals over the actual wave-phase
  // footprint. Far wet glints no longer beat against a growing pixel.
  vec2 phaseWidth=clamp(vec2(fwidth(phase),fwidth(secondPhase))*.5,.001,3.14159265);
  vec2 coverage=abs(sin(phaseWidth))/phaseWidth;
  periods*=mix(vec2(1.),coverage,smoothstep(13.,49.,dist));
 }
 vec2 slopes=vec2(.0058,.0104)*periods.x+vec2(.0052,-.0062)*periods.y;
 float fine=1.-smoothstep(8.,76.,dist);
 float calm=.74+.26*smoothstep(.016,.45,bank);
 slopes+=calm*(a*.081+b*.047+c*.088)*(1.-smoothstep(65.,960.,dist)*.83);
 if(xhView05.x>.5){
  float capillary05=1.-smoothstep(.024,.67,length(fwidth(dir)));
  float surge05=sin(dot(dir,vec2(.924,1.05))-.79*t+c.x*5.63);
  slopes*=.47+.68*smoothstep(.011,.65,fetch05);
  slopes+=vec2(.0031,.008)*surge05*(.4+.6*capillary05)*fetch05;
 }
 foam=0.;
 if(rippleDetail>.5){
  vec2 narrow=texture2D(waveMap,p*vec2(.43,.74)+vec2(.046,-.022)*t).gb-.5;
  slopes+=narrow*.031*calm*fine;
  if(dist<162.)slopes+=hydroWake(p,t,foam);
 }
 return normalize(vec3(slopes.x,1.,slopes.y));
}
`
export const waterColour=`
 vec3 v=cameraPosition-vWorld;
 float dist=length(v);
 v/=max(.0001,dist);
 vec3 relative=lodEye-vWorld;
 float nearby=length(relative);
 float aerial=smoothstep(146.,1320.,max(0.,lodEye.y));
 float bank=texture2D(shallows,vec2(vWorld.x,-vWorld.z)/6144.+.5).r;
 ${breezeSample}
 float foam;
 vec3 n=currentNormal(vWorld.xz,nearby,bank,fetch05,foam);
 n=normalize(mix(n,vec3(0,1,0),aerial*.95));
 vec3 ref=reflect(-v,n);
 float f=clamp(dot(n,v),0.,1.);
 // The reflection target stores a clipped camera mirrored across y=0,
 // not a vertically flipped copy of the main view. Sample in its own space.
 vec2 uv=proj.xy/max(proj.w,.0001)*.5+.5;
 vec2 flow=(mat3(viewMatrix)*vec3(n.x,0.,n.z)).xy;
 flow.y+=(-viewMatrix[0].z*n.x-viewMatrix[2].z*n.z)*.78;
 vec2 delta=flow*vec2(.128,.42)*mix(1.,.34,smoothstep(60.,300.,nearby));
 delta*=mix(1.,.12,smoothstep(18.,74.,cameraPosition.y));
 uv+=delta;
 vec3 mirror=texture2D(reflection,clamp(uv,.001,.999)).rgb;
 float margin=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
 if(margin<.023||overhead>.5||reflEnabled<.5){
  vec3 sky=heavens(vec3(ref.x,abs(ref.y),ref.z));
  mirror=mix(sky,mirror,smoothstep(-.01,.022,margin)*reflEnabled*(1.-overhead));
 }
 // Schlick response in a moderately turbid lake. Compute the transmission
 // and environmental reflection in approximate optical energy, not RGB sum.
 float fres=.089+.837*pow(1.-f,4.12);
 float swell=texture2D(waveMap,vWorld.xz*.0032+clockTime*.001).b;
 vec2 p=vWorld.xz+vec2(.021,-.039)*clockTime;
 float veil=texture2D(grainTex,p*.009).r;
 float basin=smoothstep(.0,.72,bank);
 vec3 body=lakeColor*(.79+.19*swell+.20*n.z+.41*n.x+.14*veil);
 vec3 sand=vec3(.21,.366,.295)*(.81+.16*veil+.13*swell);
 sand=mix(sand,vec3(.052,.124,.145),night);
 body=mix(sand,body,.38+.62*basin);
 body+=vec3(.021,.038,.021)*overhead*(1.-night);
 float nearShore=(1.-smoothstep(.0,.25,bank))*(1.-night);
 vec3 scatter=mix(vec3(.018,.024,.026),vec3(.052,.061,.029),nearShore);
 vec3 water=body*body+scatter*(.23-.18*night);
 vec3 result=sqrt(max(vec3(0.),mix(water,mirror*mirror*vec3(.89,.953,.974),fres)));
 float s=clamp(dot(ref,sun),0.,1.);
 float trail=pow(s,410.)*.24+pow(s,7630.)*1.58+pow(s,98.)*.043;
 result+=mix(vec3(1.1,.81,.5),vec3(.78,.92,1.),night)*trail*(.8+.18*gold);
 ${waterRelight05}
 float hazeAmount=(1.-exp(-max(0.,dist-39.)*hazeDensity*.48))*(1.-overhead);
 result+=vec3(.88,.961,1.)*foam*(.75-.29*night);
`
