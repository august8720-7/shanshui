// Camera-independent rime, not a weather estimate. A bounded optional
// material intervention: no geometry, walkability, obstruction or clock changes.
// Inputs are existing DSM aspect, day lighting, texture noise and elevation.
const ground=String.raw`
   if(hsRime>.01&&uLayer<.001){
     float altitude=smoothstep(765.,1458.,p.y+(region.g-.5)*215.);
     if(altitude>.002){
       float windswept=.076*(-n.x*.48+n.z*.87);
       float small=.46*(nearR.g-.51)+.42*(outcrop.g-.5)+.64*(region.g-.48);
       float rimeGrain=0.;
       if(r<198.){
           vec2 sl=mat2(.947,-.32,.32,.947)*(xz+vec2(.135,-.287)*p.y);
           vec3 crystals=texture2D(uFloor,sl*.318).rgb;
           vec3 field=texture2D(uFloor,swivel*sl*.072).rgb;
           float taper=1.-smoothstep(56.,196.,r);
           small+=((field.r-.509)*.522+(crystals.r-.481)*.411+(field.b-.513)*.293)*taper;
           rimeGrain=.099*(field.r-.5)*taper+.103*(crystals.r-.5)*taper;
           if(r<19.)rimeGrain+=.083*(texture2D(uFloor,sl*1.19).r-.467)*(1.-smoothstep(4.,18.,r));
       }
       float sweep=n.y+small+windswept;
       float area=smoothstep(.562,.927,sweep)*(.381+.619*altitude);
       float apron=.131*smoothstep(.41,.86,sweep);
       // At canopy distances cold shadow and dark needles obscure the snow.
       // Vary actual snow coverage, not the geometry or raster mask.
       float needles=smoothstep(142.,722.,r)*(1.-bare);
       float canopyWhite=clamp(.504-.412*(outcrop.g-.504)-.571*(nearR.r-.5),.134,.687);
       float treetops=1.-.039*stone-needles*canopyWhite;
       float snow=clamp(area+apron,0.,.947)*altitude*treetops;
       // Preserve measured texture contrast in the forest and exposed granite.
       float localShade=clamp(dot(col,vec3(.331,.543,.126)),.02,.92);
       float relief=.65+.37*illum+.223*rad.g+.27*(region.g-.486)+.34*(nearR.g-.48);
       vec3 dusk=mix(vec3(.729,.849,.969),vec3(.498,.654,.812),uDawn);
       vec3 lightSnow=mix(vec3(1.02,.987,.91),vec3(1.12,.84,.50),uDawn);
       float fire=mix(1.,smoothstep(-.072,.165,sun.y),uDawn);
       vec3 lightFall=mix(dusk,lightSnow,illum*fire);
       lightFall*=clamp(relief*.695+.619*localShade+rimeGrain,.15,1.016);
       float altMask=clamp(.978-.671*stone,0.,1.);
       vec3 darkFits=col*(1.-altitude*vec3(.179,.137,.103))+altitude*vec3(.058,.082,.099);
       vec3 rimeSide=darkFits+altitude*clamp(.11+.37*small,.01,.174)*dusk*n.y;
       col=mix(rimeSide,lightFall,snow*mix(.74,1.,altMask));
     }
   }
`
const needles=String.raw`
       if(hsRime>.01&&hsPowder>.003&&bark<.5){
          vec4 crownAbove=texture2D(uPines,u+vec2(-.00033,.00149));
          float newFlake=smoothstep(.097,.621,sprite.a-crownAbove.a);
          float lightness=dot(sprite.rgb/max(sprite.a,.32),vec3(.288,.524,.188));
          float cover=clamp(.045+.55*newFlake+.56*smoothstep(.176,.516,lightness),0.,.82);
          vec3 cold=vec3(.84,.937,1.03)*clamp(tint*.754+.591*col,vec3(.04),vec3(1.));
          col=mix(col*vec3(.85,.938,1.089),cold,cover*hsPowder);
       }
`
const farNeedles=String.raw`
     if(hsRime>.01){
        float lum=dot(leaf.rgb/max(leaf.a,.275),vec3(.23,.58,.19));
        float snow=hsPowder*(.135+.499*crown)*smoothstep(.083,.421,lum);
        canopy=mix(canopy,vec3(.563,.664,.768)*tint,snow);
     }
`
const roof=String.raw`
  if(hsRime>.01){
     vec3 hsN=inverseTransformDirection(normal,viewMatrix);
     float hsFace=smoothstep(.565,.931,hsN.y);
     float hsHeight=hsNative.y;
     float highRoof=smoothstep(720.,1350.,hsHeight);
     if(kind==1||kind==9||kind==8||kind==13||kind==14||kind==6){
        float amt=kind==1?.82:kind==9?.29:(kind==14||kind==8)?.45:.47;
        float hsStoneage=(q.r-.5)*.942+(q.g-.5)*.79+grit*.393;
        float f=smoothstep(-.371,.205,hsStoneage+(kind==1?.215:.008));
        float bright=clamp(dot(diffuseColor.rgb,vec3(.34,.57,.09))*.67,.01,.26);
        vec3 drift=vec3(.572,.65,.724)*(.91+.83*hsStoneage+bright)*hsUV.w;
        diffuseColor.rgb=mix(diffuseColor.rgb,clamp(drift,.006,.858),hsFace*amt*f*(.274+.726*highRoof));
     }
  }
`
const granite=String.raw`
  if(hsRime>.01){
     vec3 W=inverseTransformDirection(normal,viewMatrix);
     float f=(texture2D(lmVein,lmP.xz*.311+lmP.y*.087).r-.526);
     float dep=smoothstep(.385,.912,W.y+f*.284);
     dep*=.82*smoothstep(732.,1500.,lmP.y+125.*f);
     if(lmUv.z>.5)dep*=.61;
     vec3 patina=vec3(.572,.626,.711)*clamp(.86+.7*f+.662*diffuseColor.g,.39,1.34);
     diffuseColor.rgb=mix(diffuseColor.rgb,patina,dep);
  }
`
const bough=String.raw`
  if(hsRime>.01){
     vec4 upper=texture2D(map,vMapUv+vec2(-.00064,.00218));
     float dust=smoothstep(-.012,.456, diffuseColor.a-upper.a);
     float tips=smoothstep(.28,.866,fract(vMapUv.y*2.));
     float light=smoothstep(.043,.16,diffuseColor.g);
     float amt=(.41*dust+.22*light+.27*tips)*smoothstep(.075,.967,.123+tips);
     diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.896,.93,1.09),vec3(.527,.641,.722),amt);
  }
`
const deck=String.raw`
     if(hsRime>.01&&hsTile.z>.5){
       // Keep tread centres legible, preserve foot occlusion & safety paint.
       float accum=smoothstep(820.,1273.,hsTrailPos.y);
       float whiteEdge=1.-smoothstep(.009,.159,edge.y+.17*stria+.112*slab);
       float drift=smoothstep(-.055,.097,.57*slab+.901*stria+.36*speck+.039);
       float icy=whiteEdge*(.337+.663*drift);
       float frost=hsTile.z<2.5?.132+.67*icy:hsTile.z>4.5?.43*icy:.01;
       vec3 snow=vec3(.546,.646,.732)*clamp(.91+slab+.44*stria,.41,1.26);
       slabCol=mix(slabCol*mix(vec3(1.),vec3(.808,.891,.997),accum),snow,accum*frost);
     }
`

