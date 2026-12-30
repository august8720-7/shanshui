// Optional contact proxies travel inside the GLB, in scene.extras['xh.nav'].
// These vertices use Blender's local East, North, Up coordinates in metres.
// Geometry is never sampled from a decimated visual LOD. With no proxy the
// existing procedural path and obstacle queries remain unchanged.
import {Index} from './math.js'
import {contract} from './slots.js'

function finite(a,n,range){
 if(!Array.isArray(a)||a.length!==n||!a.every(x=>Number.isFinite(x)&&Math.abs(x)<=range))throw Error('接触面使用了无效的局部坐标')
}
export function contactData(gltf,id){
 const extra=gltf.scenes[gltf.scene||0].extras?.['xh.nav']
 if(extra===undefined)return null
 const data=typeof extra==='string'?JSON.parse(extra):extra
 if(data?.format!==1||!Array.isArray(data.floors)||!Array.isArray(data.posts))throw Error('不支持的接触面格式')
 const range=contract.slots[id].radius*1.8
 for(const a of data.floors){
  finite(a,9,range)
  // A vertical face cannot specify a unique floor height.
  if(Math.abs((a[3]-a[0])*(a[7]-a[1])-(a[6]-a[0])*(a[4]-a[1]))<1e-9)throw Error('行走面需要有非零的水平投影')
 }
 for(const p of data.posts){
  finite(p,3,range)
  if(p[2]<=0||Math.hypot(p[0],p[1])+p[2]>range)throw Error('阻挡半径或位置不合理')
 }
 return data
}

export class ContactLayer{
 constructor(id,data){
  const [east,north,up]=contract.slots[id].anchor
  const floors=this.floors=new Index(8)
  this.posts=[]
  for(const [a,b,c,d,e,f,g,h,i] of data.floors){
   const x=east+a,z=-north-b,ux=d-a,uz=b-e,vx=g-a,vz=b-h
   const t={x,z,y:up+c,ux,uz,uy:f-c,vx,vz,vy:i-c,inv:1/(ux*vz-uz*vx)}
   floors.put(t,x+Math.min(0,ux,vx),z+Math.min(0,uz,vz),x+Math.max(0,ux,vx),z+Math.max(0,uz,vz))
  }
  for(const [x,y,r] of data.posts)this.posts.push({x:east+x,z:-north-y,r,kind:'post',id})
 }
 height(x,z){
  let top=-Infinity
  for(const t of this.floors.at(x,z)){
   const dx=x-t.x,dz=z-t.z
   const u=(dx*t.vz-dz*t.vx)*t.inv,v=(t.ux*dz-t.uz*dx)*t.inv
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)top=Math.max(top,t.y+u*t.uy+v*t.vy)
  }
  return top
 }
 obstacle(x,z,r){
  for(const p of this.posts)if((p.x-x)**2+(p.z-z)**2<(p.r+r)**2)return p
 }
}
