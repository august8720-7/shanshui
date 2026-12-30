// One variant of the host shader restricted to our painted and carved trim.
// Its view, depth, near-cut, shadow, weather and lamp uniforms are the host's
// own live objects. No global onBeforeCompile hook or material replacement.
import {ShaderMaterial} from 'three'

const relief=`
 vec4 xhCraft=vec4(.0);
 // Two camera-stable spatial scales, smooth falloff, no animated noise.
 // Vertical cedar fibres turn gently with the hewn edge. Darker grey tiles
 // and stone receive a cooler, non-directional pore and a mild edge scuff.
 {
  vec3 B=abs(n);
  vec2 q=mix(vWorld.zy,vWorld.xy,step(B.x,B.z));
  q=mix(q,vWorld.xz,step(max(B.x,B.z),B.y));
  float depthFade=1.-smoothstep(21.,72.,distanceToEye);
  float timber=smoothstep(.038,.154,vColor.r-vColor.g)*(1.-smoothstep(.61,.907,vColor.r));
  float metal=smoothstep(.15,.28,vColor.r-vColor.b)*smoothstep(.44,.78,vColor.g);
  timber*=1.-metal;
  float glazed=clamp(1.-timber-metal,0.,1.);
  float pale=dot(vColor,vec3(.265,.672,.063));
  float fireClay=glazed*(1.-smoothstep(.291,.593,pale));
  xhCraft=vec4(metal,fireClay,timber,1.-smoothstep(23.,117.,distanceToEye));
  vec3 mottle=texture2D(grainTex,q*.436).rgb;
  vec2 uvCedar=vec2(q.x*.724+.019*mottle.r,q.y*.097+.021*mottle.g);
  vec2 uvRock=vec2(q.x*.87-q.y*.146,q.y*.91+q.x*.146);
  vec3 chip=texture2D(grainTex,mix(uvRock,uvCedar,timber)*2.76).rgb;
  float sediment=clamp(.494*(mottle.g-.48)+.336*(chip.r-.48)+.289*(chip.g-.48),-.32,.34);
  float undercut=smoothstep(.12,.77,-n.y);
  float damp=(1.-smoothstep(.55,1.94,vWorld.y+mottle.r*.45))*glazed;
  vec3 clay=albedo*(.967+.381*sediment-.064*undercut);
  clay=mix(clay,clay*vec3(.824,.873,.77),damp);
  vec3 timberTone=mix(clay,clay*vec3(1.077,1.046,1.016),timber*chip.g);
  vec3 aged=mix(timberTone,timberTone*vec3(.78,.89,.81),metal*smoothstep(.435,.749,mottle.b));
  albedo=mix(albedo,aged,depthFade);
  vec3 dx=vec3(.0,1.,.0)-n*n.y;
  dx+=vec3(1.,.0,.0)*(1.-smoothstep(.03,.16,dot(dx,dx)));
  dx=normalize(dx+1.e-6);
  vec3 dy=cross(n,dx);
  n=normalize(n+(.123*glazed+.06*timber+.026*metal)*depthFade*
    (dx*(chip.b-.5)+dy*(chip.g-.5)));
 }
`
// No screen-space noise: the lacquer sheen follows the camera, whereas
// the oxide and relief stay fixed in the workshop's world-space timber.
const lustre=`
 {
  float copper=xhCraft.x,glaze=xhCraft.y,varnish=xhCraft.z,activeDistance=xhCraft.w;
  vec3 reflectedView=reflect(-view,n);
  float facing=clamp(dot(n,view),0.,1.);
  float edge=pow(1.-facing,4.37);
  float skyWeight=smoothstep(-.08,.68,reflectedView.y);
  float surface=.024+.052*glaze+.076*varnish+.156*copper;
  float variance=dot(fwidth(n),fwidth(n));
  float spread=exp2(-min(3.,variance*4.3));
  float exponent=(17.+37.*glaze+74.*varnish+123.*copper)*(.38+.62*spread);
  float glint=pow(clamp(dot(reflectedView,lightDir),.001,1.),exponent);
  float coat=activeDistance*(1.-.84*night);
  vec3 upper=mix(haze,vec3(.634,.737,.722),.42*skyWeight);
  vec3 alloy=mix(vec3(1.),vec3(1.,.797,.481),copper);
  vec3 fine=upper*alloy*(.152+.772*sh)*(.251+.668*skyWeight)*surface*(.048+.783*edge);
  col+=coat*(fine+sunColor*alloy*sh*glint*(.009+surface*.31)*(.44+.56*spread));
 }
`
export function finish(m,options={}){
 const tag='float diff=clamp(dot(n,lightDir),0.,1.);'
 const source=m?.fragmentShader??''
 if(options.finish===false||!m?.isShaderMaterial||!m.uniforms?.grainTex?.value||source.split(tag).length!==2)return null
 const at='col+=lampColor*emission;'
 let fragmentShader=source.replace(tag,relief+tag)
 if(options.lustre!==false&&source.split(at).length===2)fragmentShader=fragmentShader.replace(at,lustre+at)
 const mat=new ShaderMaterial({
  side:m.side,defines:{...m.defines},uniforms:{...m.uniforms},
  vertexShader:m.vertexShader,fragmentShader
 })
 mat.name='湖上造物 / 釉瓦与栗木'
 return mat
}
