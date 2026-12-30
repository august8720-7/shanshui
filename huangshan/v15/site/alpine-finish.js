// V14. Local CC0 material samples are illustration, never source coordinates.
// Reuse the same uploads for trail, ground, outcrops and pine bark. Store raw
// channels: these are fused signals, NOT inputs for three's sRGB decoder.
const surfaces=new WeakMap()
export function bindFinish(T,lite,quartz,lichen,duff,plate,joints){
 const maps={hsQuartz:{value:quartz},hsLichen:{value:lichen},hsDuff:{value:duff},hsPlate:{value:plate}}
 for(const [name,{value:tex}] of Object.entries(maps)){
    tex.name=name;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=lite?1:2
    if(lite&&tex.image.width>512){
      // Resize before the first upload. Low profile uses 5.34 MiB including
      // the full mip chain, not four 1K allocations.
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=512
      const g=canvas.getContext('2d',{alpha:false})
      if(g){
         g.imageSmoothingQuality='high';g.drawImage(tex.image,0,0,512,512)
         tex.image=canvas
      }
    }
    tex.needsUpdate=true
 }
 maps.hsJoints={value:joints}
 surfaces.set(T,maps);return maps
}
export function finishMaps(T){return surfaces.get(T)}

// The webp writer puts dry diffuse and AO in luma, slope in chroma. Filtering
// works on the packed values: far mips naturally converge on a flat normal.
export const reliefGL=String.raw`
uniform sampler2D hsQuartz,hsLichen;
vec3 hsRelief(vec3 c){
 float y=dot(c,vec3(.299,.587,.114));
 return vec3(y,clamp((c.rb-y)*2.485,-1.,1.));
}
vec3 hsRockWeights(vec3 n){
 vec3 w=abs(n);w*=w;w*=w;
 return w/max(.00001,w.x+w.y+w.z);
}
// triplanar, tangent-space gradients lifted into global XYZ
vec4 hsPlateau(sampler2D tex,vec3 p,vec3 w){
 vec3 x=hsRelief(texture2D(tex,p.zy).rgb);
 vec3 y=hsRelief(texture2D(tex,p.xz).rgb);
 vec3 z=hsRelief(texture2D(tex,p.xy).rgb);
 vec3 slope=vec3(w.y*y.y+w.z*z.y, w.x*x.z+w.z*z.z, w.x*x.y+w.y*y.z);
 return vec4(slope,dot(w,vec3(x.x,y.x,z.x)));
}
`

// Shoulder detail in metres. The angle with the fall line selects the
// projection: fibres do not turn into long threads on almost-vertical faces.
// World-registered sampling and hardware mips avoid a screen-space crawl.
export const humusGL=String.raw`
    if(r<105.){
      float localGround=1.-smoothstep(31.,105.,r);
      vec2 crossSlope=vec2(.355,-.293)*p.y;
      vec2 forestXY=xz+crossSlope;
      vec2 firUV=mat2(.811,.585,-.585,.811)*forestXY;
      vec3 barkSoil=texture2D(hsDuff,firUV*.303).rgb;
      #ifdef HS_ECONOMY
      vec3 soil=barkSoil;
      #else
      vec3 moistSoil=texture2D(hsDuff,vec2(xz.y-.403*p.y,-xz.x-.281*p.y)*.119).rgb;
      vec3 soil=mix(barkSoil,moistSoil,smoothstep(.38,.67,.59*s.g+.41*nearR.g)*.705);
      #endif
      float valley=smoothstep(.371,.631,.38*s.g+.405*nearR.g+.215*lit.g);
      soil*=mix(vec3(.964,.797,.745),vec3(.729,.711,.615),valley);
      soil+=vec3(.026,.019,.009)*valley;
      float fire=smoothstep(.49,.77,barkSoil.g*.87+barkSoil.r*.13);
      soil+=vec3(.056,.028,.012)*fire;
      #ifdef HS_ECONOMY
      vec2 rocky=abs(n.x)>abs(n.z)?p.zy:p.xy;
      if(abs(n.y)>max(abs(n.x),abs(n.z)))rocky=p.xz;
      vec3 eco=hsRelief(texture2D(hsQuartz,rocky*.278).rgb);
      vec4 frost=vec4(eco.y,.0,eco.z,eco.x);
      vec4 rim=vec4(.0,.0,.0,lit.g);
      #else
      vec3 flank=hsRockWeights(n);
      vec4 frost=hsPlateau(hsQuartz,p*.215,flank);
      vec4 rim=hsPlateau(hsLichen,p*.463,flank);
      #endif
      float mossSelect=smoothstep(.345,.693,.28*lit.g+.44*s.g+.28*rim.a);
      vec3 quartzTone=mix(vec3(.511,.519,.541),vec3(.349,.378,.268),mossSelect*.73);
      vec3 granite=quartzTone*clamp(.995+1.74*(frost.w-.53)+1.063*(rim.w-.506),.282,1.593);
      vec3 angle=frost.xyz+.406*rim.xyz;
      float reliefSun=dot(angle-n*dot(angle,n),sun);
      granite*=clamp(1.+reliefSun*(.084+.419*illum),.67,1.49);
      float edgeStone=stone+.18*(lit.r-.5)+.224*(s.r-.5)+.42*(frost.a-.47);
      vec3 shoulder=mix(soil,granite,smoothstep(.184,.768,edgeStone));
      vec3 detail=mix(base,shoulder,.687);
      base=mix(base,detail,localGround);
    }
`

