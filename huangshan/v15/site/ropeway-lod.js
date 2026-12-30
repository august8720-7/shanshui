// Upper and lower loops retain the exact same phase and world matrices. Far
// cabins subtend just a few pixels, so don't shade hundreds of tiny seams.
// The native mesh stays authoritative, including while it is off camera.
import {kit,finish} from './models-kit.js'
import {carExtent} from './ropeway-car.js'
function silhouette(T,id){
 const K=kit(T),{V,box:B,quad:Q}=K
 const {w,d,h}=carExtent(id)
 const green=[0x237a61,0x356e85,0x488062][id],w1=w*1.86,d1=d*1.88
 B(0,-h*.77,0,w1*.94,h*.46,d1*.94,green,finish.iron)
 B(0,.095,0,w1,1.495,d1,0x284749,finish.iron)
 B(0,h-.19,0,w1*.921,.38,d1*.932,id?0x809494:0x9bad9f,finish.iron)
 const arm=0x38484a
 Q(V(-.064,h,0),V(.064,h,0),V(.028,3.4,0),V(-.094,3.4,0),arm,finish.iron)
 Q(V(0,h,-.067),V(0,h,.067),V(-.06,3.4,.062),V(-.06,3.4,-.062),arm,finish.iron)
 return K.geometry()
}
export function cabinLevels(T,group,cars,id,n){
 if(n<=2){group.add(cars);return ()=>{}}
 function make(geo,label){
   const m=new T.InstancedMesh(geo,cars.material,n)
   m.castShadow=m.receiveShadow=geo===cars.geometry
   m.name=cars.name+label;m.userData.line=id;m.userData.role='cabins';m.frustumCulled=false
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   group.add(m)
   return m
 }
 const full=make(cars.geometry,' · 吊厢'),icon=make(silhouette(T,id),' · 远厢')
 const M=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere(new T.Vector3(),5.6)
 function update(eye,camera){
   full.count=icon.count=0
   if(camera)frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(let j=0;j<n;j++){
     const p=sphere.center
     cars.getMatrixAt(j,M);p.setFromMatrixPosition(M)
     const d=eye?p.distanceToSquared(eye):0
     // The receiver atlas reaches 167 m. Keep off-screen nearby casters.
     if(camera&&d>206*206&&!frustum.intersectsSphere(sphere))continue
     const m=d>681*681?icon:full
     m.setMatrixAt(m.count++,M)
   }
   for(const m of [full,icon]){
     m.visible=m.count>0
     if(m.visible){
       const a=m.instanceMatrix
       a.clearUpdateRanges();a.addUpdateRange(0,m.count*16);a.needsUpdate=true
     }
   }
 }
 return update
}

