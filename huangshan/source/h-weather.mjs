// 【推断】山顶晴昼的水汽与云块。远山仍然使用原有的高程和地球曲率。
// Share the volume and prevailing flow with the lower field. Every sample
// is in metres, determined by a world ray, never by its pixel or frame id.
const daytime=`
  uniform vec4 hsSkyMode;
  vec3 hsDay(vec3 base,vec3 d){
    float reach=smoothstep(-.05,.29,d.y);
    float bright=pow(max(.0,dot(d,normalize(uSun))),5.);
    vec3 noon=mix(vec3(.785,.864,.933),vec3(.195,.435,.725),pow(reach,.58));
    noon+=vec3(.18,.103,.032)*bright;
    base=mix(base,noon,.57*smoothstep(-.025,.26,d.y));
    if(d.y<=.014)return base;
    float floorY=2400.,thickness=1740.;
    #ifdef HS_ECONOMY
      const int steps=29;
      const float rate=1.084;
    #else
      const int steps=51;
      const float rate=1.047;
    #endif
    float trans=1.,depth=0.;
    vec3 light=vec3(0.);
    float shell=1180.;
    vec2 drift=uTime*vec2(-.000041,-.000108);
    for(int i=0;i<steps;i++){
      float stride=shell*(rate-1.);
      float t=shell+.5*stride;
      shell+=stride;
      vec3 w=cameraPosition+d*t;
      float height=(w.y-floorY)/thickness;
      if(height<-.036)continue;
      if(height>1.16||t>12750.)break;
      vec2 uv=w.xz*.0000642+drift+vec2(.147,.516);
      uv+=vec2(-.027,.029)*height;
      float field=textureLod(uRock,uv*.79+vec2(.064,.122),2.).a;
      float lifted=height+(.072+.26*height)*(field-.48);
      vec2 cell=textureLod(hsVapour,vec3(uv,lifted),0.).rg;
      if(cell.r<.49)continue;
      vec2 bar=mat2(.469,.883,-.883,.469)*uv;
      vec2 billow=textureLod(hsVapour,vec3(bar*1.953-drift*.82+.026*height,height*.68+.086),0.).rg;
      float fleck=textureLod(uRock,bar*4.62+.058*billow.r,1.8).a;
      float mass=cell.r*.63+.37*billow.r+.094*(fleck-.5)+.37*(field-.5);
      float opacity=smoothstep(.798,1.035,mass);
      float tau=opacity*stride*.0026*(1.-smoothstep(7800.,12500.,t));
      float alpha=(1.-exp(-tau))*trans;
      float sunny=smoothstep(.037,.569,cell.g*.76+billow.g*.24+.31*height);
      vec3 hue=mix(vec3(.585,.696,.834),vec3(1.105,1.073,1.047),sunny);
      hue+=.118*(1.-opacity)*(.78+.8*bright);
      light+=alpha*hue;
      trans-=alpha;
      depth+=alpha*t;
      if(trans<.017)break;
    }
    float air=smoothstep(2600.,12800.,depth/max(.01,1.-trans));
    return mix(base,base*trans+light,smoothstep(.055,.142,d.y)*(.912-.59*air));
  }
`

const fade=`
  // Reconcile the distant mesh with the direction of the actual dome.
  // Avoid striping where a low, very distant ridge meets a pale sky.
  if(hsSkyMode.x<0.){
    vec3 line=ws-cameraPosition;
    float range=length(line.xz);
    vec3 d=normalize(line);
    vec3 edge=edgeSky(d);
    // Match the existing sky on the lower side of the solar disk, where
    // the summit light used to stop abruptly at the far elevation grid.
    float gap=clamp(dot(d,normalize(uSun)),0.,1.);
    if(uDawn>.02){
      float up=smoothstep(-.113,.158,uSun.y);
      edge+=vec3(.098,.060,.009)*pow(gap,8.)*up;
      edge+=vec3(.109,.078,.042)*pow(gap,71.)*up;
    }else edge+=vec3(.534,.43,.268)*pow(gap,123.);
    edge=mix(edge,min(edge,vec3(.994,.943,.86)),uDawn*.875);
    float angle=length(d-uSun);
    float halo=exp(-angle*59.)+.38*exp(-angle*19.);
    edge+=vec3(1.,.732,.361)*.222*halo;
    float path=max(0.,range-9950.);
    float visibility=exp2(-path*.000302);
    shade=mix(edge,shade,visibility);
  }
`

