import {start} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
const {browser,page}=await start(1180,690)
const url=(process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&clean=1&view=stele&time=day'
const dir=process.env.SHOTS||'../scratch/qa/refined'
mkdirSync(dir,{recursive:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL|program|SyntaxError/i.test(m.text()))errors.push(m.text())})
const open=async(extra='')=>{
 await page.goto(url+extra,{waitUntil:'load',timeout:90000})
 await page.waitForSelector('body[data-ready=true]',{timeout:120000})
}
const snapshot=async(name,id='su-stele',xyz=null)=>{
 const state=await page.evaluate(async({id,xyz})=>{
  const g=window.dev
  if(xyz)g.view(...xyz)
  await g.refined.settle()
  g.paint('walk',true)
  const entry=g.refined.entries.get(id)
  let roof=0,pbr=0,carving=0,meshes=0,shaders=0
  entry?.active?.group.traverse(o=>{
   // GLTFLoader splits multi-material surfaces into children of an extras-bearing group.
   if(o.userData['xh.study']==='jihong-roof-01')roof++
   if(o.isMesh){meshes++;if(o.userData['xh.proof'])carving++;if(o.material.isShaderMaterial)shaders++;if(o.material.map?.image?.width>0)pbr++}
  })
  return {mode:entry?.active?.level||'base',origin:entry?.active?.group.position.toArray(),errors:g.refined.errors,roof,pbr,carving,meshes,shaders,
   base:g.modules.get(id).every(q=>q.visible),masked:g.modules.get(id).every(q=>!q.visible),pending:g.refined.pending.size}
 },{id,xyz})
 if(name)await page.screenshot({path:path.join(dir,name+'.png'),timeout:70000})
 console.log(name,state)
 return state
}
const near=[-841.94,-128.78,2.62,-104.1,.1,47,'day']
try{
 await open()
 const n=await snapshot('near')
 assert.equal(n.mode,'near');assert.equal(n.carving,4);assert.ok(n.masked&&n.shaders>0)
 assert.deepEqual(n.origin,[-845,1.12,-128])
 assert.deepEqual(n.errors,[])
 await snapshot('relief','su-stele',near)
 await snapshot('moon','su-stele',[...near.slice(0,-1),'night'])
 const f=await snapshot(null,'su-stele',[-660,-135,15,-89,-3,45,'day'])
 assert.equal(f.mode,'far');assert.equal(f.carving,0);assert.ok(f.masked)
 const broad=await snapshot(null,'su-stele',[800,933,39,-89,-4,46,'day'])
 assert.ok(broad.base);assert.equal(broad.mode,'base')
 const bridge=await snapshot('bridge','yuhu-jihong',[-987,1808,2.9,-8,2,52,'day'])
 assert.equal(bridge.mode,'near');assert.ok(bridge.masked&&bridge.shaders>0)
 assert.deepEqual(bridge.origin,[-994.128,0,1739.27])
 assert.deepEqual(bridge.errors,[])
 assert.ok(bridge.roof===10&&bridge.pbr===5,'应载入近景瓦作和自定义 PBR 贴图')
 await open('&models=0')
 assert.ok((await snapshot('generator','su-stele',near)).base)
 await snapshot('bridge-generator','yuhu-jihong',[-987,1808,2.9,-8,2,52,'day'])
 await page.route('**/models/su-stele/*.glb',r=>r.fulfill({status:200,body:'bad file'}))
 await open()
 const broken=await snapshot(null)
 assert.equal(broken.mode,'base');assert.ok(broken.errors.length===2&&broken.base&&!broken.pending)
 assert.deepEqual(errors,[])
 console.log('PASS local GLB materials, PBR roof, hand carving, anchor, near/far/base, failed download fallback')
}finally{await browser.close()}
