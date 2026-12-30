// Finite clearance probes on the original route nodes, including the locked
// approaches. Merely measuring a closed segment never makes it selectable.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const result={errors:[]}
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.on('pageerror',e=>result.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(-520))})
 p.on('response',r=>{if(r.status()>=400)result.errors.push(r.url())})
 try{
  await p.goto('http://127.0.0.1:8125/huangshan/?debug=1#place=迎客松')
  await p.waitForFunction(()=>window.trek&&document.body.dataset.ready==='true',null,{timeout:74000})
  const ink=()=>p.evaluate(()=>[
    Number(document.querySelector('#way').getClientRects().length>0),
    Number(document.querySelector('#inset').getClientRects().length>0)
  ])
  result.before=await ink()
  await p.keyboard.press('v')
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(670)
  result.scenic=await ink()
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(720)
  result.surfaces=await p.evaluate(async()=>{
    const {scene,T,graph,cliff,staticSurface}=trek
    const root=scene.getObjectByName('峰肩与岩隙 · 示意')
    const report={...root.userData,layers:[],paths:0,probes:0,contacts:0,examples:[],closed:0,trees:0,closest:Infinity}
    const parts=[]
    for(const name of ['风化岩肩','岩隙矮松','迎客松 · 岩面盘根示意']){
      const m=scene.getObjectByName(name)
      if(!m)throw Error(name+' missing')
      m.updateWorldMatrix(true,false)
      const s=staticSurface(T,m)
      const region=new T.Box3().setFromObject(m).expandByScalar(3)
      report.layers.push({name,faces:s.triangleCount,bounds:[region.min.toArray(),region.max.toArray()]})
      parts.push({s,region,name})
    }
    for(const [i,m] of cliff.surfaces.entries()){
      m.updateWorldMatrix(true,false)
      const s=staticSurface(T,m)
      if(!s)throw Error('No surface index '+i)
      const region=new T.Box3().setFromObject(m).expandByScalar(2.7)
      parts.push({s,region,name:'granite-'+i})
    }
    report.cragGroups=cliff.surfaces.length
    const tree=new T.Vector3(),matrix=new T.Matrix4()
    for(const m of root.children){
      if(!m.isInstancedMesh)continue
      for(let j=0;j<m.count;j++){
        m.getMatrixAt(j,matrix);tree.setFromMatrixPosition(matrix)
        const near=graph.nearest(tree.x,tree.z,8,true)
        if(near)report.closest=Math.min(report.closest,near.gap-near.edge.width*.5)
        report.trees++
      }
    }
    const probe=new T.Ray(new T.Vector3(),new T.Vector3(0,1,0))
    const center=new T.Vector3(),seen=new Set()
    for(const r of graph.edges){
      if(r.mode!=='trail')continue
      for(let i=0;i+1<r.pts.length;i++){
        const a=r.pts[i],b=r.pts[i+1]
        const steps=Math.ceil((b.d-a.d)/.28)
        for(let j=0;j<steps;j++){
          const d=a.d+(b.d-a.d)*j/steps
          center.set(a.x+(b.x-a.x)*j/steps,a.y+(b.y-a.y)*j/steps,a.z+(b.z-a.z)*j/steps)
          const overlap=parts.filter(part=>part.region.containsPoint(center))
          if(!overlap.length)continue
          if(!seen.has(r)){seen.add(r);report.paths++;if(r.limited)report.closed++}
          const at=r.at(d)
          for(let n=-2;n<=2;n++){
            const off=n*r.width*.216
            const x=at.x+off*(a.u+(b.u-a.u)*j/steps),z=at.z+off*(a.v+(b.v-a.v)*j/steps)
            if(!Number.isFinite(x+z+at.y))throw Error('invalid road frame')
            probe.origin.set(x,at.y+.073,z)
            for(const {s,name} of overlap){
              report.probes++
              if(!s.crosses(probe,1.93))continue
              report.contacts++
              if(report.examples.length<25)report.examples.push({name,from:r.a,to:r.b,d,x,z,offset:off})
            }
          }
        }
      }
    }
    return report
  })
  await p.keyboard.press('Escape');await p.waitForTimeout(650)
  result.after=await ink()
  console.log(JSON.stringify(result.surfaces).slice(0,1160))
  console.log('route layers',result.before,result.scenic,result.after)
  assert.deepEqual(result.errors,[])
  assert(result.surfaces.probes>8900&&result.surfaces.cragGroups>0&&result.surfaces.paths>0&&result.surfaces.trees>40)
  assert(result.surfaces.closest>1)
  assert.equal(result.surfaces.contacts,0)
  assert(result.before.every(Boolean)&&result.scenic.every(n=>!n))
  assert.deepEqual(result.before,result.after)
  result.pass=true
 }finally{
   fs.writeFileSync(path.join(dir,'gorge.json'),JSON.stringify(result,null,1))
   await b.close()
 }
}
run().catch(e=>{console.error(e,result.errors);process.exitCode=1})
