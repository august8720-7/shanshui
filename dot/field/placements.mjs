/** Preserve the complete GLB binary buffer. Wrapping the visible roots in a single
 * parent node moves the instance and its contact proxies into the assembly pose.
 * Blender coordinates are East/North/Up. glTF uses East/Up/-North. */
import {Matrix4,Vector3} from 'three'
import {inspectGLB} from '../src/model-format.js'
import {contactData} from '../src/contacts.js'
import {contract} from '../src/slots.js'

export function relativePose(id,rows){
 if(rows?.length!==4||!rows.every(row=>row?.length===4&&row.every(Number.isFinite)))throw Error('未知矩阵 '+id)
 const m=new Matrix4().set(...rows.flat())
 const a=contract.slots[id].anchor
 if(rows[3].some((x,i)=>Math.abs(x-(i===3?1:0))>1e-7))throw Error('需要仿射矩阵 '+id)
 for(let k=0;k<3;k++){
  // Blender stores instance locations at float32 precision. Collapse only
  // values that round exactly to the saved project anchor.
  const v=m.elements[12+k]
  m.elements[12+k]=v===a[k]||v===Math.fround(a[k])?0:v-a[k]
 }
 if(Math.abs(m.determinant())<1e-8)throw Error('摆放实例的缩放无效 '+id)
 const x=new Vector3(),y=new Vector3(),z=new Vector3()
 m.extractBasis(x,y,z)
 for(const [p,q] of [[x,y],[x,z],[y,z]]){
  if(Math.abs(p.dot(q))>1e-5*p.length()*q.length())throw Error('存在剪切变换，请在独立部件副本中应用 '+id)
 }
 return m
}
function moveWalk(nav,pose){
 const p=new Vector3()
 const times=(x,y,z)=>p.set(x,y,z).applyMatrix4(pose).toArray()
 const columns=[new Vector3(),new Vector3(),new Vector3()]
 pose.extractBasis(...columns)
 const [ex,ey,ez]=columns
 if(nav.posts.length&&(Math.abs(ex.z)+Math.abs(ey.z)+Math.abs(ez.x)+Math.abs(ez.y)>1.e-5||
                       Math.abs(ex.length()-ey.length())>1.e-5)){
  throw Error('圆形占地不支持倾斜或水平非等比缩放。请把变换应用到独立资产内，并重新设定占地。')
 }
 return {...nav,floors:nav.floors.map(t=>[...times(...t.slice(0,3)),...times(...t.slice(3,6)),...times(...t.slice(6))]),
   posts:nav.posts.map(([x,y,r])=>[...times(x,y,0).slice(0,2),r*ex.length()])}
}
export function placed(data,id,rows){
 const pose=relativePose(id,rows)
 const spec=inspectGLB(data,id)
 if(pose.equals(new Matrix4()))return data
 const scene=spec.scenes[spec.scene??0]
 const nav=contactData(spec,id)
 if(nav)scene.extras['xh.nav']=JSON.stringify(moveWalk(nav,pose))
 const axes=new Matrix4().makeRotationX(-Math.PI/2)
 const web=axes.clone().multiply(pose).multiply(axes.invert())
 scene.nodes=[spec.nodes.push({name:'Assembly · '+id,matrix:web.toArray(),children:scene.nodes})-1]
 const old=Buffer.from(data.buffer,data.byteOffset,data.byteLength)
 const bin=old.subarray(20+old.readUInt32LE(12))
 const json=Buffer.from(JSON.stringify(spec))
 const size=Math.ceil(json.length/4)*4
 const header=Buffer.alloc(20+size,0x20)
 old.copy(header,0,0,20)
 header.writeUInt32LE(20+size+bin.length,8)
 header.writeUInt32LE(size,12)
 json.copy(header,20)
 return Buffer.concat([header,bin])
}
