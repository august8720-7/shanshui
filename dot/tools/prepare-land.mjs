// Optional development utility. Sample the unmodified procedural builders
// at their actual mount points, before LOD, camera, season or simulation.
// All files stay in the existing local .build directory. The normal form
// of the game remains available even with the generated data absent.
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {revision,directory,layers,partPath} from './land-store.mjs'
import {gzipSync,gunzipSync} from 'node:zlib'

const port=Number(process.env.LAKE_PORT||8124)
assert([8124,8126].includes(port))
const origin='http://127.0.0.1:'+port+'/'
const key=revision(),dir=directory(key)
const meta={key,parts:{}}
const verify=process.argv.includes('--verify')
const target=join(dir,'manifest.json')
const hash=v=>createHash('sha256').update(v).digest('hex')
function once(file,bytes){
  if(existsSync(file))assert.equal(hash(bytes),hash(readFileSync(file)),'与已有缓冲不一致 '+file)
  else if(!verify)writeFileSync(file,bytes,{flag:'wx'})
  else throw Error('缺少对照 '+file)
}

// Use source order and attribute types literally. Capture no executable
// behavior. Render hooks and all contacts are registered by live code.
function inspect(id,root){
  const blocks=[],count={nodes:0,indices:0,vertices:0,instances:0}
  let cursor=0
  function array(a){
    if(!a)return null
    if(a.isInterleavedBufferAttribute)throw Error('interleaved '+id)
    const v=a.array
    const descriptor=[cursor,v.length,v.constructor.name,a.itemSize,a.normalized]
    blocks.push({v,cursor})
    cursor=Math.ceil((cursor+v.byteLength)/4)*4
    return descriptor
  }
  const sphere=s=>s?[s.center.x,s.center.y,s.center.z,s.radius]:null
  function visit(o){
    const {position:p,quaternion:q,scale:s}=o
    const result={name:o.name,meta:o.userData,mask:o.layers.mask}
    if(!o.visible&&!o.userData.fitTo)result.hidden=true
    if(o.renderOrder)result.order=o.renderOrder
    if(!o.frustumCulled)result.always=true
    if(p.x||p.y||p.z||q.x||q.y||q.z||q.w!==1||s.x!==1||s.y!==1||s.z!==1)
      result.pose=[...p.toArray(),...q.toArray(),...s.toArray()]
    count.nodes++
    if(o.isMesh){
      const g=o.geometry
      if(!o.userData.key||!g.attributes.position||g.groups.length||o.castShadow||o.receiveShadow||
        g.drawRange.start!==0||Number.isFinite(g.drawRange.count)||o.instanceColor)throw Error('unsupported '+o.name)
      result.geometry={attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,array(v)])),
        index:array(g.index),bounds:sphere(g.boundingSphere),meta:g.userData}
      result.material=o.material.name
      count.indices+=g.index?.count||0;count.vertices+=g.attributes.position.count
      if(o.isInstancedMesh){
        result.instances=array(o.instanceMatrix);result.n=o.count
        result.ball=sphere(o.boundingSphere);count.instances+=o.count
      }
    }else if(!o.isGroup)throw Error('unsuitable node '+o.name)
    if(o.children.length)result.children=o.children.map(visit)
    return result
  }
  const tree=visit(root)
  // Cedar pigments and both relief plates are deterministic for the
  // entire scene. Copy their exact native bytes after generating the
  // geometry; no browser canvas, colour or orientation conversion.
  let swatches
  if(id==='craft'){
    const maps={}
    const sample=(name,image)=>{
      if(!image||maps[name])return
      const {data,width,height}=image
      if(!(data instanceof Uint8Array)||data.length!==width*height*4)throw Error('材质结构不符 '+name)
      maps[name]={data,width,height}
    }
    root.traverse(o=>{
      const u=o.material?.uniforms
      if(!u)return
      if(u.ceSwatch)sample('cedar',u.ceSwatch.value.image)
      if(o.material.name==='湖上造物 / 黛青砧石'){
        sample('stone',u.tex.value.image)
        sample('normal',u.relief.value.image)
      }
    })
    swatches={}
    for(const key of ['cedar','stone','normal']){
      const source=maps[key]
      if(!source)throw Error('无材质 '+key)
      swatches[key]={width:source.width,height:source.height,bytes:array({array:source.data,itemSize:4,normalized:false})}
    }
  }
  const text=new TextEncoder().encode(JSON.stringify({id,tree,count,swatches}))
  const offset=Math.ceil((text.byteLength+4)/4)*4
  const bytes=new Uint8Array(cursor+offset)
  new DataView(bytes.buffer).setUint32(0,text.length,true)
  bytes.set(text,4)
  for(const {v,cursor} of blocks)bytes.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength),cursor+offset)
  window.landBuffers[id]=bytes
  return root
}
async function run(){
  if(!verify)mkdirSync(dir,{recursive:true})
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport:{width:1600,height:900}})
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message))
  p.on('response',r=>{if(r.status()>=400)issues.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(-400))})
  try{
    await p.addInitScript(({verify})=>{window.landBuffers={};window.compareLand=verify},{verify})
    await p.route('**/src/main.js',async route=>{
      const response=await route.fetch()
      let code=await response.text()
      // Both ordinary builders and restored layers pass through these
      // assignment endpoints. Inspect the same boundary in either mode.
      for(const [label,marker] of [
        ['terrain','const ground='],['roads','const bridges='],['forest','const horizonForest=']
      ]){
        assert.equal(code.split(marker).length,2,marker)
        const index=code.indexOf(marker)+marker.length,end=code.indexOf('\n',index)
        code=code.slice(0,index)+'inspect("'+label+'",'+code.slice(index,end)+')'+code.slice(end)
      }
      const mark="const bridgeFinish=earlyBridge"
      assert.equal(code.split(mark).length,2)
      code=code.replace(mark,'if(!early)inspect("craft",bridgeDetails);'+mark)
        .replace('const earlyBridge=early?', 'if(early)inspect("craft",early);const earlyBridge=early?')
      await route.fulfill({contentType:'text/javascript',body:inspect.toString()+'\n'+code})
    })
    await p.goto(origin+'?suite=1&geometry='+(verify?'packed':'build'))
    await p.waitForFunction(()=>document.body?.dataset.ready==='true'||document.querySelector('#status button'),null,{timeout:84000})
    assert.deepEqual(issues,[])
    const state=await p.evaluate(()=>({status:document.querySelector('#status')?.textContent,keys:Object.keys(window.landBuffers),mode:document.body.dataset.land}))
    assert.deepEqual(state.keys.sort(),layers.slice().sort(),JSON.stringify(state))
    if(verify)assert.equal(state.mode,'packed','未实际使用预制缓冲')
    for(const id of layers){
      const n=await p.evaluate(id=>window.landBuffers[id].byteLength,id)
      const bytes=Buffer.alloc(n)
      for(let i=0;i<n;i+=1048576){
        const chunk=await p.evaluate(({id,i})=>{
          const part=window.landBuffers[id].subarray(i,i+1048576)
          let text=''
          for(let j=0;j<part.length;j+=32768)text+=String.fromCharCode(...part.subarray(j,j+32768))
          return btoa(text)
        },{id,i})
        Buffer.from(chunk,'base64').copy(bytes,i)
      }
      const data=JSON.parse(bytes.subarray(4,4+bytes.readUInt32LE(0)).toString('utf8'))
      assert.equal(data.id,id)
      const blocks=[]
      // Use bounded responses. In a fresh Edge profile, large single bodies
      // were requested again despite an immutable content-specific URL.
      for(let offset=0;offset<n;offset+=12*1048576){
        const slice=bytes.subarray(offset,offset+12*1048576)
        const binary=gzipSync(slice,{level:3}),pack=hash(binary)
        once(partPath(pack),binary)
        assert(gunzipSync(readFileSync(partPath(pack))).equals(slice))
        blocks.push({offset,bytes:slice.length,packed:binary.length,pack})
      }
      meta.parts[id]={hash:hash(bytes),bytes:n,packed:blocks.reduce((sum,q)=>sum+q.packed,0),blocks,...data.count}
      console.log(id,meta.parts[id])
      await p.evaluate(id=>{window.landBuffers[id]=null},id)
    }
    assert.equal(key,revision(),'运行期间源码有变化，请按新版本重建')
    once(target,Buffer.from(JSON.stringify(meta,null,2)+'\n'))
    console.log(verify?'相同机位逐字节复查通过':'预制完成',key)
  }finally{await b.close()}
}
await run()
