// Shared height-integrated optical depth. No screen overlay or extra render
// pass. The horizon forms one colour system for lake, hills and roofs.
export const view05Uniforms=`
uniform vec4 xhView05;
`
export const airModel05=`
float xhAirColumn05(float a,float b,float scale){
 a=max(0.,a)/scale;b=max(0.,b)/scale;
 float da=abs(a-b);
 if(da<.035)return exp(-(a+b)*.5);
 return (exp(-min(a,b))-exp(-max(a,b)))/da;
}
float xhAirDepth05(float d,float startY,float endY,float layer,float density,float humidity){
 float vapour=xhAirColumn05(startY,endY,layer);
 float horizon=(.383+.29*xhAirColumn05(startY,endY,344.));
 float low=(.357+.519*humidity)*vapour;
 return max(0.,d-22.)*density*(horizon+low);
}
vec3 xhAirTint05(vec3 haze0,vec3 sun0,float gold0,float night0,float facing,float endY,float low){
 float spill=pow(clamp(facing*.5+.5,0.,1.),8.);
 float collar=(1.-smoothstep(8.,116.,endY))*(.30+.70*low);
 vec3 cool=mix(vec3(.487,.625,.698),vec3(.668,.745,.783),collar);
 vec3 colour=mix(haze0,cool,(.305+.10*collar)*(1.-night0));
 colour=mix(colour,haze0*vec3(.87,.93,1.05),night0*(.12+.19*low));
 colour+=sun0*(.036+.075*gold0)*spill*(1.-night0);
 return colour;
}
`
export function composeAir05(old){
 return `if(xhView05.y<.5){${old}}else{${scattering05}}`
}
const scattering05=`
 // Low atmosphere is world-locked, not camera-attached noise. A shared
 // broad-scale humidity field makes the islands gently recede, without
 // blurring characters at bridge distance or drawing a flat fog ribbon.
 float h05=max(0.,vWorld.y);
 vec2 drift05=mat2(.91,.415,-.415,.91)*vWorld.xz;
 float humid05=texture2D(grainTex,drift05*vec2(.00054,.00112)+vec2(.000012,-.000023)*clockTime).g;
 float basin05=1.-smoothstep(43.,235.,h05);
 float dayHeight05=mix(43.,28.,gold)*(1.-night*.4);
 if(season>2.5)dayHeight05*=1.3;
 float tau05=xhAirDepth05(distanceToEye,lodEye.y,h05,dayHeight05,hazeDensity,humid05);
 float scat05=1.-exp(-tau05);
 float sunward05=dot(sun,-view);
 vec3 air05=xhAirTint05(haze,sunColor,gold,night,sunward05,h05,basin05);
 float towering05=smoothstep(653.,2850.,distanceToEye)*smoothstep(25.,168.,h05);
 vec3 ridge05=mix(vec3(.234,.337,.305),vec3(.289,.372,.421),smoothstep(32.,252.,h05));
 col=mix(col,ridge05,towering05*(1.-night)*.347);
 col=mix(col,air05,clamp(scat05,.0,.996));
 col=mix(col,air05,smoothstep(4190.,7670.,max(abs(vWorld.x),abs(vWorld.z))));
`
export const wetAir05=`
 if(xhView05.y>.5){
  vec2 airy05=mat2(.91,.415,-.415,.91)*vWorld.xz;
  float humid05=texture2D(grainTex,airy05*vec2(.00054,.00112)+vec2(.000012,-.000023)*clockTime).g;
  float ht05=mix(43.,28.,gold)*(1.-night*.4);
  if(season>2.5)ht05*=1.3;
  float tau05=xhAirDepth05(dist,max(lodEye.y,cameraPosition.y*.53),.0,ht05,hazeDensity,humid05);
  vec3 tint05=xhAirTint05(haze,sunColor,gold,night,dot(sun,-v),.0,1.);
  result=mix(result,tint05,(1.-exp(-tau05*.83))*(1.-aerial));
 }else result=mix(result,haze,hazeAmount);
`

// A restrained thin upper layer, in scene direction space rather than over
// the screen. The original licensed sky textures remain the cloud source.
export const upperAir05=`
 if(xhView05.y>.5&&night<.99){
  float cold05=smoothstep(.024,.31,altitude);
  float rim05=exp(-max(0.,d.y)*8.7);
  float airy05=smoothstep(-.042,.085,d.y);
  vec3 corn05=vec3(.524,.653,.712);
  vec3 coolSky05=mix(corn05,vec3(.401,.576,.706),cold05);
  vec3 high05=mix(coolSky05,vec3(.943,.848,.72),rim05*(.31+.52*sunward)*gold);
  float aperture05=.194+.14*cold05;
  sky=mix(sky,high05,aperture05*airy05*(1.-.68*sunward));
  vec2 across05=mat2(.94,.34,-.34,.94)*d.xz/(.184+altitude);
  float folds05=texture2D(grainTex,across05*vec2(.051,.179)+vec2(.000016,-.000025)*clockTime).g;
  float crease05=smoothstep(.499,.711,.41*folds05+.34*veil.b+.25*l);
  float mantle05=pow(sunward,1.8)*gold;
  vec3 streak05=mix(vec3(.706,.744,.761),vec3(.987,.795,.596),mantle05);
  float scarf05=(.054+.167*crease05)*airy05*(.37+.63*rim05);
  sky=mix(sky,streak05,scarf05);
  vec3 sat05=vec3(.992,.935,.842);
  sky=mix(sky,sat05,smoothstep(.9996,.99993,ds)*.42*(1.-.31*gold));
 }
`
