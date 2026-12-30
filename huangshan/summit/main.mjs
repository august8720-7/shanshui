import {T,vec,materialSet} from './craft.mjs'
import {network,geo,toGeo,clamp} from './routes.mjs'
import {sampler} from './relief.mjs'
import {paperLens} from './flat.mjs'
import {plinths} from './plinths.mjs'
import {junctions} from './landings.mjs'
import {staticSurface} from '../source/h-collision-index.mjs'
import {surveySection} from './sections.mjs'
import {bookmarks} from './bookmark.mjs'
import {journey} from './journey.mjs'
import {terrain} from '../v15/site/terrain.js'
import {terrainWindow} from '../v15/site/terrain-window.js'
import {nearLight} from '../v15/site/near-light.js'
import {rimeStudy} from '../v15/site/rime.js'
import {models} from '../v15/site/models.js'
import {places,edges} from '../v15/site/data.js'
import {hikers} from './travellers.mjs'
import {trailWorks} from './trail.mjs'
import {controls as interfaceUI} from './controls.mjs'
import {lodges} from './stations.mjs'
import {transport} from './transport.mjs'
import {verge} from './verge.mjs'
import {rockFinish,crags} from './geology.mjs'
import {shimen,creekMargin,creekReserves} from './stream.mjs'
import {sightlines,orbitGuard} from './sight.mjs'
import {lens} from './camera.mjs'
import {needles} from './pines.mjs'
import {foliage} from './botany.mjs'
import {aerialLines} from '../source/h-weather.mjs'
import {atmosphere} from './mist.mjs'
import {horizon} from './horizon.mjs'
import {canopy} from './canopy.mjs'
import {mountains} from './summits.mjs'
import {proximity} from './proximity.mjs'
import {roadMargin} from './court-roofs.mjs'
import {forecourt} from './architecture.mjs'

