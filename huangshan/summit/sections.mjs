import {T} from './craft.mjs'
import {smooth} from './routes.mjs'

// OSM footway 713332494 overlaps the northern wing of building 1320213401
// in plan. Fade the original drawing locally against the recorded line.
// The visual cut does not assert that a passage or an entrance exists.
export function surveySection(sites,graph){
 const zone=[],strength={value:0}
 for(const e of graph.edges.filter(e=>e.way===713332494)){
   let a=e.pts[0]
   for(let j=1;j<e.pts.length;j++){
     const b=e.pts[j],next=e.pts[j+1]
     if(next&&Math.abs((b.x-a.x)*(next.z-b.z)-(b.z-a.z)*(next.x-b.x))<.00001)continue
     zone.push(new T.Vector4(a.x,a.z,b.x,b.z));a=b
   }
 }
 const toned=new Map()
 function ink(original){
   if(!original||original.isShaderMaterial)return original
   if(toned.has(original))return toned.get(original)
   const m=original.clone(),attach=original.onBeforeCompile,key=original.customProgramCacheKey()
   m.transparent=true;m.opacity=1;m.depthWrite=true;m.forceSinglePass=true
   m.customProgramCacheKey=()=>key+'-source-overlap'
   m.onBeforeCompile=(s,r)=>{
     attach.call(m,s,r)
     s.uniforms.routeConflict=strength
     s.uniforms.sections={value:zone}
     s.vertexShader='varying vec2 footprint;\n'+s.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       footprint=(modelMatrix*vec4(transformed,1.)).xz;`)
     s.fragmentShader='varying vec2 footprint; uniform float routeConflict; uniform vec4 sections['+zone.length+'];\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       if(routeConflict>.001){
         float gap=100.;
         for(int i=0;i<${zone.length};i++){
           vec2 d=footprint-sections[i].xy,axis=sections[i].zw-sections[i].xy;
           float t=clamp(dot(d,axis)/max(.0001,dot(axis,axis)),0.,1.);
           gap=min(gap,length(d-t*axis));
         }
         float edge=1.-smoothstep(2.84,4.96,gap);
         diffuseColor.a*=1.-.925*routeConflict*edge;
         if(!gl_FrontFacing&&diffuseColor.a<.997)discard;
       }
       #include <opaque_fragment>`)
   }
   toned.set(original,m);return m
 }
 sites.hotels.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!(o.userData.occluderId===1320213401||o.name.startsWith('西海饭店 · 北楼')))return
   o.material=Array.isArray(o.material)?o.material.map(ink):ink(o.material)
 })
 if(!zone.length||!toned.size)throw Error('Unrecognised hotel or footpath geometry')
 function update(p,mode){
   let distance=Infinity
   for(const a of zone){
     const x=p.x-a.x,z=p.z-a.y,u=a.z-a.x,v=a.w-a.y
     const k=Math.max(0,Math.min(1,(x*u+z*v)/(u*u+v*v||1)))
     distance=Math.min(distance,Math.hypot(x-u*k,z-v*k))
   }
   strength.value=mode?0:1-smooth((distance-9)/12)
   return strength.value>.001
 }
 return {update,strength,zone,materials:toned.size}
}
