import {crownVertex05} from './dot05-silhouette.js'
import {cast} from './dot03-figures.js'
import {view05Uniforms,airModel05,composeAir05,wetAir05} from './dot05-atmosphere.js'
import {lakeBreezeUniforms,shoreLight05,lakeMasonry05} from './dot05-water.js'
import {greenFloor05,crownLayers05,leafLight05,wetGlazes05} from './dot05-gardens.js'
import {waterSetting,rippledShallows} from './dot03-brightwater.js'
import {loamShader} from './dot03-humus.js'
import {beat} from './dot03-heron.js'
import {heath} from './dot03-heath.js'
import {forestFloor} from './dot03-soil.js'
import {bankUniforms,shoreSweep} from './dot03-wash.js'
import {shoalVertex,shoalColour} from './dot03-koi.js'
import {urbanWindows,courtyardWindows} from './dot03-windows.js'
import {personShade} from './dot03-contact.js'
import {maple} from './dot03-canopy.js'
import {waterNormal,waterColour} from './dot03-current.js'
import {domeColour,valleyAir} from './dot03-haze.js'
import {skin,sheen} from './dot03-surface.js'
import {lampGLSL} from './dot02-lamps.js'
import {sightline} from './dot02-window.js'
import {botanicalClearance} from './dot04-clearance.js'
import {lampDistrict} from './dot03-firmament.js'
import {patina,radiance,turf,lakeshore} from './dot02-light.js'
// All sampler inputs and vertex swatches are in display sRGB. Lighting is composed in linear-light approximation.
export const skyFn=view05Uniforms+domeColour
export const domeVS=`
varying vec3 vDir;
void main(){
 vDir=position;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position.z=gl_Position.w;
}`
export const domeFS=skyFn+`
varying vec3 vDir;
void main(){
 vec3 c=heavens(normalize(vDir));
 gl_FragColor=vec4(c,1.);
}`

export const baseVS=`
attribute vec3 color;
#ifdef KOI
 attribute vec2 xhSchool;
 varying vec3 vShoal;
#endif
varying vec3 vWorld,vNormal,vColor;
varying vec2 vUv;
varying float vDist;
#if defined(LEAF) || defined(TREE_SPRITE)
 varying vec2 climate;
#endif
uniform float clockTime, overhead,detailRadius,treeRange;
uniform vec4 xhView05;
#if defined(USE_INSTANCING) && defined(LEAF)
 attribute float xhBotany;
#endif
#if defined(USE_INSTANCING) && defined(BIRD)
 attribute vec2 xhFlock;
#endif
uniform vec3 lodEye;
void main(){
 vec4 p=vec4(position,1.);
 vec3 n=normal;
 #ifdef USE_INSTANCING
  ${shoalVertex}
 ${beat}
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #endif
 p=modelMatrix*p;
 #ifdef KOI
 if(cameraPosition.y<=.06){gl_Position=vec4(2.,2.,2.,1.);return;}
 // Project the submerged fish onto the surface at its apparent (refracted) depth.
 vShoal.x=-p.y;
 p.y*=.76;
 p.xz+=vec2(.012,.015)*sin(clockTime*2.4+p.x*8.11+p.z*8.6);
 // Preserve ordering around the gill, dorsal fin and eye when refracting.
 float shell=clamp(.079-.117*vShoal.x,.009,.079);
 p.xyz=cameraPosition+(p.xyz-cameraPosition)*clamp((cameraPosition.y-shell)/max(.01,cameraPosition.y-p.y),0.,1.);
 #endif
 n=mat3(modelMatrix)*n;
 vColor=color;
 vUv=uv;
 vDist=length(lodEye-p.xyz);
 #if defined(LEAF) || defined(TREE_SPRITE)
 vec2 centre=p.xz;
 #ifdef USE_INSTANCING
 centre=instanceMatrix[3].xz;
 #endif
 vec2 distKey=floor(centre*1.19);
 climate=vec2(fract(dot(distKey,vec2(.97145,.673))*.962),0.);
 if(xhView05.z>.5){
  vec2 trap=fract(centre*vec2(.12721,.11379)+vec2(.327,.715));
  trap+=dot(trap,trap.yx+27.143);
  climate.x=fract(trap.x*trap.y);
 }
 #if defined(USE_INSTANCING) && defined(LEAF)
 climate.y=xhBotany;
 #endif
 #endif
 #ifdef TREE_SPRITE
 climate.y=mod(normal.z,4.);
 vec2 flatDelta=cameraPosition.xz-p.xz;
 vec2 side=normalize(vec2(flatDelta.y,-flatDelta.x)+.00001);
 float lift=smoothstep(.22,.79,(cameraPosition.y-p.y)/max(1.,length(cameraPosition-p.xyz)));
 float h=normal.x;
 float u=uv.x;
 float j=uv.y;
 p.xz+=side*(u-.5)*h*normal.y;
 p.xz-=vec2(-side.y,side.x)*(j-.5)*h*lift*.86;
 p.y+=h*(j-.016);
 n=vec3(side.x*(u-.5),.37+j*.38,side.y*(u-.5));
 ${crownVertex05}
 vUv=vec2((uv.x+mod(normal.z,4.))*.25,(uv.y+3.-floor(mod(normal.z,16.)*.25))*.25);
 if(vDist<(normal.z<16.?treeRange:detailRadius)-.01 && overhead<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 #endif
 #ifdef FOLIAGE
 float wind=sin(p.x*.41+clockTime*1.09)*cos(p.z*.22+clockTime*.64);
 p.xz+=vec2(.049,.031)*wind*uv.y;
 #endif
 #ifdef WILLOW
 float sway=sin(p.x*.91+clockTime*.93)*cos(p.z*.41+clockTime*.68);
 p.xz+=vec2(.14,.083)*sway*(1.-uv.y)+vec2(-.061,.093)*sin(clockTime*1.47-p.y*.729+p.x*.852)*(1.-uv.y);
 #endif
 vWorld=p.xyz;vNormal=n;
 // Apply the view first. At 1.3 km, forming P*V in float32 can
 // reverse a 9 mm decal against the deck below it.
 gl_Position=projectionMatrix*(viewMatrix*p);
}`