const by=id=>document.getElementById(id)
function progress(n,s){
 by('ready').value=n
 by('loading').textContent=s
}
function failure(e){
 console.error(e)
 by('welcome').hidden=false
 by('welcome').classList.remove('out')
 by('again').hidden=false;by('again').onclick=()=>location.reload()
 progress(.03,'暂时未能加载山景，请重试或使用支持 WebGL 2 的浏览器。')
}
async function flat(canvas,automatic){
 document.body.classList.add('paper-only')
 const response=await fetch('./terrain-grid.bin')
 if(!response.ok)throw Error('Missing terrain')
 const height=sampler(new Float32Array(await response.arrayBuffer()))
 const graph=network(height)
 Object.assign(graph,proximity(graph))
 const trip=journey(graph),view=paperLens(canvas,trip)
 const memory=bookmarks(trip,view)
 const ui=interfaceUI(trip,null,view,memory)
 memory.connect(ui);view.choose=ui.inspect
 canvas.setAttribute('aria-label','黄山平面游览，滚轮缩放，拖动查看，按 M 打开全山图')
 let prev=performance.now()
 const tick=now=>{
   const dt=clamp((now-prev)/1000,0,.066);prev=now
   if(!document.hidden){
     trip.advance(dt,...ui.movement());view.frame(now)
     ui.frame(now,trip.position().heading);memory.frame(now)
   }
   requestAnimationFrame(tick)
 }
 tick(performance.now())
 if(automatic)ui.toast('当前浏览器无法显示三维，已切换平面游览。')
 by('welcome').hidden=true
 document.body.dataset.ready='true'
}
async function main(){
 const cfg=new URLSearchParams(location.search)
 const marks=[]
 const mark=name=>marks.push([name,+performance.now().toFixed(2)])
 mark('module')
 const canvas=by('mountain'),scene=new T.Scene()
 if(location.pathname.endsWith('/trip.html')||location.pathname.endsWith('/trip')||cfg.has('flat'))return flat(canvas,false)
 const attrs={antialias:true,powerPreference:'high-performance',alpha:false}
 const context=canvas.getContext('webgl2',attrs)
 if(!context)return flat(canvas,true)
 const renderer=new T.WebGLRenderer({canvas,context,...attrs})
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failure(Error('lost drawing surface'))})
 const camera=new T.PerspectiveCamera(35,1,.13,38500)
 const target=vec(),controls={target,getDistance:()=>Math.max(target.x>8331&&target.z< -540?58:0,camera.position.distanceTo(target))}
 renderer.setSize(innerWidth,innerHeight,false)
 const frame=()=>new Promise(r=>requestAnimationFrame(r))
 mark('context')
 progress(.08,'铺开山谷与林海')
 const land=await terrain({T,scene,geo,onProgress:n=>progress(.08+.022*n,'铺开山谷与林海')})
 mark('terrain')
 const height=land.height
 land.clouds.visible=false
 progress(.51,'连接步道、索道和交通站')
 await frame()
 const graph=network(height),trip=journey(graph)
 Object.assign(graph,proximity(graph))
 mark('network')
 const reserve=[...creekReserves,[8289,-615,122],[8373,-608,95],[8274,-334,42]]
 for(const q of graph.docks)if(!q.high&&q.edge.mode==='bus'){
   const [x,z]=q.at(11.2,6.26)
   reserve.push([x,z,19.86])
 }
 const lanes=graph.opened.filter(e=>!e.id.startsWith('t')||e.mode!=='trail').map(e=>({points:e.pts.map(p=>toGeo(p.x,p.z))}))
 land.setTrails([...edges,...lanes,creekMargin,roadMargin],places,reserve)
 land.grade(true)
 mark('forest')
 const figures=materialSet(),wind={value:0}
 foliage(figures,wind);needles(figures,wind);rockFinish(figures,land)
 const clarity=sightlines(),mats=clarity.architecture(figures)
 mark('materials')
 const cliff=crags(scene,mats,graph,land)
 mark('cliffs')
 const stepping=junctions(scene,mats,graph,height)
 const road=trailWorks(scene,mats,graph,land)
 mark('roads')
 const court=forecourt(scene,mats,graph,height)
 mark('entrance')
 const terminals=lodges(scene,mats,graph,land)
 mark('terminals')
 const fleets=transport(scene,figures,trip,land,mats)
 const people=hikers(scene,figures,trip,fleets)
 progress(.63,'安放山中建筑与松石')
 await frame()
 mark('cars')
 const sites=models({T,scene,geo,height,places,edges,soil:land.soil})
 const replace=new Set(['黄山东大门','黄山南大门','黄山北大门','东门游客中心'])
 for(const q of [...sites.sights.children])if(replace.has(q.userData.landmark)||[...replace].some(n=>q.name.startsWith(n)))sites.sights.remove(q)
 mark('sites')
 const frost=rimeStudy({scene,land,network:{paving:new T.MeshStandardMaterial()}})
 const alpine=mountains({land,scene,sites,graph,wind})
 mark('summits')
 const leafCover=canopy(scene,land)
 const stream=shimen(scene,mats,land,wind)
 mark('creek')
 const light=nearLight({T,scene,renderer,land,cable:{group:court.root},sites})
 const terraces=plinths(scene,mats,land,graph)
 const section=surveySection(sites,graph)
 clarity.apply(sites.sights);clarity.apply(sites.hotels)
 const clip=terrainWindow({T,scene,land})
 const air=atmosphere(scene,land,canvas)
 for(const group of [land.ground,land.forest,stream,sites.group,alpine.shoulder,fleets.root,court.root])group.traverse(air.apply)
 for(const material of Object.values(mats))air.coat(material)
 scene.traverse(o=>{if(o.isPoints&&o.name.startsWith('林冠带'))air.apply(o)})
 aerialLines({land,cable:{group:fleets.root},network:{}})
 mark('haze')
 const avoid=orbitGuard([sites.group,court.root,terminals.root,terraces,...cliff.surfaces],fleets)
 mark('guard')
 const vergePlant=verge(scene,mats,graph,land)
 const cull=horizon(land,[cliff.root,stepping.root,terraces,court.root],graph.docks)
 const view=lens({scene,camera,target,renderer,land,trip,frost,avoid})
 const memory=bookmarks(trip,view)
 const ui=interfaceUI(trip,camera,view,memory)
 memory.connect(ui)
 let last=performance.now(),elapsed=0
 function draw(now,prepare=false){
   const dt=clamp((now-last)/1000,0,.066);last=now;elapsed+=dt
   trip.advance(dt,...ui.movement())
   wind.value=elapsed
   const p=trip.position()
   ui.overlap(section.update(p,view.mode))
   fleets.frame(p,dt,elapsed,view.mode)
   view.frame(p,dt)
   air.frame(camera,elapsed,view)
   clarity.update(camera,target,view.mode,trip.current.edge.mode)
   land.update(camera,elapsed,target);sites.update(camera)
   alpine.frame(camera,target,view.mode)
   vergePlant.move(view.mode?target:p,view.over,trip.current.edge.mode==='lift'&&!view.mode&&p.y-height(p.x,p.z)>96)
   clip(camera);road.update(view.mode?target:p,view.over);people.frame(p,dt,elapsed,!!view.mode)
   cull.update(camera)
   terminals.frame(camera)
   ui.frame(now,view.heading);memory.frame(now)
   light(camera,controls,elapsed,true)
   if(!prepare)renderer.render(scene,camera)
 }
 progress(.87,'准备第一段行程')
 await frame()
 mark('draw')
 if(cfg.has('debug'))window.trek={cull,terraces,marks,staticSurface,stepping,leafCover,section,memory,vergePlant,cliff,alpine,T,scene,renderer,land,graph,trip,camera,court,terminals,people,road,mats,sites,ui,view,fleets,look:view.look}
 draw(performance.now(),true)
 mark('setup')
 progress(.93,'准备山林、光影和行程')
 await frame()
 const ready=renderer.compileAsync(scene,camera)
 mark('compile')
 await ready
 mark('shader')
 renderer.render(scene,camera)
 mark('drawn');progress(1,'进山')
 function tick(now){
   if(!document.hidden)draw(now)
   requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
 await frame();await frame()
 mark('ready')
 by('welcome').classList.add('out');document.body.dataset.ready='true'
 setTimeout(()=>by('welcome').hidden=true,410)
}
main().catch(failure)
