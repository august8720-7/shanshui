import {scenicMargins} from './landmark-margins-v15.js'
import {hotelLayer} from './models-hotels.js'
import {landmarkLayer} from './models-landmarks.js'
export function models(opts){
 const {T,scene}=opts,group=new T.Group(),hotels=new T.Group(),sights=new T.Group(),levels=[]
 group.name='黄山 · 山上建筑与地标';hotels.name='山上酒店';sights.name='景点与服务设施';group.add(hotels,sights);scene.add(group)
 function register(mesh,limit){
  if(!mesh)return
  mesh.geometry.computeBoundingSphere();const p=mesh.geometry.boundingSphere.center.clone().add(mesh.position)
  levels.push({mesh,p,limit:limit*limit})
 }
 hotelLayer(opts,hotels,register)
 landmarkLayer(opts,sights,register)
 scenicMargins(opts,sights,register)
 return {group,hotels,sights,update(camera){for(const {mesh,p,limit} of levels)mesh.visible=camera.position.distanceToSquared(p)<limit}}
}
