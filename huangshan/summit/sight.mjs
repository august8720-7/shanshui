import {T,vec} from './craft.mjs'

// All ranges are measured from the actual subject to the lens. The masks
// only affect the near side of the subject. Depth, collisions and the sun's
// shadow pass are independent of this colour pass. Preserve the perimeter
// of a roof or a railing, even when the user deliberately looks through it.
export function sightlines(){
 const location={value:new T.Vector4()},point=vec()
 const registered=new WeakSet(),variants=new WeakMap()
 function prepare(m){
   if(registered.has(m)||!m.isMeshStandardMaterial)return m
   registered.add(m)
   const prior=m.onBeforeCompile,cache=m.customProgramCacheKey()
   m.onBeforeCompile=(s,r)=>{
     prior.call(m,s,r)
     s.uniforms.nearSubject=location
     s.fragmentShader='uniform vec4 nearSubject;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        #include <opaque_fragment>
        float depth=nearSubject.z-vViewPosition.z;
        float rise=dot(nearSubject.xyz-vViewPosition,viewMatrix[1].xyz);
        if(nearSubject.w>.0 && depth>.34 && rise>-.52){
          float ratio=max(.01,vViewPosition.z/nearSubject.z);
          vec2 gap=vViewPosition.xy-ratio*nearSubject.xy;
          float reach=.876*ratio*nearSubject.w;
          float len=length(vec2(gap.x,max(0.,abs(gap.y)-reach*.58)));
          float radius=mix(.29,1.116,1.-smoothstep(1.,5.5,vViewPosition.z));
          float fade=(1.-smoothstep(max(.11,.31*reach),max(.29,1.14*reach)+radius,len))
                      *smoothstep(.58,1.21,depth)*smoothstep(-.29,.129,rise);
          if(fade>.978)discard;
          gl_FragColor.a*=1.-fade;
        }`)
   }
   m.customProgramCacheKey=()=>cache+'-subject-line'
   m.alphaToCoverage=true
   m.needsUpdate=true
   return m
 }
 function architecture(mats){
   const kit={}
   for(const [k,m] of Object.entries(mats)){
     if(!variants.has(m)){
       const clone=m.clone()
       clone.onBeforeCompile=m.onBeforeCompile
       clone.customProgramCacheKey=m.customProgramCacheKey
       variants.set(m,prepare(clone))
     }
     kit[k]=variants.get(m)
   }
   return kit
 }
 function apply(root){
   root.traverse(o=>{
     if(o.isMesh&&o.material?.isMeshStandardMaterial)prepare(o.material)
   })
 }
 function update(camera,subject,mode,travel){
   point.copy(subject).applyMatrix4(camera.matrixWorldInverse).negate()
   location.value.set(point.x,point.y,point.z,mode?0:travel==='bus'?1.6:travel==='lift'?1.33:1)
 }
 return {apply,architecture,update}
}

// A simple static broad phase for architecture. Only full-size panels
// and cliffs can shorten the boom. Thin rails never pump the camera.
export function orbitGuard(buildings,passing){
 const cells=new Map(),bin=x=>Math.floor(x/10),key=(x,z)=>x*32768+z
 const ray=new T.Ray(),hit=vec(),ab=vec(),ac=vec(),p=vec(),q=vec(),r=vec()
 const positions=[]
 const span=({x,y,z})=>{positions.push(x,y,z)}
 for(const root of buildings){
   root.updateWorldMatrix(true,true)
   root.traverse(mesh=>{
     if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material.transparent||/^(leaf|sprig|light)$/.test(mesh.name))return
     const {attributes,index:idx}=mesh.geometry,v=attributes.position
     if(!v)return
     const len=idx?.count||v.count
     const get=(j,out)=>out.fromBufferAttribute(v,idx?idx.getX(j):j).applyMatrix4(mesh.matrixWorld)
     for(let i=0;i<len;i+=3){
       get(i,p);get(i+1,q);get(i+2,r)
       if(ab.subVectors(q,p).cross(ac.subVectors(r,p)).lengthSq()<1.03)continue
       const xmin=bin(Math.min(p.x,q.x,r.x)),xmax=bin(Math.max(p.x,q.x,r.x))
       const zmin=bin(Math.min(p.z,q.z,r.z)),zmax=bin(Math.max(p.z,q.z,r.z))
       const first=positions.length
       span(p);span(q);span(r)
       for(let x=xmin;x<=xmax;x++)for(let z=zmin;z<=zmax;z++){
         const k=key(x,z)
         let list=cells.get(k)
         if(!list)cells.set(k,list=[])
         list.push(first)
       }
     }
   })
 }
 const data=Float32Array.from(positions)
 const stamp=new Uint32Array(data.length/9)
 let pass=0
 const test=(list,range)=>{
   if(!list)return range
   for(const id of list){
     if(stamp[id/9]===pass)continue
     stamp[id/9]=pass
     if(!ray.intersectTriangle(p.fromArray(data,id),q.fromArray(data,id+3),r.fromArray(data,id+6),false,hit))continue
     const distance=hit.distanceTo(ray.origin)
     if(distance>.72&&distance<range)range=distance
   }
   return range
 }
 const temp=new T.Matrix4(),local=new T.Ray()
 const hull=({x,y,z})=>new T.Box3(vec(-x,.01,-z),vec(x,y,z))
 const vehicles=[[passing.bus,hull({x:1.263,y:3.07,z:4.47})],[passing.gondola,hull({x:1.26,y:2.13,z:1.26})]]
 return (target,direction,range,ride)=>{
   ray.origin.copy(target);ray.direction.copy(direction).negate()
   ++pass
   if(pass>4e9){pass=1;stamp.fill(0)}
   const x=target.x,z=target.z
   const toX=x-direction.x*range,toZ=z-direction.z*range
   const east=bin(Math.max(x,toX)),south=bin(Math.max(z,toZ))
   let limit=range+1
   for(let i=bin(Math.min(x,toX));i<=east;i++)
     for(let j=bin(Math.min(z,toZ));j<=south;j++)
       limit=test(cells.get(key(i,j)),limit)
   if(!ride)for(const [obj,bounds] of vehicles){
     if(!obj.visible||obj.position.distanceToSquared(target)>(range+6)**2)continue
     obj.updateWorldMatrix(true,false)
     local.copy(ray).applyMatrix4(temp.copy(obj.matrixWorld).invert())
     if(!bounds.containsPoint(local.origin)&&local.intersectBox(bounds,hit)){
       const d=hit.distanceTo(local.origin)
       if(d>1.72)limit=Math.min(limit,d)
     }
   }
   return Math.min(range,Math.max(2.16,limit-.51))
 }
}
