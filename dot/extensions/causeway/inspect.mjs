/** View both faces of the Su Causeway lettering in the real web runtime.
 * Set BASE to the URL of a served edition. Assert near/far/base changes and
 * that the camera and all 24 inscriptions agree with their metre anchors. */
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from 'three'
import {inspectGLB} from '../../src/model-format.js'
import {catalog,root,read,label,ensureTemp} from '../../pipeline/common.mjs'
import {start} from '../../tests/browser.mjs'
const tag=label(process.argv[2]||'Letter01')
const folder=path.join(root,'authoring/websets',tag)
const output=process.env.SHOTS||fs.mkdtempSync(path.join(ensureTemp(),'plates-'))
fs.mkdirSync(output,{recursive:true})
const doc=read(path.join(folder,'edition.json'))
const {browser,page}=await start(1180,690)
const home=process.env.BASE||'http://127.0.0.1:3000/'
const faults=[]
page.on('pageerror',err=>faults.push(err.message.slice(0,250)))
async function view(id,name,xyz,level){
 const result=await page.evaluate(async({id,xyz})=>{
  const game=window.dev
  game.view(...xyz)
  await game.refined.settle()
  game.paint('walk',true)
  const item=game.refined.entries.get(id)
  return {level:item?.active?.level||'base',errors:game.refined.errors,masked:game.modules.get(id).every(o=>!o.visible)}
 },{id,xyz})
 assert.equal(result.level,level,id+' '+name)
 assert.equal(result.masked,level!=='base')
 assert.deepEqual(result.errors,[])
 if(name)await page.screenshot({path:path.join(output,name+'.jpg'),quality:95,timeout:100000})
}
try{
 await page.goto(home+'?studio=1&clean=1&view=su&time=day',{timeout:180000,waitUntil:'load'})
 await page.waitForSelector('body[data-ready=true]',{timeout:240000})
 let checked=0
 for(const [id,record] of Object.entries(doc.assets)){
  if(!id.startsWith('su-')||!catalog.slots[id].bridge)continue
  const {anchor,near,far}=record
  const base=new Vector3(anchor[0],anchor[2],-anchor[1])
  const mesh=inspectGLB(fs.readFileSync(path.join(folder,near.path)),id)
  const boards=mesh.nodes.filter(n=>n.name.endsWith(' · 双框'))
  const labels=mesh.nodes.filter(n=>n.name.endsWith(' · '+catalog.slots[id].bridge))
  assert.equal(boards.length,4,id)
  assert.equal(labels.length,4,id)
  const saved=new Set()
  for(const panel of boards){
   const pos=new Vector3(...panel.translation)
   const normal=new Vector3(0,1,0).applyQuaternion(new Quaternion(...panel.rotation))
   const lake=panel.name.includes('水面')
   const orient=lake?'water':'deck'
   assert(Math.abs(normal.y)<.0001)
   assert.equal(normal.dot(pos)>0,lake)
   const glyph=labels.find(n=>n.name.startsWith(panel.name.slice(0,-2)))
   assert(glyph,'Plate must have a caption')
   const delta=new Vector3(...glyph.translation).sub(pos)
   assert(delta.length()<.082&&Math.abs(delta.dot(normal)-.011)<.0001,'Caption must sit above the board')
   checked++
   if(saved.has(orient)&&!process.env.ALL_FACES)continue
   const range=lake?3.9:1.91
   const xz=pos.add(base).addScaledVector(normal,range)
   const lift=lake?-.38:.21
   const yaw=Math.atan2(-normal.x,normal.z)*180/Math.PI
   const pitch=Math.atan2(-lift,range)*180/Math.PI
   await view(id,id+'-'+orient+(saved.has(orient)?'-back':''),[xz.x,xz.z,xz.y+lift,yaw,pitch,37,'day'],'near')
   saved.add(orient)
  }
  const x=base.x+near.range+68
  assert(x-base.x<far.range)
  await view(id,null,[x,base.z,14,-90,-4,44,'day'],'far')
  await view(id,null,[base.x+far.range+100,base.z,36,-90,-4,44,'day'],'base')
  console.log('PASS',id,near.triangles,far.triangles,output)
 }
 assert.equal(checked,24)
 assert.deepEqual(faults,[])
 console.log('PASS 24 lettering positions, six sets of web models and level changes')
}finally{await browser.close()}
