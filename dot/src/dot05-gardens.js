// Restrained landscape grading *within* the materials. The scene is still
// lit and reflected in one consistent pass. Character cloth, model colour,
// asset textures and licensed satellite background stay as authored.
export const greenFloor05=`
 if(xhView05.z>.5){
  vec2 band05=mat2(.808,.589,-.589,.808)*vWorld.xz;
  float swale05=texture2D(grainTex,band05*vec2(.00525,.00941)).b;
  float dapple05=.56*swale05+.44*grain.g;
  float comb05=smoothstep(.294,.76,dapple05);
  float basin05=(1.-smoothstep(1.65,13.,vWorld.y))*(.42+.58*grain.b);
  float dry05=smoothstep(.44,.80,grain.g+.055*detail)*(1.-basin05*.64);
  float trueGrass05=(1.-sealed)*mapped*(1.-smoothstep(786.,1950.,distanceToEye));
  float hill05=smoothstep(18.,89.,vWorld.y);
  vec3 jade05=mix(vec3(.735,.911,.824),vec3(.887,1.019,.859),comb05);
  vec3 straw05=mix(vec3(1.047,1.001,.89),vec3(.944,1.012,.905),hill05);
  float autumn05=smoothstep(1.49,1.97,season)*(1.-smoothstep(2.39,2.91,season));
  jade05=mix(jade05,vec3(.822,.932,.884),autumn05*.572);
  vec3 glade05=mix(jade05,straw05,dry05);
  albedo=mix(albedo,albedo*glade05,trueGrass05*.71);
  // Thin lowland patches contrasted with a darker woodland interior.
  // Use analytic cover from the original grass mask; roads are untouched.
  if(season<2.5&&distanceToEye<215.){
   float minute05=texture2D(grainTex,band05*vec2(.263,.748)).g;
   float mould05=smoothstep(.357,.728,minute05*.66+swale05*.34);
   albedo*=1.-vec3(.14,.078,.10)*(1.-mould05)*trueGrass05*hill05*
                 (1.-smoothstep(45.,193.,distanceToEye));
  }
 }
`
export const crownLayers05=`
 #if defined(LEAF) || defined(TREE_SPRITE)
 if(xhView05.z>.5){
  float sprout05=climate.x;
  vec2 bed05=mat2(.79,.613,-.613,.79)*vWorld.xz;
  float knoll05=texture2D(grainTex,(bed05+vWorld.y*.72)*.0128).g;
  float grove05=.58*knoll05+.42*sprout05;
  float canopy05=smoothstep(.091,.921,grove05);
  float warmth05=smoothstep(.301,.906,sprout05);
  vec3 moss05=vec3(.626,.885,.869);
  vec3 sunleaf05=vec3(.997,1.01,.887);
  vec3 tint05=mix(moss05,sunleaf05,.24+.58*canopy05);
  float autumn05=smoothstep(1.51,1.94,season)*(1.-smoothstep(2.22,2.81,season));
  vec3 warm05=mix(vec3(.672,.942,.927),vec3(1.096,.938,.823),warmth05);
  tint05=mix(tint05,warm05,autumn05*.86);
  if(climate.y>.5&&climate.y<1.5)tint05=mix(tint05,vec3(.725,.971,.872),.49);
  if(climate.y>1.5&&climate.y<2.5)tint05=mix(tint05,vec3(.79,.949,.923),.64);
  float face05=smoothstep(-.43,.9,n.y);
  float flock05=.892+.158*canopy05;
  #ifdef HAS_TEX
   // Existing alpha and leaf veins supply depth to the branch interiors.
   float profile05=smoothstep(.11,.8,dot(t.rgb,vec3(.24,.66,.10))/max(.29,t.a));
   float frond05=smoothstep(.246,.91,t.a);
   flock05=mix(flock05,flock05*(.782+.26*profile05+.086*frond05),
    (1.-smoothstep(62.,153.,distanceToEye))*.82);
  #endif
  float crownStrength05=.67+.25*(1.-smoothstep(69.,446.,distanceToEye));
  #ifdef PETAL
   crownStrength05*=.17;
  #endif
  #ifdef LOTUS_LAMINA
   crownStrength05*=.62;
  #endif
  albedo=mix(albedo,albedo*tint05*flock05*(.92+.103*face05),crownStrength05*(1.-.58*smoothstep(2.52,2.96,season)));
 }
 #endif
`
export const leafLight05=`
 #if defined(LEAF) || defined(TREE_SPRITE)
 if(xhView05.z>.5){
  float sheet05=abs(dot(n,lightDir));
  float slope05=max(.0,n.y);
  float scatter05=pow(max(0.,dot(-view,sun)),6.)*(1.-night*.94);
  float focus05=smoothstep(63.,263.,distanceToEye);
  float day05=.115+.56*pow(sheet05,1.41)+.16*slope05+.36*scatter05;
  diff=mix(day05,mix(.365,.57,sheet05),focus05*.64);
 }
 #endif
`
export const wetGlazes05=`
 if(xhView05.w>.5){
  // Restrained highlight roll-off in daylight, without crushing dark
  // carvings or the faces of the original GLBs.
  float broad05=max(max(col.r,col.g),col.b);
  float pearl05=max(0.,broad05-.705);
  col*=1.-(pearl05/(1.+pearl05))*.193*(1.-night);
  #ifdef HOUSE
  float lofty05=smoothstep(18.,67.,vWorld.y);
  float district05=smoothstep(63.,430.,distanceToEye);
  float aspect05=dot(n,vec3(.338,.0,-.611))*.5+.5;
  vec3 top05=mix(vec3(.805,.927,.992),vec3(.991,.997,.974),aspect05);
  col=mix(col,col*top05,district05*(.33+.27*lofty05)*(1.-night));
  #endif
 }
`