const layer='uniform float hsRime;\n'
const powder='varying float hsPowder;\n'
function swap(text,pos,snippet){
 if(!text.includes(pos))throw new Error('冬季场景版本不符：'+pos.slice(0,34))
 return text.replace(pos,snippet+pos)
}
export function rimeStudy({scene,land,network}){
 const flag={value:0},count={ground:0,trees:0,distant:0,deck:0,bough:0,granite:0,roof:0}
 const seen=new Set()
 function material(m,k,code){
   const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>prevKey+'-powder4'+k
   m.onBeforeCompile=function(s,r){
      prev.call(this,s,r)
      s.uniforms.hsRime=flag
      // A wrapped material may forward to a shared source at compile time.
      // Always bind this study's switch, but insert into a program only once.
      if(/\buniform\s+float\s+hsRime\s*;/.test(s.fragmentShader))return
      const where=k==='deck'?'if(hsWalker.w>.5&&dot(hsRel,hsRel)<2.)':'#include <emissivemap_fragment>'
      s.fragmentShader=layer+swap(s.fragmentShader,where,code)
   }
   count[k]++
 }
 function visit(m){
    if(!m||seen.has(m))return
    seen.add(m)
    if(m===network.paving)return material(m,'deck',deck)
    if(m.name==='黄山松 · 针束与灌丛')return material(m,'bough',bough)
    if(m.name==='麻灰花岗岩 · 自然节理 / 松皮 · 木瘤')return material(m,'granite',granite)
    if(m.name==='石材 · 木作 · 玻璃与瓦面 | 近景')return material(m,'roof',roof)
    if(!m.isShaderMaterial)return
    if(m===land.ground.material){
       m.uniforms.hsRime=flag
       m.fragmentShader=layer+swap(m.fragmentShader,'col=mix(col,observed,uLayer',ground)
       count.ground++
    }else if(m.uniforms.uPines&&m.fragmentShader.includes('sprite.rgb*tint')){
       m.uniforms.hsRime=flag
       m.vertexShader=powder+swap(m.vertexShader,'u=uv;','hsPowder=smoothstep(774.,1382.,foot.y)*(.467+.533*ambient);')
       m.fragmentShader=layer+powder+swap(m.fragmentShader,'gl_FragColor=vec4(col,1.);',needles)
       count.trees++
    }else if(m.uniforms.uPines&&m.fragmentShader.includes('canopy+veil')){
       m.uniforms.hsRime=flag
       m.vertexShader=powder+swap(m.vertexShader,'sprite=vec3(min(2.,floor','hsPowder=smoothstep(823.,1419.,surf.x);')
       m.fragmentShader=layer+powder+swap(m.fragmentShader,'gl_FragColor=vec4(canopy+veil,1.);',farNeedles)
       count.distant++
    }
 }
 visit(network.paving)
 scene.traverse(o=>{if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])visit(m)})
 function apply(on){
   flag.value=on?1:0
   if(on)land.satellite=false
   document.body.classList.toggle('rime',on)
   const name=document.querySelector('header .brand b')?.firstChild
   if(name?.nodeType===3)name.nodeValue=on?'雪后示意':'黄山漫游'
   const dawn=document.querySelector('#sunHead small')
   if(dawn)dawn.textContent=on?'12 月 20 日 · 雪景模拟':'12 月 20 日 · 晨光模拟'
 }
 return {count,apply,get enabled(){return !!flag.value}}
}

