import {start} from './browser.mjs'
const t=Date.now(),{browser,page}=await start(1192,725)
try{
 const url=(process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&clean=1'
 await page.goto(url,{waitUntil:'load',timeout:120000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:90000})
 console.log('ready in',Date.now()-t)
 console.log(await page.evaluate(async()=>{
 const {ex,R,w,frame,groves,understory}=window.dev,gl=R.gl,ctx=gl.getContext()
 let s=R.scene
 const all=new Map()
 let summary=[]
 function cost(g){
  let tris=0,kb=0,cnt=0
  g.traverse(o=>{if(o.geometry){
   const geo=o.geometry
   tris+=(geo.index?.count||geo.attributes.position.count)/3
   cnt++
   if(!all.has(geo)){
    all.set(geo,true)
    kb+=Object.values(geo.attributes).reduce((a,b)=>a+b.array.byteLength,0)+(geo.index?.array?.byteLength||0)
   }
  }})
  return [g.name,cnt,tris.toFixed(0),(kb/1e6).toFixed(1)].join(' ')
 }
 for(const g of s.children)summary.push(cost(g))
 summary.push(['trees',w.trees.length,'houses',w.houses.length,'paths',w.paths.length].join(' '))
 summary.push('renderer '+R.soft)
 function wait(){ctx.readPixels(0,0,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,new Uint8Array(4))}
 wait()
 let actual=gl.render.bind(gl),samples=[]
 gl.render=(s,c)=>{
  const data=gl.info.render,calls=data.calls,tris=data.triangles,n=performance.now()
  actual(s,c);wait();samples.push((c===R.camera?'cam':c===R.mirror?'mirror':'shadow')+': '+(performance.now()-n).toFixed(0)+'ms '+(data.calls-calls)+' calls '+(data.triangles-tris).toFixed(0)+' tri')
 }
 for (let id of ['chang','yuhu','su','air','moon']){
  if(id==='air')ex.viewAir();else ex.goto(id)
  let n=performance.now()
  frame(0,true);frame(.04)
  summary.push([id,Math.floor(performance.now()-n),samples.join(' / ')].join(' '))
  samples=[]
 }
 return summary.join('\n')
 }))
}finally{await browser.close()}
