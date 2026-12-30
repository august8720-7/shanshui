// Dot03 · local responses for carved limestone, fired tile, worn wood,
// fine-grained asphalt and translucent canopy. Frequencies in metres stay
// stable under orthographic zoom or a switch to a restored artist asset.
export const skin=`
#if defined(MASONRY) || defined(GRAIN) || defined(CERAMIC) || defined(TARMAC)
 float resolve=1.-smoothstep(16.,91.,distanceToEye);
 vec2 cell=vWorld.xz+vWorld.y*vec2(.24,.93);
 vec3 grit=texture2D(grainTex,cell*2.93).rgb;
 vec3 soil=texture2D(grainTex,cell*.166).rgb;
 vec3 layer=texture2D(grainTex,cell*.022).rgb;
 float damp=smoothstep(.30,.69,.46*layer.g+.36*soil.r+.18*grit.b);
 float deposit=1.-smoothstep(.02,1.38,vWorld.y+.42*grit.b);
 float upward=smoothstep(.13,.95,n.y);
 float wetness=clamp(.128+damp*.36+deposit*.48+smoothstep(2.5,3.,season)*.38,.0,1.);
 float grain=dot(grit-.49,vec3(.08,.091,.053));
 #ifdef TARMAC
  float lane=sin(uv.x*7.7+soil.g*.33+grit.b*.076);
  float edge=smoothstep(.83,.991,abs(lane));
  float fleck=smoothstep(.42,.90,grit.r+.013*soil.g);
  albedo*=mix(vec3(1.),vec3(.986,.987,1.012)*(.932+.13*fleck+.063*grit.b+.072*grain-.047*edge),resolve);
  albedo*=.842+.158*smoothstep(.18,.76,damp+soil.g*.23);
 #endif
 #ifdef MASONRY
  float wear=1.-smoothstep(.15,.70,soil.b*.73+grit.g*.42);
  float granite=smoothstep(.59,.913,grit.b);
  vec3 grey=mix(vec3(.75,.766,.793),vec3(1.08,1.,.869),smoothstep(.16,.77,soil.g));
  albedo*=mix(vec3(1.),mix(vec3(1.),grey,.48)*(.961+grain+.046*granite-.096*wear-.162*deposit),resolve);
  float bloom=smoothstep(.62,.89,soil.g+.18*grit.g)*(1.-upward*.61);
  albedo=mix(albedo,albedo*vec3(.528,.664,.482),bloom*resolve*(.42+.42*deposit));
  albedo*=1.-wetness*.081*resolve;
 #endif
 #ifdef GRAIN
  float cask=sin(uv.x*122.+sin(5.*uv.y+uv.x*11.)+grit.b*.71);
  float fine=1.-smoothstep(.084,.51,fwidth(uv.x)*19.);
  vec3 resin=mix(vec3(.888,.821,.767),vec3(1.12,.976,.903),.51*layer.r+.49*soil.b);
  albedo*=mix(vec3(1.),resin*(.982+.079*grit.g+.054*cask*fine),.55*resolve);
 #endif
 #ifdef CERAMIC
  float glaze=.069*grit.b-.103*soil.r;
  albedo=albedo*(1.+glaze*resolve)+vec3(.001,.003,.004);
 #endif
#endif
#ifdef LOTUS_LAMINA
 // Radial rib system on the cup-shaped leaves; derivatives remove shimmer.
 vec2 p=(uv-.5)*2.;
 float a=atan(p.y,p.x+.00001),r=length(p);
 float veins=cos(a*19.+.134*sin(r*27.));
 float edge=smoothstep(.57,.97,r);
 float line=smoothstep(.814,.996,veins)*(1.-smoothstep(.05,.81,fwidth(a)*7.));
 float light=1.-smoothstep(.0,.76,r);
 albedo*=mix(vec3(.69,.902,.832),vec3(.953,.993,.66),edge);
 albedo+=vec3(.084,.083,.036)*(line+.76*light)*(1.-smoothstep(7.,27.,distanceToEye));
#endif
#ifdef TREE_SPRITE
 float faceLight=clamp(.46+.42*vUv.y+.15*climate.x,.0,1.);
 albedo*=mix(vec3(.618,.727,.79),vec3(.901,.944,.86),faceLight);
#endif
#if defined(LEAF) && !defined(BLOSSOM) && !defined(PETAL)
 float lush=smoothstep(-.025,.194,albedo.g-albedo.r);
 float luma=dot(albedo,vec3(.252,.674,.074));
 albedo=mix(albedo,mix(vec3(luma),albedo,.86)*vec3(1.039,.958,.915),lush);
#endif
`
export const sheen=`
#if defined(MASONRY) || defined(GRAIN) || defined(CERAMIC) || defined(TARMAC)
  float NoV=max(.0,dot(n,view));
  float fres=.028+.972*pow(1.-NoV,4.9);
  vec3 reflected=reflect(-view,n);
  float top=smoothstep(.02,.55,reflected.y);
  vec3 skysheen=mix(haze,vec3(.622,.731,.771),.46*top);
  float sunhit=max(.001,dot(reflected,lightDir));
  float shn=pow(sunhit,65.-27.*soil.r);
  float slope=.018+.075*wetness;
  #if defined(CERAMIC) || defined(GRAIN)
   slope+=.061;
  #endif
  col+=skysheen*(.21+.79*sh)*resolve*slope*fres*(.51+.46*top)*(1.-.53*night);
  col+=sunColor*sh*shn*(.012+.093*wetness)*resolve;
#endif
#ifdef LEAF
 float rim=pow(1.-min(1.,abs(dot(n,view))),3.62);
 float veinLight=pow(max(.0,dot(-view,lightDir)),3.)*.20;
 col+=vec3(.097,.089,.037)*rim*sh*(.29+veinLight)*(1.-night);
 col*=.962+.055*sh;
#endif
`
