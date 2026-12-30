// Runtime cutaways only. Neither the OSM footprint nor any path or POI is moved.
// A 2026 footway conflicts with an older outline at 西海饭店. Preview as a
// section along that specific sourced line, not as a fabricated doorway.
export function sectionLens({T,sites,cable,geo,edges}){
 const from=new T.Vector3(),to=new T.Vector3(),state=new T.Vector3()
 const parts=edges.filter(e=>e.way===713332494)
 const zone=parts.flatMap(e=>e.points.slice(1).map((p,i)=>{
   const a=geo(...e.points[i]),b=geo(...p)
   return new T.Vector4(a.x,a.z,b.x,b.z)
 }))
 const special=1320213401,cache=new Map()
 function shaderMaterial(original,conflict){
   if(!original||original.isShaderMaterial)return original
   const key=original.uuid+':'+conflict
   if(cache.has(key))return cache.get(key)
   // Keep the source function and cache key from the same point in time.
   // Materials shared by visible and sectioned meshes may be decorated
   // again (e.g. frost), which must not re-enter the clone dynamically.
   const material=original.clone(),baseKey=original.customProgramCacheKey(),sourceHook=original.onBeforeCompile
   material.customProgramCacheKey=()=>baseKey+'-walkSection-v4-'+conflict
   material.onBeforeCompile=(s,r)=>{
     sourceHook.call(material,s,r)
     Object.assign(s.uniforms,{hsFrom:{value:from},hsTo:{value:to},hsState:{value:state},hsOverlap:{value:zone}})
     s.vertexShader='varying vec3 hsWorldPos;\n'+s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nhsWorldPos=(modelMatrix*vec4(transformed,1.)).xyz;')
     s.fragmentShader=`
       uniform vec3 hsFrom, hsTo, hsState;
       varying vec3 hsWorldPos;
       uniform vec4 hsOverlap[${zone.length}];
       float hsLineDist(vec2 p,vec4 a){
         vec2 q=p-a.xy,b=a.zw-a.xy;
         return length(q-b*clamp(dot(q,b)/max(.0001,dot(b,b)),0.,1.));
       }
     `+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
       #include <clipping_planes_fragment>
       float hsMargin=100.;
       if(hsState.x>.5){
         vec3 u=hsTo-hsFrom;
         float t=clamp(dot(hsWorldPos-hsFrom,u)/max(.0001,dot(u,u)),0.,1.);
         vec3 dst=hsWorldPos-hsFrom-t*u;
         if(hsWorldPos.y>hsTo.y-.745)hsMargin=length(dst)-hsState.y*(1.-.588*t);
         ${conflict?`if(hsState.z>.001){
            for(int i=0;i<${zone.length};++i)
              hsMargin=min(hsMargin,hsLineDist(hsWorldPos.xz,hsOverlap[i])-2.18*hsState.z);
         }`:''}
         if(hsMargin<0.)discard;
       }
     `).replace('#include <opaque_fragment>',`
       if(hsMargin<.029)outgoingLight=mix(vec3(.31,.252,.155),outgoingLight,smoothstep(.014,.029,hsMargin));
       #include <opaque_fragment>
     `)
   }
   cache.set(key,material);return material
 }
 function attach(o){
   if(!o.isMesh||o.isInstancedMesh)return
   const conflict=o.userData.occluderId===special||o.name.startsWith('西海饭店 · 北楼')
   const apply=m=>shaderMaterial(m,conflict)
   o.material=Array.isArray(o.material)?o.material.map(apply):apply(o.material)
 }
 sites.hotels.traverse(attach)
 sites.sights?.traverse(o=>{if(String(o.userData.occluderId||'').startsWith('landmark:'))attach(o)})
 cable.group.traverse(o=>{if(o.userData.occluderId)attach(o)})
 return function update(camera,person,enabled){
   state.set(0,0,0)
   if(!enabled)return false
   from.copy(camera.position)
   const p=person.position
   if(person.visible){
     to.copy(p);to.y+=1.02
     state.set(1,1.64,0)
   }else{
     to.copy(from).addScaledVector(camera.getWorldDirection(new T.Vector3()),1.45)
     state.set(1,.86,0)
   }
   // Open the section before the conflicted edge enters view. The dashed
   // conflict notice persists in either walking direction, even without hotels.
   let nearest=Infinity
   for(const a of zone){
     let x=a.z-a.x,z=a.w-a.y,t=T.MathUtils.clamp(((p.x-a.x)*x+(p.z-a.y)*z)/(x*x+z*z||1),0,1)
     nearest=Math.min(nearest,Math.hypot(p.x-a.x-x*t,p.z-a.y-z*t))
   }
   state.z=1-T.MathUtils.smoothstep(nearest,12,24)
   return state.z>.02
 }
}
