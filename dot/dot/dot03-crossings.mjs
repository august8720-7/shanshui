// Dot03 · Rendered route/park contact audit. All projects read-only. The CPU
// path consumes the checked-in GLB buffers rather than generated placeholders.
// This is a sampled body box test, not proof for all possible poses in the map.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const base=new URL('../',import.meta.url),read=f=>readFileSync(new URL(f,base))
registerHooks({resolve(id,where,next){
 if(['three','earcut','fflate'].includes(id))return {url:new URL('dot/vendor/'+id+'.js',base).href,shortCircuit:true}
 return next(id,where)
}})
const T=await import('three'),{decode}=await import('../src/world.js')
const {contract,slotOrigin}=await import('../src/slots.js')
const {prepareFocus}=await import('../src/focus.js')
const {Explorer}=await import('../src/explore.js')
const {ContactLayer,contactData}=await import('../src/contacts.js')
const {places}=await import('../src/places.js')
const {heritage}=await import('../field/dot03-heritage/index.js')
const {southGate,approach}=await import('../src/dot02-walk.js')
const sha=b=>createHash('sha256').update(b).digest('hex')
const park=JSON.parse(read('authoring/field/Park01/field.json'))
const sites=[...places,...Object.values(park.parts).map(p=>p.place).filter(Boolean)]
for(const [id,part] of Object.entries(park.parts))contract.slots[id]={additive:true,layer:'field',anchor:part.anchor,radius:part.radius}
const w=decode(read('public/lake.bin'));prepareFocus(w)
if(process.argv.includes('--solids')){
 const {createCanvas}=await import('@napi-rs/canvas')
 globalThis.document={createElement:()=>createCanvas(256,256)}
}
const material=new T.MeshBasicMaterial();material.uniforms={night:{value:0},season:{value:0},lodEye:{value:new T.Vector3()}}
const mats=new Proxy(Object.fromEntries('plain slab beam leaves petals blades foliage rock lantern wall glass wood tile stone marble spray gold woodleaf'.split(' ').map(k=>[k,material])),{get(){return material}})
const ex=new Explorer(w,{mats,scene:new T.Scene(),camera:new T.PerspectiveCamera(),classicPlayer:true})
const rows=Object.entries(park.assets)
const levels=process.argv.includes('--both')?['near','far']:['near']
const source=process.argv.includes('--source')
const groups=new Map(),catalog=[]
const v3=()=>new T.Vector3(),mat4=()=>new T.Matrix4()
for(const [id,a] of rows){
 let nav
 for(const level of levels){
  const record=a[level],data=read('authoring/field/Park01/'+record.path)
  assert.equal(sha(data),record.sha256)
  const n=data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,20+n))
  const payload=data.subarray(28+n),proxy=contactData(doc,id)
  if(level==='near'){
   nav=proxy
   if(proxy)w.contacts.set(id,new ContactLayer(id,proxy))
  }else assert.deepEqual(proxy,nav)
  const p=slotOrigin(id)
  assert.deepEqual(p,[a.anchor[0],a.anchor[2],-a.anchor[1]])
  let polygons=0
  const entries=[]
  for(const node of doc.nodes){
   assert(!node.children&&!node.matrix&&node.mesh!=null)
   const M=mat4().compose(v3().fromArray(node.translation??[0,0,0]).add(v3().fromArray(p)),new T.Quaternion().fromArray(node.rotation??[0,0,0,1]),v3().fromArray(node.scale??[1,1,1]))
   for(const primitive of doc.meshes[node.mesh].primitives){
    const A=doc.accessors[primitive.attributes.POSITION],I=doc.accessors[primitive.indices]
    assert(A.componentType===5126&&I.componentType===5123)
    const B=doc.bufferViews[A.bufferView],D=doc.bufferViews[I.bufferView]
    const offset=(B.byteOffset||0)+(A.byteOffset||0),start=(D.byteOffset||0)+(I.byteOffset||0)
    const vertices=Array.from({length:A.count},(_,i)=>{
     const k=offset+i*(B.byteStride||12)
     return new T.Vector3(payload.readFloatLE(k),payload.readFloatLE(k+4),payload.readFloatLE(k+8)).applyMatrix4(M)
    })
    const indices=Array.from({length:I.count},(_,i)=>payload.readUInt16LE(start+i*2))
    polygons+=I.count/3
    entries.push({name:node.name,vertices,indices})
   }
  }
  assert.equal(polygons,record.triangles)
  catalog.push({id,level,polygons,proxy:proxy?{floor:nav.floors.length,posts:nav.posts.length}:null})
  groups.set(id+'/'+level,entries)
 }
}
const kit=heritage(w,mats)
if(!source){
 const {installPassages}=await import('../src/dot03-passage.js')
 installPassages(w,ex,{})
}
const gallery=approach(w,ex.trips.yuhu,southGate)
assert(gallery,'existing route must start in the actual loaded departure state')
const routes=[...Object.values(ex.trips),{...gallery,id:'entry'}]
const profile=process.argv.includes('--loose')?{lower:[.227,.13,.47],trunk:[.292,.457,1.568],head:[.192,1.532,1.885],skiff:[1.11,.111,2.57]}:{lower:[.192,.126,.473],trunk:[.238,.463,1.548],head:[.17,1.541,1.86],skiff:[1.11,.111,2.57]}
const pitch=Number(process.env.PITCH||.097),range=2.4
const report={source,pitch,profile,levels,routeCount:routes.length-1,sites:sites.length,catalog,routes:{},samples:0,checks:0,intersections:[],unwalkable:[],steep:[]}
const key=(i,j)=>i*32768+j,cell=x=>Math.floor(x/range)
const grid=new Map(),points=[]
function make(route,x,z,mode,d){
 const boat=mode==='boat',y=boat?0:w.floor(x,z),id=key(cell(x),cell(z))
 const p={route,x,y,z,boat,d}
 const walk=boat?w.navigable(x,z):w.walkable(x,z)
 if(!walk){
  const hit=w.collision(x,z,boat,boat?1.65:.17)
  const reason=hit?hit.kind+':'+(hit.id||''):w.building(x,z)?'wall':boat?'shore/bridge/width':'ground'
  report.unwalkable.push({route,x,y,z,d,reason})
 }
 if(!grid.has(id))grid.set(id,[])
 grid.get(id).push(p);points.push(p)
 report.samples++
 return p
}
for(const r of routes){
 const raw=source&&r.rawAt?r.rawAt:r.at
 const n=Math.ceil(r.length/pitch)
 let previous,maxRise=0
 for(let i=0;i<=n;i++){
  const d=r.length*i/n,v=raw(d)
  const p=make(r.id,v.x,v.z,r.mode,d)
  if(previous){
   const rise=Math.abs(p.y-previous.y)
   maxRise=Math.max(maxRise,rise)
   if(rise>.235)report.steep.push({route:r.id,x:p.x,y:p.y,z:p.z,d,rise})
  }
  previous=p
 }
 report.routes[r.id]={length:r.length,mode:r.mode,steps:n+1,maxRise}
}
if(process.argv.includes('--dense')){
 const densePitch=.011
 const dense={pitch:densePitch,samples:0}
 for(const q of Object.values(ex.trips)){
  for(const {start,end} of q.passages||[]){
   let previous
   for(let d=Math.max(0,start-3);d<Math.min(q.length,end+3);d+=densePitch){
    const v=q.at(d)
    const p=make(q.id+':local',v.x,v.z,q.mode,d)
    if(previous&&Math.abs(previous.y-p.y)>.235)report.steep.push({route:q.id,d,rise:Math.abs(previous.y-p.y)})
    previous=p;dense.samples++
   }
  }
 }
 report.dense=dense
}
for(const p of sites)make('place:'+p.id,p.x,p.z,p.mode,0)
if(process.argv.includes('--strips')){
 const ranges=JSON.parse(process.env.STRIPS||'[["yuhu",519,527]]')
 const lateral=Number(process.env.WIDTH||2.7),inc=Number(process.env.INC||.1)
 const strips=[]
 for(const [id,a,b] of ranges){
  const r=routes.find(q=>q.id===id)
  const raw=r.rawAt||r.at
  for(let d=a;d<=b+1e-6;d+=.125){
   const center=raw(d),back=raw(d-.24),front=raw(d+.24)
   const dz=front.z-back.z,dx=front.x-back.x,L=Math.hypot(dx,dz)||1
   const normal=[-dz/L,dx/L],open=[]
   for(let u=-lateral;u<=lateral+.0001;u+=inc){
    const x=center.x+normal[0]*u,z=center.z+normal[1]*u
    const id=key(cell(x),cell(z))
    const p={x,y:w.floor(x,z),z,route:r.id,d,boat:false,cross:true,blocked:!w.walkable(x,z,.235),u}
    if(!grid.has(id))grid.set(id,[])
    grid.get(id).push(p);open.push(p)
   }
   strips.push({id,d,at:[center.x,center.z],normal,open})
  }
 }
 report.strips=strips
}
const cameraBins=process.argv.includes('--sight')
if(process.argv.includes('--bands')){
 const study=JSON.parse(process.env.BANDS||'[["yuhu",394,403],["yuhu",517,530],["loop",398,407],["loop",1777,1785],["loop",2471,2480],["loop",2484,2493],["loop",6465,6474],["loop",10582,10591],["loop",10653,10661],["loop",10661,10669],["loop",10674,10684],["loop",1788,1805],["loop",1811,1841],["loop",10639,10648]]')
 const step=Number(process.env.RES||.11),wide=Number(process.env.BREADTH||2.85)
 const samples=[]
 for(const [name,start,end] of study){
  const r=routes.find(t=>t.id===name)
  const at=r.rawAt||r.at
  const path=[]
  for(let d=start;d<end+.001;d+=.25){
   const p=at(d);path.push([p.x,p.z,d])
  }
  const minX=Math.min(...path.map(p=>p[0]))-wide,minZ=Math.min(...path.map(p=>p[1]))-wide
  const maxX=Math.max(...path.map(p=>p[0]))+wide,maxZ=Math.max(...path.map(p=>p[1]))+wide
  const width=Math.ceil((maxX-minX)/step)+1,height=Math.ceil((maxZ-minZ)/step)+1
  const cells=[]
  // Camera only. The body profile alone cannot tell a balustrade from a
  // roof. Occupancy along the y-axis is built from the same triangle set,
  // independent of the walkability tests. Each coarse cell has a near-plane
  // guard on all sides, and the RLE file is local to these fourteen areas.
  const skylow=Math.floor(Math.min(...path.map(([x,z])=>w.floor(x,z)))*4)/4+.5
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
   const x=minX+step*i,z=minZ+step*j,id=key(cell(x),cell(z))
   const mark={x,y:w.floor(x,z),z,route:name,d:0,boat:false,cross:true,blocked:false,original:!w.walkable(x,z,.264)}
   if(!grid.has(id))grid.set(id,[])
   if(cameraBins){mark.sky=0;mark.skybase=skylow}
   grid.get(id).push(mark);cells.push(mark)
  }
  samples.push({name,start,end,skybase:cameraBins?skylow:undefined,origin:[minX,minZ],step,width,height,cells,path,stops:r.stops.filter(p=>p.d>=start&&p.d<=end)})
 }
 report.bands=samples
}
const tri=new T.Triangle(),box=new T.Box3(),body=new T.Box3()
const census=new Map()
function check(a,b,c,layer,object){
 tri.set(a,b,c);box.setFromPoints([a,b,c])
 const edge=1.11
 for(let i=cell(box.min.x-edge);i<=cell(box.max.x+edge);i++)for(let j=cell(box.min.z-edge);j<=cell(box.max.z+edge);j++){
  const bucket=grid.get(key(i,j))
  if(!bucket)continue
  for(const p of bucket){
   const {x,y,z,route,d}=p
   if(p.skybase!==undefined&&x+.193>=box.min.x&&x-.193<=box.max.x&&z+.193>=box.min.z&&z-.193<=box.max.z){
    const bias=p.skybase
    const a=Math.max(0,Math.ceil((box.min.y-bias-.238)/.25)),b=Math.min(26,Math.floor((box.max.y-bias+.238)/.25))
    for(let plane=a;plane<=b;plane++){
     if(p.sky&(1<<plane))continue
     const level=bias+.25*plane
     body.min.set(x-.193,level-.238,z-.193);body.max.set(x+.193,level+.238,z+.193)
     if(body.intersectsTriangle(tri))p.sky|=1<<plane
    }
   }
   for(const label of p.boat?['skiff']:['lower','trunk','head']){
    const [half,lo,hi]=profile[label]
    if(x+half<box.min.x||x-half>box.max.x||z+half<box.min.z||z-half>box.max.z||y+hi<box.min.y||y+lo>box.max.y)continue
    report.checks++
    body.min.set(x-half,y+lo,z-half);body.max.set(x+half,y+hi,z+half)
    if(!body.intersectsTriangle(tri))continue
    if(p.cross){p.blocked=true;continue}
    const tag=[route,d.toFixed(4),layer,object,label].join('/')
    if(!census.has(tag))census.set(tag,{route,d,x,y,z,layer,object,label,lo:box.min.y-y,hi:box.max.y-y,n:0})
    const cell=census.get(tag);cell.n++;cell.lo=Math.min(cell.lo,box.min.y-y);cell.hi=Math.max(cell.hi,box.max.y-y)
   }
  }
 }
}
for(const [layer,entries] of groups)for(const {name,vertices,indices} of entries)
 for(let i=0;i<indices.length;i+=3)check(vertices[indices[i]],vertices[indices[i+1]],vertices[indices[i+2]],layer,name)
