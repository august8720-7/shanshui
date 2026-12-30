import fs from 'node:fs'
import path from 'node:path'
import {root,read,hash,job,sceneFile,ensure,label,stamp,put} from './common.mjs'
import {base} from './compose.mjs'
const valid=(v,options)=>{
 if(options.includes(v))return v
 throw Error('请选择 '+options.join(' / '))
}
function integer(n,min,max){
 const val=Number(n)
 if(!Number.isSafeInteger(val)||val<min||val>max)throw Error('整数范围 '+min+'–'+max)
 return val
}
export function render(name,options){
 const file=options.base?base(name):ensure(sceneFile(name))
 const dir=path.join(root,'renders',label(options.name||stamp()))
 const before=hash(file)
 const format=valid(options.format||'both',['png','exr','both'])
 const size=String(options.size||'3840x2160').match(/^(\d+)x(\d+)$/i)
 if(!size)throw Error('例如 --size 3840x2160')
 const width=integer(size[1],16,65536),height=integer(size[2],16,65536)
 const textures=options.textures?[...new Set(options.textures.split(','))]:[]
 const reg=read(path.join(root,'assets/materials.json'))
 for(const alias of textures)valid(alias,Object.keys(reg.textures))
 const highSky=!!options['high-sky']
 if(highSky&&!options.sky)throw Error('--high-sky 需要同时选择 --sky')
 const sky=options.sky?valid(options.sky,['day','afternoon','sunset','night']):null
 const device=valid((options.device||'AUTO').toUpperCase(),['AUTO','OPTIX','CUDA','CPU','HIP','ONEAPI','METAL'])
 const forest=valid(options.forest||'default',['default','full'])
 const samples=integer(options.samples||128,1,16777216)
 const threads=integer(options.threads||0,0,1024)
 const camera=options.camera||null
 const exposure=options.exposure===undefined?null:Number(options.exposure)
 if(exposure!==null&&(!Number.isFinite(exposure)||Math.abs(exposure)>24))throw Error('检查曝光值')
 fs.mkdirSync(path.dirname(dir),{recursive:true})
 fs.mkdirSync(dir)
 job('render.py',{dir,device,camera,forest,samples,width,height,threads,format,exposure,sky,highSky,textures,sync:!!options.sync,denoise:!options['no-denoise']},file)
 const outputs=['shot.json',...(format==='both'?['shot.png','shot.exr']:['shot.'+format])]
 if(hash(file)!==before)throw Error('渲染过程中源文件有修改，请核实')
 put(path.join(dir,'inputs.json'),{
  scene:path.relative(root,file).split(path.sep).join('/'),sceneSha256:before,
  outputs:Object.fromEntries(outputs.map(n=>[n,hash(ensure(path.join(dir,n)))]))
 })
 console.log('Verified',dir)
 return dir
}
