import {footCycle} from './gait.js'
// Self-contained tourist model. Root +Z is forward; pose() accepts the existing route clock.
import {kit,finish,surfaces} from './models-kit.js'
const {felt,timber,iron}=finish
const garmentGL=String.raw`
 // Local-space loops: stitched down panels, hat ribs, sunglass lens and
 // weatherproof bag. fwidth removes the details rather than aliasing afar.
 if(kind>=31&&kind<=35){
   vec3 a=hsNative;
   float falloff=1.-smoothstep(3.5,20.,length(vViewPosition));
   float textile15=texture2D(hsPrint,a.xy*vec2(4.25,3.86)+a.z*vec2(2.64,1.877)).r-.49;
   float clothFade15=1.-smoothstep(.003,.029,max(length(fwidth(a.xz)),fwidth(a.y)));
   float fabric=texture2D(hsDetail,a.xy*vec2(.46,.95)+a.z*.38).g-.5;
   fabric+=.42*textile15*clothFade15;
   float waviness=sin(23.*a.x+18.*a.z)*.041+sin(52.*a.z-8.*a.y)*.027;
   if(kind==31){
     float lane=13.5*a.y+waviness+.078;
     float vis=1.-smoothstep(.16,.47,fwidth(lane));
     float cord=hsBand(lane,.032);
     float rim=hsBand(lane-.049,.027);
     // Matte raised stitching and irregular loft, without expanded loops or
     // new geometry that could interlace with the backpack when walking.
     float yarn15=hsBand(lane-.017,.010)*(1.-.28*hsBand(a.x*52.+a.z*33.,.14));
     tone*=1.+falloff*(.206*fabric+.094*grit-.264*cord+.103*rim-.041*cos(lane*6.283185)*vis+.082*yarn15*clothFade15);
     relief.y+=.104*sin(6.283185*lane)*vis*falloff;
     rough=.704-.073*rim;
   }else if(kind==32){
     float loop=atan(a.z+.011,a.x)*8.276;
     float knit=(hsBand(loop,.14)-.36)*.236;
     tone*=1.+falloff*(.171*fabric+.13*grit+knit);
     relief.x+=falloff*knit*.37;rough=.935;
   }else if(kind==33){
     float glint=smoothstep(.061,.078,a.y+.008*sin(a.x*51.));
     tone=mix(tone*vec3(.51,.61,.68),tone*vec3(1.04,1.47,1.66),glint);
     refl+=vec3(.017,.029,.034)*smoothstep(.072,.105,a.y);
     metallic=.358;rough=.218;
   }else if(kind==34){
     float weave=hsBand((a.x+a.z*.41)*79.,.11);
     tone*=1.+falloff*(.113*grit+.252*fabric-.094*weave);
     rough=.788;
   }else{
     float tuck=sin(a.y*78.+1.2*sin(a.z*24.))*.042;
     tone*=1.+falloff*(.198*fabric+.152*grit+tuck);
     rough=.929;
   }
 }
`
export function makeHiker(T,scene,color,hero=false,variant=0){
 const scale=hero?1:[.943,1.012,.972,.919][variant]
 // Clone only the character's material. The architectural and landscape
 // programs and their snow toggles must remain unmodified.
 const coating=surfaces(T),skinMat=coating.clone(),density={value:1}
 const sourceHook=coating.onBeforeCompile,baseKey=coating.customProgramCacheKey()
 skinMat.customProgramCacheKey=()=>baseKey+(hero?'-shell15':'-visitor-dither3-shell15')
 skinMat.onBeforeCompile=(s,renderer)=>{
    sourceHook.call(skinMat,s,renderer)
    const key='diffuseColor.rgb=tone*hsUV.w;'
    s.fragmentShader=s.fragmentShader.replace(key,garmentGL+key)
    if(!hero){
      // Distant atmospheric walkers alone have a soft range cutoff. On a
      // reserved shoulder the visitor's weight stays exactly one throughout.
      s.uniforms.hsWeight=density
      s.fragmentShader='uniform float hsWeight;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
         '#include <clipping_planes_fragment>\nif(hsWeight<.997&&fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))>hsWeight)discard;')
    }
 }
 const shell=31,ribbing=32,lens=33,canvas=34,twill=35
 const K=kit(T),{V,box:B,beam,oval:O,lathe:L}=K,root=new T.Group(),torso=new T.Group(),head=new T.Group(),pelvis=new T.Group()
 root.name=hero?'行者':'过客 '+(variant+1);root.scale.setScalar(scale);root.add(pelvis);pelvis.position.y=.869;pelvis.add(torso);torso.add(head);head.position.set(0,.602,.025)
 const deep=0x202931,pants=hero?0x33414a:[0x32353a,0x494c3f,0x343a3e,0x383b43][variant],leather=0x543d2e,sole=0x252b2b,cream=0xe0ceb0,zip=0xc4baa0,gold=0xd78a32,
    coat=hero?0xc94b2e:color,hat=hero?0xe4a241:[0xd2bd92,0x443a34,0x70533f,0x546e77][variant],jacket=new T.Color(coat).multiplyScalar(.64),
    pack=hero?0x22515b:[0x80482d,0x526059,0x6c6244,0x405161][variant],welt=0x152c32,sage=0x507477,skin=0xbc8961,hair=0x322a25
 const parts=hero?22:16,ring=(p,a,b,r=.008,col=deep)=>beam(V(...a),V(...b),r,r,col,felt,6,true)
 function bind(group,n){
   const m=K.flush(group,n,null,skinMat)
   if(m){m.castShadow=m.receiveShadow=true;m.userData.cosmetic=true}
 }
 // Shaped jacket, overlapping storm yoke and wind collar.
 L(0,0,0,[[-.088,0],[-.086,.169,.102],[-.053,.193,.134],[-.033,.192,.136],[.074,.186,.132],[.098,.174,.132],[.188,.183,.138],[.318,.201,.15],[.435,.225,.127],[.481,.173,.11],[.52,.115,.091],[.531,0]], [pants,deep,jacket,coat,jacket,coat,coat,coat,jacket,jacket,deep],shell,parts)
 L(0,.449,-.042,[[-.025,.153,.107,-.032],[.018,.18,.139,-.043],[.106,.145,.131,-.016],[.116,.105,.116,0]], [jacket,coat,jacket],shell,parts)
 L(0,.48,.03,[[0,.093,.089],[.047,.108,.104],[.094,.091,.081]], [0x464540,0x28383b],felt,parts)
 ring(null,[0,-.034,.138],[0,.33,.157],.006,deep);ring(null,[0,.33,.157],[0,.488,.119],.006,deep)
 B(0,.358,.159,.014,.037,.013,zip,iron)
 for(const s of [-1,1]){
  // Reinforced chest binding, narrow angled pocket and reflective zip tabs.
  ring(null,[s*.043,.235,.151],[s*.101,.246,.134],.0058,deep)
  B(s*.046,.224,.156,.009,.023,.007,zip,iron)
  B(s*.047,.211,.157,.011,.012,.008,hero?0xe9a64a:0xada690)
  B(s*.134,.268,.119,.025,.009,.011,cream)
  ring(null,[s*.074,.036,.127],[s*.15,.144,.086],.007,jacket)
  // Padded webbing follows the shoulders and chest, clipping into a narrow waist belt.
  for(const [a,b,r] of [[[.14,.135,.078],[.155,.331,.106],.018],[[.155,.331,.106],[.128,.47,.083],.022],[[.128,.47,.083],[.137,.50,-.054],.026],[[.137,.50,-.054],[.14,.412,-.189],.021],[[.147,.145,.082],[.127,.111,-.184],.019]]){
   a[0]*=s;b[0]*=s;ring(null,a,b,r,welt)
  }
  ring(null,[s*.155,.337,.105],[0,.329,.16],.009,deep)
  B(s*.141,.294,.117,.041,.036,.012,deep);B(s*.141,.294,.126,.029,.008,.005,cream)
 }
 B(0,.329,.166,.045,.031,.016,0x273239)
 // Hiking pack: compressed base, flapped lid, web straps, reflective tabs, flask and rolled mat.
 L(0,.01,-.17,[[-.024,0],[-.02,.103,.075],[.021,.153,.109],[.102,.17,.119],[.275,.162,.11],[.399,.148,.097],[.424,0]],[deep,welt,pack,pack,pack,pack],canvas,parts)
 L(0,.019,-.198,[[.294,.166,.12],[.312,.173,.127],[.388,.166,.121],[.43,.121,.09],[.441,0]],[welt,sage,pack,pack],canvas,parts)
 L(0,.061,-.275,[[.013,0],[.022,.109,.029],[.042,.121,.042],[.172,.112,.043],[.195,.103,.025],[.211,0]],[welt,sage,sage,welt,welt],felt,parts)
 B(0,.244,-.314,.18,.009,.01,0xb4bbb2,felt)
 B(0,.158,-.32,.064,.051,.011,0x172f38,felt)
 B(0,.164,-.327,.039,.009,.004,cream)
 B(0,.366,-.326,.084,.021,.013,gold,felt)
 if(hero){
  const a=V(-.196,.032,-.247),b=V(.196,.032,-.247)
  beam(a,b,.051,.051,0x9d7051,felt,14,true)
  for(let s of [-1,1]){
   beam(V(s*.194,.032,-.247),V(s*.199,.032,-.247),.038,.038,0x674331,felt,12,true)
   beam(V(s*.198,.032,-.247),V(s*.202,.032,-.247),.025,.025,0xbb8b5e,felt,12,true)
   beam(V(s*.203,.032,-.247),V(s*.204,.032,-.247),.013,.013,deep,felt,10,true)
  }
  L(.161,.078,-.179,[[0,.035,.035],[.177,.035,.035],[.191,.022,.022],[.203,.022,.022],[.217,.024,.024],[.218,0]], [0x829794,0xd1cdbf,0x909b99,deep,deep],iron,10)
  L(-.16,.087,-.18,[[0,.019,.035],[.02,.043,.046],[.11,.039,.046],[.118,.036,.045]],[deep,pack,welt],felt,10)
 }
 for(let s of [-1,1]){
  B(s*.1,.194,-.31,.017,.264,.015,0x182d30,felt)
  B(s*.1,.297,-.326,.031,.045,.013,deep);B(s*.1,.295,-.335,.024,.007,.005,0xa09c87)
  B(s*.1,.06,-.296,.02,.122,.019,welt,felt)
  B(s*.1,.405,-.307,.019,.114,.013,welt,felt)
  B(s*.1,.359,-.319,.017,.03,.012,0xc99045)
  if(hero)ring(null,[s*.159,.151,-.132],[s*.146,.143,-.255],.011,deep)
 }
 if(hero){
   // Twin ice-tool straps and the flexible pack frame. Fine thread is
   // geometry; avoid text or loud branding on this small moving subject.
   for(let s of [-1,1]){
      ring(null,[s*.157,.105,-.215],[s*.137,.335,-.259],.0068,0xa3a48f)
      ring(null,[s*.157,.105,-.215],[s*.179,.192,-.179],.0043,0x7c876f)
      B(s*.105,.119,-.327,.031,.028,.010,0x8b8873,iron)
      ring(null,[s*.129,.359,-.292],[s*.165,.318,-.218],.006,0xb5b79b)
   }
   for(let i=0;i<5;i++){
      const y=.113+i*.024
      ring(null,[-.076,y,-.313],[.076,y,-.313],.0029,0x283f43)
   }
   ring(null,[-.114,.445,-.205],[0,.477,-.205],.009,welt)
   ring(null,[0,.477,-.205],[.114,.445,-.205],.009,welt)
 }
 // A rain flap, centre webbing and separate side bottle closures retain
 // detail at arm's length without extra draw calls or floating labels.
 B(0,.322,-.318,.091,.014,.012,0x313f40,canvas)
 B(0,.323,-.325,.058,.005,.004,0xc7c3a6)
 for(const s of [-1,1]){
   ring(null,[s*.111,.222,-.291],[s*.067,.265,-.283],.0058,welt)
   ring(null,[s*.103,.056,-.319],[s*.103,.16,-.318],.0054,welt)
   B(s*.103,.150,-.323,.024,.018,.008,0xb2a68b,iron)
 }
 bind(torso,'登山外套与背囊')
 // Beanie, ear flaps, cropped hair, glasses and scarf. No likeness is implied.
 L(0,0,0,[[-.043,.055,.08,.008],[-.022,.075,.092,.028],[.005,.1,.1,.024],[.075,.104,.104,.021],[.153,.101,.102,.014],[.18,.089,.099],[.202,0]],skin,felt,parts)
 O(0,.093,-.021,.111,.114,.116,hair,felt,parts)
 O(0,.047,.129,.015,.017,.016,skin,felt,7)
 L(0,0,.036,[[-.066,.078,.082],[-.053,.103,.099],[-.033,.109,.099],[-.022,.100,.093],[.010,.108,.1],[.023,.107,.098]],[0x404a49,0x253239,0x4c5d62,0x374549,0x2e3c41],felt,parts)
 for(let s of [-1,1])ring(null,[s*.085,.031,.107],[s*.111,.009,.015],.007,0x2b3232)
 for(let s of [-1,1]){
  O(s*.102,.056,.003,.014,.032,.023,skin,felt,7)
  O(s*.045,.077,.114,.047,.032,.015,0x31505a,lens,14)
  ring(null,[s*.083,.081,.11],[s*.11,.072,.001],.006,deep)
  O(s*.04,.09,.126,.018,.005,.003,0x788e95,iron,6)
 }
 B(0,.075,.12,.034,.008,.007,deep)
 L(0,.089,-.01,[[0,.113,.131],[.021,.127,.145],[.074,.127,.142],[.081,.121,.135],[.116,.119,.129],[.166,.084,.088],[.177,.047,.055],[.181,0]], [0x805932,hat,0x9f6f38,hat,hat,hat,hat],ribbing,parts)
 for(let j=0;j<(hero?35:14);j++){
  let a=2*Math.PI*j/(hero?35:14),x=.126*Math.cos(a),z=.145*Math.sin(a)-.009
  ring(null,[x,.113,z],[x,.161,z],.0025,hero?0xc58535:0xad9969)
 }
 B(0,.133,-.157,.038,.031,.007,0x6b4a30,felt)
 B(0,.133,-.161,.019,.007,.003,0xdcbb8a)
 if(!hero&&variant===1)O(0,.101,.128,.127,.014,.111,0x7e664b,felt,11)
 if(!hero&&variant===3)O(0,.267,-.018,.045,.041,.045,0xa5a38e,felt,7)
 if(!hero&&variant===0)O(0,.066,-.117,.043,.061,.046,hair,felt,8)
 if(hero){
    for(let i=0;i<19;i++){
       const a=i*2*Math.PI/19
       ring(null,[.116*Math.cos(a),.167,.131*Math.sin(a)-.015],[.073*Math.cos(a),.247,.073*Math.sin(a)-.008],.0025,0xd0903c)
    }
    ring(null,[-.038,.024,.109],[.038,.024,.109],.0027,0x643c2e)
 }
 bind(head,'针织帽与护目镜')
 const limbs=[]
 for(const s of [-1,1]){
  const hip=new T.Group(),knee=new T.Group(),ankle=new T.Group(),shoulder=new T.Group(),elbow=new T.Group()
  hip.position.set(.093*s,0,0);knee.position.y=-.392;ankle.position.y=-.389
  shoulder.position.set(s*.213,.411,-.008);elbow.position.y=-.28
  pelvis.add(hip);hip.add(knee);knee.add(ankle);torso.add(shoulder);shoulder.add(elbow)
  L(0,0,0,[[-.43,.066,.063,.006],[-.384,.074,.083,.013],[-.36,.079,.081,.004],[-.331,.073,.076],[-.23,.084,.091],[-.115,.092,.104],[.005,.096,.105],[.052,0]], [deep,pants,0x293641,pants,pants,pants,pants],twill,parts)
  B(s*.076,-.203,.012,.025,.104,.127,0x30383e,felt)
  B(s*.083,-.153,.012,.024,.021,.127,0x232d34,felt)
  bind(hip,'耐磨长裤')
  L(0,0,0,[[-.374,.056,.056],[-.332,.068,.072],[-.306,.069,.077],[-.284,.059,.071],[-.255,.067,.079,-.009],[-.155,.074,.082,-.012],[-.085,.069,.079],[-.067,.075,.074],[.021,.069,.083],[.057,0]],[deep,0x37433e,deep,pants,pants,pants,0x29333b,0x26343b,pants],twill,parts)
  bind(knee,'裤脚和护膝')
  L(0,0,.02,[[-.086,0],[-.085,.074,.144,.012],[-.063,.079,.148,.013],[-.049,.079,.144,.013],[-.023,.074,.138,.011],[.012,.066,.107,.003],[.049,.064,.075,-.021],[.094,.064,.073,-.021],[.099,0]],[sole,sole,0x80715c,leather,leather,leather,deep,deep],felt,12)
  if(hero)for(let j=0;j<3;j++)B(0,.028+j*.012,.111-j*.018,.075,.009,.009,0xbd9b6e)
  bind(ankle,'徒步靴')
  L(0,0,0,[[-.31,.061,.058,0,.023*s],[-.265,.065,.069,0,.021*s],[-.22,.063,.068,0,.015*s],[-.096,.079,.084,0,.009*s],[-.03,.079,.089],[.041,.067,.076],[.078,.038,.042],[.082,0]],[jacket,coat,coat,coat,jacket,jacket,jacket],shell,parts)
  B(s*.078,-.117,.006,.009,.068,.067,jacket,felt)
  if(hero)B(s*.083,-.114,.006,.006,.012,.047,cream)
  if(hero){
     for(let j=0;j<3;j++){
       let y=-.191+j*.063,r=.075+j*.0049
       L(.011*s,y,0,[[0,r*.95,r*.985],[.01,r*.997,r*1.061],[.041,r*1.023,r*1.071],[.053,r,r*1.032],[.058,r*.97,r*.997]],[jacket,coat,coat,coat],felt,13)
     }
     B(s*.092,-.119,.006,.006,.034,.071,0x283d42,felt)
     B(s*.096,-.119,.006,.003,.008,.051,0xe4bc6a,felt)
  }
  // Sewn shoulder patch with contrasting binding, no logos.
  B(s*.080,-.124,.004,.012,.049,.059,welt,canvas)
  B(s*.087,-.125,.004,.003,.026,.043,hero?0xc2a16b:0x9aab97,canvas)
  bind(shoulder,'外套肩袖')
  L(.019*s,0,0,[[-.263,.048,.047],[-.237,.049,.048],[-.216,.057,.055],[-.187,.061,.067],[-.115,.064,.072],[-.052,.061,.068],[.014,.064,.064],[.023,0]], [deep,jacket,jacket,coat,coat,coat,coat],shell,parts)
  O(s*.016,-.305,0,.046,.074,.054,0x292e2a,felt,10)
  O(-s*.008,-.291,.038,.03,.043,.029,deep,felt,8)
  if(hero)for(let j=0;j<3;j++){
     const y=-.167+j*.053,r=.0623+j*.0027
     L(.019*s,y,0,[[0,r*.965,r*1.03],[.007,r,r*1.066],[.032,r*1.012,r*1.069],[.044,r*.971,r*.996]],[jacket,coat,coat],felt,12)
  }
  L(s*.017,0,0,[[-.243,.047,.049],[-.236,.054,.055],[-.218,.054,.055],[-.214,.049,.051]],[welt,deep,welt],canvas,12)
  B(s*.068,-.226,.003,.012,.018,.017,zip,iron)
  ring(null,[s*.051,-.289,.024],[s*.046,-.308,.033],.0105,0x454343)
  bind(elbow,'防风手套')
  limbs.push({s,hip,knee,ankle,shoulder,elbow})
 }
 // Alpha-graded contact, not a black disc on the hillside.
 const N=48,buf=new Uint8Array(4*N*N)
 for(let i=0;i<N*N;i++){
  const q=Math.hypot((i%N)/N-.5,(i/N|0)/N-.5)
  buf[i*4]=buf[i*4+1]=buf[i*4+2]=255;buf[i*4+3]=Math.max(0,255*(1-q*2)**3)
 }
 const tx=new T.DataTexture(buf,N,N);tx.magFilter=T.LinearFilter;tx.needsUpdate=true
 const shadow=new T.Mesh(new T.PlaneGeometry(1.08,1.32),new T.MeshBasicMaterial({map:tx,color:0x171912,transparent:true,opacity:.7,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.set(-.06,.021,-.05);root.add(shadow)
 root.userData.pose=(phase,blend,ground,life={})=>{
  const {pelvis:y,legs,stride,weight,v,grade,spine}=footCycle(phase,blend,ground,root)
  root.userData.feet=legs
  if(hero)shadow.visible=false
  pelvis.position.y=y
  const effort=Math.min(.85,Math.max(-.38,grade)),pass=life.passing||0
  pelvis.position.x=.011*weight*v;pelvis.rotation.y=-.035*stride*v
  torso.rotation.set(.046+(.044+.154*effort)*v,.118*stride*v,.013*weight*v)
  const elapsed=life.time||0
  const breath=Math.sin(elapsed*1.94),rest=1.-v
  torso.position.y=spine+.0031*breath
  torso.rotation.x+=.0078*breath
  torso.rotation.y+=(life.look||0)*.26
  torso.rotation.z+=(life.look||0)*.037
  head.rotation.set(-.036-(.046+.128*effort)*v+.019*breath*rest+(life.nod||0),-.104*stride*v+(life.look||0),-.012*weight*v)
  density.value=life.density??1
  if(!hero)shadow.material.opacity=.718*density.value
  for(let i=0;i<2;++i){
    const {s,hip,knee,ankle,shoulder,elbow}=limbs[i],a=legs[i]
    hip.rotation.x=a.hip;knee.rotation.x=a.knee;ankle.rotation.x=a.ankle
    // Tuck the elbows while two backpacks meet. Eyes acknowledge the
    // other person before turning back to the next tread.
    const gather=(hero?0:s===(variant%2?1:-1)?1:0)*pass*(1-v)
    const restArm=(1-v)*(.015+.031*s+.013*Math.sin(.94*elapsed+s))
    shoulder.rotation.set((.368-.115*pass)*a.t+.113+restArm-.009*breath+.066*gather,
         -.024*s*v,s*(.046+.025*a.fold+.006*breath-.034*pass))
    elbow.rotation.set(-.383-.225*Math.max(0,-a.t)-.12*v-1.79*gather,0,-.185*gather*s)
  }
  if(ground){
    shadow.rotation.x=-Math.PI*.5+Math.atan2(ground(-.22)-ground(.22),.44)
    shadow.position.y=.029+ground(0)
  }
 }
 root.visible=false;scene.add(root);root.userData.pose(0,0);return root
}