if(process.argv.includes('--solids')){
 const {paths}=await import('../src/landscape.js')
 const {focus}=await import('../src/focus.js')
 const {monuments}=await import('../src/districts.js')
 const {bindSlots}=await import('../src/slots.js')
 const {dot02Yuhu}=await import('../field/dot02-yuhu/index.js')
 const {yuhuDetails}=await import('../field/dot-yuhu/index.js')
 const root=new T.Group()
 root.add(paths(w,mats,true),focus(w,mats,true),monuments(w,mats),dot02Yuhu(w,mats),yuhuDetails(w,mats),kit)
 bindSlots(root)
 root.updateWorldMatrix(true,true)
 let tested=0,meshes=0
 const skip=new Set(['foliage','leaves','petals','bark','lotus','needles','blades','spray','leaves2','grass','snow'])
 const matrix=new T.Matrix4(),middle=new T.Matrix4()
 const archive=process.argv.includes('--fallback')
 for(const group of root.children){
  group.traverse(o=>{
   if(!o.isMesh||skip.has(o.userData.key))return
   const slot=o.userData.xhSlot
   if(slot&&!archive&&park.assets[slot])return
   const g=o.geometry,idx=g.index?.array,P=g.attributes.position
   const n=idx?idx.length:P.count
   if(!n)return
   const layer=(slot?'fallback:'+slot:group.name)||'other'
   const title=(o.parent.name||'')+' · '+(o.userData.key||o.name||'')
   meshes++
   const a=v3(),b=v3(),c=v3()
   for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
    if(o.isInstancedMesh){o.getMatrixAt(j,middle);matrix.multiplyMatrices(o.matrixWorld,middle)}
    else matrix.copy(o.matrixWorld)
    for(let i=0;i<n;i+=3){
     const A=idx?idx[i]:i,B=idx?idx[i+1]:i+1,C=idx?idx[i+2]:i+2
     a.fromBufferAttribute(P,A).applyMatrix4(matrix)
     b.fromBufferAttribute(P,B).applyMatrix4(matrix)
     c.fromBufferAttribute(P,C).applyMatrix4(matrix)
     check(a,b,c,layer,title);tested++
    }
   }
  })
 }
 report.staticMeshes=meshes;report.staticFacets=tested
}
if(cameraBins&&report.bands)for(const r of report.bands)r.sight=r.cells.map(k=>k.sky)
if(report.bands)for(const r of report.bands)r.cells=r.cells.map(q=>q.blocked?q.original?'#':'X':q.original?'+':'.').join('')
if(report.strips)for(const r of report.strips)r.open=r.open.filter(p=>!p.blocked).map(p=>+p.u.toFixed(3))
report.intersections=[...census.values()].sort((a,b)=>a.route.localeCompare(b.route)||a.d-b.d)
report.totalFacets=catalog.reduce((n,a)=>n+a.polygons,0)
if(process.argv.includes('--assert')){
 assert.equal(report.intersections.length,0)
 assert.equal(report.unwalkable.length,0)
 assert.equal(report.steep.length,0)
}
console.log(JSON.stringify(report,null,2))
kit.userData.disposeHeritage()

