/* Painted medium-distance relief only. Does not displace a single vertex. The source
 * DEM is the only source of route height and skyline. Dec. 1 spectral products are
 * broad material hints; individual joints and ledges are illustrative at every zoom.
 * This code is skipped for the straight satellite layer and the high overview.
 */
export const massifHeader=String.raw`
 uniform sampler2D uFabric,uJoints,uCrowns,uScales;
 // 2*det(J)/trace(J^T J) = 2 / (sigma_1/sigma_2 + sigma_2/sigma_1).
 // Estimate the singular-value ratio using the smooth DEM normal to avoid
 // popping at triangle boundaries. UV projections themselves remain fixed.
 float footPrint(vec3 normal,vec3 eye,vec3 chart){
    float c=dot(normal,chart),v=dot(eye,normal),sc=dot(eye,chart)-c*v;
    float openness=clamp(2.*abs(c*v)/max(.001,1.+c*c*v*v-sc*sc),0.,1.);
    return .022+openness*openness*(.79+.21*abs(c));
 }
`
export const massifColour=String.raw`
   // A short near blend overlaps the last metres of the 0-440 m ground study.
   // This middle-frequency pass gently hands back to the mountain air model.
   float fromAbove=smoothstep(4.,23.,uAlt);
   float rockMix=smoothstep(.03,.212-.065*fromAbove,slope)*.98;
   // The close traveller remains on the native alpine roughness. On steep
   // sheltering shoulders, phase in a weak vertical projection before the
   // distant blanket to avoid stretched overhead imagery at cable-car height.
   float lithRange=mix(smoothstep(112.,311.,r),smoothstep(16.-7.32*fromAbove,74.-47.5*fromAbove,r),rockMix)*(1.-smoothstep(4050.,6120.,r));
   lithRange*=(1.-uLayer)*(1.-smoothstep(1390.,3480.,uAlt));
   lithRange*=smoothstep(130.,349.,p.y)*(1.-smoothstep(9550.,10224.,max(abs(p.x),abs(p.z))));
   if(lithRange>.002){
     vec3 fabric=texture2D(uFabric,.5+xz*vec2(1.,-1.)/20480.).rgb;
     float crest=fabric.g*2.-1.;
     float signal=fabric.b-.5;
     float back=sat(dot(-normalize(v),n));
     float steep=smoothstep(.085,.344,slope);
     float hood=smoothstep(.7,1.,n.y);
     float breakUp=smoothstep(.219,.841,.54*outcrop.r+.46*nearR.g+.35*strata);
     // Project joint families onto transverse, roughly N/S and E/W cliff faces.
     // Shared vertical phase and a small NE/SW fracture system conceal transitions.
     vec2 alias=vec2(outcrop.g,region.g)-.5;
     vec2 odd=vec2(8.7,-5.4)*alias+.953*(nearR.gb-.5);
     odd+=vec2(6.17,3.88)*(breakUp-.45)*(.08+.27*smoothstep(157.,598.,r));
     odd+=vec2(1.036,.423)*sin(.092*p.y+.048*p.x+.125*p.z+.64*region.g);
     // Face orientation comes from the existing DEM. Domain warping uses
     // coarse world patch variation; it only sculpts the appearance of joints.
     float kink=(region.g-.491)*.817+(fabric.g-.49)*.438;
     float course=(.533*outcrop.g+.467*nearR.r)-.502;
     float lift=.0194*p.y+sin(.0081*p.y+.0097*p.x-.0107*p.z)*1.43;
     vec2 fold=vec2(kink,course)*vec2(27.8,18.9);
     vec2 ab=vec2(.981*p.x-.177*p.z+.061*p.y,p.y+.058*p.x+.018*p.z);
     vec2 cd=vec2(.986*p.z+.167*p.x-.042*p.y,p.y-.03*p.x+.041*p.z);
     ab+=fold+vec2(-.32+kink,.44+course)*lift;
     cd+=fold.yx+vec2(.346-course,.13+kink)*lift;
     vec2 nh=normalize(n.xz+vec2(.001));
     float dir=smoothstep(.238,.762,abs(nh.y)/(abs(nh.x)+abs(nh.y)+.001));
     vec3 U=texture2D(uJoints,(ab+odd)/512.).rgb;
     vec3 V=texture2D(uJoints,(cd-odd)/512.+vec2(.512,.372)).rgb;
     vec3 relief=mix(V,U,dir);
     vec3 grad=mix(vec3(.167*(V.r-.5),V.g-.5,.986*(V.r-.5)),vec3(.981*(U.r-.5),U.g-.5,-.177*(U.r-.5)),dir);
     float flank=relief.b;
     #ifndef HS_ECONOMY
       vec2 scale2=vec2(.709*(p.x+p.z)+.053*p.y,p.y*1.287-.149*p.z);
       vec3 diag=texture2D(uJoints,(scale2+odd*1.48)/398.+vec2(.19,.632)).rgb;
       float crossJ=.13+.16*(1.-smoothstep(.05,.38,abs(dir-.5)));
       grad=mix(grad,vec3(.709*(diag.r-.5),diag.g-.5,.709*(diag.r-.5)),crossJ);
       flank=mix(flank,diag.b,crossJ);
     #endif
     // On a pass across a wall, the long cleavage is crossed by short
     // oblique seams and stubby exfoliating blocks. A rotated sample, local
     // scree and orthogonal projections prevent uniform wood-like streaking.
     float striation=0.;
     float stain=0.;
     float chipped=0.;
     // Exfoliated faces taper between ledges instead of having etched dark
     // stripes from crest to foot. Three metric scales share no screen phase.
     float cleft=dot(p,vec3(.00937,.04312,-.01792));
     float ledger=sin(cleft+12.8*course+4.42*kink);
     float fleece=sin(.0133*p.y-.0083*p.x+.01943*p.z+5.3*nearR.g);
     float shear=ledger*.573+fleece*.427;
     float strataStrength=.56+.44*smoothstep(-.62,.691,shear);
     float activeHill=1.-smoothstep(930.,2860.,r);
     #ifndef HS_ECONOMY
     if(activeHill>.007){
       vec2 altV=vec2(.953*p.y+.302*p.x-.26*p.z,.834*p.x+.472*p.z-.17*p.y);
       vec2 altU=vec2(.874*p.y-.358*p.z-.21*p.x,.82*p.z-.407*p.x+.23*p.y);
       altV+=odd.yx*.641;altU-=odd.yx*.54;
       vec3 cleave=texture2D(uJoints,altU/201.+vec2(.249,.438)).rgb;
       vec3 split=texture2D(uJoints,altV/229.+vec2(.992,.261)).rgb;
       vec3 bedding=mix(cleave,split,dir);
       float folded=smoothstep(.197,.74,breakUp*.537+.35*outcrop.g+.389*(.58-nearR.b)+.17*relief.b);
       float e=activeHill*(.18+.314*folded);
       float strip=(mix(split.b,cleave.b,.387)-.46)*(1.113-.682*strataStrength);
       vec3 bgn=vec3(mix(-.210,.302,dir),.90,mix(-.358,-.23,dir))*(bedding.r-.5);
       bgn+=vec3(mix(-.407,.834,dir),.083,mix(.82,.472,dir))*(bedding.g-.5);
       grad=mix(grad,bgn,e);
       flank=mix(flank,bedding.b,e*.729);
       striation=e*(bedding.b-.485)+activeHill*.31*strip;
       if(r<775.){
         vec3 pat=texture2D(uFloor,vec2(dot(p,vec3(.691,-.476,-.543)),dot(p,vec3(.591,.807,.31)))/27.+odd*.024).rgb;
         vec3 marks=texture2D(uRock,vec2(dot(p,vec3(.861,.16,.571)),dot(p,vec3(.123,.691,-.821)))/31.5-odd*.035).rgb;
         float crisp=smoothstep(.008,.36,back)*(1.-smoothstep(326.,772.,r));
         stain=crisp*(.592*(pat.g-.501)+.32*(marks.b-.456)+.112*(pat.b-.478));
         chipped=crisp*(.547*(marks.r-.526)+.636*(pat.r-.48)+.20*(marks.g-.495));
         flank+=.61*chipped+.29*stain;
       }
     }
     #endif
     float patina=outcrop.r*.293+nearR.r*.231+region.g*.269+region.b*.207+stain*.397;
     float longBand=flank-.492;
     float breakShade=.56*(nearR.b-.42)+.86*strata+.363*(outcrop.g-.473);
     float band=mix(longBand*strataStrength,longBand*(.52+.371*breakUp)*strataStrength+.243*breakShade,.672);
     float ledge=smoothstep(.416,.869,.361*relief.g+.479*relief.r+.268*shear);
     band+=.137*(ledge-.38)*smoothstep(.238,.711,.62*outcrop.r+.38*nearR.r);
     float crack=(1.-smoothstep(.103,.499,flank+.177*striation+.08*shear))*(.48+.44*steep)*(.46+.58*breakUp)*strataStrength;
     float weatherGutter=smoothstep(-.329,.731,shear+.54*(outcrop.g-.5)-.81*(flank-.48));
     float skyGap=sat(crest*.22+.72);
     float channel=sat(.67+.33*crest-.142*crack);
     float widthFade=smoothstep(0.,.535,back);
     vec3 tangent=grad-n*dot(grad,n);
     vec3 faceN=normalize(n-(1.77+.72*steep)*tangent*(.38+.62*widthFade));
     float side=sat(dot(faceN,sun)+.01);
     side=mix(sat(dot(n,sun)+.036),side,.572+.247*breakUp);
     float sunHit=side*mix(.038,1.,oblique);
     float lowSun=smoothstep(-.064,.117,sun.y);
     float earlyLit=oblique*(.847*side+.153*sat(dot(n,sun)+.03));
     float glint=oblique*sat((.33*crest+.69*flank-.236)*side);
     // Blue shadow light and warm, weathered slabs. Foliage retains genuine TCI
     // patch locations and the DEM terrain's registered broad exposures.
     float shadeRock=.402+.064*crest+.261*(patina-.44)+.234*band+.136*signal+.232*strata;
     shadeRock+=.257*striation+.178*chipped+.151*stain;
     vec3 wetClay=vec3(.914,.951,.998)+vec3(.035,.017,-.024)*(patina-.456);
     vec3 feldspar=vec3(1.083,1.036,.971)+vec3(.092,.041,-.034)*(patina-.428);
     float oxideFilm=smoothstep(.214,.712,.361*patina+.266*nearR.g+.213*flank-.19*stain+.462*ledger);
     vec3 dryTone=mix(wetClay,feldspar,oxideFilm);
     vec3 slab=clamp(shadeRock,.109,.671)*dryTone;
     vec3 dayLight=vec3(.58,.589,.624)*(.81+.26*channel)+vec3(.671,.614,.489)*sunHit;
     vec3 morning=vec3(.418,.477,.589)*(.80+.376*lowSun)*(.81+.30*channel)+vec3(1.,.588,.245)*lowSun*earlyLit;
     vec3 underRock=slab*mix(dayLight,morning,uDawn);
     underRock+=(vec3(.035,.04,.048)*(.75+.37*skyGap)+vec3(.095,.078,.041)*glint*(1.+uDawn))*shade;
     float alcoves=max(.0,weatherGutter*.153-ledge*.055)*(.39+.61*steep);
     underRock*=1.-.358*crack-alcoves*(1.-.59*sunHit);
     underRock+=vec3(.025,.022,.015)*ledge*side*oblique;
     // Wind-pruned pine shelves read as individual dark seams, not uniformly
     // distributed green freckles. Use the non-forest mask to spare the forest.
     float lichen=sat((.491-fabric.r)*1.59+(.60-steep)*.163+(patina-.465)*.745+.112-.414*striation+.183*stain);
     float fringe=smoothstep(.28,.64,lichen+.294*crack);
     vec3 scrub=mix(vec3(.177,.239,.157),vec3(.208,.269,.222),uDawn);
     underRock=mix(underRock,scrub*(.655+side*.477+band*.347),fringe*.647);
     float broadRock=smoothstep(.29,.756,.597*fabric.r+.293*steep+.173*stone+.213*signal+.067*(breakUp-.5));
     float blade=(1.-smoothstep(240.,540.,r))*smoothstep(.117,.324,slope)*.786;
     float location=max(broadRock,max(blade,.936*smoothstep(.171,.394,slope)));
     float exposed=location*(.716+.219*steep);
     // Broad convexity gives a little lift to skylit crests, darkening only
     // sheltered gullies. No extra shadow shape is projected onto any path.
     vec3 copse=col*(1.+.135*crest+.208*signal+(.23*band+.051*(nearR.b-.5))*(.5+.5*hood));
     copse+=vec3(.035,.019,-.008)*smoothstep(.26,.875,crest)*(.42+sunlit*.62);
     // At 350-400 m the instanced silhouettes thin out. Pick up with a
     // filtered texture of crowns and branches lit by a normal in local world
     // space. This deliberately never replaces real measured height or trees.
     vec2 roots=vec2(.9579*xz.x-.2871*xz.y,.2871*xz.x+.9579*xz.y);
     vec2 subt=4.63*(outcrop.gb-.5)+8.16*(region.rg-.5)+vec2(.0181,-.0267)*p.y;
     vec3 tree=texture2D(uCrowns,(roots+subt)/336.).rgb;
     vec2 limb=mat2(.9579,-.2871,.2871,.9579)*(tree.rg-.5);
     float bloom=tree.b-.445;
     #ifndef HS_ECONOMY
       vec2 lobe=vec2(.938*p.x+.347*p.z,-.347*p.x+.938*p.z);
       vec3 cop=texture2D(uCrowns,(lobe+subt.yx)/591.+vec2(.371,.136)).rgb;
       limb=mix(limb,mat2(.938,.347,-.347,.938)*(cop.rg-.5),.376);
       bloom=mix(bloom,cop.b-.445,.393);
     #endif
     vec3 leafN=normalize(n*.47+vec3(1.54*limb.x,.645,1.54*limb.y));
     float crownDirect=sat(dot(leafN,sun)+.112);
     float bright=sat((crownDirect-.32)*.96+.54*bloom);
     float shrubs=.511+.489*smoothstep(42.,318.,r);
     float cloak=.644+.354*smoothstep(.12,.91,.528-.615*signal-.59*crest);
     float localVar=hood*.026+.082*region.g+.21*(patina-.424);
     float visible=sat((1.-exposed)*1.303);
     float halfShade=sat(.23+.611*oblique+.168*crest);
     vec3 indigo=vec3(.846,.946,1.012);
     vec3 umber=vec3(1.059,1.01,.919);
     vec3 pine=mix(indigo,umber,.42+.42*oblique+localVar)*copse;
     // Keep genuine woodland patches visible beneath the synthetic surface.
     pine=mix(pine,mix(vec3(.076,.143,.122),vec3(.143,.256,.139),sat(.39+.34*signal+.31*crest+localVar))*(.594+halfShade*.493),.242);
     float crownShade=smoothstep(.387,.648,.491*tree.b+.35*crest+.193*(1.-halfShade)); 
     float canopyLOD=smoothstep(450.,2090.,r);
     float foliageContrast=1.-.395*canopyLOD;
     pine*=1.+(.573*bloom*foliageContrast+.241*(crownDirect-.43)+.105*(nearR.g-.5)-.079*crownShade)*cloak;
     pine+=bright*oblique*(.569+.431*sat(bloom+.31))*mix(vec3(.067,.069,.037),vec3(.171,.073,.032),uDawn)*(.905+crest*.64);
     copse=mix(copse,pine,shrubs*visible);
     // A little shallow vertical lichen interrupts long joints in the
     // high-sun face; the same fabric holds pine scrub at cold shadow edges.
     float bandLeaf=smoothstep(.416,.73,patina*.47+.402*nearR.b+.131*breakUp+.192*crack+.179*bloom);
     float coverFissure=smoothstep(.172,.684,crack*1.38+.381*breakUp+.197*bloom-.316*stain);
     vec3 darkPine=mix(vec3(.096,.143,.129),vec3(.123,.155,.17),uDawn)*(.894+1.23*bloom+.274*sunHit);
     vec3 seam=mix(mix(pine,darkPine,.26+.47*coverFissure),underRock,.097+.223*steep);
     underRock=mix(underRock,seam,bandLeaf*(.42+.55*fringe)*(.9-.47*steep));
     underRock*=(1.+.23*breakShade+.04*(breakUp-.44));
     // Small rock basins can hold dark woody growth, concentrated in
     // sheltered cracks rather than sampled evenly across the stone face.
     float sheltered=coverFissure*sat(.22+.35*fringe+.692*bloom+.53*breakUp-.48*signal-.254*crest+.386*striation);
     underRock=mix(underRock,darkPine,.759*sheltered);
     underRock=mix(underRock,seam,fringe*clamp(.573+1.01*crack+.86*bloom,0.,1.));
     vec3 composite=mix(copse,underRock,exposed);
     // Exfoliation at the 30–200 m passing distance of a gondola. Field is
     // synthesized on a 32m torus in metric space; it never moves the mesh or
     // repeats in screen space. The no-shadow inspection mode is unchanged.
     float escarp=smoothstep(.071,.231,slope)*(1.-smoothstep(159.,492.,r))*smoothstep(7.,28.,r);
     if(escarp>.003){
       // Use three fixed world projections. Favor the less elongated
       // footprint without rotating the stone as the visitor moves.
       const vec3 ax=vec3(-.245,.0,.970),ay=vec3(-.086,.996,-.022);
       const vec3 bx=vec3(.964,.0,.266),by=vec3(.084,.95,-.305);
       vec3 beam=normalize(v);
       float wa=footPrint(n,beam,vec3(.966,.088,.244));
       float wb=footPrint(n,beam,vec3(-.252,.317,.916));
       vec2 crackShift=.032*(region.rg-.48)+.057*(nearR.bg-.46)+.005*odd;
       vec2 waveA=vec2(dot(p,ax),dot(p,ay))/23.7+crackShift;
       vec2 waveB=vec2(dot(p,bx),dot(p,by))/27.-crackShift.yx;
       vec4 leeward=texture2D(uScales,waveA);
       vec4 windward=texture2D(uScales,waveB);
       float flatEdge=wb/(wa+wb+.0001);
       vec4 k=mix(leeward,windward,flatEdge);
       vec3 slipA=ax*(leeward.r-.5)+ay*(leeward.g-.5);
       vec3 slipB=bx*(windward.r-.5)+by*(windward.g-.5);
       vec3 reliefN=mix(slipA,slipB,flatEdge);
       float iron=k.a-.512;
       float flake=.772*(k.b-.516);
       #ifndef HS_ECONOMY
         const vec3 crossX=vec3(-.498,.0,.867),crossY=vec3(-.199,.973,-.114);
         vec2 ledge=vec2(dot(p,crossX),dot(p,crossY))/15.39+.29*crackShift+vec2(.137,.914);
         vec4 sheet=texture2D(uScales,ledge);
         vec3 dip=crossX*(sheet.r-.5)+crossY*(sheet.g-.5);
         float small=1.-smoothstep(105.,311.,r);
         float wc=footPrint(n,beam,vec3(.844,.229,.485));
         float contribution=wc/(wa+wb+wc+.0001);
         float blend=small*(.145+.76*contribution);
         reliefN=mix(reliefN,dip,blend);
         flake=mix(flake,sheet.b-.514,blend);
         iron=mix(iron,sheet.a-.511,blend);
         k=mix(k,sheet,blend);
         vec3 pearls=texture2D(uFloor,vec2(dot(p,ax),dot(p,ay))/5.63-.027*odd).rgb;
         flake+=.29*(pearls.r-.49)*small;
       #endif

       float factor=smoothstep(.103,.421,back);
       vec3 granule=reliefN-n*dot(reliefN,n);
       vec3 microN=normalize(n-granule*(.936+.378*steep));
       float facet=sat(dot(microN,sun)+.031)-sat(dot(n,sun)+.031);
       float cavity=1.-smoothstep(.157,.498,k.b+.17*longBand);
       float upLight=microN.y-n.y,brightUp=.386*upLight;
       float spores=smoothstep(-.213,.325,iron+.291*bloom+.231*signal+.079*fringe+.045*upLight);
       float ochre=smoothstep(.187,.89,.54*patina+.325*region.g+.311*k.a+.051*(k.r-k.g)-.158*cavity);
       vec3 earth=mix(vec3(.834,.917,.962),vec3(1.236,1.089,.926),ochre);
       vec3 damp=mix(vec3(.119,.159,.137),vec3(.261,.309,.168),sat(.56+.72*crest+.64*bloom+.77*flake+.241*facet));
       vec3 panelLight=mix(vec3(.665,.715,.746),vec3(.451,.602,.778),uDawn)+vec3(.625,.541,.414)*oblique*(.62+.38*side);
       vec3 panel=(.363+.062*crest+.157*band+.087*strata+.033*patina+.118*flake)*earth*panelLight;
       float lowBrush=smoothstep(.151,.81,.358*(1.-steep)+.261*(1.-fabric.r)+.17*cavity+.093*fringe+.438*spores+.054*bloom);
       vec3 mineral=mix(mix(underRock,panel,.63),damp*panelLight,lowBrush*.873);
       float wetGrain=.192*(spores-.527)+.137*iron;
       float illumination=1.+1.288*flake+.378*facet*(.247+.753*oblique)+brightUp*.89;
       vec3 dust=mix(composite,mineral,.65+.279*steep);
       dust*=mix(1.,illumination-.146*cavity-wetGrain,.507+.493*factor);
       composite=mix(composite,dust,escarp);
     }
     // Intermediate exfoliation fronts. Preserve the broad joint field, but
     // let some grooves terminate at slightly oblique ledges and pine seams.
     // The relief strength fades with distance; the material axes do not.
     float apron=smoothstep(121.,345.,r)*(1.-smoothstep(978.,1937.,r))*smoothstep(.115,.352,slope);
     if(apron>.002){
       vec2 drift=(outcrop.rg-.49)*.58+(nearR.gb-.46)*.176+.09*odd;
       vec4 exA=texture2D(uScales,vec2(dot(p,vec3(.167,.284,.887)),dot(p,vec3(-.3,.889,-.316)))/105.8+drift*.26);
       vec4 exB=texture2D(uScales,vec2(dot(p,vec3(.95,-.324,.095)),dot(p,vec3(.307,.831,-.392)))/129.5-drift*.31);
       vec4 ex=mix(exA,exB,.13+.741*dir);
       float weather=ex.b-.513,oxide=ex.a-.51;
       float scatter=.42*(ex.g-.49)+.294*(ex.r-.516)+.78*weather;
       float mica=.664+.28*smoothstep(-.236,.281,signal+weather+.26*fringe);
       float alcove=smoothstep(.113,.593,.36*fringe+.113*breakUp+.327*crack+.462*oxide-.411*weather+.64*bloom-.095*crest);
       vec3 coat=mix(vec3(.742,.845,.98),vec3(1.009,.964,.831),.558+.39*sunHit);
       vec3 granitic=coat*(.483+.384*side*oblique+.079*skyGap)*(.496+.121*patina+.158*scatter+.191*band);
       granitic*=mix(vec3(.994,1.,1.083),vec3(.864,.91,1.184),uDawn);
       vec3 growth=mix(vec3(.114,.189,.14),vec3(.213,.242,.159),.36+.63*sunHit);
       growth*=.834+.751*bloom+.43*scatter+.086*lowSun;
       vec3 weathered=mix(composite,granitic,.257+.12*breakUp);
       weathered*=1.+.729*weather+.268*scatter-.226*oxide;
       weathered=mix(weathered,growth,.721*alcove*alcove);
       composite=mix(composite,weathered,apron*mica*(.348+.638*location));
     }
     // A very narrow warm strip on the sun-facing summit shoulders. Depth
     // and foreground occlusion remain those of the measured terrain mesh.
     if(uDawn>.01){
       float facing=pow(sat(dot(normalize(v),sun)),5.);
       float edgeGlow=pow(1.-back,2.86)*(.71+.29*steep);
       float dawnEdge=(.29+.71*facing)*lowSun*oblique*edgeGlow*(.427+.575*smoothstep(-.34,.63,crest));
       composite+=vec3(.294,.154,.049)*dawnEdge;
     }
     // Blend into close alpine granite gently without the blue rim of a
     // hand-placed pillar against a steep DEM wall.
     composite*=mix(vec3(1.),vec3(.982,1.,1.052),exposed*steep*(1.-uDawn)*.742);
     col=mix(col,max(composite,vec3(.036,.046,.052)),lithRange);
   }
`