export const baseFS=lampGLSL+sightline+botanicalClearance+personShade+cast+view05Uniforms+airModel05+bankUniforms+`
#ifdef KOI
 varying vec3 vShoal;
#endif
varying vec3 vWorld,vNormal,vColor;
varying vec2 vUv;
varying float vDist;
#if defined(LEAF) || defined(TREE_SPRITE)
 varying vec2 climate;
#endif
uniform float xhCoverage;
uniform float xhGrain;
uniform float season;
uniform vec4 xhLoamBounds;
uniform sampler2D xhLoam;
#if defined(SURFACE) || defined(HOUSE)
uniform float xhDusk;
uniform sampler2D xhWindows;
#endif
uniform sampler2D tex, grainTex, depthMap, contactMap, catchment, cover, square, xhFloor;
#ifdef RELIEF
uniform sampler2D relief;
uniform float roughness;
vec3 perturbNormal(vec3 point,vec3 N,vec2 uv,float dist){
 vec3 dx=dFdx(point),dy=dFdy(point);
 vec2 du=dFdx(uv),dv=dFdy(uv);
 vec3 normalTex=texture2D(relief,uv).xyz*2.-1.;
 vec3 orthoX=cross(dy,N),orthoY=cross(N,dx);
 vec3 U=orthoX*du.x+orthoY*dv.x;
 vec3 V=orthoX*du.y+orthoY*dv.y;
 float inv=inversesqrt(max(1.e-12,max(dot(U,U),dot(V,V))));
 vec3 shift=(U*normalTex.x+V*normalTex.y)*inv;
 return normalize(N+shift*roughness*(1.-smoothstep(20.,94.,dist)));
}
#endif
uniform mat4 shadowMatrix;
uniform vec3 sun,lightDir,sunColor,haze,ambient,lodEye;
uniform float longLens,mirrorPass,penumbra;
uniform float clockTime,night,gold,exposure,hazeDensity,gain,shadowStep,shadowPass,shadowStrength,alphaClip;
float hash(vec2 i){return fract(sin(dot(i,vec2(137.13,39.88)))*45137.91);}
float shadowTap(vec2 uv,float z){
 return smoothstep(-.00032,.00012,texture2D(depthMap,uv).x-z);
}
// PCF in comparison space, not interpolated depths. A quadratic B-spline
// weights the three closest centres at every position. Its value and slope
// match at the texel boundary: fine canopy silhouettes no longer crawl over
// the seat of a bench as a player circles it. Nine samples, no second pass.
vec3 xhQuadratic(float x){
 float a=.5-x,b=.5+x;
 return vec3(.5*a*a,.75-x*x,.5*b*b);
}
float xhRow(vec2 centre,float depth,vec3 weights){
 vec2 dx=vec2(shadowStep,0.);
 return dot(weights,vec3(shadowTap(centre-dx,depth),shadowTap(centre,depth),shadowTap(centre+dx,depth)));
}
float xhContactShade(vec2 q,float depth){
 vec2 px=q/shadowStep;
 vec2 base=floor(px)+.5;
 vec2 c=base*shadowStep;
 vec2 dy=vec2(0.,shadowStep);
 vec3 u=xhQuadratic(px.x-base.x),v=xhQuadratic(px.y-base.y);
 return dot(v,vec3(xhRow(c-dy,depth,u),xhRow(c,depth,u),xhRow(c+dy,depth,u)));
}
float shadow(vec3 n){
 if(shadowStrength<.01||vDist>107.)return 1.;
 vec3 sp=(shadowMatrix*vec4(vWorld+n*.032,1.)).xyz*.5+.5;
 float bound=max(abs(sp.x-.5),abs(sp.y-.5));
 if(bound>.5||sp.z>=1.||sp.z<=.0)return 1.;
 float edge=1.-smoothstep(.4,.5,bound);
 float z=sp.z-.00023;
 // Keep the cheap path on the lowest two resolutions, at distance,
 // and in downsampled reflections. This never allocates another target.
 if(penumbra>.5&&mirrorPass<.5&&shadowStep<.00084&&vDist<40.){
  return mix(1.,xhContactShade(sp.xy,z),edge*shadowStrength);
 }
 vec2 ox=vec2(.83,.31)*shadowStep;
 vec2 oy=vec2(-ox.y,ox.x);
 float oc=shadowTap(sp.xy+ox,z)+shadowTap(sp.xy-ox,z)+shadowTap(sp.xy+oy,z)+shadowTap(sp.xy-oy,z);
 oc+=shadowTap(sp.xy,z);
 return mix(1.,oc*.2,edge*shadowStrength);
}
void main(){
 if(shadowPass>.5&&alphaClip<.001){gl_FragColor=vec4(1.);return;}
 vec2 uv=vUv;
 vec3 albedo=vColor;
 float xhMask=1.;
 #ifdef HAS_TEX
 vec4 t=texture2D(tex,uv);
 #if defined(LEAF) || defined(TREE_SPRITE)
 float threshold=alphaClip;
 if(shadowPass<.5&&mirrorPass<.5)threshold=min(.979,threshold+botanicalClearance(vWorld));
 #ifdef TEA
 threshold+=.141*smoothstep(8.,41.,vDist);
 #endif
 #ifdef WILLOW
 threshold+=.15*smoothstep(7.,34.,vDist);
 #endif
 if(xhCoverage>.5&&shadowPass<.5&&mirrorPass<.5){
  float halfSpan=.108+.093*clamp(fwidth(t.a),0.,1.);
  xhMask=smoothstep(threshold-halfSpan,threshold+halfSpan,t.a);
  if(xhMask<.025)discard;
 }else if(t.a<threshold)discard;
 #else
 if(t.a<alphaClip)discard;
 #endif
 #ifdef WILLOW
 if(season>2.5&&t.a<.78)discard;
 #endif
 albedo*=t.rgb*gain;
 if(alphaClip>.0) albedo/=max(t.a,.328);
 #endif
 if(shadowPass>.5){gl_FragColor=vec4(1.);return;}
 if(mirrorPass>.5&&vWorld.y<.012)discard;
 xhReveal(vWorld);
 vec3 view=normalize(cameraPosition-vWorld);
 vec3 n=normalize(vNormal);
 #if !defined(LEAF) && !defined(TREE_SPRITE)
 if(dot(view,n)<0.)n=-n;
 #endif
 float distanceToEye=length(lodEye-vWorld);
 float sh=shadow(n);
 #ifdef RELIEF
 n=perturbNormal(vWorld,n,uv,distanceToEye);
 #endif
 float emission=0.;
 vec3 lampColor=vec3(1.,.72,.31);
 #ifdef LAND
 vec3 grain=texture2D(grainTex,vWorld.xz*.0011).rgb;
 float detail=texture2D(grainTex,vWorld.xz*.0113).r;
 float f=smoothstep(1.,13.,vWorld.y);
 vec3 meadow=mix(vec3(.26,.43,.215),vec3(.56,.62,.32),grain.g);
 vec3 forest=mix(vec3(.067,.174,.127),vec3(.23,.36,.234),clamp(.5*grain.r+.54*detail,0.,1.));
 albedo=mix(meadow,forest,f)*(.73+albedo.g*.65)*(.82+.28*grain.b);
 vec2 coverUV=vec2(vWorld.x,-vWorld.z)/6144.+.5;
 float landuse=texture2D(cover,coverUV).r;
 float mapped=1.-smoothstep(2940.,3072.,max(abs(vWorld.x),abs(vWorld.z)));
 float sealed=smoothstep(.535,.875,landuse)*mapped;
 float wild=(1.-smoothstep(.12,.49,landuse))*mapped;
 albedo=mix(albedo,albedo*vec3(.75,.81,.79)+vec3(.028,.017,.007),wild*.77);
 vec3 paving=texture2D(square,vWorld.xz*.253).rgb*vec3(1.32,1.366,1.38);
 paving*=.86+detail*.22;
 albedo=mix(albedo,paving,sealed*.96);
 ${heath(turf)}
 ${forestFloor}
 ${loamShader}
 ${greenFloor05}
 // True-colour ground at landscape scale. Local gardens use the grass material at walking distances.
 vec3 sat=texture2D(catchment,vec2(vWorld.x,-vWorld.z)/15360.+.5).rgb;
 float eye=smoothstep(85.,1070.,lodEye.y);
 float blend=max(smoothstep(1350.,3540.,distanceToEye)*.86,eye*.965);
 blend=max(blend,smoothstep(15.,95.,lodEye.y-vWorld.y)*.43);
 float verdure=clamp((sat.g-sat.r)*5.1+.055,0.,1.);
 vec3 atlas=pow(max(sat,vec3(.001)),vec3(.78))*vec3(.93,1.024,.978)+vec3(.01,.038,.043);
 atlas+=vec3(.022,.096,.045)*verdure;
 atlas=mix(atlas,albedo,.12+verdure*.115);
 albedo=mix(albedo,atlas,blend);
 albedo=mix(albedo,albedo*vec3(.78,.8,.82),wild*(1.-eye)*.54);
 if(night>.1)emission+=smoothstep(.21,.7,sat.r)*.4*blend;

 #endif
 ${urbanWindows}
 ${courtyardWindows}
 #ifdef LIT
 emission=night*.88;
 lampColor=mix(vColor,vec3(1.,.69,.27),.49);
 #endif
 #ifdef GOLDEN
 emission=night*.37+gold*.1;
 #endif
 ${patina}
 ${lakeMasonry05}
 ${skin}
 // Seasonal tints use a stable specimen position. Never tint visitors, signs or boats.
 #if defined(LEAF) || defined(TREE_SPRITE)
 if(season>.5){
  float lightness=dot(albedo,vec3(.275,.64,.085));
  if(season<1.5){
   #ifdef BLOSSOM
   albedo*=vec3(1.113,1.162,1.403);
   #else
   albedo=albedo*vec3(1.11,1.05,.966)+vec3(.016,.01,.008);
   if(climate.y>2.5)albedo=vec3(1.22,.796+.175*climate.x,.935)*(.17+lightness*1.61);
   #endif
  }else if(season<2.5){
   ${maple}
  }else{
   vec3 needles=mix(vec3(lightness),albedo,.38)*vec3(.58,.65,.67);
   float frost=clamp(.6*n.y+.47*lightness,0.,.89);
   #ifdef WILLOW
   frost*=.48;
   #endif
   albedo=mix(needles,vec3(.755,.84,.921),frost*smoothstep(.051,.626,lightness));
  }
 }
 #endif
 ${crownLayers05}
 #ifdef SNOWFIELD
 if(season>2.5){
  float coarse=texture2D(grainTex,vWorld.xz*.092).g;
  float flakes=texture2D(grainTex,vWorld.xz*.734).r;
  float accumulation=.38*coarse+.25*flakes+.58*abs(n.y);
  float powder=smoothstep(.608,.89,accumulation);
  #ifdef FOOTPATH
  powder*=smoothstep(.827,1.014,accumulation)*.86;
  #endif
  vec3 snow=vec3(.801,.866,.936)*(.935+.09*coarse+.076*flakes);
  albedo=mix(albedo*vec3(.79,.802,.83),snow,powder);
 }
 #endif
 float diff=clamp(dot(n,lightDir),0.,1.);
 float openness=.73+.27*n.y;
 #ifdef TREE_SPRITE
 diff=.39+.225*diff;
 openness=.96;
 #endif
 #ifdef LEAF
 diff=.16+.72*abs(dot(n,lightDir));
 float trans=pow(max(0.,dot(-view,sun)),5.);
 diff+=trans*.55;
 openness=.93;
 #endif
 ${leafLight05}
 ${radiance}
 ${sheen}
 #ifdef LEAF
 col+=vec3(.18,.105,.018)*gold*sh*pow(max(0.,dot(-view,sun)),4.);
 #endif
 #ifdef HOUSE
 col*=.77+.23*smoothstep(-.8,4.8,vWorld.y);
 #endif
 #if defined(PACKED_ROUGHNESS) && defined(RELIEF)
 float surfaceRoughness=clamp(texture2D(relief,uv).b,.17,.97);
 float shininess=mix(126.,5.,surfaceRoughness);
 float lobe=pow(max(.001,dot(reflect(-view,n),lightDir)),shininess);
 col+=sunColor*sh*lobe*(.023+.147*(1.-surfaceRoughness));
 #elif defined(STONE)
 col+=vec3(.077,.066,.044)*sh*pow(max(.001,dot(reflect(-view,n),lightDir)),19.);
 #endif
 col+=lampColor*emission;
 #ifndef LIT
 if(night>.5&&distanceToEye<56.)col+=localLights(vWorld,n,view,0.)*(albedo*.64+.205)*(1.-smoothstep(37.,55.,distanceToEye));
 #endif
 #ifdef SURFACE
 float ao=texture2D(contactMap,clamp(vWorld.xz/6144.+.5,.001,.999)).r;
 ao=mix(ao,1.,smoothstep(2870.,3050.,max(abs(vWorld.x),abs(vWorld.z))));
 col*=mix(.38,1.,ao);
 #endif
 #if defined(SURFACE) || defined(GRAIN)
 if(n.y>.44)col*=xhTravellerShade(vWorld,sh,night)*xhCrowdPath(vWorld,sh,vDist);
 #endif
 #ifdef TRAVELLER
 float fabric=texture2D(grainTex,vUv*vec2(1.8,4.2)).r;
 col*=mix(1.,.945+.11*fabric,1.-smoothstep(4.,19.,distanceToEye));
 col+=albedo*(.029+.041*pow(1.-abs(dot(n,view)),2.))*(1.-.82*night);
 #endif
 ${shoalColour}
 #ifdef BIRD
 col*=mix(.9,.26,gold*pow(clamp(dot(-view,sun),0.,1.),1.58));
 #endif
 ${lampDistrict}
 ${wetGlazes05}
 ${composeAir05(valleyAir)}
 gl_FragColor=vec4(col,xhMask);
}`

