// Additional shared surface responses for procedural and restored models.
// UV micro maps follow the original authoring; world-space stains stay fixed
// if a near/far asset is exchanged. Temper colour in snow and under moonlight.
export const patina=`
 #ifdef MASONRY
 vec2 stoneAt=vWorld.xz+vWorld.y*vec2(.29,.76);
 float muted=1.-smoothstep(25.,151.,distanceToEye);
 vec3 moss=texture2D(grainTex,stoneAt*.102).rgb;
 vec3 pore=texture2D(grainTex,stoneAt*.813).rgb;
 float stain=clamp(.51*moss.r+.42*pore.g+.2*moss.b,0.,1.);
 float shore=1.-smoothstep(.02,1.17,vWorld.y+.35*pore.g);
 float vertical=1.-smoothstep(.26,.84,abs(n.y));
 float mossEdge=smoothstep(.54,.83,stain)*(.21+.41*vertical+.32*shore);
 albedo=mix(albedo,albedo*vec3(.68,.86,.62),mossEdge*muted);
 albedo*=mix(1.,.82+.33*moss.b+.14*(pore.r-.49),muted);
 albedo*=1.-shore*(.23+.15*moss.g);
 #ifdef STONE
 float Ls=dot(albedo,vec3(.26,.61,.13));
 albedo=mix(albedo,vec3(Ls)*vec3(.96,1.022,1.03),.36*muted);
 #endif
 #endif
 #if defined(GRAIN) || defined(BARK)
 vec2 board=uv*vec2(2.86,.46);
 vec3 vein=texture2D(grainTex,board).rgb;
 float rippleLine=sin(102.*uv.x+6.*vein.r+2.4*vein.g);
 albedo*=mix(1.,.79+.31*vein.g+.12*vein.b+.041*rippleLine,1.-smoothstep(13.,53.,distanceToEye));
 #ifdef GRAIN
 albedo=mix(albedo,vec3(.219,.19,.149),.19*smoothstep(.48,.82,vein.r));
 #else
 albedo*=mix(vec3(.62,.78,.68),vec3(1.01,.99,.97),smoothstep(1.02,2.07,vWorld.y+.49*vein.g));
 #endif
 #endif
 #ifdef CERAMIC
 float roll=uv.x*11.8;
 float tiles=cos(6.283185*roll);
 float pale=texture2D(grainTex,vWorld.xz*.174).g;
 float ribs=1.-smoothstep(.18,.63,fwidth(roll));
 albedo*=.81+.34*pale+.185*tiles*ribs;
 albedo+=vec3(.021,.031,.045)*(.24+.76*pale);
 #endif
 #ifdef LEAF
 #ifndef BLOSSOM
 vec3 chlor=texture2D(grainTex,vWorld.xz*.067+vWorld.y*.014).rgb;
 float summer=1.-smoothstep(.3,1.42,season);
 float fieldNoise=texture2D(grainTex,vWorld.xz*.204).r;
 albedo=mix(albedo,albedo*mix(vec3(.59,.81,.97),vec3(1.12,1.03,.77),smoothstep(.29,.85,chlor.g)),summer*.94);
 albedo*=.79+.37*fieldNoise+.088*chlor.b;
 #endif
 #endif
`
export const radiance=`
 // Cool skylight, filtered back-light and warm bounce from limestone paving.
 float sunUp=clamp(lightDir.y,0.,1.);
 float skyView=.6+.4*n.y;
 vec3 bounce=vec3(.104,.076,.046)*max(0.,1.-skyView)*(1.-night);
 vec3 indirect=ambient*(.67+.33*skyView)*openness+bounce;
 vec3 warm=sunColor*vec3(1.115,1.036,.965);
 vec3 direct=warm*(.079+1.235*diff)*sh;
 #ifdef TREE_SPRITE
 direct*=.95;
 #endif
 #ifdef LEAF
 direct*=.92;
 float tr=pow(max(0.,dot(-view,sun)),4.);
 direct+=vec3(.58,.39,.13)*tr*sh*(1.-night);
 #endif
 vec3 col=albedo*sqrt(max(indirect+direct,vec3(.001)))*exposure;
 #ifdef GRAIN
 float coat=pow(clamp(dot(reflect(-view,n),lightDir),.001,1.),22.);
 col+=warm*coat*(.063*sh);
 #endif
 #ifdef CERAMIC
 float enamel=pow(clamp(dot(reflect(-view,n),lightDir),.001,1.),22.);
 col+=vec3(.119,.139,.162)*enamel*sh*(1.-night);
 col+=(.018+.018*gold)*vec3(.63,.74,.91)*(.5+.5*tiles)*ribs*(1.-night);
 #endif
 #ifdef GOLDEN
 col+=sunColor*vec3(.36,.24,.11)*sh*pow(clamp(dot(n,normalize(view+lightDir)),0.,1.),21.);
 #endif
`
export const turf=`
 vec3 seeds=texture2D(grainTex,vWorld.xz*.165).rgb;
 vec3 velvet=texture2D(grainTex,vWorld.xz*1.04).rgb;
 float stripe=texture2D(grainTex,vec2(vWorld.x-vWorld.z*.47,vWorld.z)*vec2(.044,.086)).g;
 float density=clamp(.36*seeds.b+.39*stripe+.24*velvet.r,0.,1.);
 vec3 baseLawn=mix(vec3(.172,.288,.201),vec3(.51,.548,.294),smoothstep(.17,.79,density));
 float turfColor=texture2D(tex,vWorld.xz*.367+seeds.rg*.043).g;
 baseLawn*=.63+.26*seeds.r+.54*turfColor+.14*velvet.g;
 baseLawn=mix(baseLawn,baseLawn*vec3(1.11,.961,.75),smoothstep(.41,.85,seeds.b));
 vec3 stubble=texture2D(grainTex,vWorld.xz*2.73+seeds.rg*.033).rgb;
 vec3 grit=texture2D(tex,vWorld.xz*.92+velvet.rg*.031).rgb;
 float scuff=smoothstep(.51,.82,seeds.g*.4+velvet.g*.28+stripe*.31);
 vec3 ochre=mix(vec3(.264,.229,.131),vec3(.482,.434,.301),grit.g);
 float autumn=smoothstep(1.51,1.93,season)*(1.-smoothstep(2.31,2.87,season));
 baseLawn*=.854+.399*stubble.r+.39*(grit.g-.45);
 baseLawn=mix(baseLawn,ochre,scuff*(.46+.51*autumn));
 baseLawn=mix(baseLawn,baseLawn*vec3(1.199,.967,.837),autumn);
 albedo=mix(albedo,baseLawn,.873*(1.-sealed)*(1.-smoothstep(9.,59.,vWorld.y))*(1.-smoothstep(63.,240.,distanceToEye)));
`
// A light-space depth lookup brings the shade from jetties, overhanging
// willows, and moored boats into the *water*, not just terrestrial materials.
export const lakeshore=`
 vec2 eddy=vWorld.xz+vec2(.034,-.045)*clockTime;
 float waterGlow=texture2D(grainTex,eddy*.079+vec2(swell)*.073).r;
 float current=texture2D(waveMap,vec2(eddy.x*.17,eddy.y*.34)+vec2(n.z,n.x)*.15).b;
 float shade=1.;
 if(overhead<.5&&shadowStrength>.0){
  vec3 st=(shadowMatrix*vec4(vWorld+vec3(.0,.012,.0),1.)).xyz*.5+.5;
  float border=max(abs(st.x-.5),abs(st.y-.5));
  if(border<.5&&st.z>.0&&st.z<1.){
   st.xy+=shadowStep*vec2(n.x,n.z)*23.;
   vec2 o=vec2(1.36,.98)*shadowStep,h=vec2(-o.y,o.x);
   vec4 blockers=vec4(texture2D(depthMap,st.xy+o).x,texture2D(depthMap,st.xy-o).x,texture2D(depthMap,st.xy+h).x,texture2D(depthMap,st.xy-h).x);
   vec4 lit=smoothstep(vec4(-.00046),vec4(.00021),blockers-st.z+.00027);
   shade=mix(1.,dot(lit,vec4(.25)),(1.-smoothstep(.37,.5,border))*shadowStrength);
  }
 }
 float pool=(1.-smoothstep(.015,.59,bank))*(1.-night)*(1.-aerial);
 result=mix(result,result*vec3(.73,.91,.81)+vec3(.024,.038,.012)*waterGlow,pool*.47);
 float patchTone=(.168*waterGlow+.087*current-.122);
 result+=patchTone*vec3(.62,.92,.89)*(1.-night)*(1.-aerial);
 // Cast shade modulates the transmitted light, never the reflected sky.
 float occlusion=(1.-shade)*(1.-fres)*(1.-night*.86);
 result*=mix(vec3(1.),vec3(.735,.824,.866),occlusion);
 float highRays=smoothstep(.64,.94,current)*smoothstep(.32,.79,waterGlow);
 vec3 streaks=vec3(.61,.77,.82)*highRays*(.079+gold*.059);
 result+=streaks*shade*(1.-night)*(1.-aerial);
`

