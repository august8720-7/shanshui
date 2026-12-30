// Candidate B02r. Shade the actually exposed authored paving instead of
// just the older substrate. Scoped to named paths with their prior pins.
// Existing individual ashlar tiles, UV plates, colours, cap heights, joints
// and relief still provide the whole structure of these stone decks.
import {atPath} from '../dot03-heritage/anchors.js'
export const wearPlans=new Map([
 ['duan',[[121],-.16]],
 ['bai',[[119,133],.16]],
 ['su',[[136,137,138,139,140,141,142,143,144],.25]],
 ['xiling',[[118],.04]],
 ['chang',[[3325],.29]],
 ['ji',[[3570],-.13]],
 ['west',[[278,279,282,283],.06]],
 ['fish',[[1596],-.17]]
])
const limit=20
function inHull(e,x0,z0,x1,z1,pad){
 return Math.max(e.x,e.bx)>=x0-pad&&Math.min(e.x,e.bx)<=x1+pad&&Math.max(e.z,e.bz)>=z0-pad&&Math.min(e.z,e.bz)<=z1+pad
}
export function pinnedBands(w,id,mesh){
 const spec=wearPlans.get(id)
 if(!spec||!mesh.isMesh||!mesh.geometry?.attributes?.position||mesh.isInstancedMesh)return null
 const p=mesh.geometry.getAttribute('position')
 let X0=Infinity,Z0=Infinity,X1=-Infinity,Z1=-Infinity
 for(let j=0;j<p.count;j++){
  X0=Math.min(X0,p.getX(j));X1=Math.max(X1,p.getX(j))
  Z0=Math.min(Z0,p.getZ(j));Z1=Math.max(Z1,p.getZ(j))
 }
 // Local tile builders in Dot03 use world coordinates. Artist-tab
 // translations, rotations and instances keep their prior material.
 if(mesh.position.lengthSq()>1e-10||mesh.rotation.x||mesh.rotation.y||mesh.rotation.z||mesh.scale.x!==1||mesh.scale.y!==1||mesh.scale.z!==1)return null
 const [refs,tone]=spec,rows=[]
 for(const ix of refs){
  const a=atPath(w,ix)
  if(!a)continue
  for(const e of a.segments)if(inHull(e,X0,Z0,X1,Z1,a.w*.5+2))
   rows.push([e.x,e.z,e.bx,e.bz,a.w*.5,ix])
 }
 const n=Math.min(rows.length,limit)
 if(!n||rows.length>limit)return null
 const bands=new Float32Array(limit*4),wide=new Float32Array(limit)
 for(let i=0;i<n;i++){
  bands.set(rows[i].slice(0,4),i*4);wide[i]=rows[i][4]
 }
 return {rows:rows.map(p=>p[5]), uniforms:{
  xh05Bands:{value:bands},xh05BandsHalf:{value:wide},xh05WearSetup:{value:[n,tone,.30,0]}
 }}
}
export const wearHead=`
uniform vec4 xh05Bands[20];
uniform float xh05BandsHalf[20];
uniform vec4 xh05WearSetup;
vec3 xh05Footwork(vec3 pt,vec3 n,vec3 old,float dist,out float h){
 float intensity=1.-smoothstep(71.,163.,dist);
 if(intensity<.0001||abs(n.y)<.49){h=0.;return old;}
 float relative=1e6,u=0.,s=0.,v=0.;
 for (int i=0;i<20;i++){
  if(float(i)>=xh05WearSetup.x)break;
  vec4 q=xh05Bands[i];
  vec2 a=pt.xz-q.xy,d=q.zw-q.xy;
  float t=clamp(dot(a,d)/max(.0001,dot(d,d)),0.,1.);
  vec2 r=a-t*d;
  float local=length(r)/xh05BandsHalf[i];
  if(local<relative){
   relative=local;u=t*length(d);s=r.x*.481+r.y*.519;v=dot(r,vec2(-d.y,d.x))/max(.001,length(d));
  }
 }
 float cover=(1.-smoothstep(.889,1.025,relative))*intensity*smoothstep(.49,.91,abs(n.y));
 if(cover<.0001){h=0.;return old;}
 // A gradual weather gradient and cut texture underneath the original
 // mortar. No hard frame or circular mark follows the path.
 float weather=texture2D(grainTex,pt.xz*.048+vec2(.442,.274)).r;
 float mineral=texture2D(grainTex,pt.xz*.477+vec2(.317,.272)).g;
 float dust=texture2D(grainTex,pt.xz*1.566+vec2(.631,.783)).b;
 float peen=texture2D(grainTex,pt.xz*3.18+pt.y*.298).r;
 float damp=texture2D(grainTex,pt.xz*.098+pt.y*.017).b;
 float step=1.-smoothstep(.09,.72,abs(relative+(.5-mineral)*.163));
 float tread=smoothstep(.32,.79,weather*.66+mineral*.34)*step;
 float lip=smoothstep(.57,.93,relative+(.5-damp)*.14);
 float blot=smoothstep(.19,.78,damp*.74+mineral*.26)*(.45+.55*lip);
 float channel=smoothstep(.68,.93,damp*.58+mineral*.42)*lip*.72;
 float terrain=(1.-smoothstep(.136,.7,pt.y))*.41;
 vec3 colour=old*(.912+.207*(weather-.49)+.147*(mineral-.5)+.061*(peen-.5)+.061*(dust-.51)+.043*tread);
 colour=mix(colour,colour*vec3(.769,.823,.851),blot*(.36+.18*terrain)+.26*channel);
 colour+=vec3(.048,.040,.024)*tread*(.601+xh05WearSetup.y)*(.78+.21*mineral);
 colour*=1.-.076*lip;
 h=(.0014*dust+.00068*peen-.0027*blot+.0021*tread)*cover;
 return mix(old,colour,cover*.95);
}
`;
export const wearMain=`
 float xh05WearBump=0.;
 albedo=xh05Footwork(vWorld,n,albedo,distanceToEye,xh05WearBump);
 n=xh05Relief(n,vWorld,xh05WearBump,.101);
`;

