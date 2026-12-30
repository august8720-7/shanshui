// V15 models-sources.md · OSM 1320213401 / 713332494. The two recorded
// outlines overlap. This is a drawing convention only. No path, facade,
// position, underlying intersection or permission is changed.
export function passageCut({sites}){
  const ready=new Set()
  sites.hotels.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh)return
    const mat=mesh.material
    if(!mat||ready.has(mat))return
    const key=mat.customProgramCacheKey()
    if(!key.includes('-walkSection-v4-true'))return
    ready.add(mat)
    mat.transparent=true
    mat.depthWrite=true
    const compile=mat.onBeforeCompile
    mat.customProgramCacheKey=()=>key+'-survey-ink'
    mat.onBeforeCompile=(s,r)=>{
      compile.call(mat,s,r)
      const tag='float hsMargin=100.;'
      const off=s.fragmentShader.indexOf('if(hsMargin<.46)')
      const stop=s.fragmentShader.indexOf('\n',off)
      if(!s.fragmentShader.includes(tag)||off<0||stop<off)throw Error('楼廓剖视材质已变化')
      const fs=s.fragmentShader.slice(0,off)+`
        if(hsState.z>.001){
          float dist=hsMargin+2.18*hsState.z;
          float halfWidth=3.74*hsState.z;
          float inner=1.-smoothstep(.98,halfWidth+1.01,dist);
          float level=smoothstep(0.,.75,hsState.z);
          hsOpacity=1.-.91*inner*level;
          if(!gl_FrontFacing&&hsOpacity<.99)discard;
        }
        `+s.fragmentShader.slice(stop)
      s.fragmentShader=fs.replace(tag,tag+'float hsOpacity=1.;')
        .replace('if(hsMargin<.029)outgoingLight','if(hsMargin<.029&&hsState.z<.001)outgoingLight')
        .replace('#include <opaque_fragment>',`
          diffuseColor.a*=hsOpacity;
          #include <opaque_fragment>`)
    }
    mat.needsUpdate=true
  })
}
