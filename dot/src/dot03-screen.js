// Dot03 / one view, one list of trunks. Do not submit every tree behind the
// viewer to every planar reflection, small camera cutaway and shadow map.
// Selection preserves the source order (including shadow casters). Group
// matrices, model count and visibility are exactly restored after every pass.
import * as T from 'three'
const capture=items=>{
 const bound=new T.Sphere(),original=[]
 for(const mesh of items){
  const g=mesh.geometry
  if(!g.boundingSphere)g.computeBoundingSphere()
  bound.union(g.boundingSphere)
  original.push({mesh,buffer:mesh.instanceMatrix})
 }
 // Animated terminal leaves are allowed to move through the clipping plane.
 bound.radius+=.52
 const max=items[0].instanceMatrix.count
 const subset=new T.InstancedBufferAttribute(new Float32Array(max*16),16)
 subset.setUsage(T.DynamicDrawUsage)
 return {original,bound,subset}
}
export class TreeScreen{
 constructor(scene,groves,tea=null){
  this.scene=scene;this.groves=groves
  this.slots=[]
  for(const pool of groves.pools)for(const b of pool){this.slots.push(capture(b.items));if(b.fine?.items.length)this.slots.push(capture(b.fine.items))}
  for(const pool of groves.mid.types)for(const b of pool)this.slots.push(capture(b.meshes))
  for(const b of groves.glen?.prototypes||[])this.slots.push(capture(b.items))
  for(const mesh of groves.hills?.types||[])this.slots.push(capture([mesh]))
  for(const mesh of tea?.draw||[])this.slots.push(capture([mesh]))
  this.planes=new T.Frustum();this.clip=new T.Matrix4();this.work=new T.Sphere()
  this.saved=[];this.active=true
  this.info={passes:0,instances:0,selected:0}
  const before=this.before=scene.onBeforeRender,after=this.after=scene.onAfterRender,self=this
  this.begin=scene.onBeforeRender=function(renderer,scene,camera,output){
   before.call(this,renderer,scene,camera,output)
   self.cut(camera)
  }
  this.end=scene.onAfterRender=function(renderer,scene,camera){
   self.reset()
   after.call(this,renderer,scene,camera)
  }
 }
 cut(camera){
  if(this.saved.length)this.reset()
  if(!this.active||!this.groves.root.visible)return
  this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  this.planes.setFromProjectionMatrix(this.clip,T.WebGLCoordinateSystem,camera.reversedDepth)
  const S=this.work
  this.info.passes++
  let offered=0,selected=0
  for(const {original,bound,subset} of this.slots){
   const first=original[0],size=first.mesh.count
   if(!size||first.mesh.parent?.visible===false||!original.some(a=>a.mesh.visible&&camera.layers.test(a.mesh.layers)))continue
   // Models are composed in map space. Leave explicit author transforms
   // intact rather than estimating a visibility boundary for a moved root.
   const M=first.mesh.matrixWorld.elements
   if(M[0]!==1||M[5]!==1||M[10]!==1||M[12]!==0||M[13]!==0||M[14]!==0)continue
   const src=first.buffer.array,dst=subset.array,C=bound.center
   let n=0
   for(let i=0;i<size;i++){
    const j=i*16
    const sx=src[j]*src[j]+src[j+2]*src[j+2]
    const sy=src[j+5]*src[j+5],sz=src[j+8]*src[j+8]+src[j+10]*src[j+10]
    // Trunks are always upright, rotated about the Y axis in metres.
    S.radius=bound.radius*Math.sqrt(Math.max(sx,sy,sz))
    S.center.set(src[j]*C.x+src[j+8]*C.z+src[j+12],src[j+5]*C.y+src[j+13],src[j+2]*C.x+src[j+10]*C.z+src[j+14])
    if(!this.planes.intersectsSphere(S))continue
    const k=n*16
    for(let h=0;h<16;h++)dst[k+h]=src[j+h]
    n++
   }
   offered+=size;selected+=n
   if(n===size)continue
   if(n){
    subset.clearUpdateRanges();subset.addUpdateRange(0,n*16)
    subset.needsUpdate=true
   }
   for(const a of original){
    const mesh=a.mesh
    if(!mesh.visible||!camera.layers.test(mesh.layers)||mesh.count!==size||mesh.instanceMatrix!==a.buffer)continue
    a.count=mesh.count
    this.saved.push(a)
    if(n===0)mesh.visible=false
    else {mesh.instanceMatrix=subset;mesh.count=n}
   }
  }
  this.info.instances+=offered;this.info.selected+=selected
 }
 reset(){
  for(const a of this.saved){
   a.mesh.count=a.count;a.mesh.instanceMatrix=a.buffer;a.mesh.visible=true
  }
  this.saved.length=0
 }
 dispose(){
  this.reset()
  const s=this.scene
  if(s.onBeforeRender===this.begin)s.onBeforeRender=this.before
  if(s.onAfterRender===this.end)s.onAfterRender=this.after
  this.active=false
 }
}

