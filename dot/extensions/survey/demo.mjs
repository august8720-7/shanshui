/** Synthetic alignment fixture. Use a genuine part from the project, rotate
 * a copy of its far mesh, then put it far from Blender's origin in millimetres.
 * Never represent the artificial observations as measured positions. */
import {Vector3,Matrix4,Euler,Quaternion} from 'three'
import fs from 'node:fs'
import path from 'node:path'
import {root,read,label} from '../../pipeline/common.mjs'
import {inspectGLB} from '../../src/model-format.js'
const tag=label(process.argv[2]||'Letter01')
const dir=path.join(root,'authoring/websets',tag)
const out=path.resolve(process.argv[3]||'exports/SyntheticControls')
const slot='su-yadi'
const row=read(path.join(dir,'edition.json')).assets[slot]
const bytes=fs.readFileSync(path.join(dir,row.far.path))
const gltf=inspectGLB(bytes,slot)
const base=28+bytes.readUInt32LE(12)
const transform=(p,q,s)=>new Matrix4().compose(new Vector3(...p),new Quaternion(...q),new Vector3(...s))
const rot=new Quaternion().setFromEuler(new Euler(-.312,.206,.741))
const source=p=>p.clone().applyQuaternion(rot).multiplyScalar(1000).add(new Vector3(416732741,3345289625,10950))
const list=o=>o.toArray().map(x=>x.toPrecision(17))
const geometry=['# SIMULATION ONLY. Synthetic millimetre coordinates. Not a survey.']
const marks=['id,role,sx,sy,sz,tx,ty,tz,weight']
const expected=[]
function accessor(i){
 const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView]
 const n={VEC3:3,SCALAR:1}[a.type],bits={5121:1,5123:2,5125:4,5126:4}[a.componentType]
 if(!bits||!n||a.sparse)throw Error('Unexpected GLB type')
 const offset=base+(v.byteOffset||0)+(a.byteOffset||0)
 const readOne=p=>a.componentType===5126?bytes.readFloatLE(p):bytes.readUIntLE(p,bits)
 return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>readOne(offset+j*(v.byteStride||n*bits)+k*bits)))
}
for(const node of gltf.nodes){
 if(node.mesh===undefined)continue
 const m=node.matrix?new Matrix4().fromArray(node.matrix):transform(node.translation||[0,0,0],node.rotation||[0,0,0,1],node.scale||[1,1,1])
 geometry.push('o '+node.name)
 for(const part of gltf.meshes[node.mesh].primitives){
  const off=expected.length+1
  for(const v of accessor(part.attributes.POSITION)){
   const p=new Vector3(...v).applyMatrix4(m)
   const local=new Vector3(p.x,-p.z,p.y)
   expected.push(local)
   geometry.push('v '+list(source(local)).join(' '))
  }
  const indices=accessor(part.indices).flat()
  for(let i=0;i<indices.length;i+=3)geometry.push('f '+indices.slice(i,i+3).map(n=>n+off).join(' '))
 }
}
// Widely spread non-coplanar control vertices, plus two independent checks.
const controlIndices=[0]
while(controlIndices.length<10){
 let best=0,next=0
 for(let i=0;i<expected.length;i++){
  const p=expected[i],r=Math.min(...controlIndices.map(k=>p.distanceToSquared(expected[k])))
  if(r>best){best=r;next=i}
 }
 controlIndices.push(next)
}
for(const [i,index] of controlIndices.entries()){
 const target=expected[index].clone()
 const raw=source(target)
 target.add(new Vector3(...row.anchor))
 if(i===8)target.add(new Vector3(.0003,-.0004,0))
 if(i===9)target.add(new Vector3(0,.0006,.0008))
 marks.push(['SIM'+(i+1),i<8?'control':'check',...list(raw),...list(target),1].join(','))
}
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.mkdirSync(out)
for(const [filename,data] of [['source.obj',geometry],['control.csv',marks]]){
 fs.writeFileSync(path.join(out,filename),data.join('\n')+'\n',{flag:'wx'})
}
console.log('Synthetic demonstration only',out,'vertices',expected.length,'independent residual targets 0.5 mm and 1 mm')
