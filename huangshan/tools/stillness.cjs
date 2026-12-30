// Hands off the controls. Track real frames, view stability, and every
// stationary second. Screenshots are intentionally separate from timing runs.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('../../dot/node_modules/sharp')
const [tag,site='lake',seconds='600']=process.argv.slice(2)
assert(/^[\w-]+$/.test(tag)&&Number(seconds)>=60&&Number(seconds)%5===0)
assert(['mountain','lake','summit'].includes(site))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const file=n=>path.join(dir,n)
const data={site,viewport,seconds:Number(seconds),errors:[],views:[]}
const save=()=>fs.writeFileSync(file('stillness.json'),JSON.stringify(data,null,2))
const hs=site!=='lake'
async function main(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 p.on('pageerror',e=>data.errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)data.errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(-480))})
 try{
   await p.goto('http://127.0.0.1:8125/')
   await p.click(hs?'a[href="./huangshan/"]':'a[href="./westlake/"]')
   await p.waitForFunction(h=>h?document.body?.dataset.ready==='true'&&document.querySelector('#welcome')?.hidden:window.dev&&document.body.dataset.ready==='true',hs,{timeout:95000})
   if(site==='summit'){
     await p.keyboard.press('v')
     await p.waitForSelector('#vistaDock:not([hidden])')
     await p.keyboard.press('ArrowLeft')
     await p.selectOption('#sky','day')
     assert.match(await p.locator('#gallery').inputValue(),/山巅/)
     await p.waitForTimeout(1350)
   }else if(!hs){
     await p.keyboard.press('m');await p.click('#list [data-place="baybridge"]')
     await p.waitForTimeout(1700)
     await p.keyboard.press('v')
     await p.selectOption('#lake-vista select','yuhu')
     await p.waitForTimeout(1800)
   }
   await p.keyboard.press('u')
   await p.waitForTimeout(2500)
   const begin=Date.now()
   data.start=new Date(begin).toISOString()
   let first,previous,images=[]
   for(let step=0;step<=Number(seconds);step+=5){
     const wait=begin+step*1000-Date.now()
     if(wait>0)await p.waitForTimeout(wait)
     const state=await p.evaluate(h=>{
       if(h&&!document.querySelector('#vistaDock').hidden){
         const field=document.querySelector('#gallery').value
         return {hidden:document.hidden,location:field,marker:[field,document.querySelector('#sky').value]}
       }
       if(h)return {hidden:document.hidden,location:document.querySelector('#here').textContent,
         marker:[document.querySelector('#you').style.left,document.querySelector('#you').style.top]}
       const {R,ex,fleet}=dev
       return {hidden:document.hidden,location:document.querySelector('#lake-vista select').value,
         pose:[ex.p.x,ex.p.z,ex.yaw],ships:fleet.ships.filter(o=>o.root.visible).slice(0,3).map(o=>[o.root.position.x,o.root.position.z]),textures:R.gl.info.memory.textures,geometries:R.gl.info.memory.geometries}
     },hs)
     assert(!state.hidden)
     const jpeg=await p.screenshot({type:'jpeg',quality:93})
     const img=await sharp(jpeg).resize(360,202,{fit:'fill'}).greyscale().raw().toBuffer()
     const diff=other=>{
       let d=0,c=0
       for(let i=0;i<img.length;i++){const a=Math.abs(other[i]-img[i]);d+=a;if(a>8)c++}
       return {mean:+(d/img.length).toFixed(3),portion:+(c/img.length).toFixed(5)}
     }
     if(!first)first=img
     const name='watch-'+step+'.jpg'
     if(step%30===0||step<=10)fs.writeFileSync(file(name),jpeg)
     if(step%60===0)console.log(site,step,diff(first),state.location)
     let nearest=null
     for(let i=0;i<images.length-3;i++){
       const q=diff(images[i])
       if(!nearest||q.mean<nearest.mean)nearest={...q,from:i*5}
     }
     images.push(img)
     data.views.push({step,time:Date.now()-begin,...state,previous:diff(previous||first),first:diff(first),nearest})
     previous=img
     save()
   }
   data.elapsed=(Date.now()-begin)/1000
   data.completed=true
   assert(data.elapsed>=Number(seconds))
   assert(data.views.every(v=>JSON.stringify(v.pose||v.marker)===JSON.stringify(data.views[0].pose||data.views[0].marker)))
   assert.deepEqual(data.errors,[])
   assert.equal(data.views.length,Number(seconds)/5+1)
   assert(data.views.some(v=>v.first.portion>0),'画面没有测到任何变化')
   const rows=data.views.filter(v=>v.step%60===0),grid=[]
   for(const [i,v] of rows.entries()){
     const input=await sharp(file('watch-'+v.step+'.jpg')).resize(400,225).jpeg({quality:92}).toBuffer()
     grid.push({input,left:(i%4)*400,top:Math.floor(i/4)*225})
   }
   await sharp({create:{width:1600,height:Math.ceil(rows.length/4)*225,channels:3,background:'#18352d'}}).composite(grid)
     .jpeg({quality:93}).toFile(file('minutes.jpg'))
 }finally{save();await b.close()}
}
main().catch(e=>{data.errors.push(e.message);data.completed=false;save();console.error(e);process.exitCode=1})
