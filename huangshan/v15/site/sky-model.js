// Sky in local ENU space (east +X, north -Z). Scenery only; no weather data.
export const airModel=String.raw`
 uniform float uTime,uHaze,uAlt,uDawn;
 uniform sampler2D uRock;
 uniform vec3 uSun;
 #define sun uSun
 vec3 edgeSky(vec3 d){
   float e=pow(max(.0,dot(normalize(d.xz+vec2(.0001)),normalize(sun.xz))),3.);
   vec3 day=mix(vec3(.827,.871,.896),vec3(.989,.929,.812),e);
   float ku=smoothstep(-.105,.142,sun.y);
   vec3 horizon=mix(vec3(.34,.443,.568),vec3(.779,.787,.808),ku);
   vec3 peach=mix(vec3(.833,.578,.507),vec3(1.,.805,.571),ku);
   return mix(day,mix(horizon,peach,e),uDawn);
 }
`
export const skyModel=String.raw`
 varying vec3 ray;
 void main(){
   vec3 d=normalize(ray);
   float gap=clamp(dot(d,normalize(sun)),0.,1.);
   float glow=pow(gap,7.);
   float v=smoothstep(0.,.69,d.y);
   float up=smoothstep(-.113,.158,sun.y);
   vec3 zen=mix(vec3(.307,.542,.706),mix(vec3(.039,.102,.234),vec3(.265,.458,.61),up),uDawn);
   vec3 base=mix(edgeSky(d),zen,pow(v,.391));
   float k=smoothstep(.0,.28,d.y);
   vec2 uv=d.xz*vec2(.126,.28)/(max(.0,d.y)+.085)+vec2(.00026*uTime,.0);
   float fil=texture2D(uRock,uv).a*.76+texture2D(uRock,uv*2.74).a*.24;
   float bank=texture2D(uRock,uv*vec2(1.077,.48)+vec2(.219,.554)).a;
   float puff=texture2D(uRock,uv*1.77+vec2(.197,.279)).a;
   vec3 cirrus=mix(vec3(.956,.967,.964),vec3(1.,.842,.65),.63*pow(gap,4.));
   base=mix(base,cirrus,smoothstep(.48,.76,fil)*.481*smoothstep(.01,.19,d.y)*uHaze);

   // Wisps and broken banks have different scales. Define the slope along
   // the physical key, so the warm edge stays put when the camera turns.
   if(uDawn<.02&&uHaze>.01){
      vec2 heading=normalize(sun.xz+vec2(.0001));
      vec2 warp=uv+vec2(.041,-.039)*(fil-.51);
      float form=.386*fil+.393*puff+.221*bank;
      float volume=smoothstep(.487,.764,form);
      float edgeLight=smoothstep(.288,.613,.391*puff+.609*fil);
      float lee=texture2D(uRock,warp*1.77+vec2(.197,.279)+heading*.029).a;
      float flank=clamp(.45+.936*(puff-lee)+.31*(form-.55),.0,1.);
      vec3 cloud=mix(vec3(.631,.733,.815),vec3(1.,.971,.925),flank);
      cloud+=vec3(.131,.094,.054)*edgeLight*(.36+glow);
      float top=smoothstep(.006,.183,d.y);
      base=mix(base,cloud,.713*volume*top);
      base+=vec3(.095,.056,.024)*pow(gap,2.347)*(1.-top);
      vec3 highBlue=vec3(.914,.962,.998);
      base*=mix(vec3(1.),highBlue,top*(1.-volume));
   }

   if(uDawn>.02){
     // Warm under-light at the base of cloud, cool cores above it.
     float roll=smoothstep(.469,.665,.51*bank+.28*puff+.21*fil);
     float under=smoothstep(.341,.608,.66*puff+.34*fil);
     vec3 side=mix(vec3(.48,.418,.438),vec3(.746,.657,.574),up)*(.773+.35*under);
     float silver=smoothstep(.468,.732,.36*fil+.37*puff+.27*(1.-bank));
     float bankFloor=smoothstep(.033,.218,d.y);
     side+=vec3(.305,.249,.176)*glow*(.187+.82*under);
     side+=vec3(.136,.107,.086)*silver*bankFloor*(.545+.455*glow);
     side=mix(side,vec3(.429,.466,.544)+.2*up,.071*(1.-under)*bankFloor);
     base=mix(base,side,roll*uHaze*.712*smoothstep(.008,.157,d.y));
     base+=vec3(.098,.060,.009)*pow(gap,8.)*up;
     base+=vec3(.109,.078,.042)*pow(gap,71.)*up;
   }else{
     base+=vec3(.252,.118,.016)*pow(gap,6.)*smoothstep(.01,.22,d.y);
     base+=vec3(.534,.43,.268)*pow(gap,123.);
   }
   // Approx. 0.53° solar disk; it is depth-tested against the real DSM.
   float angle=length(d-sun);
   base=mix(base,min(base,vec3(.994,.943,.86)),uDawn*.875);
   float disc=1.-smoothstep(.00432,.00508,angle);
   float halo=exp(-angle*59.)+.38*exp(-angle*19.);
   base+=vec3(1.,.732,.361)*(1.087*disc+.222*halo);
   if(uDawn>.01&&uHaze>.01&&d.y<-.016){
     float jitter=hsCloudPhase(gl_FragCoord.xy);
     vec4 cloud=cloudPass(cameraPosition+64000.*d,uSun,uTime,jitter);
     base=mix(base,cloud.rgb,cloud.a);
   }
   gl_FragColor=vec4(base,1.);
 }
`

