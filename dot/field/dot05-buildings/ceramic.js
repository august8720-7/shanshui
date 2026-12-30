// West Lake · curved pan and cover tiles. Existing roofs have one pair of
// rectangular UV coordinates per whole building face; no atlas is added.
// The original flat, European shingle photograph becomes a distant fallback.
export const ceramicHead=`
uniform vec4 xh05TileDesign;
float xh05CeramicHash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
vec3 xh05Ceramic(vec3 p,vec2 uv,vec3 vColor,vec3 oldSurface,float dist,out float bump){
 vec2 scale=xh05TileDesign.xy;
 vec2 uv0=(uv+vec2(.0012,0.))*scale;
 vec2 pix=min(vec2(.64),max(vec2(.0023),fwidth(uv0)));
 float close=1.-smoothstep(.21,.69,pix.x);
 float course=1.-smoothstep(.13,.59,pix.y);
 float depth=1.-smoothstep(52.,124.,dist);
 float amt=1.-smoothstep(160.,430.,dist);
 float c=uv0.x;
 float col=floor(c);
 float vary=xh05CeramicHash(vec2(col,xh05TileDesign.z));
 // Each cap sits straight; only its short glazing lap shifts slightly.
 float v=uv0.y+vary*.103+.057*abs(fract(c)-.5);
 float row=floor(v);
 float rv=fract(v);
 float f=abs(fract(c)-.5);
 float gap=smoothstep(.221-pix.x*.19,.35+pix.x*.15,f);
 float radius=max(.001,1.-pow(f/.318,2.));
 float convex=sqrt(radius)*(1.-gap);
 float pan=.22*(1.-abs(1.-2.*f))*(1.-gap)+.038;
 float cap=convex+.28*pan;
 float edge=min(.181,pix.y*.458);
 float lip=smoothstep(.827-edge,.931+edge,rv);
 float joint=1.-smoothstep(.027-edge,.106+edge,rv);
 float touch=smoothstep(.184,.381,f)*(.88-.38*smoothstep(.422,.5,f));
 float micro=texture2D(grainTex,p.xz*.167+p.y*.147).g;
 float pigment=texture2D(grainTex,p.xz*.031+p.y*.0157).r;
 float spots=texture2D(grainTex,p.xz*.855+p.y*.619).b;
 float random=xh05CeramicHash(vec2(col,row)+floor(p.xz*.093)*.006);
 float oxidation=smoothstep(.58,.84,pigment*.48+spots*.34+micro*.18);
 float edged=max(touch*.58,gap*.38);
 float ochre=xh05TileDesign.w;
 vec3 defaultGrey=vec3(.271,.301,.307),weatheredBronze=vec3(.436,.361,.247);
 vec3 ground=mix(defaultGrey,weatheredBronze,ochre);
 vec3 tone=mix(ground,vColor*.865,.42);
 tone*=.967+(pigment-.47)*.241+(micro-.5)*.148+(spots-.5)*.12+(random-.48)*.113;
 #ifdef XH05_QUIET_ROOF
  tone*=.989+close*(.047*cap-.039*edged)+course*(.052*lip-.133*joint);
 #else
  tone*=.98+close*(.225*cap-.17*edged)+course*(.10*lip-.196*joint);
 #endif
 tone=mix(tone,tone*vec3(1.002,1.075,.847),oxidation*(.28+(1.-gap)*.15));
 vec3 farTone=mix(oldSurface,tone,.64);
 // Prefilter to the colour of the whole pan / cap instead of binary lines.
 // Do not alternate rows or column brightness at subpixel widths.
 float low=max(pix.x,pix.y);
 vec3 result=mix(tone,mix(ground,vColor*.865,.42)*(.94+(pigment-.47)*.143),smoothstep(.304,.62,low));
 #ifdef XH05_QUIET_ROOF
  bump=(.003*cap*close+.0029*lip*course-.0027*joint*course+.0010*micro)*depth*amt;
  return mix(oldSurface,mix(farTone,result,.74),amt*.78);
 #else
  bump=(.024*cap*close+.008*lip*course-.006*joint*course+.0018*micro)*depth*amt;
  return mix(oldSurface,mix(farTone,result,.83),amt);
 #endif
}
`;
export const ceramicMain=`
 float xh05TileBump=0.;
 albedo=xh05Ceramic(vWorld,vUv,vColor,albedo,distanceToEye,xh05TileBump);
 n=xh05Relief(n,vWorld,xh05TileBump,.62);
`;
// [name, feature, transverse repetition, overlap repetition, regional seed,
// bronze factor]. The factor is for weathered copper shingles, not orange paint.
export const roofSites=[
 ['雷峰塔','lei',6.34,4.26,17,.81],
 ['湖心亭','hu',8.8,6.15,26,0],['集贤亭','ji',9.04,6.25,54,0],
 ['风雨亭','yue',8.6,5.77,49,.04],['圣塘闸亭','duan',8.67,6.2,36,0],
 ['慕才亭','xiling',9.14,6.1,48,.003],['观乐楼','xiling',8.55,5.83,18,0],
 ['南屏晚钟','bell',8.8,6.11,78,.062],['四望亭','lei',8.85,6.4,28,.04],
 ['藏山阁','fish',8.88,6.27,61,.04],['三台阁','west',8.61,6.01,31,0],
 ['我心相印亭','moon',8.71,5.91,41,0],['开网亭','island',9.16,6.4,19,0],
 ['南舒亭','island',8.82,6.26,43,0],['月波亭','ping',8.93,6.11,51,0],
 ['御碑亭','ping',8.69,6.37,61,0],['曲院风荷水榭','lotus',8.69,6.01,85,0],
 ['花港观鱼亭','fish',8.61,6.25,59,0],['洪春桥 · 双峰插云','peaks',8.6,5.78,62,0],
 ['岳庙 · 门庭','yue',8.46,5.8,24,0],['净慈禅寺','bell',8.7,5.95,46,.006],
 ['净慈寺 · 配殿','bell',8.71,6.1,75,0],['岳庙 · 殿堂','yue',8.74,6.2,68,0],
 ['城隍阁','wushan',8.14,5.62,39,0],
 // Park01 uses a cover over these exact fallback groups. No GLB material is
 // added here. It also covers the hand-sculpted active roof at the same spot.
 ['浴鹄湾 · 武状元坊','wuzhuang',8.57,6.23,84,0],
 ['浴鹄湾 · 南岸设施','yuhu',8.96,5.88,43,0],
 ['苏堤春晓 · 御碑亭','stele',8.91,6.22,29,0],
 ['霁虹桥 · 西亭','lang',8.94,5.96,52,0],
 ['霁虹桥 · 东亭','baybridge',8.64,5.96,27,0],
 ['霁虹桥 · 廊桥与望柱','baybridge',8.65,6.01,71,0],
 ['浴鹄湾 · 苑墙与竹园','court',8.76,6.15,88,0]
].map(Object.freeze)
export const roofByName=new Map(roofSites.map(row=>[row[0],row]))

