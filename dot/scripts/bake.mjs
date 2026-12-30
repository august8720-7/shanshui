// Serialize indexed meshes and local placement matrices into an intermediate file for Blender.
// The web viewer and DCC project use the very same models, paths and procedural seeds.
import {fountainNozzles,fountainSite} from '../src/fountain.js'
import {contract,bindSlots} from '../src/slots.js'
import {model} from './studio.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
import path from 'node:path'
import * as T from 'three'
import {broadleaf,willow,grass} from '../src/textures.js'
import {Fleet} from '../src/boats.js'
import {Walkers} from '../src/visitors.js'
import {Wildlife} from '../src/wildlife.js'
import {Understory} from '../src/gardens.js'
import {tree} from '../src/trees.js'
import {Model} from '../src/mesh.js'
import {rng,hypot,cos,sin,shade,edgeDist} from '../src/math.js'
import {suBridges} from '../src/focus.js'
import {places} from '../src/places.js'
import {materialTypes} from '../src/renderer.js'
const dir=path.resolve(process.argv[2]||'../scratch/bake')
fs.mkdirSync(dir,{recursive:true})
const fp=fs.openSync(path.join(dir,'geo.raw'),'wx')
const layers={
 water:'01  湖面与岛屿',
 bay:'02  浴鹄湾 · 三台云水',
 su:'03  苏堤 · 六桥烟柳',
 bai:'04  白堤 · 断桥与孤山',
 places:'05  标志建筑与园林',
 plants:'06  沿湖景观 · 荷花与垂柳',
 paths:'07  路网 · 栈桥与码头',
 hills:'08  山体 · 岸线与驳岸',
 blocks:'09  杭州城 · 建筑体量',
 trees:'10  林木 · 几何节点',
 boats:'11  画舫 · 游人与飞鸟',
 library:'12  树种库 · 实例源'
}
const {w,R,ex}=model(true)
bindSlots(R.scene)
const geometry=[],map=new Map(),groups=new Map(),textures={}
let offset=0,triangleCount=0,vertexCount=0
function bytes(a){
 const start=offset
 const source=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 fs.writeSync(fp,source);offset+=a.byteLength
 if(offset%4){let n=4-offset%4;fs.writeSync(fp,Buffer.alloc(n));offset+=n}
 return start
}
function record(g){
 if(map.has(g))return map.get(g)
 const {position:pos,normal:n,uv,color}=g.attributes
 if(!pos||!color||!uv||!n)throw Error('Incomplete geometry')
 const i=g.index.array
 const meta={offset:bytes(pos.array),size:pos.count,normal:bytes(n.array),uv:bytes(uv.array),color:bytes(color.array),indices:bytes(i),wide:i.BYTES_PER_ELEMENT===4,len:i.length}
 const index=geometry.length
 geometry.push(meta);map.set(g,index);triangleCount+=i.length/3;vertexCount+=pos.count
 return index
}
function add(layer,name,o,mx=o.matrixWorld,memo=''){
 const slot=o.userData.xhSlot||null
 if(slot){
  const def=contract.slots[slot]
  layer=layers[def.layer]+'/XH.'+slot
  const collection=o.parent.name
  const merge=collection.endsWith('铺面')||collection.endsWith('桥体与栏杆')||collection.endsWith('题名')
  name=collection+(merge?'':' · '+o.name)
 }
 const key=layer+' > '+name
 if(!groups.has(key))groups.set(key,{layer,name,items:[],memo,slot})
 const a=groups.get(key)
 a.items.push({geo:record(o.geometry),material:o.userData.key||o.material.name,mx:mx.toArray()})
}
function location(o){
 const p=o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld)
 return [p.x,p.z]
}
const grid=(x,z,step=1280)=>(x<0?'西':'东')+(z<0?'北':'南')+' '+(1+Math.floor(Math.abs(x)/step))+'-'+(1+Math.floor(Math.abs(z)/step))
function around(x,z){
 if(x>-1227&&x<-830&&z>1555&&z<1990)return '浴鹄湾'
 if(x>610&&x<910&&z>849&&z<1220)return '长桥公园'
 if(x< -740&&z> -1090&&z< -500&&x> -1740)return '曲院风荷'
 if(x> -842&&x< -440&&z>1050&&z<1480)return '花港观鱼'
 if(x>=-491&&x<=576&&z<-990&&z>-2030)return '白堤与孤山'
 if(x> -286&&x<=61&&z>103&&z<710)return '小瀛洲'
 if(x> -1160&&x< -151&&z> -1010&&z<1570)return '苏堤 '+(z<0?'北段':'南段')
 if(x>281&&z<789)return '湖滨'
 return grid(x,z)
}
const water=new Model()
for(const rings of w.water)water.mat('plain').polygon(rings,0,0xffffff,60)
const waterMesh=water.build(R.mats,'西湖水面').children[0]
waterMesh.userData.key='water'
add(layers.water,'西湖 · 含内湖与湾汊',waterMesh)
R.scene.updateMatrixWorld(true)
for(const root of R.scene.children){
 if(root===ex.avatar.root)continue
 root.traverse(o=>{
  if(!o.isMesh)return
  const [x,z]=location(o),name=o.parent===root?o.name:o.parent.name
  const section=name.split(' · ')[0]
  if(root.name.startsWith('山水地形')){
   const category=name.startsWith('地形')?'地形':name.startsWith('湖岸')?'曲折岸线':'石砌驳岸'
   add(layers.hills,category+' · '+grid(x,z,2700),o)
  }else if(root.name==='堤桥与道路'){
   let layer=layers.paths,label=name
   if(suBridges.includes(section)||section==='苏堤')layer=layers.su
   else if(['白堤','断桥','锦带桥','西泠桥'].includes(section))layer=layers.bai
   else if(['浴鹄湾','霁虹桥'].includes(section))layer=layers.bay
   else if(name.includes('街巷与步道'))label='道路 · '+grid(x,z,1400)
   else if(name.includes('桥梁与游船码头'))label='桥梁与码头 · '+grid(x,z,920)
   if(suBridges.includes(section)){
    const n=suBridges.indexOf(section)+1
    layer+='/0'+n+'  '+section
   }
   add(layer,label,o)
  }else if(root.name==='重点游览区'){
   if(name.includes('霁虹桥')||name.includes('浴鹄湾')){
    add(layers.bay,name+' · '+o.name,o)
   }else{
    const bai=z< -1000||x>0
    add(bai?layers.bai:layers.su,(bai?'白堤':'苏堤')+' · '+(bai?'岸景':z< -366?'北段岸景':z<566?'中段岸景':'南段岸景'),o)
   }
  }else if(root.name==='地标建筑'){
   const hero=['雷峰塔','保俶塔','三潭印月 · 石塔','城隍阁'].includes(name)
   add(layers.places+(hero?'/'+name:''),name+(hero?' · '+o.name:''),o)
  }else if(root.name.includes('建筑体量')){
   add(layers.blocks,(name.startsWith('城区')?'城区':'民居与寺观')+' · '+grid(x,z),o)
  }else if(root.name.includes('园林')){
   const zone=around(x,z)
   add(zone==='浴鹄湾'?layers.bay:layers.plants,zone+' · 莲塘与园景',o)
  }else add(layers.places,name,o)
 })
}
console.log('Static assets',groups.size,Math.round(offset/1e6),'MB')
const understory=new Understory(w,R.mats)
const done=new Set()
for(const stop of [...places,...ex.trips.su.stops,...ex.trips.yuhu.stops]){
 if(stop.mode==='boat')continue
 const {x,z}=stop
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const u=Math.floor(x/20)+i,v=Math.floor(z/20)+j,key=u+' '+v
  if(done.has(key))continue
  done.add(key)
  const patch=understory.create(u,v)
  for(const o of patch.children)add(layers.plants+'/近景草木与湖石',(stop.title||stop.name)+' · 草木湖石',o)
 }
}
const fleet=new Fleet(w,R),walkers=new Walkers(w,R.mats),wild=new Wildlife(w,R)
let playerSet=new Set()
for(const stop of [...places.slice(0,7),...ex.trips.su.stops,...ex.trips.yuhu.stops]){
 const pt=new T.Vector3(stop.x,2,stop.z)
 fleet.update(pt,13.5,null);walkers.update(pt,13.5)
 fleet.root.updateMatrixWorld(true);walkers.root.updateMatrixWorld(true)
 for(const [i,ship] of fleet.ships.entries()){
  if(!ship.root.visible||playerSet.has(ship.root)||hypot(ship.x-stop.x,ship.z-stop.z)>411)continue
  playerSet.add(ship.root)
  ship.root.traverse(o=>{if(o.isMesh)add(layers.boats+'/游船',ship.root.name+' '+String(i+1).padStart(2,'0'),o)})
 }
 for(const h of walkers.pool){
  if(!h.root.visible||h.root.position.distanceTo(pt)>42)continue
  const stamp=h.root.position.toArray().map(Math.round).join('·')
  if(playerSet.has(stamp))continue
  playerSet.add(stamp)
  h.root.traverse(o=>{if(o.isMesh)add(layers.boats+'/游客',around(h.root.position.x,h.root.position.z)+' · 游客',o)})
 }
}
wild.update(new T.Vector3(0,2,0),13.5,true)
wild.root.traverse(o=>{
 if(!o.isInstancedMesh)return
 const mx=new T.Matrix4()
 for(let k=0;k<o.count;k++){o.getMatrixAt(k,mx);add(layers.boats,o.name,o,mx)}
})
// Point instancing, with light proxies for editing big forest areas and true 3D foliage for rendering.
const species=['香樟','垂柳','水杉','花木']
function proxyTree(kind,seed){
 const m=new Model(),r=rng(kind*784+seed+362)
 const trunk=m.solid,branch=m.mat('bark')
 branch.post(0,-.2,0,.274,6.48,0x886a54,.13,5,false)
 const hue=[0x597846,0x7c9944,0x3e694e,0x9b9d52][kind]
 if(kind===2){
  for(let j=0;j<4;j++)trunk.post(0,2.2+j*1.7,0,2.47-.39*j,3.68,shade(hue,1.03+j*.035),.06,7,false)
 }else{
  const ht=kind===1?4.62:5.96
  for(let j=0;j<4;j++){
   const a=1.57*j+seed*.54
   trunk.orb(1.76*cos(a),ht+r(-.45,.68),1.73*sin(a),2.39,kind===1?3.32:2.13,2.14,shade(hue,r(.78,1.13)),6,4)
  }
  trunk.orb(0,7.68,0,2.77,2.25,2.56,shade(hue,1.07),7,4)
 }
 return m
}
const trees=[]
for(let kind=0;kind<4;kind++){
 const variants=kind<2?4:2
 for(let i=0;i<variants;i++){
  const tag=species[kind]+' '+(i+1)
  for(const [model,key] of [[tree(kind,i),'细节'],[proxyTree(kind,i),'简模']]){
   for(const obj of model.build(R.mats,tag).children)add(layers.library,tag+' · '+key,obj)
  }
  const primary=[],other=[]
  for(const t of w.trees){
   if(t.hidden||t.kind!==kind||t.key%variants!==i)continue
   const {x,z,y,h,key}=t,a=h*.101
   const central=w.bankDist(x,z)<39||hypot(x-291,z-1232)<235||(x> -1188&&x< -825&&z>1568&&z<1967)
    ||w.routes.su.some(e=>Math.abs(e.x-x)<145&&edgeDist(e,x,z)<35.6)
    ||places.some(p=>(x-p.x)**2+(z-p.z)**2<152**2)
   const record=[x,-z,y,a*(1+.16*sin(key)),a*(1+.14*cos(key*.78)),a,key*1.6141%(Math.PI*2)]
   ;(central?primary:other).push(...record)
  }
  trees.push({tag,kind,primary:bytes(new Float32Array(primary)),first:primary.length/7,other:bytes(new Float32Array(other)),count:other.length/7})
 }
}
// A distant woodland layer follows vegetated, elevated terrain in the registered Sentinel tile.
// This coarse layer only fills the mountain backdrop. It never replaces the hand-placed willow rows.
const hillRandom=rng(167021)
const {data:pixels,info:raster}=await sharp('public/materials/catchment.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true})
function wooded(x,z){
 const idx=(Math.floor(z/10+768)*raster.width+Math.floor(x/10+768))*raster.channels
 const red=pixels[idx],green=pixels[idx+1],blue=pixels[idx+2]
 return green>red*1.066&&green>blue*1.04&&green<109
}
for(let i=0;i<4;i++){
 const tag='远山阔叶 '+(i+1),other=[],m=new Model()
 const hue=[0x365836,0x405c34,0x384f31,0x517542][i]
 m.solid.orb(0,6.32,0,4.6,4.93,4.22,hue,8,5)
 m.solid.orb(2.355,5.78,-1.1,3.63,3.158,3.44,shade(hue,.895),6,4)
 m.solid.orb(-1.73,7.38,2.49,3.01,3.32,2.91,shade(hue,1.12),6,4)
 for(const o of m.build(R.mats,tag).children)add(layers.library,tag+' · 简模',o)
 for(let j=0;j<92100;j++){
  const x=hillRandom(-5030,1950),z=hillRandom(-2790,3440)
  const y=w.ground(x,z)
  if(y<7.45||!wooded(x,z)||w.building(x,z)||w.path(x,z,false,-2.41)||w.lake(x,z))continue
  if(places.some(p=>(p.x-x)**2+(p.z-z)**2<84**2))continue
  if((x-290)**2+(z-1232)**2<49**2||(x-132)**2+(z+2033)**2<44**2)continue
  const k=hillRandom(.62,1.48)
  other.push(x,-z,y-1.24,k*hillRandom(.84,1.27),k*hillRandom(.89,1.23),k,hillRandom(0,6.283))
 }
 trees.push({tag,kind:4,first:0,other:bytes(new Float32Array(other)),count:other.length/7})
}
fs.closeSync(fp)
for(const [name,tex] of [['spray',willow()],['blades',grass()],['foliage',broadleaf()],['plaque',R.tex.plaque]]){
 const fn=path.join(dir,name+'.png')
 fs.writeFileSync(fn,tex.image.toBuffer('image/png'))
 textures[name]='cache/'+name+'.png'
}
for(const f of fs.readdirSync('public/materials')){
 if(f.endsWith('.jpg')||f.endsWith('.png'))textures[path.parse(f).name]='public/materials/'+f
}
const cams=[]
for(const p of places){
 ex.goto(p.id);ex.tick(0,13.5)
 let {x,y,z}=R.camera.position
 cams.push({name:p.title,x,y,z,yaw:ex.yaw,pitch:ex.pitch,fov:ex.fov})
}
ex.viewAir()
const air=R.camera.position
cams.push({name:'西湖全景',x:air.x,y:air.y,z:air.z,yaw:ex.yaw,pitch:ex.pitch,fov:ex.fov})
for(const id of ['lei','peaks','wushan']){
 ex.towerView(id);ex.tick(0,13.5)
 const tower=R.camera.position
 cams.push({name:ex.deckView.start,x:tower.x,y:tower.y,z:tower.z,yaw:ex.yaw,pitch:ex.pitch,fov:ex.fov})
}
const trails=Object.values(ex.trips).map(t=>{
 const count=Math.ceil(t.length/2)
 const points=Array.from({length:count+1},(_,i)=>{let {x,z}=t.at(t.length*i/count);return [x,-z,t.mode==='boat'?.17:w.floor(x,z)+.22]})
 return {title:t.title,points,length:t.length}
})
const output={format:2,contract,fountain:{...fountainSite,jets:fountainNozzles()},layers,groups:[...groups.values()],geometry,textures,cams,trails,trees,materials:{...materialTypes,plaque:['plaque',1],water:[]}}
fs.writeFileSync(path.join(dir,'scene.json'),JSON.stringify(output))
console.log('Baked',groups.size,'objects',geometry.length,'unique meshes',vertexCount,'vertices',triangleCount,'triangles',Math.round(offset/1e6),'MB')
console.log('Instances',trees.reduce((n,t)=>n+t.first,0),'at featured spots and',trees.reduce((n,t)=>n+t.count,0),'elsewhere')
