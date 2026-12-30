/** Add registered reference points to an independent new art version. The
 * project model, its web copies, the guide source and active selection do not
 * change. Works from a Windows or a Linux terminal with Node 24 and Blender. */
import path from 'node:path'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {parseArgs} from 'node:util'
import {slot,label,catalog,author,partFile,ensure,read,job,newTarget,root,put} from '../../pipeline/common.mjs'
const worker='../extensions/survey/reference.py'
async function sha(file){
 const h=createHash('sha256')
 for await(const bytes of fs.createReadStream(ensure(file)))h.update(bytes)
 return h.digest('hex')
}
async function include(){
 const {positionals:args,values:opts}=parseArgs({allowPositionals:true,options:{
  'max-points':{type:'string'},'points-only':{type:'boolean'}
 }})
 if(args.length!==4)throw Error('node extensions/survey/include.mjs DATASET PART SOURCE_VERSION NEW_VERSION [--max-points 250000] [--points-only]')
 const [survey,key,from,next]=args.map(x=>label(x))
 const original=ensure(partFile(slot(key),from)),out=partFile(key,next)
 const dir=path.join(author,'survey',survey)
 const file=path.join(dir,'alignment.json')
 const outputRecord=path.join(author,'versions',key+'-'+next+'.survey.json')
 newTarget(out)
 newTarget(outputRecord)
 const data=read(ensure(file))
 if(data.schema!==catalog.schema||data.world!==catalog.world||data.slot!==key||data.dataset!==survey||
    data.anchor.join()!==catalog.slots[key].anchor.join())throw Error('控制点所属坐标系、部件或锚点与目标不符')
 if(data.accepted!==true)throw Error('误差超过建立数据集时设置的阈值')
 const points=Number(opts['max-points']??250000)
 if(!Number.isSafeInteger(points)||points<1)throw Error('请设置正整数参考顶点上限')
 for(const name of ['control.csv','source.obj']){
  if(data.sources[name]&&await sha(path.join(dir,'input',name))!==data.sources[name].sha256)
   throw Error('原始文件校验不符 '+name)
 }
 if(data.obj&&await sha(path.join(dir,'local.obj'))!==data.obj.sha256)throw Error('局部 OBJ 校验不符')
 const inputs=[await sha(original),await sha(file)]
 const params={id:key,alignment:file,points,only:!!opts['points-only'],out}
 job(worker,{...params,mode:'create'},original)
 job('audit.py',{id:key},out)
 job(worker,{...params,mode:'check'},out)
 if(await sha(original)!==inputs[0]||await sha(file)!==inputs[1])throw Error('输入在创建期间发生了改变')
 const rel=p=>path.relative(root,p).split(path.sep).join('/')
 put(outputRecord,{schema:1,slot:key,survey,source:rel(original),target:rel(out),report:rel(file),
     sourceSha256:inputs[0],reportSha256:inputs[1],initialSha256:await sha(out),points,pointsOnly:params.only})
 console.log('仅新增参考版本',rel(out),'记录',rel(outputRecord))
}
include().catch(error=>{console.error(error.message);process.exitCode=1})
