/** Inspect the actual six added sites, their route markers, forces and fallbacks.
 * Run after the selected scene preview build is served via scripts/serve.mjs.
 */
import {start} from '../tests/browser.mjs'
import {root,read,ensureTemp} from '../pipeline/common.mjs'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const points=read(path.join(root,'field/data/locations.json')).positions
const {browser,page}=await start(1322,776)
const base=process.env.BASE||'http://127.0.0.1:3000/'
const out=process.env.SHOTS||fs.mkdtempSync(path.join(ensureTemp(),'placed-'))
fs.mkdirSync(out,{recursive:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL|program|SyntaxError/i.test(m.text()))errors.push(m.text())})
page.setDefaultTimeout(160000)
async function look(data,distance,label){
 const id=data.id
 const result=await page.evaluate(async({data,id,distance})=>{
  const g=window.dev
  const [x,y,yaw,pitch,fov]=data.visit
  const where=distance?[x+distance,-y,12,-90,-4,50,'day']:[x,-y,data.eye,yaw,pitch,fov,'day']
  g.view(...where)
  await g.refined.settle()
  g.paint('walk',true)
  const entry=g.refined.entries.get(id)
  const instance=entry?.active
  const pos=entry?.origin
  const contact=g.w.contacts.get(id)
  const [east,north,elevation]=data.anchor
  const up=contact?.height(east,-north)
  const top=Number.isFinite(up)?up-elevation:null
  const count={mesh:0,texture:0}
  if(instance)instance.group.traverse(o=>{
   if(o.isMesh)count.mesh++
   if(o.material?.map?.image?.width>0)count.texture=Math.max(o.material.map.image.width,count.texture)
  })
  return {errors:g.refined.errors,level:instance?.level||'none',base:entry?.base[0]?.visible,
   count,top,masked:g.understory.masked,sources:g.refined.entries.size,posts:contact?.posts.length||0,anchor:pos?.toArray(),clear:g.w.walkable(x,-y)}
 },{data,id,distance})
 assert.deepEqual(result.errors,[])
 assert.equal(result.sources,14)
 assert.equal(result.level,label,id)
 assert.equal(result.base,label==='none')
 const [a,b,c]=data.anchor
 assert(result.anchor.every((v,i)=>Math.abs(v-[a,c,-b][i])<.001))
 assert.equal(result.clear,true,id+' visitor')
 if(label==='none')assert.equal(result.posts,0)
 else{
  assert(result.count.mesh>=5)
  assert.equal(result.posts,data.kind==='board'?5:7)
  if(data.kind==='stop')assert(result.top>.14&&result.top<.17,id+' missing sidewalk')
  else assert.equal(result.top,null)
 }
 if(!distance){
  if(data.kind==='map')assert.equal(result.count.texture,2048)
  await page.screenshot({path:path.join(out,id+'.jpg'),quality:95,timeout:120000})
  console.log('PASS',id,result.count,'contacts',result.posts,'understory',result.masked)
 }
}
try{
 await page.goto(base+'?view=field-map&studio=1&time=day&clean=1',{waitUntil:'load',timeout:210000})
 await page.waitForSelector('body[data-ready=true]',{timeout:270000})
 await page.screenshot({path:path.join(out,'arrival.jpg'),quality:94})
 assert(await page.evaluate(()=>window.dev.ex.currentArea().id==='field-map'))
 for(const item of points){
  await look(item,0,'near')
  await look(item,71,'far')
  await look(item,270,'none')
 }
 const sites=await page.evaluate(()=>{
  const g=window.dev
  const gate=g.ex.goto('field-gate')
  const name=g.ex.currentArea().title
  g.ui.openMap()
  return {gate,name,placeButtons:document.querySelectorAll('#list [data-place]').length,keys:['field-map','field-gate'].every(id=>!!document.querySelector('#list [data-place="'+id+'"]'))}
 })
 assert(sites.gate&&sites.keys&&sites.name==='武状元坊站'&&sites.placeButtons===31,JSON.stringify(sites))
 assert.deepEqual(errors,[])
 console.log('PASS 31 destinations · 14 loaded entries · 6 placed layers · near/far/inactive · contact proxies')
}finally{await browser.close()}
