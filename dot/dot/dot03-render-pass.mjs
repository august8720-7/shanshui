// Check visibility optimisation against a full submission from the same live
// scene (all shader uniforms, matrices and time held fixed). No image edits.
import {start} from '../tests/browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {browser,page}=await start(+(process.env.W||960),+(process.env.H||600))
const rows=[],out=process.env.OUT||'QA03/passes',errors=[]
fs.mkdirSync(out,{recursive:true})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,320))})
page.setDefaultTimeout(190000)
try{
 const base=process.env.BASE||'http://127.0.0.1:3000/'
 await page.goto(base+'?view=gate&camera=25d&quality=high&time=afternoon&studio=1&clean=1')
 await page.waitForSelector('body[data-ready=true]')
 for(const key of (process.env.PLAN||'entry,gate,wuzhuang,lotus,lang,duan,willow,ji,lei,baybridge').split(',')){
  const data=await page.evaluate(async key=>{
   const {R,ex,refined,frame,paint}=dev,screen=R.treeScreen
   if(!screen)throw Error('missing rendering optimiser')
   if(key==='gate')ex.toggleView()
   else if(key!=='entry'){
    if(ex.inFollow)ex.setFollow(false)
    ex.goto(key)
    if(key==='baybridge')ex.setFollow(true)
   }
   ex.updateCamera(0);await refined.settle()
   dev.time=13.5;frame(0,true)
   const gl=R.gl.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const matrix=[...ex.displayCamera.matrixWorld.elements]
   function draw(on){
    screen.active=on
    const begin=performance.now()
    paint(ex.mode,true)
    const stats={...R.gl.info.render},submit=performance.now()
    const source=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,source)
    const end=performance.now()
    if(gl.getError())throw Error('WebGL')
    if(matrix.some((x,i)=>ex.displayCamera.matrixWorld.elements[i]!==x))throw Error('unlocked camera')
    return {stats,submit:submit-begin,wall:end-begin,source}
   }
   const raw=draw(false)
   const prior={...screen.info},opt=draw(true)
   let max=0,n=0,err=0,hits=0
   for(let k=0;k<raw.source.length;k+=4){
    let d=0
    for(let j=k;j<k+3;j++){const a=Math.abs(raw.source[j]-opt.source[j]);err+=a;d=Math.max(d,a)}
    n+=d>0;if(d>8)hits++;max=Math.max(d,max)
   }
   delete raw.source;delete opt.source
   const counts={};for(const k in prior)counts[k]=screen.info[k]-prior[k]
   return {key,w,h,raw,opt,counts,max,n,err:err/3/w/h,hits,clean:!screen.saved.length}
  },key)
  console.log(key,data.raw.stats.triangles,data.opt.stats.triangles,'diff',data.hits,data.err)
  rows.push(data)
  fs.writeFileSync(out+'/passes.json',JSON.stringify({rows,errors},null,2))
  assert(data.clean)
 }
 assert.deepEqual(errors,[])
 for(const r of rows){
  assert(r.hits<=Math.max(4,r.w*r.h*.0002),r.key+' screen mismatch')
  assert(r.opt.stats.triangles<=r.raw.stats.triangles)
 }
 console.log('PASS',rows.length,'per-pass comparisons')
}finally{await browser.close()}

