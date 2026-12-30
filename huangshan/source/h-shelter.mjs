// 【推断】木瓦、地脚湿痕与房间光影均为美术示意。只作用于原有构件，
// 不推断建筑内部用途、营业情况或入口。保持每一面墙、每个门窗的原位置。
const masonry=`
  if(kind==1||kind==2||kind==3||kind==5||kind==6||kind==7||kind==9){
    vec2 pattern=hsNative.xz+vec2(.241,-.334)*hsNative.y;
    vec4 cloud=texture2D(hsPrint,pattern*.038);
    vec4 mineral=texture2D(hsDetail,pattern*.163+cloud.gr*.16);
    float variation=clamp(dot(cloud.rgb-.5,vec3(.71,.18,.39))+
      dot(mineral.rgb-.5,vec3(.44,.23,.26))+.2*noise,-.38,.38);
    vec3 worldN=normalize(cross(dFdx(hsNative),dFdy(hsNative)));
    float horizontal=smoothstep(.71,.966,abs(worldN.y));
    float scale=1.-smoothstep(104.,312.,length(vViewPosition));
    float wet=smoothstep(.445,.673,mineral.g*.47+cloud.r*.53+.25*age);
    if(kind==1){
      // Moisture runs with each tile channel, never with the camera.
      vec2 tiled=m*vec2(4.25,3.95);
      float moss=smoothstep(.53,.76,cloud.b*.37+mineral.r*.42+.21*q.g+.55*variation);
      float filtered=1.-smoothstep(.21,.79,max(fwidth(tiled.x),fwidth(tiled.y)));
      float change=hsHash(floor(tiled)+floor(hsNative.y*.043));
      float patina=texture2D(hsDetail,m*vec2(.26,.042)).a;
      // Tile separations disappear below a pixel. Broader stains follow
      // each slope down from the ridge and survive a high-angle lens.
      vec2 bed=m*vec2(.047,.015)+.084*cloud.rg;
      vec4 fired=texture2D(hsDetail,bed);
      float trail=texture2D(hsDetail,m*vec2(.33,.035)+.08*fired.gr).a;
      float wetline=smoothstep(.49,.77,.58*trail+.26*fired.r+.16*mineral.b);
      float pigment=clamp(.49+1.23*variation+.49*(fired.g-.5),0.,1.);
      float overlap=filtered*hsBand(tiled.y+.114*sin(tiled.x*6.283),.119);
      float run=clamp(.43*variation+.44*(patina-.5)+filtered*.24*(change-.45)
        -.23*wetline-.28*overlap+.20*(fired.r-.5),-.63,.48);
      tone*=mix(vec3(.68,.79,.91),vec3(1.229,1.11,1.),pigment);
      tone*=1.+scale*run;
      tone=mix(tone,tone*vec3(.65,.818,.624)+vec3(.008,.013,.007),moss*.77*scale);
      float sky=clamp(.45+.36*worldN.y+.31*worldN.x,.13,.94);
      refl+=vec3(.021,.037,.048)*sky*(.35+.65*wet)*scale*(.71+.48*pigment);
      rough+=.072*variation;
    }else if(kind==7){
      // Weathering on sheet-metal roofs, with narrow overlapping locks.
      float lid=horizontal*scale;
      vec2 seam=vec2(dot(hsNative.xz,vec2(.711,.703)),dot(hsNative.xz,vec2(.703,-.711)));
      float lockGuard=1.-smoothstep(.055,.36,max(fwidth(seam.x),fwidth(seam.y)));
      float rib=hsBand(seam.x*1.53,.021)*lockGuard;
      float edge=hsBand(seam.x*1.53-.052,.024)*lockGuard;
      float stain=texture2D(hsDetail,seam*vec2(.12,.037)).a;
      tone*=1.+lid*(variation*.55+.31*(stain-.5)-rib*.396+.26*edge);
      metallic=mix(metallic,.17,lid);rough=mix(rough,.713+.18*stain,lid);
    }else{
      vec2 edge=vec2(hsNative.x+hsNative.z*.713,hsNative.y);
      float flow=texture2D(hsDetail,edge*vec2(.176,.027)+.043*mineral.rg).a;
      float streaks=smoothstep(.51,.77,.57*flow+cloud.g*.24+q.g*.19);
      float drip=(.38+.62*wet)*streaks*(1.-horizontal);
      float foot=1.-smoothstep(-.1,.95,hsRise+variation*.54);
      float shade=smoothstep(-.51,.14,dot(worldN,normalize(vec3(.17,.93,-.41))));
      vec2 wall=vec2(hsNative.x+hsNative.z*.711,hsNative.y);
      float wash=texture2D(hsDetail,wall*vec2(.046,.012)).a;
      float capillary=1.-smoothstep(.06,2.6,hsRise+.31*cloud.g-(.36*wash+.26*drip));
      tone*=1.+scale*(.49*variation-.169*drip-.11*wet-.25*foot+.19*(wash-.49));
      tone*=mix(vec3(1.),vec3(.53,.628,.56),capillary*scale);
      if(kind==3){
        float shelter=smoothstep(1.93,3.57,mod(m.y,3.52));
        tone*=1.+scale*(.132-.283*shelter-.048*streaks);
      }
      tone*=mix(vec3(.844,.923,1.018),vec3(1.022,1.,.976),shade);
      tone=mix(tone,tone*vec3(.579,.733,.544),foot*wet*.83*scale);
    }
  }
`

