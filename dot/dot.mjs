// Local development preview for this handoff. No install step, no writes to the project.
// Official final builds continue to use field/cli.mjs.
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import path from 'node:path'
import {places,itineraries} from './src/places.js'
import {available,loadPart,layers} from './tools/land-store.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=p=>readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const dir='authoring/field/Park01/'
const snap=json(dir+'field.json')
const {schema,world,assets,parts}=snap
const points=new Set([...places,...Object.values(parts).map(a=>a.place).filter(Boolean)].map(a=>a.id))
const brief=()=>console.log('Park01 | '+points.size+' places | '+itineraries.length+' routes | '+Object.keys(assets).length+' model slots')
const cmd=process.argv[2]||'check'
if(['check','check-dot02','check-dot03','check-dot04','check-dot05'].includes(cmd)){
 const hashes=json(cmd==='check'?'dot/baseline.json':('dot/Dot'+cmd.slice(-2)+'.sha256.json'))
 const changed=Object.entries(hashes).filter(([f,h])=>{try{return sha(f)!==h}catch{return true}}).map(([f])=>f)
 if(changed.length){console.error(cmd==='check'?'Changed or missing since handoff:':'Changed or missing since Dot'+cmd.slice(-2)+':',changed.join('\n'));process.exit(1)}
 assert.equal(points.size,31);assert.equal(itineraries.length,7)
 for(const id of ['wuzhuang','yuhu','baybridge','lang','su','field-map','field-gate'])assert(points.has(id),id)
 assert.equal(Object.keys(assets).length,14)
 for(const [key,row] of Object.entries(assets)){
  for(const item of [row.near,row.far]){
   assert.equal(item.path,'models/'+key+'/'+item.sha256+'.glb')
   assert.equal(sha(dir+item.path),item.sha256)
  }
 }
 for(const id of ['yuhu-jihong','su-stele']){
  const name='authoring/assets/'+id+'/Stone02.blend'
  assert.equal(sha(name),snap.files[name])
 }
 brief()
 console.log('PASS SHA256',Object.keys(hashes).length,'files | 28 GLBs | 2 Blender assets')
}else if(cmd==='dev'){
 const port=Number(process.argv[3]||process.env.PORT||3000)
 const host='127.0.0.1'
 const night=process.env.VITE_XH_NIGHT!=='0'
 const client=p=>read(p).replaceAll("import.meta.env?.VITE_XH_NIGHT==='1'",String(night))
 const routes=new Map()
 let prepared
 const put=(url,fn)=>routes.set('/'+url,fn)
 const disk=(url,from=url)=>put(url,()=>readFileSync(from))
 disk('desktop/land.js')
 put('land/manifest.json',()=>{
  try{prepared=night?available():null}catch{prepared=null}
  return JSON.stringify(prepared)
 })
 for(const id of layers)put('land/'+id+'.bin',query=>loadPart(prepared,id,query.get('n')))
 const tree=(folder,prefix,ext)=>{
  for(const p of readdirSync(folder,{recursive:true})){
   if(ext.test(p))disk(prefix+p.split(path.sep).join('/'),folder+'/'+p)
  }
 }
 // Expose only public assets, selected models and client modules.
 tree('public/materials','materials/',/\.(jpg|png|webp)$/)
 tree('public/fonts','fonts/',/\.(ttf|txt)$/)
 tree('dot/vendor','vendor/',/\.js$/)
 tree('field/dot-yuhu','field/dot-yuhu/',/\.js$/)
 tree('field/dot02-yuhu','field/dot02-yuhu/',/\.js$/)
 tree('field/dot03-heritage','field/dot03-heritage/',/\.js$/)
 tree('field/dot05-buildings','field/dot05-buildings/',/\.js$/)
 tree('field/dot05-bridge','field/dot05-bridge/',/\.js$/)
 tree('src','src/',/\.(js|css)$/)
 // Keep the recovered H09W files byte-identical. Depth targets have one
 // level. Explicit level zero avoids implicit derivatives inside the AO loop.
 put('src/dot03-lens.js',()=>{
  const source=read('src/dot03-lens.js')
  const fn=/float surfaceDepth\(vec2 at\)\{[^{}]+\}/g
  assert.equal(source.match(fn)?.length,1,'Missing or ambiguous depth sampler')
  const light='texture2D(lightDepth,pos.xy)'
  assert.equal(source.split(light).length,2,'Missing or ambiguous shadow sampler')
  const base=source.replace(light,'textureLod(lightDepth,pos.xy,0.)').replace(fn,`float surfaceDepth(vec2 at){
  vec2 q=localUV(at);
  float z=textureLod(zbuf,at,0.).r;
  if(roomOn>.5&&dot(q,q)<.638)z=textureLod(roomZ,.5+.5*q,0.).r;
  return z;
 }`)
  if(!night)return base
  const old='return mix(intact,texture2D(room,.5+.5*q).rgb,fadeRoom(q));'
  assert.equal(base.split(old).length,2,'Unknown coverage material')
  return "import {screenSpace} from '../desktop/clearance.js'\n"+base
   .replace(old,'${screenSpace}')
   .replace('if(roomOn<.5)return intact;','if(roomOn<=.001)return intact;')
   .replace('a.roomOn.value=1','a.roomOn.value=R.revealWalk?R.walkOpacity:1')
   .replace('}finally{cut.w=1}','}finally{cut.w=R.revealWalk?1.25:1}')
   .replace('const radiusX=2.16*proj[0]*scale,radiusY=2.49*proj[5]*scale',
     'const radiusX=(R.revealWalk?2.94:2.16)*proj[0]*scale,radiusY=(R.revealWalk?3.36:2.49)*proj[5]*scale')
   .replace('if(roomOn>.5&&dot(q,q)<.638)z=textureLod(roomZ,.5+.5*q,0.).r;','')
 })
 disk('shared/trace.mjs','../shared/trace.mjs')
 disk('shared/vista-controls.mjs','../shared/vista-controls.mjs')
 disk('shared/vista-controls.css','../shared/vista-controls.css')
 disk('shared/lake.webp','../shared/lake.webp')
 for(const f of ['lake.bin','mark.svg','NOTICE.txt'])disk(f,'public/'+f)
 for(const [key,row] of Object.entries(assets)){
  assert(/^[\w-]+$/.test(key))
  for(const item of [row.near,row.far].filter(Boolean)){
   assert(/^[a-f0-9]{64}$/.test(item.sha256))
   assert.equal(item.path,'models/'+key+'/'+item.sha256+'.glb')
   disk(item.path,dir+item.path)
  }
 }
 put('models/active.json',()=>JSON.stringify({schema,world,assets}))
 // Mirror the adapters used in field/cli.mjs without modifying any files.
 for(const k of ['places','slots','gardens','ui']){
  disk('src/'+k+'-r2.js','src/'+k+'.js')
  disk('src/'+k+'.js','field/'+k+'.js')
 }
 disk('src/reader.js','field/reader.js')
 put('src/style.css',()=>read('src/style.css')+'\n'+read('field/reader.css'))
 for(const name of ['arrival','passage','branches','banks','vista','crossing','wake','frame','piers','stroll','journal','traffic','outings'])disk('desktop/'+name+'.js')
 disk('desktop/passage.css')
 disk('desktop/sight.js')
 disk('desktop/clearance.js')
 disk('desktop/contacts.js')
 disk('desktop/courses.js')
 disk('desktop/islets.js')
 disk('desktop/return.js')
 disk('desktop/boarding.js')
 disk('desktop/jihong.webp')
 // Centralise the few changes that must run inside the recovered modules.
 function adapt(file,changes,original=file,base='src/'){
   if(!night)return
   put(base+file,()=>{
     let source=read(base+original).replaceAll('\r\n','\n')
     for(const [before,after] of changes){
       assert.equal(source.split(before).length,2,'Unexpected desktop adapter target: '+file)
       source=source.replace(before,()=>after)
     }
     return source
   })
 }
 adapt('works.js',[
   ['function courses(w,m){',"import {stoneCourses} from '../../desktop/courses.js'\nfunction courses(w,m){"],
   ['conform(w,batch,[a,b,q,u],[s,ty,s,v,tx,v,tx,ty],c,.06+h)',
    `if(batch===stone&&(h===.0066||h===.011))stoneCourses(w,batch,point,conform,x0,x1,d0,d1,h,c,s,ty)
    else conform(w,batch,[a,b,q,u],[s,ty,s,v,tx,v,tx,ty],c,.06+h)`]
 ],'works.js','field/dot02-yuhu/')
 adapt('cedar.js',[
   ['const {width,height,data}=cedar()','const {width,height,data}=options.restore?.grain??cedar()']
 ],'cedar.js','field/dot03-heritage/')
 adapt('stone.js',[
   ['const {kiln,relief}=plates(),samples=','const {kiln,relief}=options.restore?.plates??plates(),samples=']
 ],'stone.js','field/dot03-heritage/')
 adapt('stripe.js',[
   ['paintedStripe(w,mats,point,enabled=true)','paintedStripe(w,mats,point,enabled=true,ready=null)'],
   ['if(!marks.ind.length)return null','if(!ready&&!marks.ind.length)return null'],
   ['const g=marks.geometry()','const g=ready||marks.geometry()'],
   ['compact(g)','if(!ready)compact(g)']
 ],'stripe.js','field/dot03-heritage/')
 adapt('index.js',[
   ['remove=insertProxies(w,root.userData.heritageProxies)',`const attach=()=>{if(!remove&&!dropped)remove=insertProxies(w,root.userData.heritageProxies)}
  if(options.afterBuildings)options.afterBuildings(attach)
  else attach()`],
   ['for(const [id,label,range,draw] of layers){',`if(options.restore&&patina)palette.plain=patina
 const saved=options.restore?.(palette,options.refined)
 if(options.restore&&!saved)delete palette.plain
 if(saved){
    proxies.push(...saved.userData.heritageProxies)
    saved.traverse(o=>{if(o.isMesh)objects.push(o)})
    root.add(...saved.children.slice())
 }else for(const [id,label,range,draw] of layers){`]
 ],'index.js','field/dot03-heritage/')
 adapt('refined.js',[
   ['this.lighting??=new AssetLighting(R)','this.lighting??=R.desktopLights??new AssetLighting(R)']
 ])
 // Same clearing circles and strict distance test. Reuse the original map
 // index to skip the millions of distant tree / courtyard comparisons.
 adapt('focus.js',[
   ["import {TAU,PI", "import {Index,TAU,PI"],
   ['w.trees=w.trees.filter(t=>{', 'const nearbyCuts=new Index(24)\n for(const cut of cuts)nearbyCuts.put(cut,cut[0],cut[1],cut[0],cut[1],cut[2])\n w.trees=w.trees.filter(t=>{'],
   ['const remove=cuts.some(', 'const remove=nearbyCuts.at(t.x,t.z).some(']
 ])
 adapt('renderer.js',[
   ['if(this.classicFrame){','if(this.classicFrame||this.revealWalk){'],
   ['subject.y,subject.z,1)','subject.y,subject.z,this.revealWalk?1.25:1)'],
   ['mirror.copy(c)',`mirror.copy(c)
    if(c.projectionMatrix.elements[9]){
     mirror.projectionMatrix.elements[9]*=-1
     mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    }`],
   ['this.nightLamps.update(this,eye,time,high,full)','this.nightLamps.update(this,eye,time,high,full)\n  this.preparePasses?.()']
 ])
 adapt('dot02-window.js',[
   [' if(xhCut.w<.5||world.y<xhCut.y+.87)return;',` if(xhCut.w<.5||abs(xhCut.w-1.25)<.01)return;
 if(xhCut.w>1.5){
   vec3 v=mat3(viewMatrix)*(world-xhCut.xyz);
   // Keep the lower rail and the path edge between the walker and the water.
   if(v.z>.43&&world.y>xhCut.y+.39)discard;
   return;
 }
 if(world.y<xhCut.y+.87)return;`]
 ])
 // Preserve the existing gable plane. Use the plaster surface with
 // the same metre UV scale as the wall below, plus real ridge trim.
 adapt('city.js',[
    ['s.tri(q,r,b,infill??(temple?0x4e5357:0xddd2b8))',`if(!temple&&!rich&&infill===null){
   const stucco=m.mat('wall')
   stucco.tri(q,r,b,0xb9b198,[d*.14,h*.34,d*.28,0,0,0])
   for(const edge of [b,r])s.tube(q,edge,.091,.109,0x474b48,5)
   s.tube(b,r,.102,.102,0x514c43,5)
  }else s.tri(q,r,b,infill??(temple?0x4e5357:0xddd2b8))`]
 ])
 adapt('boats.js',[
   ['\n }\n update(camera,t,ride=null){','\n  R.placeBoats?.(this.ships)\n }\n update(camera,t,ride=null){'],
   ['const q=p.omega*t+p.phase,dist=sin(q)*p.ampl',`if(hypot(camera.x-p.x,camera.z-p.z)>p.ampl+(p.big?956:266)){p.root.visible=false;continue}
   const motion=this.renderer.rowBoat?.(p,t,ride)
   if(p.course?.active===false){p.root.visible=false;continue}
   const q=p.omega*t+p.phase,dist=sin(q)*p.ampl`],
   ['const x=p.x+p.dx*dist,z=p.z+p.dz*dist','const x=motion?.x??p.x+p.dx*dist,z=motion?.z??p.z+p.dz*dist'],
   ['const a=p.dir+PI*','const a=motion?.heading??p.dir+PI*'],
   ['if(p.rig)p.rig.animate(1.67*t+p.phase,.738+.248*Math.abs(cos(q)))',
    'if(p.rig)p.rig.animate(motion?.stroke??1.67*t+p.phase,motion?.pull??.738+.248*Math.abs(cos(q)))']
 ])
 adapt('dot03-current.js',[
   ['const put=(root,big,v,phase)=>{','const put=(root,big,v,phase,paddle)=>{\n   R.placeOar?.(n,paddle,time)'],
   ['put(fleet.user.root,false,ride.speed,0)','put(fleet.user.root,false,ride.speed,0,fleet.user.paddle)'],
   ['p.ampl*p.omega*Math.cos(p.omega*time+p.phase),p.phase)','p.motion?.speed??p.ampl*p.omega*Math.cos(p.omega*time+p.phase),p.phase,p.paddle)']
 ])
 adapt('dot03-scull.js',[
   ['root.userData.hands=hands','root.userData.hands=hands;root.userData.axis=[A,B]']
 ])
 adapt('dot03-nursery.js',[
   ['import {willowCurtain}',"import {silk} from '../desktop/branches.js'\nimport {willowCurtain}"],
   ['if(j%2===0)tassel(close,hook,end,a1,packet,detail)',`if(j%2===0)tassel(close,hook,end,a1,packet,detail)
     if(art05)silk(close.mat('leaves'),hook,end,a1,packet)`]
 ])
 adapt('dot03-canopy.js',[
   ['export function mediumTree(kind,variant=0,art05=false){',`import {cedar} from '../desktop/branches.js'
export function mediumTree(kind,variant=0,art05=false){
 if(kind===2&&art05)return cedar(variant)`],
   ['j<(k<2?2:1)','j<(k===2&&this.art05?3:k<2?2:1)']
 ])
 adapt('gardens-r2.js',[
   ["function willowBranch(", "import {fineWillow as lakeWillow} from '../desktop/branches.js'\nfunction willowBranch("],
   ['willowCurtain(spray,root,q,v,a1,','lakeWillow(willowCurtain,spray,root,q,v,a1,'],
   ['const root=add(u,delta),w=r(.34,.78)','const root=add(u,delta),w=r(.26,.55)']
 ],'gardens.js')
 adapt('wl-night/shore.js',[
   [`import {berths} from './berths.js'`,`import {berths} from './berths.js'
import {boardingLeg} from '../../desktop/boarding.js'`],
   [`const pseudo=(w,d,m)=>{
 const q=along(d,m),shore=`,`const pseudo=(w,d,m,q=along(d,m))=>{
 const shore=`],
   [`  phase={kind:'step',d,t,goingAboard,from:goingAboard?Math.max(.40,Math.min(land,(ex.p.x-d.x)*d.nx+(ex.p.z-d.z)*d.nz)):bow,`,`  const approach=goingAboard?boardingLeg(d,ex.p):null
  phase={kind:'step',d,t,goingAboard,approach,from:approach?.from??bow,`],
   [`  const j=along(d,phase.from)
  if(goingAboard){
   phase.start={...ex.p}
   phase.alignLateral=(phase.start.x-j.x)*d.nz-(phase.start.z-j.z)*d.nx
  }
  if(!goingAboard){ex.p.x=j.x;ex.p.z=j.z}
  phase.floor=pseudo(w,d,phase.from);ex.height=phase.floor`,`  if(goingAboard)phase.start={...ex.p}
  else {ex.p.x=d.bow.x;ex.p.z=d.bow.z}
  phase.floor=goingAboard?w.floor(ex.p.x,ex.p.z):pseudo(w,d,bow)
  ex.height=phase.floor`],
   [`m=mix(p.from,p.to,a),q=along(d,m)
  if(p.alignLateral){
   const n=along(d,m,p.alignLateral*(1-smooth(a*3.0)))
   q.x=n.x;q.z=n.z
  }`,`axis=mix(p.from,p.to,a),q=along(d,axis)
  const m=p.approach?p.approach.project(axis,q):axis`],
   ['ex.bodyDir+=turn(ex.bodyDir,p.goingAboard?d.angle+pi:d.angle)',`const heading=p.approach&&axis>p.approach.join?p.approach.yaw:p.goingAboard?d.angle+pi:d.angle
  ex.bodyDir+=turn(ex.bodyDir,heading)`],
   ['const nextFloor=pseudo(w,d,m),maxClimb=','const nextFloor=pseudo(w,d,m,q),maxClimb='],
   ["get state(){return phase?.kind??'idle'},",`get state(){return phase?.kind??'idle'},
  get transfer(){
    if(phase?.kind!=='step')return null
    return {d:phase.d,goingAboard:phase.goingAboard,fraction:phase.progress/Math.abs(phase.to-phase.from)}
  },`],
   ["say(goingAboard?'正在登船'", "ui().updateStatic?.()\n  say(goingAboard?'正在登船'"],
   ["ex.follow.mode='free';ex.follow.userOrbit=true",`ex.follow.mode='free';ex.follow.userOrbit=true
  // A side-on look keeps the shore, crossing and bow on screen together.
  if(d.id==='chang-n'&&goingAboard)phase.framing={
    yaw:ex.follow.orbitYaw,pitch:ex.follow.pitch,span:ex.follow.liveSpan,
    last:ex.follow.orbitGoal
  }`],
   ['const p=phase,d=p.d,len=Math.abs(p.to-p.from),was=p.progress',`const p=phase,d=p.d,len=Math.abs(p.to-p.from),was=p.progress
  const f=p.framing
  if(f){
    const view=ex.follow
    if(Math.abs(view.orbitGoal-f.last)>.0001||f.lastSpan!==undefined&&Math.abs(view.span-f.lastSpan)>.0001)p.framing=null
    else{
      const t=smooth(Math.min(1,p.progress/(shoreLimits.stepSpeed*1.17)))
      view.orbitGoal=f.last=f.yaw+turn(f.yaw,-2.98)*t
      view.pitchGoal=mix(f.pitch,-.76,t)
      view.span=f.lastSpan=mix(f.span,18.8,t)
    }
  }`]
 ])
 adapt('dot03-scrub.js',[
   ["if(!s.matches(':active')&&!r.dragging)s.value=(r.d*1000/r.model.length).toFixed(2)",`if(!r.dragging&&!s.matches(':active')){
    const value=(r.d*1000/r.model.length).toFixed(2)
    const delta=Math.abs(+s.value-value)
    if(delta&&(!r.playing||document.activeElement===s||+value>=999.99||+value<=.01||delta>=.4))s.value=value
  }`]
 ])
 adapt('dot03-clock.js',[
   ['eta.textContent=left','if(eta.firstChild?.nodeType===3)eta.firstChild.data=left;else eta.textContent=left']
 ])
 adapt('dot04-atlas.js',[
   ['const set=(el,t)=>{if(el.textContent!==t)el.textContent=t}',"import {readout as set} from '../desktop/frame.js'"],
   ['function refresh(force=false){',`let extent=null
 if(typeof ResizeObserver==='function')new ResizeObserver(([entry])=>{
   extent=entry.contentRect;dirty=true
 }).observe(canvas)
 function refresh(force=false){`],
   ['const {clientWidth:w,clientHeight:h}=canvas',
    'const w=extent&&!force?Math.round(extent.width):canvas.clientWidth,h=extent&&!force?Math.round(extent.height):canvas.clientHeight']
 ])
 adapt('input.js',[
   ['if(movement.has(k)){',`if(movement.has(k)){
   // Only a fresh press can take over after a modal or aerial view.
   if(e.repeat&&!ex.keys.has(k)){e.preventDefault();return}`]
 ])
 adapt('wl-night/public.js',[
   ["+key('滚轮','缩放'):basic",`+key('滚轮','缩放'):
    ex.night?.shore?.isStepping()?(ex.night.shore.transfer.goingAboard?'正在登船 · 登船后按 S 离岸':'正在上岸 · 按住 W 继续前行'):
    ex.mode==='boat'?key('W','前进')+dots+key('S','倒船')+dots+key('A / D','转向')+dots+key('按住 W','靠岸'):basic`]
 ])
 adapt('wl-night/overview.js',[
   ['saved=preserveTour(ex);focusBefore=document.activeElement',`saved=preserveTour(ex);focusBefore=document.activeElement
  game.cancelInputs?.()`],
   ['const s=saved; saved=null',`const s=saved; saved=null
  game.cancelInputs?.()`]
 ])
 adapt('wl-night/story.js',[
   ["export function mountStory(game){","import {paintFold,joinEntries} from '../../desktop/journal.js'\nexport function mountStory(game){"],
   ['function visibleButton(){',`const remember=joinEntries(seen,readSeen,key,()=>{
    visibleButton()
    if(state==='archive')journal()
  })
  function visibleButton(){`],
   ["saveCard(seen);take.textContent='已保存一张湖笺';return","paintFold(seen,take);return"],
   ["try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}","const saved=remember()"],
   ["take.textContent='看湖笺';take.dataset.intent='open'","if(!saved){action.hidden=false;action.textContent='这次进度只在当前页面，刷新或关闭后可能丢失。'}\n  take.textContent='看湖笺';take.dataset.intent='open'"]
 ])
 // Keep controls responsive to clicks/drag, while the slow-changing
 // non-interactive clock and range track follow at pixel granularity.
 adapt('ui-r2.js',[
   ["ex.nearGate?'走到霁虹桥':{su:","ex.nearGate?'走到霁虹桥':this.tourLabel?.(local,{su:"],
   ["bridges:'船看六桥'}[local])","bridges:'船看六桥'}[local])??'自动游览')"],
   ['function set(el,v){if(el.textContent!==v)el.textContent=v}',"import {readout as set} from '../desktop/frame.js'"],
   ['if(!this.homeNorth.hidden)this.arrowNorth.style.transform=',"if(!this.homeNorth.hidden&&!document.documentElement.hasAttribute('data-xh-single25d'))this.arrowNorth.style.transform="],
   ['set(this.clockLabel,describeScrub(this,r))',`const clock=performance.now()
   if(this.lastTrip!==r||force||r.dragging||!r.playing||clock-(this.scrubTime||0)>=125){
     this.lastTrip=r;this.scrubTime=clock
     set(this.clockLabel,describeScrub(this,r))
   }`]
 ],'ui.js')
 adapt('dot03-arrivals.js',[
   ['export const portraits=',"import {shapeArrivals,composeStop} from '../desktop/sight.js'\nexport const portraits=shapeArrivals("],
   ['}\n\n// On the three hillside portraits','})\n\n// On the three hillside portraits'],
   ['f.span=span;f.lead=lead','f.span=span;f.lead=lead;composeStop(f,p,span,tilt,offset)']
 ])
 adapt('follow25.js',[
   ["import {fitSilhouette}", "import {focusStop} from '../desktop/sight.js'\nimport {fitSilhouette}"],
   ['const damping=snap?1:1-Math.exp(-dt*(following?10.8:16.5))',
    'const lens=focusStop(this,dt,snap)\n  const damping=snap?1:1-Math.exp(-dt*(following?10.8:16.5))'],
   ['Math.tan(baseFov*rad*.5)','Math.tan((lens?.field??baseFov)*rad*.5)'],
   ['if(this.shift){','if(this.shift||lens){\n   camera.projectionMatrix.elements[9]+=lens?.shift||0'],
   ['-75*rad,-32.5*rad','-75*rad,(this.visit?.lens&&!this.visit.closing?-3.2:this.visit?.id==="lang"?-14:-32.5)*rad'],
   ['if(!this.userOrbit)this.pitchGoal=-48*rad','if(!this.userOrbit)this.pitchGoal=-48*rad;else if(v.lens)this.pitchGoal=Math.min(this.pitchGoal,-32.5*rad)']
 ])
 adapt('dot03-people.js',[
   ['export function gathering(', "import {localRoutes} from '../desktop/stroll.js'\nconst crowdRadius=83\nexport function gathering("],
   ['for(const r of routes){','for(const r of localRoutes(routes,position,crowdRadius)){'],
   ['if(distance>83**2)','if(distance>crowdRadius**2)'],
   ['h.pose(step,walk,0,grade)','h.pose(step,walk,0,grade,h.outing?.(entry,w,t))'],
   ['for(const {upper,forearm,side} of h.arms){','if(!h.outing)for(const {upper,forearm,side} of h.arms){']
 ])
 adapt('visitors.js',[
   ['const h=visitor(mats,i%7,','const h=w.outings?.(mats,motion,traveller,i)??visitor(mats,i%7,']
 ])
 adapt('dot03-person.js',[
   ['export function traveller(mats,solver){','export function traveller(mats,solver,outfit){'],
   ["const g=garment(id,'summer',side)","const g=outfit?outfit(id,side):garment(id,'summer',side)"],
   ['if(cloth)g.userData.outfit=','if(cloth&&!outfit)g.userData.outfit='],
   ['mats.traveller||mats.plain','outfit?mats.plain:mats.traveller||mats.plain'],
   ['const x=p.x+ca*cross+sa*along,z=p.z+sa*cross-ca*along',
    'const k=ground.scale??1,x=p.x+k*(ca*cross+sa*along),z=p.z+k*(sa*cross-ca*along)'],
   ['const d=shoeLevel(w,x,z,w.floor(x,z))-floor','const d=(shoeLevel(w,x,z,w.floor(x,z))-floor)/k']
 ])
 adapt('dot03-figures.js',[
   ['point(slot.torso,.87,0)','point(slot.torso,slot.outing?-.025:.87,0)'],
   ['point(slot.torso,1.612,-.024)','point(slot.torso,slot.outing?.717:1.612,-.024)']
 ])
 adapt('wl-night/neighbors.js',[
   ["import {districts} from './cast.js'",`import {districts} from './cast.js'
import {byId} from '../places.js'
import {gardenParties} from '../../desktop/sight.js'`],
   ['for(const zone of districts){','for(const zone of gardenParties(w,districts,byId)){'],
   ['export function mountNeighbors(game,api){',`import {footShade,bearingPose} from '../../desktop/contacts.js'
export function mountNeighbors(game,api){`],
   ['const shadow=new oldShadow.constructor(oldShadow.geometry,oldShadow.material,people.pool.length)',`const shadow=footShade(people.pool.length)`],
   ['api.updateWalker(h,e,w,t,shadow,i,api.groundSlope,api.strideLength)',`api.updateWalker(h,e,w,t,shadow,i*3,api.groundSlope,api.strideLength)
   shadow.grounding(i,h,e,w)
   bearingPose(h,e,t)`],
   ['shadow.count=data.length;people.occupied=data',`shadow.count=data.length*3;people.occupied=data`],
   ['export function stepNeighborhood(', "import {linger,passLane} from '../../desktop/stroll.js'\nexport function stepNeighborhood("],
   ['const active=nearest.slice(0,R.mobile?11:15)',`const active=nearest.slice(0,R.mobile?11:15)
  if(R.vista)person={x:position.x,z:position.z}`],
   ['if(!safe(w,a.q,doors)||person&&square(a.q,person)<.58**2',`if(!safe(w,a.q,doors)||R.vista&&person&&square(a.q,person)<2.38**2`],
   ['const reset=mix(n.o,n.home,3.3,h)','const reset=passLane(a,person,onLine(n.p.segments,n.s,n.o+1),h)'],
   ['if(!sweep(w,a.q,q,doors,false)||!fits(q,others,person))continue',`const away=person&&square(a.q,person)<.72**2&&square(q,person)>square(a.q,person)
  if(!sweep(w,a.q,q,doors,false)||!fits(q,others,away?null:person))continue`],
   ['if(data.length>=limit)break','if(data.length>=limit)break\n   if(R.vista&&square(old.q,position)<2.38**2)continue'],
   ["if(a.kind==='walk')advanceWalker(a,w,occupied,person,h,doors)",
    "if(a.kind==='walk'){if(!linger(a,person,t,h,occupied))advanceWalker(a,w,occupied,person,h,doors)}"]
 ])
 if(night)put('src/dot05-silhouette.js',()=>{
   const src=read('src/dot05-silhouette.js')
   const marker='export function splitWillow05('
   assert.equal(src.split(marker).length,2,'Willow adapter changed')
   return "import {fineWillow} from '../desktop/branches.js'\n"+src.replace(marker,'function originalWillow(')
     +"\nexport function splitWillow05(...args){return (args[8]<=2?originalWillow:fineWillow)(...args)}"
 })
 put('src/main.js',()=>{
  const source=client('src/main.js').replaceAll('\r\n','\n').replaceAll('import.meta.env.VITE_XH_HD','false').replaceAll('import.meta.env.DEV','true')
  if(!night)return source
  const init='const R=new Renderer(canvas,tex,gl)',start='frame(0,true)\n if(studio)'
  const ready="document.body.dataset.ready='true'"
  const update='fleet.update(subject,time,ex.ride)'
  const lens='const time=game.time,c=R.camera',paint='R.render(time,mode,full,ex.displayCamera)',tick='ex.tick(dt/slices,game.time)'
  const grove="await progress(82,'游船入湖')",bridge="await progress(56,'搭建亭台与楼阁')"
  const canopy='R.scene.add(garden,forest(w,R.mats),groves.root,understory.root)'
  for(const marker of [init,start,ready,update,lens,paint,tick,grove,bridge,canopy,'R.index()'])assert.equal(source.split(marker).length,2,'West Lake startup changed')
  return "import {desktop} from '../desktop/arrival.js'\nimport {prepareLand} from '../desktop/land.js'\n"+source
   .replace('async function init(){','async function init(){\n const arranged=prepareLand(params)')
   .replace('const ground=terrain(w,R.mats)',`const packed=await arranged
 let registerCraft
 const early=packed?heritage(w,R.mats,{refined:()=>R.refined,restore:packed.craft,afterBuildings:attach=>registerCraft=attach}):null
 const ground=packed?.terrain(R.mats)??terrain(w,R.mats)`)
   .replace('const bridges=paths(w,R.mats,true)','const bridges=packed?.roads(R.mats)??paths(w,R.mats,true)')
   .replace("if(params.get('heritage')!=='0')leafFloors.push(heritage(w,R.mats,{refined:()=>R.refined}))",
     "if(early){registerCraft();leafFloors.push(early)}else if(params.get('heritage')!=='0')leafFloors.push(heritage(w,R.mats,{refined:()=>R.refined}))")
   .replace('const bridgeFinish=params.get(', 'const bridgeFinish=earlyBridge||(params.get(')
   .replace('?bridgeFinish05(bridges,{w,heritage:bridgeDetails}):null','?bridgeFinish05(bridges,{w,heritage:bridgeDetails}):null)')
   .replace(init,init+"\n const local=studio?null:desktop(R,w,params)")
   .replace(bridge,`const earlyBridge=early?bridgeFinish05(bridges,{w,heritage:early}):null
 local?.warm?.layers(bridges,early||ground)
 `+bridge)
   .replace(grove,"local?.warm?.layers(foreground,historic,weather.petals||garden)\n "+grove)
   .replace(canopy,"const horizonForest=packed?.forest(R.mats)??forest(w,R.mats)\n R.scene.add(garden,horizonForest,groves.root,understory.root)")
   .replace('R.index()', "R.index()\n R.registerSurvey?.(ground,bridges,foreground,historic,blocks,horizonForest)")
   .replace(update,update+'\n  local?.update(game,subject)')
   .replace(lens,'const time=game.time,vista=local?.vista.camera,c=vista||R.camera\n  if(local?.vista.refresh())full=true')
   .replace(paint,'R.render(time,mode,full,vista||ex.displayCamera)')
   .replace(tick,'if(!local?.vista.active)'+tick)
   .replace(start,"if(local?.warm){await progress(96,'正在准备湖面光影');await local.warm.finish()}\n "+start)
   .replace(ready,ready+"\n local?.ready(game)")
 })
 put('src/explore.js',()=>{
   const src=client('src/explore.js')
   if(!night)return src
   const at="const a=typeof id==='string'?byId[id]:id"
   assert.equal(src.split(at).length,2,'West Lake map link changed')
   const bank="'请朝低岸踏步靠停，不要从桥下或栏杆侧上岸。'"
   assert.equal(src.split(bank).length,2,'West Lake boat notice changed')
   return "import {landing} from '../desktop/sight.js'\nimport {boatNotice} from '../desktop/return.js'\n"+src.replace(bank,"boatNotice(this,dx,dz)").replace(at,
     "const original=typeof id==='string'?byId[id]:id\n  const a=original&&!new URLSearchParams(location.search).has('studio')?landing(this.w,original):original")
 })
 put('local-version.json',()=>JSON.stringify({project:'westlake',version:night?'H09W':'Dot05'}))
 put('desktop-version.txt',()=>night?'westlake-L5-desktop':'private')
 put('assets/slots.json',()=>{
  const catalog=json('assets/slots.json')
  for(const [id,q] of Object.entries(parts)){
   const {anchor,label,radius,place}=q
   catalog.slots[id]={additive:true,layer:'field',anchor,label,radius,parts:['Field · '+id],place}
  }
  return JSON.stringify(catalog)
 })
 const imports={three:'/vendor/three.js',earcut:'/vendor/earcut.js',fflate:'/vendor/fflate.js',lucide:'/vendor/lucide.js',
  'three/addons/utils/BufferGeometryUtils.js':'/vendor/geometry.js','three/addons/loaders/GLTFLoader.js':'/vendor/gltf.js'}
 const html=()=>read('index.html').replace('</head>','<script>window.__wetlandPilot=!new URLSearchParams(location.search).has("studio")</script><script type="importmap">'+JSON.stringify({imports})+'</script></head>')
 // Keep the standalone HUD unchanged. The collection button only appears on the suite route.
 const page=()=>night?html().replace('</head>',`<link rel="stylesheet" href="/desktop/passage.css">
 <link rel="stylesheet" href="/shared/vista-controls.css">
 <script type="module">import {prepareLand} from '/desktop/land.js'
 window.localLand=prepareLand(new URLSearchParams(location.search))</script></head>`):html()
 // Discover the real cover and title at the same time as the stylesheet.
 // The first status line is still visible immediately, with no timer.
 const arrival=night?`<link rel="preload" href="/fonts/brush.ttf" as="font" type="font/ttf" crossorigin>
 <link rel="preload" href="/shared/lake.webp" as="image" fetchpriority="high">`:''
 const suite=()=>page().replace('<title>',arrival+'<title>')
   .replace('<main id="app">','<main id="app" class="suite">')
   .replace('</body>',`<a href="http://127.0.0.1:8125/" id="suite-return">‹ 山水之间</a></body>`)
 put('index.html',page);put('',page)
 const mime={'.css':'text/css','.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.txt':'text/plain'}
 createServer((req,res)=>{
  const url=req.url.split('?')[0],get=routes.get(url)
  if(!get||!['HEAD','GET'].includes(req.method)){res.writeHead(404);res.end();return}
  try{
   const block=url.startsWith('/land/')&&url.endsWith('.bin')
   const home=url==='/'||url==='/index.html'
   const query=block||home?new URLSearchParams(req.url.split('?')[1]):null
   if(block&&(!prepared||query.get('k')!==prepared.key)){
    res.writeHead(204,{'Cache-Control':'no-store'});res.end();return
   }
   const data=home&&query.get('suite')==='1'?suite():block?get(query):get()
   if(data===null){res.writeHead(204,{'Cache-Control':'no-store'});res.end();return}
   const type=url==='/'?'text/html':mime[path.extname(url)]||'application/octet-stream'
   const probe=url==='/local-version.json'||url==='/desktop-version.txt'
   const etag='"'+createHash('sha256').update(data).digest('hex')+'"'
   const headers={'Cache-Control':probe?'no-store':'private, no-cache',ETag:etag}
   if(block){
    // This URL includes the exact version of every source dependency.
    // Ordinary scripts and the manifest always revalidate.
    headers['Content-Encoding']='gzip'
    headers['Cache-Control']='private, max-age=86400, immutable'
   }
   if(!probe&&req.headers['if-none-match']===etag){
    res.writeHead(304,headers);res.end();return
   }
   res.writeHead(200,{...headers,'Content-Type':type.startsWith('text/')?type+'; charset=utf-8':type,'Content-Length':Buffer.byteLength(data)})
   res.end(req.method==='HEAD'?undefined:data)
  }catch(error){console.error(error);res.writeHead(500);res.end()}
 }).listen(port,host,()=>{
  brief()
  console.log((night?'H09W':'Dot05')+' http://127.0.0.1:'+port+'/?view=wuzhuang&time=afternoon&camera=25d')
 })
}else{console.error('node dot.mjs check | node dot.mjs check-dot02 | node dot.mjs check-dot03 | node dot.mjs check-dot04 | node dot.mjs check-dot05 | node dot.mjs dev [port]');process.exitCode=1}
