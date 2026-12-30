// One small overlay per articulated limb, sharing the original buffers and
// pose. Depth is tested against the intact scene, with enough relief to skip
// the hiker's own pack and boots. No camera-space aperture or noise mask.
export function traceWalker(T,player,mirror={value:0}){
  const material=new T.ShaderMaterial({
    vertexColors:true,
    uniforms:{reflected:mirror,encoded:{value:false}},depthFunc:T.GreaterDepth,depthWrite:false,transparent:true,toneMapped:false,
    vertexShader:`
      uniform float reflected;
      uniform bool encoded;
      varying vec3 coat;
      varying float rim;
      void main(){
        // The lake's garment palette uses normalized display bytes. The
        // mountain uses linear float colours. Keep the outfit recognisable
        // under leaves and rails, with a warm edge only on covered limbs.
        vec3 cloth=encoded?pow(color.rgb,vec3(2.2)):color.rgb;
        vec3 facing=normalize(normalMatrix*normal);
        coat=cloth*(.79+.31*max(0.,dot(facing,vec3(.29,.71,.64))));
        vec4 eye=modelViewMatrix*vec4(position,1.);
        float run=length(vec2(viewMatrix[0].z,viewMatrix[2].z));
        if(reflected>.5){gl_Position=vec4(3.,0.,0.,1.);rim=0.;return;}
        // Bias depth alone. Translating a perspective silhouette toward
        // the viewer would expand it and bleed around an unobstructed coat.
        vec4 front=eye;
        front.z+=min(1.96,.71/max(run,.31));
        rim=1.-abs(facing.z);
        gl_Position=projectionMatrix*eye;
        vec4 projected=projectionMatrix*front;
        gl_Position.z=projected.z*gl_Position.w/max(.001,projected.w);
      }`,
    fragmentShader:`
      varying float rim;
      varying vec3 coat;
      void main(){
        float edge=smoothstep(.15,.846,rim);
        vec3 wash=mix(coat,vec3(1.,.562,.119),.49);
        vec3 light=mix(wash,vec3(1.,.895,.585),edge);
        gl_FragColor=vec4(light,.803+.122*edge);
        #include <colorspace_fragment>
      }`
  })
  material.name='行者 · 遮挡轮廓'
  material.userData.walkerTrace=true
  const pieces=[]
  player.traverse(m=>{
    if(m.isMesh&&m.geometry.attributes.normal&&!m.material.transparent)pieces.push(m)
  })
  const encoded=pieces.some(part=>part.geometry.attributes.color?.array instanceof Uint8Array)
  material.uniforms.encoded.value=encoded
  const copies=pieces.map(part=>{
    const copy=new T.Mesh(part.geometry,material)
    copy.name='被挡住的'+part.name
    copy.userData.cosmetic=true
    copy.renderOrder=920
    copy.raycast=()=>{}
    part.add(copy)
    return copy
  })
  return active=>{
    material.visible=active
    if(active)for(let i=0;i<pieces.length;i++)copies[i].geometry=pieces[i].geometry
  }
}
