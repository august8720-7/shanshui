import {start} from './browser.mjs'
import fs from 'node:fs'
const {browser,page}=await start(1280,780)
const dir=process.env.SHOTS||'../scratch/measure'
fs.mkdirSync(dir,{recursive:true})
const t=Date.now()
try{
 await page.goto((process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&clean=1&view=su&time=day',{waitUntil:'load',timeout:120000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:135000})
 console.log('Ready',Date.now()-t)
 for(const id of process.argv.length>2?process.argv.slice(2):['su','yuhu','moon','air','chang']){
  const [time,counts,data]=await page.evaluate(([id,quality])=>{
   const a=window.dev,{ex,R,frame}=a,gl=R.gl,ctx=gl.getContext()
   if(id==='air')ex.viewAir();else ex.goto(id)
   R.setQuality(quality);R.setMotion(true)
   const log=[],totals={},sample=new Uint8Array(4)
   const fence=()=>ctx.readPixels(1,1,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,sample)
   frame(0,true);fence()
   const draw=gl.render,put=gl.renderBufferDirect
   let recording=true
   gl.renderBufferDirect=function(c,s,geometry,mat,o,group){
    if(c===R.camera&&recording){
     let owner=o
     while(owner.parent&&owner.parent!==s)owner=owner.parent
     const k=owner.name||o.name
     const r=totals[k]??(totals[k]=[0,0])
     r[0]+=o.isMesh?(geometry.index?.count||geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1):0
     r[1]++
    }
    return put.call(this,c,s,geometry,mat,o,group)
   }
   gl.render=function(s,c){
    const info=gl.info.render,tri=info.triangles,calls=info.calls,n=performance.now()
    draw.call(this,s,c);fence()
    log.push([c===R.camera?'cam':c===R.mirror?'mirror':'shadow',Math.round(performance.now()-n),info.triangles-tri,info.calls-calls])
   }
   for(let i=0;i<4;i++){
    ex.yaw+=.031
    frame(.04,i===0);recording=false
   }
   a.triggerFrame=false
   gl.render=draw;gl.renderBufferDirect=put
   return [log,Object.entries(totals).sort((a,b)=>b[1][0]-a[1][0]),R.canvas.toDataURL('image/jpeg',.95).split(',')[1]]
  },[id,process.env.QUALITY||'auto'])
  fs.writeFileSync(dir+'/'+id+'.jpg',Buffer.from(data,'base64'))
  console.log(id,JSON.stringify(time),JSON.stringify(counts))
 }
}finally{await browser.close()}