// 【推断】Use the same sunlit tree mask and the pane's height above the
// DEM. This approximates diffuse glass and does not render a second scene.
const reflection=`
   vec2 landHit=hsNative.xz+rr.xz*clamp(max(.2,hsRise)/max(.12,-rr.y),.45,55.);
   vec2 band=(landHit-hsAxis)*vec2(1.,-1.)/480.;
   float canopy=(1.-texture2D(hsBoughs,.5+band).r)*(1.-smoothstep(.34,.49,length(band)));
   vec4 woodland=texture2D(hsDetail,landHit*.031);
   float reliefLight=clamp(.28+.63*woodland.r+.43*woodland.a-.94*canopy,0.,1.);
   float grain=texture2D(hsPrint,landHit*.088).r;
   float ground=(1.-smoothstep(-.27,.059,rr.y))*smoothstep(.14,1.31,hsRise);
   vec3 reflected=mix(vec3(.028,.057,.044),vec3(.117,.152,.153),reliefLight);
   reflected*=.46+.73*grain+.22*woodland.g;
   vec3 outside=mix(mix(grove,reflected,ground),earlySky,ridge);
   outside*=.68+.41*m.y+.12*noise;
`

// The window code is constant across one pane. Vary the clear aperture,
// linen folds, sill dirt and the glancing reflection. Filter at distance.
const panel=`
     float style=fract(random*8.619+.37);
     float open=mix(.018,.459,smoothstep(.08,.94,random));
     float x=p.x-.5+(style-.47)*.209;
     float curtain=abs(x)+.026*cos(p.y*3.85+style*4.3)
       +(.025+.079*style)*sin(3.142*m.y)+.048*(m.y-.5)*(random-.5);
     float aa=clamp(fwidth(curtain)*.72,.012,.18);
     float drape=smoothstep(open-aa,open+aa,curtain);
     drape*=1.-smoothstep(.83,.949,style);
     float cycle=(p.x+.019*p.y)*mix(65.,94.,style);
     float wiggle=sin(cycle)*(1.-smoothstep(1.6,4.2,fwidth(cycle)));
     float linen=.513+.129*wiggle+.18*smoothstep(.18,.64,m.y);
     vec3 cloth=mix(vec3(.332,.319,.272),vec3(.61,.541,.427),style)*linen;
     float valance=1.-smoothstep(.815,.983,m.y);
     vec3 interior=mix(tone*vec3(.327,.489,.517),cloth,drape*.84)*(.53+.47*valance)*(.58+.61*random);
     float sill=(1.-smoothstep(.016,.134,m.y))*(.51+.43*random);
     float shade=1.-smoothstep(.035,.31,min(m.x,1.-m.x)+.07*style);
     float lintelShade=smoothstep(.51,.99,m.y);
     tone=interior*(1.-sill*.47-.26*shade-.38*lintelShade);
     refl=outside*(.47+.62*fres+.25*random)+vec3(glint)+cloth*drape*(.032+.067*random);
     refl*=mix(vec3(.72,.83,.904),vec3(1.07,1.06,1.),style);
`

export function shelter({T,sites,height,land}){
  const styled=new Map(),dummy=new T.Vector3()
  sites.group.updateWorldMatrix(true,true)
  sites.group.traverse(o=>{
    const m=o.material,g=o.geometry,a=g?.attributes
    if(!a?.hsFinish||!m?.isMeshStandardMaterial||!m.name.startsWith('石材 · 木作 · 玻璃与瓦面'))return
    if(!a.hsRiseIn){
      const p=a.position,rise=new Float32Array(p.count)
      // Window height controls the footprint of the reflected tree cover.
      // Never transfer DEM samples to the original position attribute.
      for(let i=0;i<p.count;i++){
        const k=Math.round(a.hsFinish.getZ(i))
        if(k!==2&&k!==3&&k!==4&&k!==5&&k!==6&&k!==9&&k!==11&&k!==12){rise[i]=30;continue}
        dummy.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
        const value=dummy.y-height(dummy.x,dummy.z)
        rise[i]=Number.isFinite(value)?Math.max(-1,Math.min(60,value)):30
      }
      g.setAttribute('hsRiseIn',new T.BufferAttribute(rise,1))
    }
    // Keep this finish local to the surveyed structures. The lift cabins,
    // visitor garments and other objects can share the original base paint.
    if(styled.has(m)){o.material=styled.get(m);return}
    const building=m.clone()
    styled.set(m,building)
    o.material=building
    const old=m.onBeforeCompile,prior=m.customProgramCacheKey()
    building.customProgramCacheKey=()=>prior+'-mountain-eaves'
    building.onBeforeCompile=(shader,r)=>{
      old.call(building,shader,r)
      shader.vertexShader='attribute float hsRiseIn; varying float hsRise;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n hsRise=hsRiseIn;')
      shader.uniforms.hsBoughs=land.ground.material.uniforms.uShadow
      shader.uniforms.hsAxis=land.ground.material.uniforms.uOrigin
      shader.fragmentShader=shader.fragmentShader
        .replace('vec3 en=normalize(vViewPosition);','vec3 en=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);')
        .replace('vec3 outside=mix(grove,earlySky,ridge);',reflection)
      const start=shader.fragmentShader.indexOf('float open=.11+.32*random;')
      const end=shader.fragmentShader.indexOf('float bay=smoothstep(.72,.757,random)',start)
      const target='diffuseColor.rgb=tone*hsUV.w;'
      if(start<0||end<start||!shader.fragmentShader.includes(target)||!shader.fragmentShader.includes(reflection))throw Error('黄山建筑材质版本不一致')
      shader.fragmentShader='uniform sampler2D hsBoughs; uniform vec2 hsAxis; varying float hsRise;\n'+
        (shader.fragmentShader.slice(0,start)+panel+shader.fragmentShader.slice(end)).replace(target,masonry+target)
    }
    building.needsUpdate=true
  })
}
