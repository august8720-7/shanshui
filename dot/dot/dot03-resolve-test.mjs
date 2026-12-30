// Compare two single-pass response kernels on the same frame, time, depth
// and illumination. Metric: absolute display-luma error vs an actual 2x
// WebGL draw integrated over each native 2x2 footprint. Never upscale a JPG.
import fs from 'node:fs'
import {strict as assert} from 'node:assert'
import {start} from '../tests/browser.mjs'
const {PLAN='gate',BASE='http://127.0.0.1:3000/',W='736',H='460',OUT='QA03/resolve'}=process.env
const {page,browser}=await start(+W,+H)
const errors=[],rows=[]
fs.mkdirSync(OUT,{recursive:true})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,380))})
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(85000)
try{
 await page.goto(BASE+'?studio=1&quality=high&clean=1&view=gate&time=afternoon&season=autumn')
 await page.waitForSelector('body[data-ready=true]')
 for(const id of PLAN.split(',')){
  const sample=await page.evaluate(async id=>{
   const {R,ex,refined}=dev
   if(id==='gate'){
    ex.goPoint(-1079.15,1872.9,'walk',.143)
    ex.third=false;ex.pitch=.385;ex.fov=74
   }else if(id==='entry'){
    ex.goPoint(-1079.15,1872.9,'walk',.143)
    ex.follow.gate();ex.setFollow(true)
   }else {
    ex.setFollow(false)
    if(!ex.goto(id))throw Error(id)
   }
   ex.updateCamera(0)
   await refined.settle()
   const {gl,optics}=R,ctx=gl.getContext(),w=innerWidth,h=innerHeight
   dev.time=13.5;dev.triggerFrame=false
   const metric=(s,width,height)=>{
    const rgb=new Uint8Array(width*height*4)
    ctx.readPixels(0,0,width,height,ctx.RGBA,ctx.UNSIGNED_BYTE,rgb)
    const mean=new Float32Array(w*h)
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
     const j=(y*width+x)*4
     mean[(y/s|0)*w+(x/s|0)]+=(rgb[j]*.245+rgb[j+1]*.65+rgb[j+2]*.105)/(s*s)
    }
    return mean
   }
   const paths={}
   function finish(strength,key,s=1){
    optics.u.resolveStrength.value=strength
    optics.quad.material=optics.grade
    gl.setRenderTarget(null)
    gl.render(optics.scene,optics.camera)
    const data=metric(s,w*s,h*s)
    paths[key]=R.canvas.toDataURL('image/png')
    return data
   }
   gl.setPixelRatio(1);gl.setSize(w,h,false)
   dev.frame(0,true)
   const prev=finish(0,'previous'),silk=finish(1,'silk')
   gl.setPixelRatio(2);gl.setSize(w,h,false)
   dev.paint(ex.mode,true)
   const ref=finish(1,'reference',2)
   const score=A=>{
    let mae=0,total=0,mse=0,edge=0,edgeError=0,edgeSq=0,g=0,gt=0,wrinkles=0
    for(let i=w+1;i<w*(h-1)-1;i++){
     if(i%w===0||i%w===w-1)continue
     const d=Math.abs(A[i]-ref[i])
     mae+=d;mse+=d*d;total++
     const grad=(F)=>Math.abs(F[i+1]-F[i-1])+Math.abs(F[i+w]-F[i-w])
     if(grad(ref)>46){
      edge++;edgeError+=d;edgeSq+=d*d;g+=grad(A);gt+=grad(ref)
      if(d>24)wrinkles++
     }
    }
    return {mae:mae/total,rms:Math.sqrt(mse/total),edge,edgeMAE:edgeError/edge,edgeRMS:Math.sqrt(edgeSq/edge),edgeResponse:g/gt,edgeErrorsOver24:wrinkles}
   }
   return {id,paths,w,h,gl:ctx.getError(),from:score(prev),silk:score(silk),matrix:[...R.camera.matrixWorld.elements],errors:refined.errors}
  },id)
  for(const [type,url] of Object.entries(sample.paths))fs.writeFileSync(OUT+'/'+id+'-'+type+'.png',Buffer.from(url.split(',')[1],'base64'))
  delete sample.paths
  rows.push(sample)
  fs.writeFileSync(OUT+'/report.json',JSON.stringify({rows,errors},null,2))
  console.log(id,sample.from,sample.silk)
  assert.equal(sample.gl,0)
  assert.equal(sample.errors.length,0)
  assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