// These two materials are shared across tiles. Patch each exactly once.
export function daylight(scene,mode){
  const done=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(!m?.isShaderMaterial||done.has(m))return
    done.add(m)
    // Jitter has no frame dependence. At native 4K the original 2-by-2
    // pattern could still be seen as a screen net across the pale fog.
    m.fragmentShader=m.fragmentShader.replace('float phase=.5+(jitter-.5)*.205;',
      'float phase=.5+(jitter-.5)*.043;')
    if(o.isPoints&&m.fragmentShader.includes('float topWeight=hsCrownLens.x')){
      // Keep the original root, atlas and LOD. The original wind-exposed
      // side of a pine depends on its cell, never on the viewing angle.
      const marker='varying vec2 hsCrownLens;'
      m.vertexShader=m.vertexShader.replace(marker,marker+' varying vec3 hsLimb;')
        .replace('hsCrownLens=vec2(vertical,tiny);','hsLimb=vec3(r2.z,r3.x,r3.w);hsCrownLens=vec2(vertical,tiny);')
      m.fragmentShader=m.fragmentShader.replace(marker,marker+' varying vec3 hsLimb;')
        .replace('q.x*=twist.z;',`
          q.x*=twist.z;
          float turn=smoothstep(-.34,.37,q.y);
          float lift=(hsLimb.x-.5)*.27;
          float tree=q.x;
          q.x+=lift*turn+(.031+.036*hsLimb.z)*sin(9.*q.y+6.28*hsLimb.y)*turn;
          q.y+=tree*(hsLimb.y-.5)*.38+sin(13.*tree+hsLimb.z*6.28)*.039*turn;
        `)
        .replace('gl_FragColor=vec4(canopy+veil,1.);',`
          float light=.82+.37*hsLimb.y+.17*(hsLimb.z-.5);
          canopy*=vec3(light,light*.84+.16,light*.83+.16);
          float rim=1.-smoothstep(.02,.57,leaf.a);
          canopy+=vec3(.027,.039,.047)*rim*tint;
          gl_FragColor=vec4(canopy+veil,1.);`)
      m.needsUpdate=true
      return
    }
    if(m.vertexShader.includes('distanceStudy')&&m.fragmentShader.includes('varying vec3 tint,ws;')){
      m.fragmentShader='uniform vec4 hsSkyMode;\n'+m.fragmentShader.replace('vec3 shade=tint;','vec3 shade=tint;'+fade)
    }else if(m.fragmentShader.includes('float angle=length(d-sun);')){
      const mark='float angle=length(d-sun);'
      // At the geometric horizon pow(v,.391) had an unbounded slope.
      // Round the first degrees without moving the sun or any ridge.
      m.fragmentShader=m.fragmentShader.replace('varying vec3 ray;',daytime+'varying vec3 ray;')
        .replace('float v=smoothstep(0.,.69,d.y);',`
          float above=max(.0,d.y);
          float skyAngle=above*above*1.035/(above+.024);
          float v=smoothstep(0.,.69,hsSkyMode.x<0.?skyAngle:d.y);
        `)
        .replace(mark,'if(hsSkyMode.x<0.&&uDawn<.02)base=hsDay(base,d);\n'+mark)
    }else return
    m.uniforms.hsSkyMode=mode
    m.needsUpdate=true
  })
}

// Reuse the exact loaded cloud field, light, travel time and metric bounds
// on the distant ropeway and cabins. The cable group owns its existing material wrappers,
// including the station shader shared by the support structures. A near cabin or a clear day needs no volume integration.
export function aerialLines({land,cable,network}){
  const ground=land.ground.material,fs=ground.fragmentShader
  const start=fs.indexOf('uniform highp sampler3D hsVapour;')
  const end=fs.indexOf('return vec4(col,cover*veil);',start)
  if(start<0||end<0)throw Error('云海材质版本不一致')
  const vapor=fs.slice(start,fs.indexOf('}',end)+1)
  const seen=new Set()
  function cover(m){
    if(!m||seen.has(m)||!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial)return
    seen.add(m)
    const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-line-mist'
    m.onBeforeCompile=(s,r)=>{
      previous.call(m,s,r)
      for(const k of ['hsVapour','uSun','uTime','uDawn','uHaze'])s.uniforms['line_'+k]=ground.uniforms[k]
      const field=vapor.replaceAll('hsVapour','line_hsVapour')
      const world='varying vec3 hsCablePoint;\n'
      s.vertexShader=world+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        hsCablePoint=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz;`)
      const at=s.fragmentShader.lastIndexOf('}')
      const wire=`
        if(line_uDawn>.01&&line_uHaze>.01&&hsCablePoint.y<1690.){
          vec4 cloud=cloudPass(hsCablePoint,line_uSun,line_uTime,hsCloudPhase(gl_FragCoord.xy));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,cloud.rgb,cloud.a);
        }
      `
      s.fragmentShader=world+'uniform float line_uDawn,line_uHaze,line_uTime; uniform vec3 line_uSun;\n'+field+
        '\n'+s.fragmentShader.slice(0,at)+wire+s.fragmentShader.slice(at)
    }
    m.needsUpdate=true
  }
  cable.group.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial)cover(o.material)})
  if(network.paving)cover(network.paving)
  return cover
}
