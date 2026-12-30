// Inland lake water, not a sea surface. World-space wind lanes below a
// small, rough sun glitter response. Near opacity is a visual estimate
// anchored to the original shore field; actual waterline/wakes are unchanged.
export const lakeBreezeUniforms=`
uniform sampler2D xhBreeze05;
uniform float xhBreezeReady05;
`
export const breezeSample=`
 float fetch05=.55;
 float reach05=.64;
 if(xhView05.x>.5&&xhBreezeReady05>.5){
  const vec2 one=vec2(.5);
  vec4 b05=texture2D(xhBreeze05,vWorld.xz/6144.+one);
  float windTurn05=.43+.29*sin(clockTime*.006+season*.88);
  float lee05=mix(b05.r,b05.g,windTurn05);
  fetch05=mix(smoothstep(.022,.7,bank)*.81+.08,lee05,pow(b05.a,.65));
  reach05=mix(.80,b05.b,b05.a);
 }
`
export const waterRelight05=`
 if(xhView05.x>.5){
  // Frequency-normalised wind streaks. The low band survives high
  // cameras, whereas small waves integrate out at subpixel scale.
  vec2 blown05=mat2(.866,.5,-.5,.866)*vWorld.xz;
  vec3 lane05=texture2D(grainTex,blown05*vec2(.00113,.00447)+vec2(.00023,-.00041)*clockTime).rgb;
  float wind05=smoothstep(.22,.76,.53*lane05.g+.29*lane05.r+.18*lane05.b);
  float optics05=smoothstep(.011,.57,bank);
  float sheltered05=(1.-smoothstep(.06,.56,fetch05))*.65+.35*(1.-reach05);
  float waterscale05=(.55+.38*wind05+.24*veil)*(1.-.065*sheltered05);
  float down05=1.-f;
  float schlick05=.037+.941*pow(down05,4.64);
  float windRough05=mix(.18,.61,fetch05)*(.79+.49*wind05);
  float mask05=1.-smoothstep(.028,.96,length(fwidth(blown05)));
  // Quartz/silt warms only the optical shallow. Green-blue shadow casts
  // remain breathable and don't push the whole lake into the same cyan.
  float silt05=(1.-smoothstep(.018,.52,bank))*(.49+.51*sheltered05);
  vec3 open05=lakeColor*vec3(.71,.96,1.005);
  vec3 sand05=mix(vec3(.272,.398,.299),vec3(.381,.426,.295),silt05);
  sand05=mix(sand05,vec3(.049,.121,.162),night);
  vec3 distill05=mix(sand05,open05,.29+.71*optics05);
  distill05*=waterscale05;
  distill05+=vec3(.023,.033,.031)*(swell-.5)*(1.-night);
  vec3 lumen05=distill05*distill05;
  vec3 glass05=mirror*mirror*mix(vec3(.87,.953,1.008),vec3(.93,.994,1.042),night);
  vec3 reflection05=sqrt(max(vec3(0.),mix(lumen05,glass05,schlick05)));
  // Broader, energy-limited specular around a slightly rippled half-vector
  // avoids tiny white glitter circles racing down the camera as it turns.
  vec3 half05=normalize(sun+v+vec3(.000001));
  float H05=clamp(dot(n,half05),0.,1.);
  float a05=mix(.035,.291,windRough05);
  float den05=1.+(a05*a05-1.)*H05*H05;
  float dotS05=clamp(dot(ref,sun),0.,1.);
  float glint05=min(.385,a05*a05/max(.00032,den05*den05)*.0121)*smoothstep(.902,.9988,dotS05);
  glint05*=.74+.26*lane05.r;
  float gross05=pow(dotS05,26.)*(.017+.027*gold)*(1.-night*.58);
  float spark05=pow(dotS05,870.)*mask05*.095*(.46+.54*wind05);
  reflection05+=mix(vec3(1.03,.813,.545),vec3(.649,.788,1.),night)*(glint05+gross05+spark05);
  result=mix(result-vec3(.11,.079,.052)*trail,reflection05,.72);
 }
`
export const shoreLight05=`
 if(xhView05.x>.5&&xhBankBounds.w>.5&&nearby<47.&&aerial<.5){
  vec2 xy05=(vWorld.xz-xhBankBounds.xy)*xhBankBounds.z+.5;
  float support05=1.-smoothstep(.358,.494,max(abs(xy05.x-.5),abs(xy05.y-.5)));
  vec3 rim05=texture2D(xhInlet,clamp(xy05,.002,.998)).rgb;
  // Signed contact comes from the original shores and genuine sedges,
  // not the camera contour. The smooth taper avoids a cheap white strip.
  float shore05=smoothstep(.21,.94,rim05.r);
  float root05=smoothstep(.29,.91,rim05.g+rim05.b*.63);
  float dredge05=(1.-fres)*shore05*(.65+.35*waterGlow);
  result*=1.-(vec3(.146,.087,.134)*shore05+vec3(.09,.09,.065)*root05)*support05;
  result+=vec3(.058,.066,.033)*dredge05*(1.-night)*support05*(.34+.66*shade);
  float pen05=1.-smoothstep(.065,.36,length(fwidth(vWorld.xz)));
  float naturalPhase05=dot(vWorld.xz,vec2(.312,.444))+6.1*(current-.5);
  float lap05=sin((1.-rim05.r)*36.+naturalPhase05+clockTime*1.45);
  float glimmer05=smoothstep(.684,.954,lap05)*smoothstep(.73,.946,rim05.r);
  result+=vec3(.052,.072,.06)*glimmer05*support05*shade*pen05*(1.-night*.86)*(.43+.57*fetch05);
 }
`
export const lakeMasonry05=`
 #if defined(MASONRY) || defined(GRAIN)
 if(xhView05.x>.5&&xhBankBounds.w>.5&&vWorld.y>.003&&vWorld.y<1.29&&distanceToEye<32.){
  vec2 a05=(vWorld.xz-xhBankBounds.xy)*xhBankBounds.z+.5;
  float x05=1.-smoothstep(.361,.49,max(abs(a05.x-.5),abs(a05.y-.5)));
  float shore05=texture2D(xhInlet,clamp(a05,.002,.998)).r;
  float patina05=(1.-smoothstep(.17,.61,vWorld.y))*(1.-smoothstep(.15,.76,abs(n.y)));
  patina05*=x05*smoothstep(.56,.97,shore05);
  albedo=mix(albedo,albedo*vec3(.68,.785,.766),patina05*.71);
 }
 #endif
`
