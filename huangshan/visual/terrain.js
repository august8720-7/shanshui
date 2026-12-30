import {massifHeader,massifColour} from './mountain-rock.js'
import {bindFinish,reliefGL,humusGL} from './alpine-finish.js'
import {ridgeAir} from './ridge-air.js'
import {mountainFinish} from './mountain-finish.js'
import {winterMoss} from './needle-rug.js'
import {exposedFace} from './granite-shade.js'
import {soilContact} from './soil-contact.js'
import {roadGrade} from './terrain-grade.js'
import {volumeField,vapourGL} from './vapour.js'
import {farMountains,mountainAir} from './terrain-apron.js'
import {forestHorizon} from './forest-horizon.js'
import {airModel,skyModel} from './sky-model.js'
import { pineBelt } from './terrain-forest.js'
// The immutable DEM is the source of route elevations. Tiny visual cuts only
// isolate a shoulder where the rounded grid would poke through the stair deck.
// Rock joints, pines and morning haze are artistic, not surveyed scene attributes.
export async function terrain({T,scene,geo,onProgress}){
const asset=name=>new URL('./terrain-'+name,import.meta.url)
const loader=new T.TextureLoader(), tex=name=>loader.loadAsync(asset(name+'.webp').href)
let loaded=0
const assets=[
  fetch(asset('grid.bin')).then(res=>{if(res.ok===false)throw Error('缺少地形文件（'+res.status+'）');return res.arrayBuffer()}).then(a=>new Float32Array(a)),
  tex('bedrock'),tex('litter'),tex('radiance'),tex('lingpine'),tex('sentinel-map'),tex('sun'),tex('joints'),tex('fabric'),tex('crowns'),tex('scales'),tex('quartz'),tex('lichen'),tex('duff'),tex('plate'),
  fetch(asset('apron.bin')).then(res=>{if(res.ok===false)throw Error('缺少地形文件（'+res.status+'）');return res.arrayBuffer()}).then(a=>new Int16Array(a)),
  fetch(asset('vapour.bin')).then(res=>{if(res.ok===false)throw Error('缺少地形文件（'+res.status+'）');return res.arrayBuffer()}),
  fetch(asset('cut.bin')).then(res=>{if(res.ok===false)throw Error('缺少地形文件（'+res.status+'）');return res.arrayBuffer()}).then(a=>new Float32Array(a))
]
const [data,bedrock,litter,radiance,pines,satellite,atlas,joints,fabric,crowns,scales,quartz,lichen,duff,plate,apron,vapour,cut]=await Promise.all(assets.map(p=>p.then(v=>{onProgress?.(++loaded,assets.length);return v})))
const n=Math.floor(Math.sqrt(data.length)),g=data.subarray(0,n),h=data.subarray(n),R=g[n-1]
if(h.length!==n*n||R!==11826)throw Error("高程数据不完整")
const limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
function index(v){
  let a=0,b=n-1
  while(b-a>1){const m=(a+b)>>1;if(v>=g[m])a=m;else b=m}
  return a
}
function height(x,z){
 const i=index(x),j=index(z),id=j*n+i
 const u=limit((x-g[i])/(g[i+1]-g[i])),v=limit((z-g[j])/(g[j+1]-g[j]))
 return (u+v<=1)?h[id]*(1-u-v)+h[id+1]*u+h[id+n]*v:
   h[id+n+1]*(u+v-1)+h[id+n]*(1-u)+h[id+1]*(1-v)
}
// Surface masks remain linear; sRGB artwork is authored directly in display space.
const lite=(navigator.deviceMemory||8)<=4 || (navigator.hardwareConcurrency||8)<=4 || matchMedia('(max-width: 620px)').matches
const finish=bindFinish(T,lite,quartz,lichen,duff,plate,joints)
for(let a of [bedrock,litter]){a.wrapS=a.wrapT=T.RepeatWrapping;a.anisotropy=a===litter&&!lite?2:1}
scales.wrapS=scales.wrapT=crowns.wrapS=crowns.wrapT=joints.wrapS=joints.wrapT=T.RepeatWrapping;scales.anisotropy=joints.anisotropy=lite?1:2;fabric.anisotropy=crowns.anisotropy=1
radiance.anisotropy=1;satellite.anisotropy=lite?1:4;atlas.anisotropy=lite?1:2
scene.background=new T.Color(0xe9ecec)
scene.fog=new T.FogExp2(0xacc2cd,.00022)
const ambient=new T.HemisphereLight(0xdbeafa,0xb2b3ac,1.463)
const key=new T.DirectionalLight(0xffe7bd,3.034)
// The day key uses azimuth/elevation embedded with the 2026-12-01 observation.
const V=(...a)=>new T.Vector3(...a),degree=Math.PI/180
const solar=V(),sunUniform={value:solar},dawnUniform={value:0}
function direction(azimuth,elevation){
 const X=azimuth*degree,Y=elevation*degree
 solar.set(Math.sin(X)*Math.cos(Y),Math.sin(Y),-Math.cos(X)*Math.cos(Y))
}
direction(164.0982,36.3312)
key.position.copy(solar);scene.add(ambient,key)
const group=new T.Group(),clouds=new T.Group(),forest=new T.Group();scene.add(group,clouds,forest)
group.name='黄山｜Copernicus GLO-30'
clouds.name='云海｜示意·图层可关'
forest.name='黄山松与林下植被｜示意'
const artLayer={value:0,get powder(){return uniforms.hsRime?.value??0}}
const trees=pineBelt({T,geo,height,forest,pines,radiance,lite,atlas,sunUniform,dawnUniform,layer:artLayer})
const soil=soilContact(T,lite)
const uniforms={
 ...finish,uScales:{value:scales},uCrowns:{value:crowns},uFabric:{value:fabric},uJoints:{value:joints},uRoot:{value:soil.mask},uRootBox:{value:soil.view},
 hsVapour:{value:volumeField(T,vapour)},
 uSun:sunUniform,uDawn:dawnUniform,uS2:{value:satellite},uAtlas:{value:atlas},
 uLayer:artLayer,uRock:{value:bedrock},uFloor:{value:litter},uTerrain:{value:radiance},
 uTime:{value:0},uHaze:{value:1},uAlt:{value:0},
 uCourt:{value:1},uShadow:{value:trees.mask},uOrigin:{value:trees.center},
}
const outerForest=forestHorizon({T,scene,n,g,h,trees,pines,lite,uniforms})
const periphery=farMountains({T,scene,uniforms,airModel,vapourGL,lite,g,h,n,grid:apron})
const atmosphere=airModel
const sky=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
 defines:lite?{HS_ECONOMY:1}:{},side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,uniforms,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:atmosphere+vapourGL+skyModel
}))
sky.frustumCulled=false;sky.renderOrder=8000;scene.add(sky)
const mat=new T.ShaderMaterial({
 uniforms,defines:lite?{HS_ECONOMY:1}:{},toneMapped:false,
 vertexShader:`
 varying vec3 p,N;
 varying vec2 uv0;
 void main(){
   p=position;N=normal;uv0=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:atmosphere+ridgeAir+mountainAir+vapourGL+`
 varying vec3 p,N;
 varying vec2 uv0;
 ${massifHeader}
 ${reliefGL}
 uniform sampler2D hsDuff;
 uniform sampler2D uFloor,uTerrain,uShadow,uAtlas,uS2,uRoot;
 uniform vec3 uRootBox;
 uniform vec2 uOrigin;
 uniform float uCourt;
 const mat2 swivel=mat2(.82,.572,-.572,.82);
 float sat(float v){return clamp(v,0.,1.);}
 // Integrate a thin, height-limited layer along each ground ray. Because
 // only the DEM shader receives it, paths, people and stations draw cleanly.
 vec3 originalAir(vec3 col,vec3 d,float r){
  float high=smoothstep(180.,11000.,uAlt);
  float run=length(p.xz-cameraPosition.xz);
  float a=min(1.,run/(5800.+high*17700.));
  float depth=smoothstep(0.,1.,a);
  float low=1.-smoothstep(590.,1640.,p.y);
  float t=sat(.008*high+(.653-.491*high)*depth+(.124-high*.074)*low*smoothstep(380.,3200.,r));
  t*=1.-uLayer*.73;
  float sunward=pow(max(0.,dot(d,sun)),7.);
  t+=uDawn*(.408*sunward+.054)*smoothstep(200.,3300.,run);
  vec3 edge=edgeSky(d),sky=mix(vec3(.53,.669,.746),edge,smoothstep(1600.,7500.,run));
  sky=mix(sky,mix(vec3(.354,.474,.622),vec3(1.,.719,.447),sunward),uDawn*.78);
  col=mix(col,sky,min(.91,t));
  if(uHaze>.0 && r>180.){
   float delta=max(1.,cameraPosition.y-p.y);
   float y=885.+uDawn*257.;
   float crossing=sat((cameraPosition.y-y)/delta);
   vec2 shore=mix(cameraPosition.xz,p.xz,crossing);
   vec2 drift=vec2(uTime*2.23,uTime*.58);
   vec2 v=(shore+drift)*vec2(.000124,.000172);
   float billow=texture2D(uRock,v).a*.67+texture2D(uRock,swivel*v*2.27).a*.33;
   float top=782.+billow*324.+uDawn*267.;
   float cover=smoothstep(.416,.745,billow)*smoothstep(0.,300.,top-p.y);
   float eye=smoothstep(735.,1240.,cameraPosition.y);
   float fade=smoothstep(180.,1250.,r);
   vec3 rim=mix(vec3(.679,.772,.842),vec3(1.,.956,.896),smoothstep(.35,.81,billow));
   #ifndef HS_ECONOMY
    float w=texture2D(uRock,v*4.63+vec2(.07)).a;
    rim+=(w-.5)*.104;

    // Light and shadow are read from the same height field as the fog bank.
    // Preserve cover and the old opacity. Ridges, lifts and roads are not
    // masked or raised; the extra relief is entirely on existing clouds.
    vec2 sunwardUv=normalize(sun.xz+vec2(.0001))*.027;
    float towards=texture2D(uRock,v+sunwardUv).a;
    float backs=texture2D(uRock,v-sunwardUv).a;
    float lightFacet=clamp(.51+.61*(backs-towards)+.25*(billow-.532)+.241*(w-.519),.0,1.);
    vec3 blueSnow=vec3(.553,.681,.808)+.057*(1.-sunward);
    vec3 silver=vec3(.983,.961,.894)+vec3(.051,.022,-.021)*sunward;
    float border=smoothstep(.14,.849,lightFacet);
    vec3 volume=mix(blueSnow,silver,border);
    volume+=.106*(w-.531)+.076*(billow-.507);
    rim=mix(rim,volume,.826);


    // A more diffuse upper wisp decorates low saddles while keeping ridges clear.
    cover+=.093*smoothstep(.47,.77,w)*smoothstep(0.,225.,1270.-p.y);
   #endif
   if(uDawn>.02){
     vec2 q=shore/1300.+drift*.00064;
     float bank=texture2D(uRock,q*.613+vec2(.06)).a;
     float whiff=texture2D(uRock,swivel*q*2.413).a;
     float ridge=smoothstep(110.,640.,1300.+(bank-.5)*255.-p.y);
     float lowBank=smoothstep(920.,1530.,cameraPosition.y)*ridge;
     float grain=(bank-.5)*.136+(whiff-.47)*.138;
     rim=mix(vec3(.49,.592,.704),vec3(1.,.851,.644),.31+.69*sunward)+grain;
     cover=max(cover,lowBank*(.96+grain));
   }
   float thick=mix(.713-high*.263,.91,uDawn)*(1.-uLayer*.82);
   col=mix(col,rim,min(.91,thick*cover*eye*fade));
  }
  float span=max(abs(p.x),abs(p.z));
  float fall=smoothstep(7620.,11780.,span);
  // The far annulus uses ground range. Using slant distance here
  // creates a high-altitude brightness step along the shared edge.
  if(fall>0.)col=mix(col,distanceStudy(p,d,run,normalize(N)),fall);
  return col;
 }
 vec3 air(vec3 col,vec3 d,float r){
   if(uLayer>.5)return originalAir(col,d,r);
   vec4 sky=hsAerial(p,d,r);
   vec3 lit=mix(col,sky.rgb,sky.a);
   vec4 veil=hsBasinVeil(p,d,r);
   lit=mix(lit,veil.rgb,veil.a);
   float span=max(abs(p.x),abs(p.z));
   float handover=smoothstep(7890.,11780.,span);
   if(handover>.0)lit=mix(lit,distanceStudy(p,d,length(p.xz-cameraPosition.xz),normalize(N)),handover);
   return lit;
 }
 void main(){
   vec3 n=normalize(N),v=p-cameraPosition;
   float r=length(v);
   // Ground fragments under the stone forecourt are clipped only while
   // this model is visible. The authoritative DEM and height() stay intact.
   if(uCourt>.5 && r<580. && abs(p.x+195.)<8. && abs(p.z+298.)<8.){
     vec2 frm=p.xz+vec2(199.435,296.48);
     vec2 porch=vec2(dot(frm,vec2(-.15234578,-.98832725)),dot(frm,vec2(.98832725,-.15234578)));
     bool slab=porch.y>.082&&porch.y<4.689&&abs(porch.x)<3.87;
     bool flank=porch.x>1.392&&porch.x<3.792&&porch.y>4.39&&porch.y<11.928;
     if(slab||flank)discard;
   }
   vec3 rad=texture2D(uTerrain,uv0).rgb;
   vec2 xz=p.xz;
   // TCI has a smaller crop than the DEM. Outside that texture's footprint we
   // fade into the original terrain treatment, never stretch or mirror the tile.
   vec2 su=.5+xz*vec2(1.,-1.)/22600.;
   vec3 observed=texture2D(uS2,su).rgb;
   vec3 horizon=texture2D(uAtlas,uv0).rgb;
   float valid=1.-smoothstep(11020.,11290.,max(abs(xz.x),abs(xz.y)));
   float opening=mix(horizon.r,horizon.g,uDawn)*79.-5.;
   float oblique=smoothstep(-1.25,1.98,degrees(asin(sun.y))-opening);
   float bare=mix(.42,horizon.b,valid);
   float luma=dot(observed,vec3(.284,.603,.113));
   float substrate=smoothstep(.28,.59,luma)/(1.+4.2*abs(observed.g-observed.r));

   vec4 region=texture2D(uRock,swivel*xz/1046.);
   vec4 outcrop=texture2D(uRock,(xz+vec2(.16,-.19)*p.y)/145.);
   float slope=1.-n.y;
   // Propensity for exposure is tied to the DEM's facet, ridgeline and altitude.
   float rough=(region.g-.5)*.10+(outcrop.g-.5)*.098;
   float exposure=slope+.041*smoothstep(1330.,1820.,p.y)+.033*(rad.g-.5)+rough;
   float stone=smoothstep(.192,.419,exposure+.101*bare-.062*(1.-bare));
   stone=mix(stone,max(stone,.74*substrate),bare*smoothstep(690.,1360.,p.y));
   float sunlit=sat(dot(n,normalize(sun))+.04);
   float illum=sunlit*(.114+.886*oblique);
   // Only a fraction of the measured steep facet contributes near trails.
   float shelf=(1.-smoothstep(66.,156.,r))*smoothstep(.076,.34,slope)*(1.-uLayer)*(1.-uDawn*.84);
   vec3 xPlane=normalize(cross(dFdx(p),dFdy(p)));
   vec3 surfN=normalize(mix(n,xPlane*sign(dot(xPlane,n)),shelf*.31));
   illum=mix(illum,clamp(dot(surfN,sun)+.04,0.,1.)*(.114+.886*oblique),shelf);

   float edge=pow(max(0.,1.-dot(-normalize(v),n)),3.);
   float bounce=.27+.47*rad.g+.26*rad.b;
   float shade=.735+(.21*rad.g+.115*rad.b);
   float wd=smoothstep(260.,1260.,p.y);
   vec3 green=mix(vec3(.254,.336,.198),vec3(.126,.238,.197),wd);
   green=mix(green,vec3(.364,.393,.251),sat((region.g-.36)*1.25+.112*rad.g+.187*bare));
   vec3 rock=mix(vec3(.343,.36,.374),vec3(.593,.579,.531),sat(.78*region.g+.25*outcrop.g+.21*rad.g));
   // Triplanar cliff bands. Weighting by the smoothed DEM normal keeps joints
   // vertical around a spur instead of stretching the original plan texture.
   vec2 bend=vec2(region.g-.5,outcrop.g-.5)*vec2(19.,8.);
   vec2 cliffU=vec2(xz.x+.052*p.y,p.y*.81+xz.y*.065)+bend;
   vec2 cliffV=vec2(xz.y-.053*p.y,p.y*.78-xz.x*.065)-bend;
   float strata=outcrop.r-.5;
   if(r<5400.){
     float w=abs(n.z)/(abs(n.z)+abs(n.x)+.02);
     strata=mix(texture2D(uRock,cliffV/128.).r,texture2D(uRock,cliffU/104.).r,smoothstep(.21,.79,w))-.5;
   }
   vec4 nearR=texture2D(uRock,(xz+vec2(.161,.117)*p.y)/63.);
   float details=1.-smoothstep(1210.,5200.,r);
   rock+=vec3(1.,.974,.894)*((strata*.89+(nearR.r-.5)*.266)*details+(outcrop.g-.5)*.15);
   green*=.96+(outcrop.g-.5)*.39+(nearR.b-.46)*.74*details;
   // Canopy highlights provide a gradual handoff to real instanced trees.
   vec3 base=mix(green,rock,stone);
   if(r<440.){
    float close=1.-smoothstep(110.,440.,r);
    vec2 a=xz+vec2(.173,-.21)*p.y;
    vec4 s=texture2D(uRock,swivel*a/16.);
    vec3 lit=texture2D(uFloor,a/5.48).rgb;
    float lichen=smoothstep(.242,.678,.35*s.g+.44*nearR.g+.21*lit.g);
    vec3 ground=mix(vec3(.302,.239,.169),vec3(.218,.294,.168),lichen);
    ground=mix(ground,vec3(.316,.264,.202),.296*bare);
    float chips=smoothstep(.455,.677,lit.b*.58+.42*s.r);
    ground=mix(ground,vec3(.462,.44,.396),sat(.247*chips+.17*(1.-lichen)));
    float grain=1.-smoothstep(16.,97.,r);
    ground+=(lit.r-.49)*(.14+.174*grain)+(s.r-.50)*.109+(s.g-.46)*.076+(nearR.g-.49)*.094;
    #ifndef HS_ECONOMY
      vec3 grit=texture2D(uFloor,swivel*a/1.792).rgb;
      ground+=(grit.r-.5)*.242*(1.-smoothstep(9.,53.,r));
    #endif
${exposedFace}
${winterMoss}
${humusGL}
   }
   // Display-referred morning lighting: warm directional light, cool skylight
   // and shadow contact. The procedural sun is not an observation or forecast.
   vec3 col=base*(vec3(.508,.65,.783)*shade+vec3(.866,.718,.49)*illum);
   col+=vec3(.035,.048,.066)*(1.-illum)*bounce;
   col+=vec3(.096,.086,.055)*smoothstep(.67,.96,rad.g)*illum;
   col+=vec3(.038,.05,.057)*edge;
   col*=1.-.123*stone*illum;
   // TCI broad colour and illumination blend. Never displace the DSM, route or any model.
   vec3 corrected=observed*vec3(.92,1.037,1.115);
   float dark=smoothstep(.0,.245,luma);
   corrected+=vec3(.047,.088,.126)*(1.-dark)+vec3(.011,.021,.029);
   corrected=mix(corrected,vec3(.114,.187,.163)+green*.32,.146*(1.-bare));
   corrected+=vec3(.05,.039,.019)*illum*rad.g;
   corrected*=.922+.153*rad.g;
   float coverage=smoothstep(145.,1300.,r)*valid;
   col=mix(col,corrected,coverage*(.679+.144*smoothstep(1310.,3400.,r)));
   if(uDawn>.02){
     float sunPower=smoothstep(-.075,.135,sun.y);
     vec3 shade=vec3(.409,.571,.759)*(.808+.424*sunPower);
     vec3 early=base*shade+vec3(.042,.056,.091)*bounce;
     early+=(base*vec3(.887,.516,.175)+vec3(.192,.094,.026))*sunPower*oblique*(.16+max(0.,dot(n,sun)));
     early=mix(early,early*(corrected+.672),coverage*.657);
     col=mix(col,early,uDawn);
   }
${massifColour}
   float patinaHint=(.591*(region.g-.5)+.409*(outcrop.r-.5));
${mountainFinish}
   if(uLayer<.5&&r<188.){
      // Reflectance of a near hill: light over the same reconstructed slope
      // and a soft sap/mica distribution. Each world patch is stable while
      // turning. Existing outcrop, needles, rocks, and cliffs decide exposure.
      vec2 shape=xz*.142;
      float wave=.478*sin(shape.x+.824*shape.y+.72*sin(shape.y*1.337))
                +.327*sin(shape.y*1.714-.463*shape.x+.74*sin(shape.x*.79))
                +.225*cos(shape.x*2.95+.227*shape.y);
      float daylight=oblique*smoothstep(.07,.866,dot(surfN,sun));
      float near=1.-smoothstep(67.,188.,r);
      float moss=clamp(.481+.51*wave+.17*nearR.b-.274*stone,.0,1.);
      float freckle=smoothstep(.443,.729,nearR.g+.183*wave+.086*substrate);
      vec3 cold=vec3(.804,.915,.891),gold=vec3(1.20,1.184,.982);
      vec3 spruce=mix(cold,gold,moss*daylight);
      float chalk=smoothstep(.077,.22,slope)*smoothstep(.237,.681,bare+.144*wave);
      col*=mix(vec3(1.),mix(spruce,vec3(.939,.962,.927),chalk),
          near*.822*(1.-.69*uDawn));
      col+=near*daylight*vec3(.043,.035,.012)*(.33+.67*freckle)*(1.-.60*stone)*(1.-uDawn);
      float crest=clamp((surfN.y-n.y)*.623+(dot(surfN,sun)-dot(n,sun))*1.65,-.23,.17);
      col*=1.+crest*near*(.47+.53*chalk);
   }
   col=mix(col,observed,uLayer*smoothstep(95.,434.,r)*valid);
   if(r<250.){
      vec2 point=(xz-uOrigin)*vec2(1.,-1.)/480.;
      float fade=smoothstep(.396,.49,max(abs(point.x),abs(point.y)));
      float ink=mix(texture2D(uShadow,.5+point).r,1.,fade);
      // Keep diffuse colour in shade when canopy contact and depth overlap.
      vec3 needles=vec3(.289+.711*ink,.371+.629*ink,.453+.547*ink);
      col*=mix(vec3(1.),needles,1.-smoothstep(145.,250.,r));
   }
   if(r<69.){
      vec2 rp=(xz-uRootBox.xy)/uRootBox.z;
      if(max(abs(rp.x),abs(rp.y))<.50){
          float cover=1.-texture2D(uRoot,.5+rp).r;
          col*=1.-cover*vec3(.83,.79,.795);
          col+=vec3(.005,.008,-.008)*cover;
      }
   }
   col=air(col,normalize(v),r);
   if(uDawn>.01&&uHaze>.01){
      float jitter=hsCloudPhase(gl_FragCoord.xy);
      vec4 cloud=cloudPass(p,uSun,uTime,jitter);
      col=mix(col,cloud.rgb,cloud.a);
   }
   gl_FragColor=vec4(col,1.);
 }`
})
const main=new T.BufferGeometry(),pos=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),idx=new Uint32Array((n-1)*(n-1)*6)
for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
 let l=i+j*n;pos[l*3]=g[i];pos[l*3+1]=h[l];pos[l*3+2]=g[j]
 uv[l*2]=.5+g[i]/(2*R);uv[l*2+1]=.5-g[j]/(2*R)
 if(i<n-1&&j<n-1){idx[k++]=l;idx[k++]=l+n;idx[k++]=l+1;idx[k++]=l+1;idx[k++]=l+n;idx[k++]=l+n+1}
}
main.setAttribute('position',new T.BufferAttribute(pos,3));main.setAttribute('uv',new T.BufferAttribute(uv,2));main.setIndex(new T.BufferAttribute(idx,1));main.computeVertexNormals()
const ground=new T.Mesh(main,mat);group.add(ground)
// For street-level views, split the same triangles into cullable blocks, no LOD cracks.
const local=new T.Group();local.visible=false;group.add(local)
const grade=roadGrade({T,local,main,mat,n,g,R,cut})
for(let a=0;a<n-1;a+=66)for(let b=0;b<n-1;b+=66){
 let i1=Math.min(n-1,a+66),j1=Math.min(n-1,b+66)
 let geom=new T.BufferGeometry(),ii=[],mini=new T.Vector3(g[a],170,g[b]),maxi=new T.Vector3(g[i1],1850,g[j1])
 for(let j=b;j<j1;j++)for(let i=a;i<i1;i++){
  let l=j*n+i;ii.push(l,l+n,l+1,l+1,l+n,l+n+1)
 }
 geom.setIndex(ii);grade.patch(geom,ii)
 for(const k of ['position','normal','uv'])geom.setAttribute(k,main.getAttribute(k))
 geom.boundingSphere=new T.Box3(mini,maxi).getBoundingSphere(new T.Sphere())
 local.add(new T.Mesh(geom,mat))
}


function sunDisplay(dawn){
  const isDawn=!!dawn
  dawnUniform.value=isDawn?1:0
  if(isDawn)direction(dawn.azimuth,dawn.elevation)
  else direction(164.0982,36.3312)
  const amount=T.MathUtils.smoothstep(solar.y,-.068,.155)
  key.intensity=isDawn?.08+2.89*amount:3.034
  key.color.setHex(isDawn?0xffb365:0xffe7bd)
  ambient.intensity=isDawn?1.01+.448*amount:1.463
  ambient.color.setHex(isDawn?0xa5c3e4:0xdbeafa)
  ambient.groundColor.setHex(isDawn?0x9a7f70:0xb2b3ac)
  scene.fog.color.setHex(isDawn?0x91a7bd:0xacc2cd)
}
function update(camera,time=0,target=null){
 const {x,y,z}=camera.position,alt=Math.max(0,y-height(x,z))
 sky.position.copy(camera.position);sky.scale.setScalar(Math.min(camera.far*.9,22000))
 local.visible=alt<610;ground.visible=!local.visible
 uniforms.uHaze.value=clouds.visible?1:0;uniforms.uTime.value=time;uniforms.uAlt.value=alt
 scene.fog.density=.000225/(1+alt/1060)
 trees.update(x,z,alt,target,camera);outerForest(alt,camera)
}
return {height,clouds,group,ground,forest,soil,update,solar,sunDisplay,grade:grade.show,remoteRay:periphery.remoteRay,
 get satellite(){return uniforms.uLayer.value>.5},
 set satellite(v){uniforms.uLayer.value=v?1:0},
 setTrails:trees.setTrails,court:on=>uniforms.uCourt.value=on?1:0}
}