// Match split normals at the joins of each hand-authored rock. This softens
// sloping corners, but never moves an original vertex, path, envelope or root.
// A sharp exfoliation keeps most of its normal; smooth corners keep a fine seam.
export function outcropNormals(T,g){
 const {position:xyz,normal:n,hsFinish:k}=g.attributes, corners=new Map()
 for(let i=0;i<xyz.count;i++)if(k.getZ(i)===13){
    let key=xyz.getX(i)+'|'+xyz.getY(i)+'|'+xyz.getZ(i)
    if(!corners.has(key))corners.set(key,[])
    corners.get(key).push(i)
 }
 let v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
 for(const same of corners.values()){
    if(same.length===1)continue
    const cut=same.map(i=>new T.Vector3().fromBufferAttribute(n,i))
    const ao=same.reduce((s,i)=>s+k.getW(i),0)/same.length
    same.forEach((i,j)=>{
       a.copy(cut[j]);v.set(0,0,0)
       for(const face of cut){
          const w=T.MathUtils.smoothstep(a.dot(face),-.41,.51)
          v.addScaledVector(face,w)
       }
       if(v.lengthSq()>.00001){
          b.copy(v).normalize()
          const share=.395+.514*T.MathUtils.smoothstep(a.dot(b),.46,.972)
          v.lerpVectors(a,b,share).normalize()
          n.setXYZ(i,v.x,v.y,v.z)
       }
       k.setW(i,ao*.716+.284*k.getW(i))
    })
 }
 return g
}

