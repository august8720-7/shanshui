// View-lighting only. No weather forecast, height displacement, new data,
// textures, path calculations or social information. Shared by art DEM,
// middle canopies and the GLO-90 horizon so the same ray looks continuous.
export const ridgeAir=String.raw`
 vec3 hsHalfSpace(vec3 direction){
   return normalize(direction+vec3(.00001,0.,-.00001));
 }
 // Integral of an exponentially stratified sky along the interval between
 // two elevations. Clamping near the valley floor avoids runaway extinction.
 float hsColumn(float from,float to,float layer,float height){
   float airy=min(from,to)-layer;
   float span=abs(to-from)/height;
   float average=span<.026?1.-.5*span:(1.-exp(-span))/span;
   return exp(-clamp(airy/height,-.22,13.))*average;
 }
 vec4 hsAerial(vec3 target,vec3 aim,float distance){
   float lens=smoothstep(590.,9850.,uAlt);
   float run=length(target.xz-cameraPosition.xz);
   float ray=distance*mix(1.,clamp(run/max(distance,1.),.14,1.),lens*.84);
   float aerosol=hsColumn(cameraPosition.y,target.y,493.,1075.);
   float molecular=hsColumn(cameraPosition.y,target.y,480.,7440.);
   float path=max(0.,ray-39.);
   float extinction=path*(.000061*molecular+.000137*aerosol);
   float density=(1.-exp(-extinction))*(.88-.28*lens);
   // High overview remains readable as a terrain map. Reduce the art haze
   // only in the central basin at that very high elevation; the outer rim
   // keeps the geographical extent and lower views use the original taper.
   float mapClear=smoothstep(5800.,11050.,uAlt);
   float tile=1.-smoothstep(2320.,10432.,max(abs(target.x),abs(target.z)));
   density*=1.-(1.-uDawn)*mapClear*(.072+.528*tile);
   float toward=pow(clamp(dot(aim,uSun),.0,1.),7.);
   float range=smoothstep(750.,6830.,run);
   float cool=smoothstep(156.,1740.,target.y);
   vec3 slate=mix(vec3(.548,.641,.711),vec3(.541,.639,.722),cool);
   vec3 tint=mix(slate,edgeSky(aim),.239+range*.246);
   tint=mix(tint,vec3(.868,.756,.614),toward*.244);
   vec3 twilight=mix(vec3(.371,.479,.610),vec3(.974,.728,.514),toward);
   tint=mix(tint,twilight,.82*uDawn);
   density+=uDawn*(.191*toward+.032)*smoothstep(280.,3830.,run);
   if(uDawn>.021){
      float inversion=hsColumn(cameraPosition.y,target.y,1340.,524.);
      float soften=inversion*smoothstep(440.,2750.,run)*(1.-.34*lens);
      density+=uDawn*soften*(.145+.212*toward);
      vec3 powder=mix(vec3(.487,.591,.716),vec3(.854,.702,.558),toward*.729);
      tint=mix(tint,powder,.44*soften);
   }
   return vec4(tint,clamp(density,0.,.87));
 }
 // A second, visual-only layer in low terrain. Reading the same world UV
 // for canopy bases and the ground avoids a floating line of haze.
 vec4 hsBasinVeil(vec3 p,vec3 aim,float r){
   if(uHaze<=.0||r<=180.||p.y>1699.||cameraPosition.y<733.)return vec4(0.);
   float high=smoothstep(1100.,10000.,uAlt);
   float layer=840.+uDawn*290.;
   float crossing=clamp((cameraPosition.y-layer)/max(1.,cameraPosition.y-p.y),0.,1.);
   vec2 shore=mix(cameraPosition.xz,p.xz,crossing);
   vec2 drift=vec2(1.83,.493)*uTime;
   const mat2 m=mat2(.786,.618,-.618,.786);
   vec2 v=(shore+drift)*vec2(.000146,.000184);
   float h=texture2D(uRock,v).a;
   vec2 warp=m*(v+vec2(.087,-.081)*(h-.49))*2.04;
   float edge=texture2D(uRock,warp+vec2(.093,.02)).a;
   float banks=h*.649+edge*.351;
   float pockets=smoothstep(.413,.752,banks);
   float top=767.+324.*banks+256.*uDawn;
   float cover=pockets*smoothstep(.0,227.,top-p.y);
   float advance=pow(max(0.,dot(aim,uSun)),7.);
   vec3 cool=vec3(.601,.695,.788),warm=vec3(.968,.938,.881);
   float relief=clamp(.51+.975*(banks-.5)+.378*(h-edge),.05,.96);
   #ifndef HS_ECONOMY
    float tuft=texture2D(uRock,warp*1.687+vec2(.311,.126)).a;
    vec2 wind=normalize(uSun.xz+vec2(.0001))*.031;
    float lip=texture2D(uRock,warp+wind).a;
    relief+=.669*(edge-lip)+.216*(tuft-.48);
    cover+=.068*smoothstep(.58,.794,tuft)*smoothstep(16.,235.,1086.-p.y);
   #endif
   vec3 light=mix(cool,warm,smoothstep(.18,.81,relief));
   light+=vec3(.076,.036,-.021)*advance;
   if(uDawn>.016){
     vec2 bankUV=shore/1325.+drift*.00055;
     float pool=texture2D(uRock,bankUV*.683+vec2(.131,.06)).a;
     float crest=texture2D(uRock,m*bankUV*2.069).a;
     float core=smoothstep(30.,446.,1280.+(pool-.5)*273.-p.y);
     float broad=smoothstep(929.,1510.,cameraPosition.y)*core;
     cover=max(cover,broad*(.883+.174*crest));
     vec3 dawn=mix(vec3(.497,.579,.698),vec3(.972,.756,.528),.31+.69*advance);
     dawn+=(.134*(crest-.48)+.16*(pool-.5));
     light=mix(light,dawn,uDawn);
   }
   float path=smoothstep(205.,1190.,r);
   float atEye=smoothstep(735.,1228.,cameraPosition.y);
   float altitude=mix(.628-.241*high,.921,uDawn);
   float mapClarity=smoothstep(6320.,10920.,uAlt)*(1.-uDawn);
   float margin=smoothstep(2570.,8890.,max(abs(p.x),abs(p.z)));
   float column=path*atEye*cover*altitude*(1.-mapClarity*(.468-.395*margin));
   return vec4(light,min(.90,column));
 }
`

