// Reflected and transmitted light for the moving cabins. Modelled, not surveyed.
export const carInteriorVertex=String.raw` if(hsUV.z>=16. && hsUV.z<=16.31){
   int hsLine=int(.5+(hsUV.z-16.)*16.);
   hsUV.z=16.+.4*hsCarRow(instanceMatrix[3].xz,hsLine);
   vec3 eyeLocal=cameraPosition-instanceMatrix[3].xyz;
   eyeLocal=vec3(dot(instanceMatrix[0].xyz,eyeLocal),dot(instanceMatrix[1].xyz,eyeLocal),dot(instanceMatrix[2].xyz,eyeLocal));
   vec3 footprint=hsLine==3?vec3(3.201,1.366,4.701):hsLine==4?vec3(1.71,1.34,6.066):vec3(1.359,1.,1.284);
   hsNative=position/footprint;
   hsWindow=(position-eyeLocal)/footprint;
 }`
export const carInteriorGL=String.raw`
  // Intersect a shallow compartment in this car's yaw and window space.
  vec3 insideDir=normalize(hsWindow+vec3(1.e-7));
  vec2 roomDist=(1.-hsNative.xz*sign(insideDir.xz))/max(vec2(.00001),abs(insideDir.xz));
  float travel=max(0.,min(roomDist.x,roomDist.y));
  vec3 wall=hsNative+insideDir*travel;
  float horizontal=roomDist.x<roomDist.y?wall.z:wall.x;
  float belt=wall.y+.055*horizontal;
  float clearLight=smoothstep(-.367,-.319,belt)*(1.-smoothstep(.657,.713,belt));
  float bar=1.-smoothstep(.017,.037,abs(horizontal));
  float lip=1.-smoothstep(.893,.983,abs(horizontal));
  float railAway=1.-smoothstep(.013,.033,abs(belt+.12));
  float paneLight=clearLight*lip*(1.-bar*.78)*(1.-railAway*.633);
  vec3 direct=inverseTransformDirection(-e,viewMatrix);
  vec2 farTex=texture2D(hsCar,vec2(atan(direct.x,-direct.z)*.159154943,fract(hsUV.z)*2.5)).rg;
  float acrossHill=smoothstep(-aa,aa,asin(clamp(direct.y,-1.,1.))-(farTex.r-.5)*2.827433388+ripples);
  vec3 transmission=mix(vec3(.037,.096,.082)+vec3(.083,.126,.16)*farTex.g,vec3(.343,.471,.513),acrossHill);
  vec3 cabin=mix(vec3(.015,.025,.023),transmission*.48,paneLight);
  float cushion=smoothstep(-.494,-.465,belt)*(1.-smoothstep(-.292,-.272,belt))*(1.-.38*bar);
  cabin+=vec3(.021,.018,.009)*cushion;
  // Edge-on panes favour the reflected slope. Normal-incidence panes admit
  // a muted silhouette of the opposite window and the far side of the valley.
  float coating=.288+.295*fade;
  float penetration=.86-.60*fade;
  float film=.76+.24*hsBand(m.y*7.34+.092,.035);
  float frameTint=dark*pane*(1.-.43*sunLine-.306*rail-.19*jacket);
  tone*=dark*mix(.413,.261,jacket);
  refl=(sky*coating+vec3(gleam)+cabin*penetration)*frameTint;
  refl+=vec3(.002,.006,.007)*film;
  rough=.205;metallic=.14;
`

