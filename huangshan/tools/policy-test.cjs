// Independent oracle: read the recovered geographic inventory from disk.
// Never use the controller's own "closed" to construct expected answers.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const original=JSON.parse(fs.readFileSync(path.join(__dirname,'../play/scenic-local-data.json'),'utf8'))
const source={roads:original.paths.map(({way,a,b,limited})=>({way,a,b,limited})),
  points:original.points.filter(p=>p.closed).map(p=>p.name),
  lines:original.lifts.map(({name,limited})=>({name,limited}))}
assert.equal(source.roads.length,182)
assert.equal(source.roads.filter(q=>q.limited).length,42)
assert.deepEqual(source.lines.filter(q=>q.limited).map(q=>q.name),['太平索道','西海地轨'])
function compare(source){
  const {route,graph,cable,network}=__hs
  const id=({a,b,way})=>[a,b,way].join('|')
  const expected=new Map(source.roads.map(q=>[id(q),q.limited]))
  const issues=[],rows=[],lines=[],seen=new Set(),points=new Set()
  const check=(ok,msg)=>{if(!ok)issues.push(msg)}
  for(const [index,r] of network.roads.entries()){
    const tag=id(r.e),limited=expected.get(tag),enabled=!!graph.choices(r)
    seen.add(tag)
    const {a,b}=r.e
    points.add(a);points.add(b)
    check(limited!==undefined,'未识别的路段 '+tag)
    check(!!graph.closed(r)===limited,'开放状态偏差 '+tag)
    if(limited){
      check(!enabled,'关闭路段出现在候选 '+tag)
      for(const t of [0,.001,.25,.5,.9,.999,1]){
        const record=graph.edgeAt(index,t)
        check(!record.offer&&!graph.seek(record)&&!graph.seek(record,true),'关闭路段可定位 '+tag+'/'+t)
      }
    }
    rows.push({tag,index,limited,enabled})
  }
  check(seen.size===expected.size&&network.roads.length===expected.size,'测绘清单不对应')
  for(const {name,limited} of source.lines){
    const line=cable.lines.find(q=>q.name===name)
    check(!!line&&!!line.closed===limited,'索道或地轨状态偏差 '+name)
    lines.push({name,limited,from:line?.a,to:line?.b})
  }
  let pairs=0,accepted=0,used=0,restrictedDirections=0
  const blockedPairs=new Set()
  for(const r of source.roads)if(r.limited){
    blockedPairs.add([r.a,r.b].join('|'));blockedPairs.add([r.b,r.a].join('|'))
  }
  for(const a of points)for(const b of points){
    if(a===b)continue
    pairs++
    if(blockedPairs.has([a,b].join('|')))restrictedDirections++
    const path=route.policy.plan([a,b])
    if(!path)continue
    accepted++
    check(path._roads?.length>0,'路线缺少边 '+[a,b])
    for(const r of path._roads||[]){
      used++
      check(expected.get(id(r.e))===false,'实际规划误用受限段 '+id(r.e))
    }
  }
  return {rows,lines,pairs,accepted,used,restrictedDirections,endpoints:points.size,issues}
}
async function main(tag,configure=null){
 assert(tag&&/^[\w-]+$/.test(tag))
 const dir=path.join(__dirname,'../.build',tag)
 fs.mkdirSync(dir,{recursive:true})
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[],report={errors,picks:[],direct:[],sections:[]}
 const save=()=>fs.writeFileSync(path.join(dir,'policy.json'),JSON.stringify(report,null,1))
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-340))})
 const go=async params=>{
   await p.goto('about:blank')
   await p.goto('http://127.0.0.1:8125/huangshan/?dev=1#'+new URLSearchParams(params))
   await p.waitForFunction(()=>window.__hs&&document.documentElement.dataset.details==='ready',null,{timeout:95000})
 }
 const state=()=>p.evaluate(()=>{
   const get=id=>document.getElementById(id)
   const {network,route}=__hs
   const r=route.cursor
   return {stage:get('simple25').dataset.stage,caption:get('simpleCaption').innerText,
    name:get('simplePlaceName').innerText,visible:network.person.visible,button:get('simplePrimary').innerText,
    guidance:get('simpleMsg').hidden?'':get('simpleMsg').innerText,
    active:r.route?._roads.map(q=>[q.e.a,q.e.b,q.e.way].join('|'))||[],d:r.d}
 })
 const check=(ok,msg)=>{if(!ok)errors.push(msg)}
 try{
   if(configure)await configure(p)
   await go({start:'east'})
   report.inventory=await p.evaluate(compare,source)
   const {pairs,accepted,used,restrictedDirections,issues}=report.inventory
   console.log({pairs,accepted,used,restrictedDirections,issues:issues.slice(0,8)})
   errors.push(...issues);save()
   assert.equal(restrictedDirections,84)
   const restricted=new Set([...source.points,'黄山北大门'])
   for(const row of report.inventory.lines)if(row.limited){restricted.add(row.from);restricted.add(row.to)}
   const banned=new Set(report.inventory.rows.filter(q=>q.limited).map(q=>q.tag))
   for(const name of restricted){
     await p.click('#hsNearby')
     await p.fill('#hsSearch',name)
     const item=p.locator('#hsNearRows [data-point="'+name+'"]')
     assert.equal(await item.count(),1,'找不到受限地点 '+name)
     await item.click({timeout:5500});await p.waitForTimeout(210)
     const snapshot=await state()
     report.picks.push({requested:name,...snapshot})
     check(!snapshot.visible&&!['walk','rail'].includes(snapshot.stage),'受限景点可起步 '+name)
     check(!snapshot.active.some(id=>banned.has(id)),'受限景点触发走路 '+name)
     await p.click('#simplePrimary')
     await p.waitForSelector('#hsNearDialog[open]',{timeout:5200})
     const link=p.locator('#hsNearRows [data-point="另起点 · 已绘步道"]')
     const row=report.picks.at(-1)
     if(await link.count()){
       row.prompt=await link.innerText()
       await link.click();await p.waitForTimeout(310)
       const next=row.destination=await state()
       check(next.stage==='walk'&&next.visible&&next.active.length>0&&!next.active.some(id=>banned.has(id)),'另选起点失败 '+name)
     }else{
       row.prompt=await p.locator('#hsNearRows').innerText()
       check(row.prompt.includes('全山地图'),'受限后没有提供地图 '+name)
       await p.keyboard.press('Escape')
     }
     save()
   }
   for(const params of [{ride:'太平索道'},{ride:'西海地轨',down:'1'},{walk:'莲花亭,百步云梯'},{walk:'路口075,百步云梯'}]){
     await go(params)
     const now=await state()
     report.direct.push({params,now});save()
     check(!now.active.some(id=>banned.has(id))&&!['rail','walk'].includes(now.stage),'地址误入 '+JSON.stringify(params))
     check(now.guidance.includes('东大门'),'受限链接返回缺少提示 '+JSON.stringify(params))
   }
   // The documented overlap must identify itself in both directions.
   for(const [ix,names] of [['west',['西海饭店','路口094']],['east',['路口094','西海饭店']]]){
     await go({walk:names.join(','),d:ix==='west'?35:14.16})
     await p.waitForTimeout(920)
     const at=await state()
     await p.screenshot({path:path.join(dir,ix+'.jpg'),type:'jpeg',quality:94})
     await p.keyboard.press('o');await p.waitForSelector('#simple25[data-stage=overlook]')
     await p.keyboard.press('Escape');await p.waitForTimeout(1060)
     const back=await state()
     report.sections.push({ix,at,back})
     check([at,back].every(a=>a.visible&&a.stage==='walk'&&a.caption.includes('重叠')&&a.caption.includes('请勿穿楼'))&&
       Math.abs(at.d-back.d)<.02,'楼廓重叠未提示或返回后有偏差 '+ix)
   }
   assert.deepEqual(errors,[])
   report.pass=true
   console.log('PASS',report.picks.length,report.direct.length,report.sections.length)
 }finally{save();await b.close()}
}
module.exports=main
if(require.main===module)main(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
