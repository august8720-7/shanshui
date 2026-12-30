/** Local artist's desk. Safe to leave open between Blender sessions.
 * Operations always read from disk. No editing inside the reference scenes,
 * no automatic export to the active site and no implicit installation. */
import fs from 'node:fs'
import path from 'node:path'
import {createInterface} from 'node:readline'
import {spawn} from 'node:child_process'
import {root,author,read,slot,catalog,label,ensure,partFile,sceneFile,checkWorld,stamp,blender,run} from '../pipeline/common.mjs'

const folder=path.join(author,'worksets')
const partName=id=>catalog.slots[id].label
const display=p=>path.relative(root,p)
const fail=text=>{throw Error(text)}
const node=(tool,...args)=>run(process.execPath,'extensions/'+tool+'.mjs',...args)
const saved='只读取已保存的修改。请先在 Blender 中保存。'
function requireDeps(){
 if(!fs.existsSync(path.join(root,'node_modules/three/package.json')))fail('需要工程依赖。请先从 Windows-开始.cmd 选 I 或按手册离线安装。')
}
function pack(name){
 const dir=path.join(folder,label(name))
 const work=read(ensure(path.join(dir,'work.json')))
 const config=ensure(path.join(dir,'selection.json'))
 const selection=read(config)
 checkWorld(selection)
 const scene=ensure(sceneFile(name))
 if(work.schema!==1||work.to!==display(scene).split(path.sep).join('/'))fail('工作台与总装不一致，请检查 work.json')
 const files=Object.entries(selection.assets).map(([key,{variant}])=>{
  const id=slot(key)
  const file=ensure(partFile(id,label(variant)))
  return {id,variant,file,own:variant===name&&work.files[id]?.copy===true}
 })
 if(!files.length)fail('这是未链接精修件的空总装')
 return {name,config,work,scene,files}
}
function list(){
 const options=[]
 if(fs.existsSync(folder))for(const name of fs.readdirSync(folder)){
  try{
   const item=pack(name)
   options.push(item)
  }catch(e){console.warn('跳过未完成的工作副本',name,e.message)}
 }
 options.sort((a,b)=>b.work.utc.localeCompare(a.work.utc))
 return options
}
const summary=(item,i)=>console.log('  '+String(i+1).padStart(2)+'   '+item.name+'    '+item.work.base+'    '+item.files.length+' 件    '+new Date(item.work.utc).toLocaleString('zh-CN'))
function describe(item){
 console.log('\n  '+item.name+'   ·   '+item.work.base+'   ·   继续制作\n  '+display(item.scene))
 item.files.forEach(({id,variant,own},i)=>console.log('  '+String(i+1).padStart(2)+'   '+partName(id)+'    '+id+'    '+(own?'可编辑':'引用 '+variant)))
}
function open(file){
 ensure(file)
 console.log('打开',display(file))
 const child=spawn(blender,['--disable-autoexec',file],{detached:true,stdio:'ignore'})
 child.once('error',()=>console.error('无法启动 Blender。请检查 BLENDER 路径。'))
 child.unref()
}
function preview(item,tag,quality){
 requireDeps()
 label(tag)
 if(!['hi2k','hi4k','light'].includes(quality))fail('请选择 light、hi2k 或 hi4k')
 if(quality!=='light')ensure(path.join(root,'webpacks',quality,'pack.json'))
 const out=path.join(root,'exports',tag+'.html')
 if(fs.existsSync(out))fail('预览已存在，请换一个名字')
 console.log(saved)
 node('edition','make',tag,item.config)
 node('edition','verify',tag,'--check-source')
 node('edition','offline',tag,...quality==='light'?[]:['--pack',quality],'--out',out)
 console.log('用 Edge 或 Chrome 打开',ensure(out))
 console.log('此版本只导出选择表中的模型。既有网页、总装与资产保持原样。')
}
const pick=(arr,n)=>/^\d+$/.test(n)?arr[+n-1]:undefined
async function menu(current){
 const rl=createInterface({input:process.stdin,output:process.stdout,terminal:!!process.stdin.isTTY})
 const lines=rl[Symbol.asyncIterator]()
 async function ask(text){
  process.stdout.write('  '+text+'  ')
  const v=await lines.next()
  return v.done?'Q':v.value.trim().toUpperCase()
 }
 try{
  let item
  if(current==='@latest')item=list()[0]
  else if(current)item=pack(current)
  for(;;){
   try{
    if(!item){
     const options=list()
     if(!options.length){console.log('还没有完整的工作副本。请返回主菜单，按 A 或 T 新建。');return}
     console.log('\n  最近的工作副本    按创建时间排序')
     options.forEach(summary)
     const op=await ask('输入编号进入    Q 返回')
     if(op==='Q')return
     item=pick(options,op)
     continue
    }
    describe(item)
    console.log('  输入数字编辑独立部件    O 打开总装    L 选择其他副本')
    console.log('  B 另建一套副本          S 从母版更新某一件的网页模型')
    console.log('  C 记录源文件校验值      W 制作离线预览    Q 返回')
    const op=await ask('请选择')
    if(op==='Q')return
    if(op==='L'){item=null;continue}
    item=pack(item.name)
    if(op==='O'){open(item.scene);continue}
    const edit=pick(item.files,op)
    if(edit){
     if(!edit.own)fail('这个版本只引用此文件。选 B 建立一套独立副本，再编辑。')
     open(edit.file)
     continue
    }
    if(op==='C'){node('dependencies','write','@time',item.config);continue}
    if(op==='B'||op==='S'){
     let part
     if(op==='S'){
      requireDeps()
      part=pick(item.files,await ask('输入上方要更新的部件编号'))
      if(!part)continue
      console.log('  将在全新副本中用「'+partName(part.id)+'」的 XH_MODEL 创建两级静态网格。')
      console.log('  原文件里的手工网页改动仍然保留，新文件的两个网页集合将采用母版形状。')
     }
     console.log('  '+saved)
     if(await ask('键入 Y 新建一套独立文件，其他键取消')!=='Y')continue
     const name='Art-'+stamp()
     node('work',name,'--from',item.name,...part?['--sync',part.id]:[])
     item=pack(name)
     console.log('  已切换至新工作副本。旧 Blender 窗口仍指向原版本，请核对标题栏。')
     continue
    }
    if(op==='W'){
     console.log('  '+saved+' 请先确认网页副本已更新。此操作不更改现有网页。')
     if(await ask('键入 Y 导出 2K 离线预览，其他键取消')!=='Y')continue
     preview(item,'Web-'+stamp(),'hi2k')
     continue
    }
   }catch(e){console.error(e.message)}
  }
 }finally{rl.close()}
}
const [action='menu',name,tag,quality='hi2k']=process.argv.slice(2)
try{
 if(action==='list')list().forEach(summary)
 else if(action==='show')describe(pack(name))
 else if(action==='menu')await menu(name)
 else if(action==='preview')preview(pack(name),tag,quality)
 else fail('node extensions/desk.mjs menu [WORK] | list | show WORK | preview WORK NEW [hi2k | light | hi4k]')
}catch(e){console.error(e.message);process.exitCode=1}
