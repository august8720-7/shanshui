// WestLake Dot03 — offline CPU/geometry assurance, serial and restartable.
// It does not install dependencies, edit models, fetch resources, launch a
// browser or create an online build. Run Node 24 from the source folder.
// node dot/dot03-audit.mjs QA03/test-run [--only=camera-bends,stations]
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const checksum=b=>createHash('sha256').update(b).digest('hex')
const base=fileURLToPath(new URL('../',import.meta.url))
process.chdir(base)
const roots=['src','field','dot','tests','scripts','authoring/field/Park01']
function buildId(){
 const sum=createHash('sha256')
 function visit(name){
  if(fs.statSync(name).isDirectory()){
   for(const f of fs.readdirSync(name).sort()){
    if(f.startsWith('.')||f==='node_modules')continue
    visit(name+'/'+f)
   }
  }else if(!name.startsWith('dot/evidence')&&/\.(js|mjs|css|glb)$/.test(name))sum.update(name+'\0'+checksum(fs.readFileSync(name))+'\0')
 }
 for(const s of roots)visit(s)
 return sum.digest('hex')
}
const selections=process.argv.find(s=>s.startsWith('--only='))?.slice(7).split(',')||null
const destination=process.argv.slice(2).find(s=>!s.startsWith('--'))||'QA03/cpu'
const full=process.argv.includes('--full')
const plan=[]
function test(id,...args){plan.push({id,args})}
test('lint','node_modules/eslint/bin/eslint.js','src','scripts','tests','pipeline')
test('verify','field/cli.mjs','verify','Park01')
for(const id of [
 'logic','grid','rig','slots','follow25','dot02','dot03','passages','fieldplay','arrival-zoom','arrivals',
 'brightwater','clock','crown','firmament','fleet','flight','foliage-color','gutter','heath','herbarium','hills','idle','koi','labels','landings',
 'leaf-bed','ledge','lotus','margins','meadow-stream','mulch','passers','penumbra','prune','remember','response',
 'screen','seam','scull','shoots','shore','shrub','silhouettes','sleeves','stations','street-stream',
 'streets','stroll','tea','traveller'
])test(id,'tests/'+id+'.mjs')
test('device-metrics','dot/dot03-device-test.mjs')
test('camera-bends','tests/camera-bends.mjs','--full')
test('first-section','field/dot-yuhu/test.mjs')
test('second-section','field/dot02-yuhu/test.mjs')
test('heritage','field/dot03-heritage/test.mjs','--details','--faces','--furniture','--road-fit','--depth')
test('crossings','dot/dot03-crossings.mjs','--both','--solids','--fallback','--dense','--assert')
const todo=plan.filter(r=>!selections||selections.includes(r.id))
if(selections)assert.equal(todo.length,new Set(selections).size,'Unknown test name')
if(process.argv.includes('--list')){
 for(const {id,args} of todo)console.log(id,'node',args.join(' '))
 console.log(todo.length,'CPU checks, serial')
 process.exit(0)
}
const resolved=path.resolve(destination)
for(const dir of roots){
 const blocked=path.resolve(dir)
 assert(!resolved.startsWith(blocked+path.sep)&&resolved!==blocked,'Choose a scratch output folder')
}
fs.mkdirSync(resolved,{recursive:true})
const report=path.join(resolved,'cpu.json'),state={format:1,node:process.version,build:buildId(),results:[]}
const resume=fs.existsSync(report)?JSON.parse(fs.readFileSync(report,'utf8')):null
if(resume){
 assert.equal(resume.build,state.build,'Source changed. Use a fresh test folder.')
 assert.equal(resume.node,process.version,'Node changed. Use a fresh test folder.')
}
const prior=new Map((resume?.results||[]).map(q=>[q.id,q]))
let failures=0
for(const {id,args} of todo){
 const now=Date.now(),log=path.join(resolved,id+'.log')
 const previous=prior.get(id)
 if(!full&&previous?.status===0&&previous.command===args.join(' ')&&fs.existsSync(log)&&checksum(fs.readFileSync(log))===previous.sha256){
  console.log('REUSED',id)
  state.results.push(previous)
  continue
 }
 const q=spawnSync(process.execPath,args,{cwd:base,maxBuffer:64*1024**2,encoding:'utf8',timeout:420000})
 const raw=[q.stdout,q.stderr,q.error?.message].filter(Boolean).join('\n')
 let text=raw
 // Keep generated text reports portable and avoid recording local names.
 for(const part of [base,path.resolve(base),os.homedir()]){
  if(part&&part.length>2)text=text.replaceAll(part,'<working-tree>/').replaceAll(part.replaceAll('\\','/'),'<working-tree>/')
 }
 const status=q.status??-1
 fs.writeFileSync(log,text)
 const seconds=(Date.now()-now)/1000
 state.results.push({id,command:args.join(' '),seconds,status,sha256:checksum(text)})
 console.log(status?'FAILED':'PASS',id,seconds.toFixed(2)+'s')
 const copy=report+'.part'
 fs.writeFileSync(copy,JSON.stringify(state,null,2)+'\n');fs.renameSync(copy,report)
 if(status)failures++
}
assert.equal(buildId(),state.build,'Source changed during test. Verify in a fresh output folder.')
assert.equal(failures,0,state.results.filter(q=>q.status).map(q=>q.id).join(', '))
console.log('PASS',state.results.length,'serial CPU checks. No browser claims.')

