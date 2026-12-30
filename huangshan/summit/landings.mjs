import {denied,bearing,locations} from './routes.mjs'
import {T,Model,finish,shade,tau,caption} from './craft.mjs'
function platform(m,p,height){
 const {x,z,y,skirt:r,links,end}=p,b=m.mat('stairs'),c=m.mat('bronze')
 const count=end?14:16,tile=0xb6ab96
 const building=['hotel','service'].includes(locations.get(p.name)?.kind)||p.name==='光明顶'
 const base=v=>[v[0],Math.min(y-.4,height(v[0],v[2])-.49),v[2]]
 for(let j=0;j<count;j++){
   const mark=(n,size,h)=>[x+Math.cos(n*tau/count)*size,y+h,z+Math.sin(n*tau/count)*size]
   const a=mark(j,r,.01),z1=mark(j+1,r,.01)
   const u=base(a),v=base(z1)
   b.tri([x,y+.01,z],z1,a,shade(tile,.989+.019*Math.sin(j*7.458)),[0,0,z1[0]-x,z1[2]-z,a[0]-x,a[2]-z])
   b.quad(a,z1,v,u,0x8b8173,.831,1.13)
   b.quad(mark(j,r+.006,-.072),mark(j+1,r+.006,-.072),mark(j+1,r+.006,-.237),mark(j,r+.006,-.237),0x69645a)
   if(!end||denied.has(p.name)||building)continue
   const link=links[0]
   const inward=bearing(p,link.edge.at(link.sign>0?1.32:link.edge.length-1.32))
   const theta=(j+.5)*tau/count
   if(y-height(x+Math.cos(theta)*3.423,z+Math.sin(theta)*3.423)<.43)continue
   if(Math.sin(inward)*Math.cos(theta)-Math.cos(inward)*Math.sin(theta)>.592)continue
   const edge=r-.093
   for(const a of [j,j+1]){
     const pos=mark(a,edge,0)
     b.post(...pos,.069,1.08,0x796a56,.06,6,true)
   }
   for(const h of [.229,.811,1.055]){
     const size=h>1?.053:.027
     c.tube(mark(j,edge,h),mark(j+1,edge,h),size,size,h>1?0x7c4c2d:0x514035,7,true)
   }
 }
}
export function junctions(scene,mats,graph,height){
 const root=new T.Group();scene.add(root);root.name='转角平台及限制提示'
 const cells=new Map(),markers=[]
 for(const p of graph.pads){
   const key=Math.floor(p.x/156)*65536+Math.floor(p.z/156)
   if(!cells.has(key))cells.set(key,new Model())
   platform(cells.get(key),p,height)
 }
 for(const model of cells.values())finish(model,mats,root,'石坪')
 const boundary=new Set()
 for(const e of graph.edges.filter(e=>e.limited))for(const [name,dir] of [[e.a,1],[e.b,-1]]){
   const n=graph.at(name)
   if(!n.links.length||boundary.has(name))continue
   boundary.add(name)
   const point=e.at(dir===1?2.01:e.length-2.01)
   const yaw=bearing(n,point),sin=Math.sin(yaw),cos=Math.cos(yaw)
   const cross=new Model(),bar=cross.mat('bronze'),wood=cross.mat('timber')
   const at=(side,h=0)=>[point.x+cos*side,point.y+h,point.z+sin*side]
   for(const t of [-.73,.73])wood.post(...at(t,-.13),.071,1.374,0x684834,.078,7)
   for(const h of [.381,.789])bar.tube(at(-.872,h),at(.872,h),.071,.071,0xae482d,6,true)
   wood.box(point.x,point.y+.996,point.z,1.367,.396,.084,0x863f32,yaw)
   finish(cross,mats,root,'受限段 · '+name)
   caption(root,'前方受限',[point.x-.066*sin,point.y+.995,point.z+.066*cos],1.193,.338,-yaw,{fg:'#fff5ce',size:87})
   markers.push(name)
 }
 return {root,markers}
}
