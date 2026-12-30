// Crosswise ashlar and fitted timber planks on named *procedural* decks.
// The project path generator already encodes crosswise metres in U and
// forward metres in V. Existing raised geometry, curbs and railings untouched.
export const deckProfiles=Object.freeze([
 ['duan','断桥 · 铺面',3.1,.78,.58,-.31,'marble'],
 ['bai','锦带桥 · 铺面',3.1,.83,.51,-.13,'marble'],
 ['xiling','西泠桥 · 铺面',3.1,.91,.559,.092,'marble'],
 ['chang','双投桥 · 铺面',2.4,.674,.505,.16,'slab'],
 ['su','苏堤 · 铺面',3.1,.96,.65,-.01,'slab'],
 ['bai','白堤 · 铺面',3.1,.86,.57,.184,'slab'],
 ['ji','集贤亭 · 铺面',2.4,.12,.211,.20,'wood'],
 ['yuhu','浴鹄湾 · 铺面',1.95,.14,.183,.22,'wood']
].map(Object.freeze))
export const decksByName=new Map(deckProfiles.map(s=>[s[1],s]))
export const decksHead=`
uniform vec4 xh05DeckProfile;
float xh05DeckHash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float xh05DeckDitch(float p,float w,float px){return 1.-smoothstep(w*.2-px*.08,w+px*.26,p);}
vec3 xh05DeckShade(vec3 pt,vec2 uv,vec3 original,vec3 c,float dist,out float h){
 float fade=1.-smoothstep(54.,189.,dist);
 vec2 world=uv*xh05DeckProfile.x;
 vec2 p=min(vec2(.34),max(vec2(.0025),fwidth(world)));
 if(fade<.0001){h=0.;return original;}
 float textureNear=1.-smoothstep(.023,.145,max(p.x,p.y));
 float macro=texture2D(grainTex,pt.xz*.073+pt.y*.026).r;
 float noise=texture2D(grainTex,pt.xz*.714+pt.y*.163).g;
 float fine=texture2D(grainTex,pt.xz*2.19+pt.y*.297).b;
 float tone=xh05DeckProfile.w;
 #ifdef XH05_BOARD_DRIFT
  // End-on orientation established by the parent bridge's existing UV.
  // Every cross-plank samples along its length. A few warped growth rings
  // and small pinholes break up the broad repeated wood photograph.
  float pitch=xh05DeckProfile.z,course=world.y/pitch;
  float j=floor(course);
  float run=world.x/1.46;
  float i=floor(run);
  vec2 uvCell=vec2(fract(run),fract(course));
  float sampleTag=xh05DeckHash(vec2(i,j+4.848));
  float grain=fract(course)*9.4;
  float knot=length((uvCell-vec2(.412+.41*sampleTag,.447))*vec2(2.7,.952));
  float prev=smoothstep(.862,.996,sampleTag)*(1.-smoothstep(.054,.391,knot));
  float growth=.5+.5*sin(6.28318*(grain*(.991+.041*prev*noise)+.133*macro+.39*noise+.0048*world.x+14.2*prev*knot));
  float height=uvCell.y*pitch;
  float cut=xh05DeckDitch(min(height,pitch-height)+.0011*(fine-.47),.0039,p.y)*textureNear;
  float arris=(1.-smoothstep(.002,.008+p.y*.22,abs(height-.014)))*(1.-cut)*textureNear;
  float bolt=length((uvCell-vec2(.08,.272))*vec2(.871,.439));
  float nail=(1.-smoothstep(.003,.008+max(p.x,p.y)*.26,bolt))*textureNear;
  float sway=.75*xh05DeckHash(vec2(j,tone*31.))+.25*sampleTag;
  vec3 pigment=mix(vec3(.431,.329,.235),vec3(.629,.517,.371),.23+.43*macro+.175*sway);
  pigment=mix(pigment,c*.708,.3);
  pigment*=.941+.186*(sway-.47)+.112*(noise-.5)+(.046+(growth-.67)*.052)*textureNear-.124*prev;
  pigment*=1.-cut*.281-nail*.303+arris*.039;
  h=(.0017*fine+.0014*growth*textureNear-.0031*cut-.0014*prev)*fade;
  return mix(original,pigment,fade*.94);
 #else
  float course=world.y/xh05DeckProfile.z;
  float j=floor(course);
  float ax=world.x/xh05DeckProfile.y+mod(j,2.)*.5;
  float i=floor(ax),x=fract(ax),y=fract(course);
  float variation=xh05DeckHash(vec2(i,j)+tone*43.);
  float level=xh05DeckHash(floor(vec2(i,j)*.13)+tone*38.);
  float horizontal=min(x,1.-x)*xh05DeckProfile.y;
  float vertical=min(y,1.-y)*xh05DeckProfile.z;
  float mortar=max(xh05DeckDitch(horizontal+.0018*(fine-.5),.014,p.x),xh05DeckDitch(vertical+.0019*(noise-.5),.013,p.y))*textureNear;
  float smoothEdge=xh05DeckDitch(abs(min(horizontal,vertical)-.023),.009,max(p.x,p.y)*.44)*textureNear;
  float chipped=.5+.5*noise*(.61+fine*.39);
  float shallow=(1.-smoothstep(.002,.006+p.x*.14,abs(x-(y*y*.81+.019)))*.85)*smoothstep(.955,1.,variation)*textureNear*(1.-smoothstep(.31,.95,y));
  float patina=mix(1.,.88+.186*macro+.104*noise+.067*fine,.65);
  vec3 limestone=mix(vec3(.486,.502,.496),vec3(.615,.592,.543),.42+tone*.49);
  vec3 dressed=mix(limestone,original*.749+limestone*.178,.46);
  dressed*=patina*(.945+.142*(variation-.441)+.077*(level-.5)+.022*smoothEdge-.069*shallow);
  dressed*=1.-mortar*(.174+.132*chipped);
  h=(.0016*fine+.0007*noise-.0046*mortar+.00175*smoothEdge-.0012*shallow)*fade;
  return mix(original,dressed,fade*.817);
 #endif
}
`;
export const decksMain=`
 float xh05DeckBump=0.;
 albedo=xh05DeckShade(vWorld,vUv,albedo,vColor,distanceToEye,xh05DeckBump);
 n=xh05Relief(n,vWorld,xh05DeckBump,.119);
`;

