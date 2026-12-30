// Offline component index for the editable release. Read only: no network,
// renderer, build cache, package install, or changes to the author's scene.
import {registerHooks} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const base=new URL('../../',import.meta.url)
registerHooks({resolve(id,context,next){
 if(['three','earcut','fflate'].includes(id))return {shortCircuit:true,url:new URL('dot/vendor/'+id+'.js',base).href}
 return next(id,context)
}})
const T=await import('three')
const {decode}=await import('../../src/world.js')
const {prepareFocus}=await import('../../src/focus.js')
const {places}=await import('../../src/places.js')
const {heritage,layers}=await import('./index.js')
const {known}=await import('./hosts.js')
const {pins}=await import('./anchors.js')
const read=f=>readFileSync(new URL(f,base))
const hash=x=>createHash('sha256').update(x).digest('hex')
const bytes=read('public/lake.bin')
const w=decode(bytes)
prepareFocus(w)
const park=JSON.parse(read('authoring/field/Park01/field.json'))
const locs=[...places,...Object.values(park.parts).map(v=>v.place).filter(Boolean)]
const mat=new T.MeshBasicMaterial(),mats=new Proxy({}, {get:()=>mat})
const root=heritage(w,mats,{plates:false,finish:false})
root.updateMatrixWorld(true)
const units=[
 ['浴鹄湾','yuhu lang baybridge field-gate wuzhuang court'],
 ['苏堤与西里湖','su stele renfeng field-map lotus west fish'],
 ['白堤与北山','duan bai ping bao yue xiling'],
 ['湖上与三岛','moon hu island ruan'],
 ['南山与双峰','chang lei bell peaks'],
 ['湖滨与吴山','willow ji wushan fountain']
]
const src={
 yuhu:'marina pavilions',lang:'marina',baybridge:'bridges rail course',su:'bridges rail course',
 'field-gate':'stops',wuzhuang:'gateway',court:'gateway',stele:'pavilions paint',
 renfeng:'pavilions paint','field-map':'stops',lotus:'shore pavilions paint cane',
 west:'bridges rail course',fish:'bridges rail course pavilions',duan:'bridges rail course',bai:'bridges rail course',
 ping:'shore pavilions',bao:'towers ashlar',yue:'towers',xiling:'bridges rail course pavilions',
 moon:'pavilions',hu:'pavilions paint',island:'marina pavilions',ruan:'cane',chang:'bridges rail course',
 lei:'towers ashlar',bell:'pavilions towers',peaks:'pavilions',willow:'cane',ji:'marina pavilions',
 wushan:'towers ashlar',fountain:'shore'
}
const section={
 'vault':'vaults stone','walkway':'vaults rail course','stone':'inlays course stone','side':'secondary pavilions','fixtures':'furniture cedar',
 'quay':'platform cedar','edging':'edging','transition':'edging'
}
const parts=new Set()
const zoneById=new Map(units.flatMap(([zone,s])=>s.split(' ').map(id=>[id,zone])))
const allIds=layers.map(row=>row[0])
const sameKeys=arr=>assert.deepEqual(arr.slice().sort(),allIds.slice().sort())
sameKeys(Object.keys(src))
sameKeys([...zoneById.keys()])
sameKeys(root.children.map(part=>part.userData.detailId))
const filenames=str=>str.split(' ').map(s=>{
 const file=s+'.js'
 assert.ok(existsSync(new URL('./'+file,import.meta.url)),file)
 return file
})
function target(id,key){
 if(!key)return src[id]
 if(key.startsWith('su-'))return 'bridges rail course'
 if(key.startsWith('field-'))return 'stops'
 if(key==='wuzhuang-eave')return 'gateway porch'
 const dest=section[key.split(':')[0]]
 assert.ok(dest,'Unknown fitting: '+key+' in '+id)
 return dest
}
const round=v=>Math.round(v*1000)/1000
const vec=v=>v.toArray().map(round)
function inspect(group,id){
 const d=group.userData
 if(d.fitTo)assert.ok(known[d.fitTo])
 if(d.fittingId){
  assert.ok(!parts.has(d.fittingId),d.fittingId)
  parts.add(d.fittingId)
 }
 const bounds=new T.Box3(),sample=new T.Vector3(),sv=new T.Matrix4()
 const channels=new Set(),ranges=new Set()
 let batches=0,stored=0,expanded=0,placements=0
 group.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,at=g.attributes.position
  const size=o.isInstancedMesh?o.count:1
  const tris=g.index.count/3
  stored+=tris;expanded+=size*tris;batches++;placements+=size
  channels.add(o.userData.key);ranges.add(o.userData.range)
  for(let i=0;i<size;i++){
   if(o.isInstancedMesh){o.getMatrixAt(i,sv);sv.premultiply(o.matrixWorld)}
   else sv.copy(o.matrixWorld)
   for(let k=0;k<at.count;k++)bounds.expandByPoint(sample.fromBufferAttribute(at,k).applyMatrix4(sv))
  }
 })
 const row={
  key:d.fittingId||id,
  sources:filenames(target(id,d.fittingId)),guardedBy:d.fitTo??group.parent?.userData.fitTo??null,
  box:bounds.isEmpty()?null:{min:vec(bounds.min),max:vec(bounds.max)},
  materials:[...channels].sort(),ranges:[...ranges].sort((a,b)=>a-b),
  batches,placements,stored,expanded
 }
 if(row.box)assert.ok([...row.box.min,...row.box.max].every(Number.isFinite))
 return row
}
const rows=[]
for(const [id,zone]of zoneById){
 const part=root.children.find(o=>o.userData.detailId===id)
 const place=locs.find(o=>o.id===id)
 const row=inspect(part,id)
 const fittings=[]
 part.traverse(o=>{if(o.userData.fittingId)fittings.push(inspect(o,id))})
 rows.push({...row,zone,title:place.title,label:part.name,
  arrival:[round(place.x),round(w.floor(place.x,place.z)),round(place.z)],
  contacts:root.userData.heritageProxies.filter(q=>q.id===id).map(({x,z,r})=>[round(x),round(z),round(r)]),fittings})
}
const guards=[...new Set(rows.flatMap(r=>[r.guardedBy,...r.fittings.map(f=>f.guardedBy)]).filter(Boolean))].sort()
assert.deepEqual(guards,Object.keys(known).sort())
const summary={
 areas:units.length,layers:rows.length,fittings:parts.size,handSlots:guards.length,
 contacts:rows.reduce((sum,r)=>sum+r.contacts.length,0),
 stored:rows.reduce((sum,r)=>sum+r.stored,0),expanded:rows.reduce((sum,r)=>sum+r.expanded,0)
}
const query=process.argv.slice(2).filter(x=>x!=='--json')
if(query.length>1)throw Error('Use one layer ID, one fitting ID or no filter. Add --json to serialize.')
const match=query[0]
const shown=match?rows.filter(r=>r.key===match||r.fittings.some(f=>f.key===match)):rows
if(shown.length===0)throw Error('No layer or fitting named '+match+'. Run catalog.mjs without a filter to list all IDs.')
root.userData.disposeHeritage();mat.dispose()
const note='【推断】新作仅为美术表现。XYZ 为项目世界米；arrival 为入口，box 为部件世界包围盒，不是模型原点。contacts = [x,z,r] 圆形阻挡。数字取整到毫米以便查找，不是实测精度。层的面数已含分件，不要重复相加。'
if(process.argv.includes('--json'))console.log(JSON.stringify({
 note,world:hash(bytes),park:park.tag,pins,summary,unmatched:root.userData.unmatched,rows:shown
},null,2))
else{
 console.log(note)
 console.log('分区 '+summary.areas+' / 组件 '+summary.layers+' / 分件 '+summary.fittings+' / 手工槽 '+summary.handSlots+' / 可撤销接触 '+summary.contacts)
 for(const row of shown){
  console.log('\n'+row.zone+' · '+row.title+'  ['+row.key+']')
  console.log('  '+row.label+'  ·  '+row.sources.join(' · '))
  console.log('  入口 '+row.arrival.join(', ')+'   展开三角面 '+row.expanded+'   接触 '+row.contacts.length)
  if(row.guardedBy)console.log('  随手工件 '+row.guardedBy+' 显隐')
  for(const f of row.fittings)console.log('  └ '+f.key+'   '+f.sources.join(' · ')+(f.guardedBy?'  依附 '+f.guardedBy:''))
 }
 console.log('\n指定组件或分件 ID 可筛选整层；--json 提供每一件的边界与材质。详见 README.md。')
}
