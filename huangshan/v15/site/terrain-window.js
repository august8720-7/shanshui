// Exact, conservative frustum rejection: never resample the terrain. Retain
// the original vertex and normal buffers, triangle order and inverse-diagonal
// split, and the same cut/uncut topography when trails are toggled.
const min=Math.min,max=Math.max
function groups(T,index,position,stride){
 const src=index.array,p=position.array,blocks=[]
 for(let offset=0;offset<src.length;offset+=stride){
   const end=min(src.length,offset+stride)
   let l=Infinity,t=l,H=l,r=-l,b=r,h=r
   for(let i=offset;i<end;i++){
     const k=src[i]*3,x=p[k],y=p[k+1],z=p[k+2]
     l=min(x,l);r=max(r,x);H=min(H,y);h=max(h,y);t=min(t,z);b=max(b,z)
   }
   const box=new T.Box3(new T.Vector3(l-.4,H-.4,t-.4),new T.Vector3(r+.4,h+.4,b+.4))
   blocks.push({offset,end,box,floor:H-.4,show:false})
 }
 // Separate streams, since roadGrade may legitimately swap full for cut.
 const subset=new T.BufferAttribute(new src.constructor(src.length),1)
 subset.setUsage(T.DynamicDrawUsage)
 return {src,index,blocks,subset}
}
export function terrainWindow({T,scene,land}){
 const list=[],frustum=new T.Frustum(),A=new T.Matrix4(),last=new T.Matrix4()
 function ingest(mesh,remote){
   const geom=mesh.geometry,pos=geom.attributes.position,key=geom.index
   if(!key||!pos||pos.itemSize!==3||mesh.isInstancedMesh||mesh.castShadow)return
   // 33 local cells, 32 distant cells. An occasional cross-row strip is
   // deliberately over-inclusive. A whole block is tested before rejection.
   const stride=remote?64*3:66*3
   mesh.frustumCulled=false
   list.push({mesh,geom,pos,stride,remote,book:new WeakMap(),entry:null,awake:false})
 }
 land.group.traverse(x=>{if(x.isMesh&&x.material===land.ground.material)ingest(x,false)})
 const remote=scene.getObjectByName('远山｜Copernicus GLO-90 · 远景示意')
 remote?.traverse(x=>{if(x.isMesh)ingest(x,true)})
 return function frame(camera){
   A.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   const changed=!last.equals(A)
   if(changed){last.copy(A);frustum.setFromProjectionMatrix(A)}
   const cx=camera.position.x,cz=camera.position.z
   for(const q of list){
     const {mesh,geom,book,pos,stride,remote}=q
     if(!mesh.visible||!mesh.parent.visible){q.awake=false;continue}
     const active=geom.index,prev=q.entry
     const switched=!prev||prev.index!==active&&prev.subset!==active
     if(!changed&&!switched&&q.awake)continue
     let dirty=!q.awake||switched
     q.awake=true
     if(switched){
        if(!book.has(active))book.set(active,groups(T,active,pos,stride))
        q.entry=book.get(active)
     }
     const {src,index,blocks,subset}=q.entry
     let n=0
     for(const b of blocks){
       if(remote){
         // Same sag bound as terrain-apron.js, using the farthest x and z.
         let box=b.box,dx=max(cx-box.min.x,box.max.x-cx),dz=max(cz-box.min.z,box.max.z-cz)
         box.min.y=b.floor-(dx*dx+dz*dz)/12742000.
       }
       const pass=frustum.intersectsBox(b.box)
       if(pass!==b.show){b.show=pass;dirty=true}
       if(pass)n+=b.end-b.offset
     }
     if(!dirty)continue
     if(n===src.length||!n){
        geom.setIndex(index)
     }else{
        const out=subset.array
        let a=-1,top=0,j=0
        for(const b of blocks){
          if(b.show){if(a<0)a=b.offset;top=b.end}
          else if(a>=0){out.set(src.subarray(a,top),j);j+=top-a;a=-1}
        }
        if(a>=0)out.set(src.subarray(a,top),j)
        subset.clearUpdateRanges()
        subset.addUpdateRange(0,n);subset.needsUpdate=true
        geom.setIndex(subset)
     }
     geom.setDrawRange(0,n)
   }
 }
}
