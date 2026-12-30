// Directional near-field pass: use one PCF map for architecture, footpaths,
// railings and the walkers. The DEM keeps its original geometry and sampler.
// On budget/mobile devices reduce the atlas and reuse it for stationary views.
export function nearLight({T,scene,renderer,land,cable,sites}){
 const light=scene.children.find(o=>o.isDirectionalLight),ground=land.ground
 if(!light||!ground?.material?.uniforms?.uRock)return ()=>{}
 const low=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4||matchMedia('(max-width:620px)').matches
 const dim=low?768:1536
 const sun=light.position.clone().normalize()
 scene.add(light.target)
 light.castShadow=true
 const sm=renderer.shadowMap,s=light.shadow
 sm.enabled=true;sm.type=T.PCFSoftShadowMap;sm.autoUpdate=false;sm.needsUpdate=true
 s.mapSize.set(dim,dim);s.bias=-.000049;s.normalBias=.021;s.radius=1.4
 const side=new T.Vector3(),up=new T.Vector3()
 const C=s.camera;C.near=1;C.far=620;C.updateProjectionMatrix()
 for(const g of [sites.hotels,sites.sights,cable.group])g?.traverse(o=>{
   if(o.isMesh&&!o.isInstancedMesh&&o.material?.isMeshStandardMaterial)o.castShadow=o.receiveShadow=true
 })
 const groundMat=ground.material,u=groundMat.uniforms
 Object.assign(u,{sunDepthMap:{value:null},sunDepthMatrix:{value:s.matrix},sunNearStrength:{value:0}})
 const target='col=air(col,normalize(v),r);'
 if(groundMat.fragmentShader.includes(target)){
   groundMat.fragmentShader=`
    #include <packing>
    uniform sampler2D sunDepthMap;
    uniform mat4 sunDepthMatrix;
    uniform float sunNearStrength;
    float hsShadow(vec3 wp){
      vec3 z=(sunDepthMatrix*vec4(wp+vec3(0.,.031,0.),1.)).xyz;
      if(max(abs(z.x-.5),abs(z.y-.5))>.499||z.z<.0||z.z>1.)return 1.;
      float blocker=unpackRGBAToDepth(texture2D(sunDepthMap,z.xy));
      float diff=z.z-blocker;
      // Use one of the same nine taps as a bounded blocker estimate.
      float spread=.843+1.012*smoothstep(.001,.014,diff);
      float q=.19*step(diff,.000092);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        if(i==0&&j==0)continue;
        vec4 packedSun=texture2D(sunDepthMap,z.xy+spread*vec2(float(i),float(j))/${dim}.);
        q+=.10125*step(z.z-.000092,unpackRGBAToDepth(packedSun));
      }
      return mix(q,1.,smoothstep(.36,.494,max(abs(z.x-.5),abs(z.y-.5))));
    }
   `+groundMat.fragmentShader.replace(target,`
    if(sunNearStrength>.01 && r<470.){
      float value=hsShadow(p);
      col*=mix(vec3(1.),vec3(.637,.705,.776),sunNearStrength*(1.-value));
    }
    ${target}`)
   const assign=()=>{if(s.map)u.sunDepthMap.value=s.map.texture}
   land.group.traverse(o=>{if(o.isMesh&&o.material===groundMat)o.onBeforeRender=assign})
 }
 let lastPos=new T.Vector3(1e6,0,0),lastStamp=-1,lastRad=0,lastStrength=0
 return function update(camera,control,now,active){
   const d=control.getDistance(),pos=control.target
   if(land.solar&&sun.distanceToSquared(land.solar)>1e-8){
      sun.copy(land.solar);lastRad=0
      light.target.position.copy(pos);light.position.copy(pos).addScaledVector(sun,305)
   }
   const strength=1-T.MathUtils.smoothstep(d,185,390)
   u.sunNearStrength.value=strength;s.intensity=.913*strength
   if(strength<.002){lastStrength=0;return}
   let radius=Math.max(low?14:16,Math.min(167,Math.ceil((d*.691+5)/3)*3))
   // Hysteresis around the zoom bands: walking uphill must not alternate
   // two projections at a threshold.
   if(radius<lastRad&&lastRad-radius<=3)radius=lastRad
   // One texel is 2–4cm close to the visitor. Scale the bias with the
   // receiver footprint to retain the contact of a boot and thin rails.
   s.normalBias=Math.min(.127,.011+radius/dim*.847)
   s.bias=-Math.min(.000239,.000019+radius/dim*.00113)
   const threshold=active?(low?.099:.041):.22
   const motion=pos.distanceToSquared(lastPos)>Math.max(.125,radius/110)**2
   if(!lastStrength||lastRad!==radius||motion||now-lastStamp>=threshold){
     const q=radius*2/dim
     // Snap the projection on the light's image plane. Snapping world XYZ
     // leaves a non-integral subtexel shift on a rotated directional camera.
     side.crossVectors(C.up,sun).normalize();up.crossVectors(sun,side).normalize()
     const x=pos.dot(side),y=pos.dot(up)
     light.target.position.copy(pos)
       .addScaledVector(side,Math.round(x/q)*q-x)
       .addScaledVector(up,Math.round(y/q)*q-y)
     light.position.copy(light.target.position).addScaledVector(sun,305)
     Object.assign(C,{left:-radius,right:radius,bottom:-radius,top:radius});C.updateProjectionMatrix()
     sm.needsUpdate=true;lastStamp=now;lastRad=radius;lastPos.copy(pos)
   }
   lastStrength=strength
 }
}
