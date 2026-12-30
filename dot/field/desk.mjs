/** A local, menu-driven front end. This intentionally has no npm imports:
 * opening an asset, branching a workset and rendering require Node and Blender only.
 * Every mutation calls a versioned operation on the saved copy on disk.
 */
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {root,author,read,label,catalog,slot,ensure,checkWorld,sceneFile,partFile,
        stamp,blender,run} from '../pipeline/common.mjs'
const cli=(name,...args)=>run(process.execPath,name+'.mjs',...args)
const fail=m=>{throw Error(m)}
const rel=f=>path.relative(root,f).split(path.sep).join('/')
const collection=path.join(author,'worksets')
const first=(arr,val)=>/^\d+$/.test(val)?arr[Number(val)-1]:null
function work(name){
 const dir=path.join(collection,label(name))
 const record=read(ensure(path.join(dir,'work.json')))
 const cfg=ensure(path.join(dir,'selection.json'))
 const files=read(cfg)
 checkWorld(files)
 const scene=ensure(sceneFile(name))
 if(record.schema!==1||record.to!==rel(scene))fail('工作记录和总装不一致 '+name)
 const parts=Object.entries(files.assets).map(([key,data])=>{
  const id=slot(key),version=label(data.variant)
  return {id,title:catalog.slots[id].label,file:ensure(partFile(id,version)),
          own:version===name&&record.files[id]?.copy===true,version}
 })
 return {name,record,scene,cfg,parts}
}
function list(){
 const items=[]
 if(fs.existsSync(collection))for(const n of fs.readdirSync(collection)){
  try{items.push(work(n))}catch(e){console.error('跳过不完整的工作记录',n,e.message)}
 }
 return items.sort((a,b)=>b.record.utc.localeCompare(a.record.utc))
}
function deps(){
 if(!fs.existsSync(path.join(root,'node_modules/three/package.json')))
  fail('需要本地网页构建依赖。请返回布景菜单，按 I 读取离线包，或按说明安装。')
}
function start(p){
 console.log('打开',rel(p))
 const child=spawn(blender,['--disable-autoexec',ensure(p)],{detached:true,stdio:'ignore'})
 child.once('error',()=>console.error('请检查 Blender 安装路径或设置 BLENDER 环境变量。'))
 child.unref()
}
function describe(item){
 console.log('\n  '+item.name+'    ·    '+item.record.base+'    ·    '+rel(item.scene))
 item.parts.forEach((p,i)=>console.log('  '+String(i+1).padStart(2)+'   '+p.title+'    '+p.id+'    '+(p.own?'独立副本':'引用 '+p.version)))
}
function preview(scene,tag,pack){
 deps()
 label(tag)
 ensure(sceneFile(scene))
 if(!['hi2k','hi4k','light'].includes(pack))fail('选择 light、hi2k 或 hi4k')
 if(pack!=='light')ensure(path.join(root,'webpacks',pack,'pack.json'))
 const out=path.join(root,'exports',tag+'.html')
 if(fs.existsSync(out))fail('请更换导出名称')
 cli('field/cli','make',tag,'--scene',scene)
 cli('field/cli','verify',tag,'--check-source')
 cli('field/cli','offline',tag,...pack==='light'?[]:['--pack',pack],'--out',out)
 console.log('离线网页已生成。可在 Edge 或 Chrome 中打开',ensure(out))
 console.log('保存的快照可独立重建。原总装、部件和默认网页选择均保留。')
}
async function menu(initial){
 const input=createInterface({input:process.stdin,output:process.stdout,terminal:!!process.stdin.isTTY})
 const iter=input[Symbol.asyncIterator]()
 async function ask(prompt){
  process.stdout.write('  '+prompt+'    ')
  const line=await iter.next()
  return line.done?'Q':line.value.trim().toUpperCase()
 }
 const confirm=async()=>await ask('按 Y 继续，其他键返回')==='Y'
 try{
  let item=initial==='@latest'?list()[0]:initial?work(initial):null
  for(;;){
   try{
    if(!item){
     const items=list()
     if(!items.length){console.log('尚无完整工作副本，请在主菜单按 A 或 T 新建。');return}
     console.log('\n  选择工作副本    按建立时间排序')
     items.forEach((n,i)=>console.log('  '+String(i+1).padStart(2)+'   '+n.name+'    '+n.record.base+'    '+n.parts.length+' 件    '+new Date(n.record.utc).toLocaleString('zh-CN')))
     const op=await ask('输入数字选取    Q 返回')
     if(op==='Q')return
     item=first(items,op)
     continue
    }
    item=work(item.name)
    describe(item)
    console.log('\n  输入编号打开独立部件        O 打开总装        L 切换工作副本')
    console.log('  B 另存整套新副本            S 从母版刷新某部件的两级网页模型')
    console.log('  C 记录部件及外部引用        R 渲染一张静帧')
    console.log('  W 导出含布景的离线网页      Q 返回')
    console.log('  此处读取磁盘上的文件。执行前先在 Blender 里保存。')
    const op=await ask('请选择')
    if(op==='Q')return
    if(op==='L'){item=null;continue}
    if(op==='O'){start(item.scene);continue}
    const part=first(item.parts,op)
    if(part){
     if(!part.own)fail('此部件为共享引用，请按 B 建立独立副本后再编辑。')
     start(part.file);continue
    }
    if(op==='C'){cli('extensions/dependencies','write','@time',item.cfg);continue}
    if(['B','S'].includes(op)){
     let id
     if(op==='S'){
      deps()
      const selected=first(item.parts,await ask('请输入部件编号'))
      if(!selected)continue
      id=selected.id
      console.log('  仅在新副本中，从「'+selected.title+'」的 XH_MODEL 生成两级静态网页网格。')
      console.log('  已手工制作的网页层仍保留在上一个版本中。只改了本地布景时请直接按 W。')
     }
     console.log('  将从已保存的总装建立一整套独立副本。')
     if(!await confirm())continue
     const name='Art-'+stamp()
     cli('extensions/work',name,'--from',item.name,...id?['--sync',id]:[])
     item=work(name)
     console.log('  已选中新副本。原有 Blender 窗口仍指向旧版，按 O 打开新总装。')
     continue
    }
    if(op==='W'){
     deps()
     console.log('  总装布景、实际链接的部件与摆放均参与导出。仅修改 XH_MODEL 时请先用 S 这一步。')
     const q=await ask('材质档位   1 轻量   2 高清 2K   3 超清 4K（需网页材质包）  Q 返回')
     const quality=first(['light','hi2k','hi4k'],q)
     if(!quality)continue
     if(!await confirm())continue
     preview(item.name,'Web-'+stamp(),quality)
     continue
    }
    if(op==='R'){
     console.log('  2 浴鹄湾    3 苏堤    27 霁虹桥西廊    34 压堤桥   40 六桥游览图')
     const number=await ask('输入镜头编号，附加机位 34 至 45 需要含布景的总装')
     if(!/^[0-9]{1,3}$/.test(number))continue
     const size=await ask('1 测试 1280×720 16 采样 PNG    2 正式 3840×2160 128 采样 PNG 和 EXR')
     if(!['1','2'].includes(size))continue
     const method=await ask('渲染设备   1 自动   2 NVIDIA OptiX   3 CPU')
     const device=first(['AUTO','OPTIX','CPU'],method)
     if(!device)continue
     console.log('  采用总装当前环境光。正式渲染会占用较多内存，请先保存工程。')
     if(!await confirm())continue
     const out='Still-'+stamp()
     cli('pipeline/cli','render',item.name,'--camera',String(Number(number)),'--device',device,
         '--size',size==='2'?'3840x2160':'1280x720','--format',size==='2'?'both':'png',
         '--samples',size==='2'?'128':'16','--name',out)
     console.log('  输出位置',path.join(root,'renders',out))
    }
   }catch(e){console.error(e.message);if(item&&!fs.existsSync(item.scene))item=null}
  }
 }finally{input.close()}
}
const [action='menu',name,tag,pack='hi2k']=process.argv.slice(2)
try{
 if(action==='menu')await menu(name)
 else if(action==='list')list().forEach(describe)
 else if(action==='show')describe(work(name))
 else if(action==='preview')preview(label(name),label(tag),pack)
 else fail('node field/desk.mjs menu [WORK] | list | show WORK | preview SCENE NEW [hi2k | light | hi4k]')
}catch(e){console.error(e.message);process.exitCode=1}
