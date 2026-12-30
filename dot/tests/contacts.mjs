// Copies an existing piece to a sandbox, adds contact proxies and publishes it.
// Optional browser run validates activation and unloading independently of Blender.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createServer} from 'vite'
import {start} from './browser.mjs'
import {ensureTemp,root} from '../pipeline/common.mjs'
import {checkEntry,inspectGLB} from '../src/model-format.js'
import {contactData,ContactLayer} from '../src/contacts.js'
const temp=fs.mkdtempSync(path.join(ensureTemp(),'contacts-'))
const id='su-stele'
for(const p of ['src','public','scripts','assets','tests','package.json','index.html','pipeline','authoring/assets/su-stele']){
 fs.cpSync(path.join(root,p),path.join(temp,p),{recursive:true})
}
fs.symlinkSync(path.join(root,'node_modules'),path.join(temp,'node_modules'),process.platform==='win32'?'junction':'dir')
const load=p=>import(pathToFileURL(path.join(temp,'pipeline',p+'.mjs')))
const {job,partFile,read,active,hash}=await load('common')
const {publish,verifyPublished}=await load('publish')
const starter=partFile(id,'main'),seed=hash(starter),out=partFile(id,'qa-slope')
job('../tests/contacts.py',{out},starter)
const before=hash(out)
publish(id,'qa-slope',{far:true})
assert.equal(hash(starter),seed)
assert.equal(hash(out),before)
const row=read(active).assets[id]
assert.equal(verifyPublished().assets[id].near.navigation.floors,2)
assert.deepEqual(row.near.navigation,row.far.navigation)
assert.equal(row.near.navigation.posts,1)
for(const item of [row.near,row.far]){
 const g=inspectGLB(fs.readFileSync(path.join(temp,'public',item.path)),id)
 const data=contactData(g,id),layer=new ContactLayer(id,data)
 assert.ok(Math.abs(layer.height(-844.6,-128.2)-1.47)<1e-6)
 assert.ok(Math.abs(layer.height(-845.6,-128.5)-1.42)<1e-6)
 assert.equal(layer.height(-841,-128.5),-Infinity)
 assert.equal(layer.obstacle(-843,-130,.1).kind,'post')
 assert.equal(layer.obstacle(-842,-130,.1),undefined)
 assert.throws(()=>contactData({scenes:[{extras:{'xh.nav':{format:1,floors:[[0,0,0,0,0,1,0,0,2]],posts:[]}}}]},id))
}
const gap=structuredClone(row)
delete gap.near.navigation
assert.throws(()=>checkEntry(id,gap))
console.log('PASS exported proxy height, translation, north, radius and consistent LODs')
if(process.argv.includes('--browser')){
 const app=await createServer({root:temp,server:{host:'127.0.0.1',port:3943,strictPort:false},logLevel:'error'})
 const {browser,page}=await start(900,540)
 try{
  await app.listen()
  await page.goto('http://127.0.0.1:'+app.httpServer.address().port+'/?studio=1&clean=1&view=stele',{waitUntil:'load',timeout:120000})
  await page.waitForSelector('body[data-ready="true"]',{timeout:140000})
  const result=await page.evaluate(async()=>{
   const g=window.dev,w=g.w
   const get=()=>[w.contacts.size,w.floor(-844.6,-128.2),w.collision(-843,-130,false,.1)?.kind||'none']
   const close=get()
   g.view(-652,-135,15,-89,-3,45,'day')
   await g.refined.settle()
   const far=get()
   g.view(700,553,39,-89,-4,46,'day')
   await g.refined.settle()
   return {close,far,away:get(),errors:g.refined.errors}
  })
  console.log(result)
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.far,result.close)
  assert.equal(result.close[0],1)
  assert.equal(result.close[2],'post')
  assert.ok(Math.abs(result.close[1]-1.47)<1e-5)
  assert.equal(result.away[0],0)
  assert.notEqual(result.away[2],'post')
  console.log('PASS active walk height, post, LOD changes and automatic return to base')
 }finally{await browser.close();await app.close()}
}
