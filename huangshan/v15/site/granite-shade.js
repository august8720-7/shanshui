// Surface study of exfoliation, broken joints, ochre soil and lichen.
// These are appearance masks, not fabricated summit geometry. No vertex,
// elevation sample, route or satellite image is changed by this code.
export const exposedFace=String.raw`
    // Local granite is often read as blue-grey strips, not a uniformly
    // sharpened rock texture. Sample the same two crossed joint systems on all
    // three projections to avoid a seam at the shoulder of a ridge.
    float weightR=1.-smoothstep(126.,441.,r);
    float weightN=1.-smoothstep(9.,58.,r);
    vec2 x1=vec2(.90*p.x+.18*p.z+.083*p.y,p.y+.064*p.x+.371*p.z);
    vec2 x2=vec2(.36*p.x+.903*p.z-.060*p.y,p.y-.413*p.x-.035*p.z);
    float blend=smoothstep(.24,.74,abs(n.z)/(abs(n.z)+abs(n.x)+.09));
    vec4 flute1=texture2D(uRock,vec2(.103,.064)*x1+.087*s.rg);
    vec4 flute2=texture2D(uRock,vec2(.101,.057)*x2+.062*lit.gb);
    vec4 coarser=mix(flute2,flute1,blend);
    float twist=.342*coarser.g+.243*lit.r+.427*s.g;
    float iron=smoothstep(.412,.714,twist);
    float crystals=(lit.r-.5)*.21+(s.r-.5)*.29;
    vec3 glaze=vec3(.988,.982,.98)+vec3(.109,.071,.031)*(2.1*iron-1.);
    vec3 ridged=rock*glaze;
    float value=coarser.r*.72+coarser.g*.31-.508;
    ridged+=vec3(clamp(.693*value+crystals,-.229,.196));
    ridged*=.647+.353*smoothstep(.202,.422,coarser.r+.13*(s.r-.5));
    float grime=smoothstep(.565,.795,.72*twist+.28*coarser.g);
    ridged*=mix(vec3(1.),vec3(.556,.702,.465),grime*.791);
    // Mica inclusions, tiny washed channels and step-like flecks of dirt.
    // High-frequency masks fade before their screen footprint goes sub-pixel.
    vec3 under=ground;
    vec2 threaded=swivel*(a+coarser.rg*.033);
    vec3 weather=texture2D(uFloor,threaded/2.926).rgb;
    float mottled=smoothstep(.41,.666,.517*weather.g+.328*lit.g+.155*s.g);
    vec3 soilHue=mix(vec3(1.092,.919,.819),vec3(.916,1.049,.843),mottled);
    float root=smoothstep(.42,.816,.491*weather.g+.381*lit.g+.146*coarser.g);
    float flake=(weather.r-.5)*.205+(.53-weather.b)*.139;
    float fine=1.-smoothstep(12.,66.,r);
    under=under*mix(vec3(1.),soilHue,.8*weightR)+flake*fine*.831;
    under+=vec3(.044,.052,.034)*root*weightR;
    #ifndef HS_ECONOMY
      if(r<48.){
       vec2 noiseU=(xz+vec2(-.64,.046)*p.y)*.685;
       vec2 sunRay=normalize(sun.xz+vec2(.002))*.00237;
       float disk=texture2D(uFloor,noiseU).r;
       float diff=texture2D(uFloor,noiseU+sunRay).r-texture2D(uFloor,noiseU-sunRay).r;
       float bump=clamp(.426*diff-.013,-.105,.105);
       float lay=smoothstep(.1,.867,disk)*.067;
       vec3 impact=vec3(bump+lay-.034+(disk-.5)*.216)*weightN;
       float glint=smoothstep(.794,.962,disk)*weightN;
       ridged+=impact*.91+glint*vec3(.126,.116,.089);
       under+=impact;
      }
    #endif
    vec3 closeFace=mix(max(under,vec3(.085,.085,.074)),max(ridged,vec3(.127,.126,.121)),stone);
    base=mix(base,closeFace,close);
`