export const lakeVS=`
uniform mat4 waterMatrix;
varying vec3 vWorld;
varying vec4 proj;
void main(){
 vWorld=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*(viewMatrix*vec4(vWorld,1.));
 proj=waterMatrix*vec4(vWorld,1.);
}`
export const lakeFS=lampGLSL+skyFn+airModel05+lakeBreezeUniforms+`
varying vec3 vWorld;
varying vec4 proj;
uniform sampler2D waveMap,reflection,shallows,depthMap;
uniform mat4 shadowMatrix;
uniform float shadowStrength,shadowStep;
uniform vec3 lakeColor;
uniform float hazeDensity, overhead, reflEnabled;
${bankUniforms}
${waterNormal}
${waterSetting}
void main(){
 ${waterColour}
 ${rippledShallows(lakeshore)}
 ${shoreSweep}
 ${shoreLight05}
 ${wetAir05}
 if(aerial>0.){
  // Aerial water colour follows shoreline depth and broad, wind-blown bands of texture.
  vec3 wind=texture2D(grainTex,vec2(vWorld.x+vWorld.z*.45,vWorld.z*1.2)/1935.).rgb;
  float streak=texture2D(grainTex,vec2(vWorld.x-.43*vWorld.z,vWorld.z+vWorld.x*.43)*vec2(.00065,.0055)).r;
  vec3 basin=mix(vec3(.223,.382,.284),vec3(.105,.313,.333),smoothstep(.0,.95,bank));
  basin+=vec3(.106,.141,.129)*(wind.r-.4)+vec3(.066,.067,.055)*(wind.b-.48)+vec3(.035,.041,.055)*(streak-.46);
  basin=mix(basin,haze,.054+.154*wind.g+.037*smoothstep(-1400.,2200.,-vWorld.z));
  basin*=1.-.26*(1.-smoothstep(.001,.31,bank));
  basin+=vec3(.074,.04,.017)*gold*(1.-smoothstep(-1300.,1200.,vWorld.x));
  basin=mix(basin,basin*vec3(.31,.41,.66),night);
  if(xhView05.x>.5){
   float breeze05=texture2D(grainTex,vec2(vWorld.x+vWorld.z*.38,-vWorld.z)*vec2(.00062,.00095)).g;
   vec3 aerialTint05=mix(vec3(.776,.943,.908),vec3(1.019,.974,.887),breeze05);
   basin=mix(basin,basin*aerialTint05,.62*(1.-night));
  }
  result=mix(result,basin,aerial);
 }
 if(night>.5)result+=localLights(vWorld,n,v,1.)*vec3(.345,.32,.30);
 gl_FragColor=vec4(result,1.);
}`