// Only roadside batches use this program. The building, cable and character
// finish library remains untouched. Rime's existing hsUV/hsNative hook is kept.
export function roadsideFinish(T,lite){
 const maps=finishMaps(T)
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.898,side:T.DoubleSide})
 m.name='石材 · 木作 · 玻璃与瓦面 | 近景'
 m.customProgramCacheKey=()=> 'hs14-mineral-v1/'+(lite?'low':'full')
 m.onBeforeCompile=s=>{
    if(lite)s.defines={...s.defines,HS_LITE_ROCK:1}
    Object.assign(s.uniforms,maps)
    s.vertexShader=`
     attribute vec4 hsFinish;
     varying vec4 hsUV;
     varying vec3 hsNative;
    `+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     hsUV=hsFinish;hsNative=(instanceMatrix*vec4(position,1.)).xyz;
    `).replace('#include <defaultnormal_vertex>',`
     // The rocks inherit a ground-aligned shear. Three's scale-only shortcut
     // cannot preserve its normals, so use the cofactor columns explicitly.
     vec3 a=instanceMatrix[0].xyz,b=instanceMatrix[1].xyz,c=instanceMatrix[2].xyz;
     vec3 transformedNormal=mat3(cross(b,c),cross(c,a),cross(a,b))*objectNormal;
     transformedNormal=normalMatrix*transformedNormal;
    `)
    s.fragmentShader=reliefGL+`
     varying vec4 hsUV;
     varying vec3 hsNative;
     uniform sampler2D hsDuff,hsJoints;
    `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      int kind=int(hsUV.z+.5);
      vec3 surfaceN=inverseTransformDirection(normal,viewMatrix);
      float viewRange=length(vViewPosition);
      vec3 surfaceP=hsNative;
      float grit=.0;
      vec4 q=vec4(.48);
      if(kind==13){
        vec3 w=hsRockWeights(surfaceN);
        float nearMicro=1.-smoothstep(8.,46.,viewRange);
        vec4 fracture=hsPlateau(hsQuartz,surfaceP*vec3(.512,.358,.489),w);
        vec4 quartz=hsPlateau(hsLichen,surfaceP*.684+vec3(.13,.27,.715),w);
        q=vec4(fracture.a,quartz.a,.0,1.);
        #ifdef HS_LITE_ROCK
        vec3 fineGrain=vec3(.53,.0,.0);
        #else
        vec3 fineGrain=hsRelief(texture2D(hsQuartz,(surfaceP.xz+vec2(.564,-.765)*surfaceP.y)*3.57).rgb);
        #endif
        grit=(fineGrain.x-.532)*nearMicro;
        float flake=clamp(1.+(q.r-.532)*2.17+(q.g-.518)*1.29+grit*1.096,.185,1.624);
        float lichen=smoothstep(.526,.748,.54*q.g+.45*q.r+.18*surfaceN.y+.127*grit);
        float basal=1.-smoothstep(.41,.794,hsUV.w+.318*(q.g-.517));
        float wetted=basal*smoothstep(.335,.587,.316*q.r+.684*q.g);
        float seam=1.-smoothstep(.179,.407,q.r+.216*grit+.212*(q.g-.481));
        vec3 mineral=diffuseColor.rgb*vec3(.798,.925,1.202);
        mineral=mix(mineral,vec3(.357,.341,.33),.177);
        mineral*=mix(vec3(1.),vec3(.757,.776,.716),basal);
        mineral=mix(mineral,vec3(.118,.141,.072)*(.712+.516*q.g),clamp(lichen*.76+wetted*.63,.0,.884));
        mineral*=flake*(1.-.686*seam)*hsUV.w;

        // Larger-scale cleavage follows a common local joint family across
        // adjoining stones. Draw the central fault and a narrow penumbra from
        // the same sample, not one more layer of uniform grain.
        vec3 fissureP=surfaceP+vec3(.125,.057,-.078)*(.59*q.r+.41*q.g);
        #ifdef HS_LITE_ROCK
        vec3 north=vec3(.498);
        vec3 east=vec3(.498);
        vec3 cap=vec3(.498);
        vec3 fault=vec3(.498);
        #else
        vec3 north=texture2D(hsJoints,vec2(fissureP.x*.141+.021*surfaceP.y,surfaceP.y*.094)).rgb;
        vec3 east=texture2D(hsJoints,vec2(fissureP.z*.155-.026*surfaceP.y,surfaceP.y*.103)).rgb;
        vec3 cap=texture2D(hsJoints,mat2(.797,.604,-.604,.797)*fissureP.xz*.141).rgb;
        vec3 fault=north*w.z+east*w.x+cap*w.y;
        #endif
        float split=1.-smoothstep(.082,.284,fault.b+.157*(q.r-.52));
        float gouge=1.-smoothstep(.011,.117,fault.b+.083*(q.g-.512));
        float edgeGlow=smoothstep(.653,.892,fault.r)*(1.-smoothstep(.285,.44,fault.b));
        float flint=smoothstep(.48,.886,fault.b+.196*(q.g-.454));
        float growth=smoothstep(.496,.718,q.g+.095*surfaceN.y+.046*(fault.b-.56));
        float green=clamp(growth*(.197+.257*max(.0,surfaceN.y))+.59*basal*growth,.0,.59);
        mineral=mix(mineral,vec3(.147,.174,.077)*(.67+q.r),green);
        mineral*=.984+.096*flint+.134*edgeGlow-.381*split-.434*gouge;
        mineral+=vec3(.063,.056,.044)*smoothstep(.725,.821,q.r+grit*.57)*nearMicro;

        // Sparse, filtered quartz inclusions, never an unfiltered sparkle.
        mineral+=vec3(.119,.108,.087)*smoothstep(.65,.821,q.g+grit)*nearMicro;
        diffuseColor.rgb=max(vec3(.007),min(mineral,vec3(.632)));
        vec3 slope=fracture.xyz*.88+quartz.xyz*.493;
        slope+=vec3((north.r-.498)*w.z+(cap.r-.498)*w.y,(fault.g-.503),(east.r-.498)*w.x+(cap.g-.498)*w.y)*.973;
        slope+=(.267*nearMicro)*vec3(fineGrain.y,0.,fineGrain.z);
        slope-=surfaceN*dot(slope,surfaceN);
        normal=normalize(normal+mat3(viewMatrix)*slope);
        roughnessFactor=clamp(.827+q.g*.096-.17*basal,.60,.95);
      }else{
        vec3 ground=texture2D(hsDuff,(surfaceP.xz+vec2(.42,-.86)*surfaceP.y)*.376).rgb;
        q=vec4(ground,1.);grit=ground.g-.361;
        float tip=smoothstep(.473,1.24,hsUV.w);
        float vein=1.-smoothstep(.045,.231,abs(hsUV.x-.484));
        float trans=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        vec3 leafTone=diffuseColor.rgb*mix(vec3(.73,.855,.916),vec3(1.076,1.052,.946),tip);
        leafTone*=hsUV.w*(.928+grit*.42+.072*vein);
        diffuseColor.rgb=leafTone;
        totalEmissiveRadiance+=leafTone*(.082+.287*trans+.139*tip);
      }
    `)
 }
 return m
}



