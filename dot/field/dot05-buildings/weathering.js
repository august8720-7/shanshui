// Weathering recipes for two original, procedural masonry types.
// The profiles depict wear, not real condition assessments.
export const weatherHead=`
uniform vec4 xh05Object;
float xh05WeatherHash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float xh05Groove(float e,float a,float b,float width){
 return 1.-smoothstep(a-width*.166,b+width*.213,e);
}
vec3 xh05Weather(vec3 pt,vec3 n,vec3 pigment,vec3 original,float dist,out float h){
 vec2 at=pt.xz-xh05Object.xz;
 float ground=xh05Object.y;
 float look=1.-smoothstep(99.,266.,dist);
 float moisture=texture2D(grainTex,pt.xz*.103+pt.y*.072).b;
 float fading=texture2D(grainTex,pt.xz*.281+pt.y*.237).g;
 float speckle=texture2D(grainTex,pt.xz*2.74+pt.y*1.198).r;
 float pock=texture2D(grainTex,pt.xz*4.223+pt.y*7.594).b;
 float vertical=1.-smoothstep(.31,.85,abs(n.y));
 float revetment=1.-smoothstep(.515,.865,pt.y-ground);
 #ifdef XH05_LAKE_STONE
  vec3 natural=mix(vec3(.512,.566,.533),vec3(.679,.697,.626),.31+.43*moisture);
  natural=mix(natural,pigment*.763,.65);
  float pool=1.-smoothstep(.119,.458,pt.y-ground+(speckle-.5)*.062);
  float frost=smoothstep(.405,.879,moisture*.56+speckle*.44)*(.37+.63*clamp(n.y,0.,1.));
  float algae=smoothstep(.46,.76,.45*speckle+.55*moisture)*pool;
  natural*=.955+.171*(fading-.5)+.18*(speckle-.5)+.161*(pock-.5)+.065*frost;
  natural=mix(natural,natural*vec3(.697,.783,.667),algae*.7);
  natural*=1.-pool*(.193+.07*moisture);
  float waterline=xh05Groove(abs(pt.y-ground-.084+(fading-.5)*.033),.007,.033,min(.19,fwidth(pt.y)));
  natural*=1.-waterline*.052*vertical;
  h=(.002*speckle+.0016*pock-.002*algae)*look;
  return mix(original,natural,look*.92);
 #else
  // Eight planar faces preserve horizontal brick courses around the taper.
  // Use one staggered brick grid per actual face (rather than stretching
  // a cylindrical texture with height). Level joints align at the quoins.
  vec2 tangent=normalize(vec2(-n.z,n.x)+.000025);
  float Y=pt.y-ground,phase=floor(Y/5.43);
  vec2 qr=vec2(dot(at,tangent),Y);
  vec2 px=min(vec2(.172),max(vec2(.003),fwidth(qr)));
  float near=1.-smoothstep(.032,.143,max(px.x,px.y));
  float courseY=qr.y/.124;
  float row=floor(courseY);
  float brickWidth=mix(.265,.422,revetment);
  float courseX=qr.x/brickWidth+mod(row,2.)*.5;
  float column=floor(courseX);
  float variation=xh05WeatherHash(vec2(column,row)+phase*5.283);
  float dx=min(fract(courseX),1.-fract(courseX))*brickWidth;
  float dy=min(fract(courseY),1.-fract(courseY))*.124;
  float chips=.0025*(speckle-.52)+.0018*(pock-.5);
  float grout=max(xh05Groove(dx+chips,.002,.007,px.x),xh05Groove(dy+chips,.002,.006,px.y))*near*vertical;
  float shoulder=xh05Groove(abs(min(dx,dy)+chips-.011),.002,.005,max(px.x,px.y))*near*vertical;
  float seep=smoothstep(.619,.896,dot(vec2(moisture,fading),vec2(.628,.372)))*(.54+.46*vertical);
  float plaque=smoothstep(.36,.7,moisture)*smoothstep(-.34,.74,Y)*.093*(1.-smoothstep(.01,2.2,Y));
  vec3 baked=mix(vec3(.50,.459,.405),vec3(.645,.619,.569),moisture);
  baked=mix(baked,pigment*.846,.52);
  baked*=.91+.17*(variation-.32)*near+.13*(fading-.5)+.12*(speckle-.48)+.101*(pock-.5)+.071*shoulder-.06*plaque;
  baked=mix(baked,baked*vec3(.62,.669,.714),grout*.70+seep*.17);
  h=(.0034*speckle-.0047*grout+.0023*shoulder-.002*pock)*look;
  return mix(original,baked,look*.92);
 #endif
}
`;
export const weatherMain=`
 float xh05Patina=0.;
 albedo=xh05Weather(vWorld,n,vColor,albedo,distanceToEye,xh05Patina);
 n=xh05Relief(n,vWorld,xh05Patina,.31);
`;
export const weathered=new Map([
 ['保俶塔',['bao','wall',[132.32,0,-2033.27,0],{}]],
 ['三潭印月 · 石塔',['moon','marble',[-214.3,0,612.4,1],{XH05_LAKE_STONE:1}]]
])
export function weatherUniforms(w,coord){
 return {xh05Object:{value:[coord[0],coord[3]===1?.00:w.ground(coord[0],coord[2]),coord[2],coord[3]]}}
}