// Preserve the survey / layer switch. Build mid-distance colour from actual
// slope, aspect, elevation and solar horizon. This is not a screen-space LUT.
export const ridgeLightGL=String.raw`
   if(uLayer<.5){
     float day=1.-uDawn;
     float face=smoothstep(.024,.819,illum);
     float below=smoothstep(142.,1710.,r);
     float ridge=smoothstep(731.,1765.,p.y);
     float graniteLight=stone*(.35+.65*ridge);
     float distanceAir=smoothstep(314.,3648.,r);
     vec3 ambientBlue=vec3(.816,.9,.991)+.08*below;
     vec3 warmSun=vec3(1.142,1.053,.948);
     vec3 facing=col*mix(ambientBlue,warmSun,face);
     vec3 skyBounce=vec3(.007,.016,.029)*(.761+.512*below);
     facing+=skyBounce*(1.-face)*(.71+.356*bounce);
     // Fold broad skylight back into the shaded valleys instead of blacking
     // out the walkable shoulders. Broken ridges catch warmer mineral light.
     float crest=smoothstep(.33,.77,rad.g)*smoothstep(.27,.85,face);
     float hollow=(1.-smoothstep(.273,.683,rad.g))*(1.-face);
     facing*=1.+.067*crest-.138*hollow;
     float rim=pow(clamp(1.-dot(n,-normalize(v)),.0,1.),3.);
     facing+=vec3(.089,.066,.042)*ridge*face*rim;
     facing+=graniteLight*vec3(.035,.02,.012)*(crest-.387*hollow);
     float luminance=dot(facing,vec3(.276,.603,.121));
     float canopy=smoothstep(.0,.096,facing.g-max(facing.r,facing.b));
     vec3 graphite=mix(vec3(.094,.179,.166),vec3(.451,.478,.356),smoothstep(.11,.627,luminance));
     float aerial=smoothstep(51.,883.,r)*(1.-smoothstep(4917.,8976.,max(abs(p.x),abs(p.z))));
     facing=mix(facing,graphite,canopy*(.144+.311*aerial)*(1.-stone));
     facing+=vec3(-.011,.0,.025)*distanceAir;
     col=mix(col,clamp(facing,.0,1.),day*(1.-smoothstep(7120.,10380.,max(abs(p.x),abs(p.z)))));
   }
`

