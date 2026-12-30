/** Build a temporary project, prove separation and stale detection. No writes
 * under the regular authoring tree. Optional --browser runs the GLB smoke test. */
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {ensureTemp,root,env} from '../../pipeline/common.mjs'
const temp=fs.mkdtempSync(path.join(ensureTemp(),'variants-'))
console.log('Sandbox',temp)
for(const p of ['src','public','scripts','assets','tests','package.json','index.html','pipeline','extensions/variants',
 'authoring/assets/su-stele/main.blend','authoring/assets/yuhu-jihong/craft.blend']){
 fs.mkdirSync(path.dirname(path.join(temp,p)),{recursive:true})
 fs.cpSync(path.join(root,p),path.join(temp,p),{recursive:true})
}
fs.writeFileSync(path.join(temp,'TEST-SANDBOX'),'temporary')
for(const n of ['node_modules','masters'])if(fs.existsSync(path.join(root,n)))
 fs.symlinkSync(path.join(root,n),path.join(temp,n),process.platform==='win32'?'junction':'dir')
const load=n=>import(pathToFileURL(path.join(temp,'pipeline',n+'.mjs')))
const {hash,partFile,job,active,read,author}=await load('common')
const {publish,verifyPublished}=await load('publish')
const cli='extensions/variants/make.mjs'
function call(expect,...args){
 const child=spawnSync(process.execPath,args,{cwd:temp,env:{...env,SHOTS:path.join(temp,'proof')},stdio:'inherit'})
 if(child.error)throw child.error
 assert.equal(child.status,expect,args.join(' '))
}
const inputs=[active,partFile('su-stele','main'),partFile('yuhu-jihong','craft')]
const before=inputs.map(hash)
for(const [id,source] of [['su-stele','main'],['yuhu-jihong','craft']]){
 call(0,cli,id,source,'SiteQA')
 const target=partFile(id,'SiteQA')
 const unchanged=hash(target)
 const report=read(path.join(author,'versions',id+'-SiteQA.web.json'))
 assert.equal(report.initialSha256,unchanged)
 assert.equal(report.check.independent,true)
 assert.equal(report.check.modelChanged,false)
 assert.equal(report.made.initial.independent,false)
 for(const level of ['near','far'])assert.equal(report.preview[level].triangles,read(active).assets[id][level].triangles)
 call(1,cli,id,source,'SiteQA')
 assert.equal(hash(target),unchanged)
 assert.deepEqual(inputs.map(hash),before)
 if(id==='su-stele'){
  call(0,cli,id,'SiteQA','--review')
  job('../extensions/variants/test_edit.py',{out:partFile(id,'Moved')},target)
  call(2,cli,id,'Moved','--review')
  call(0,cli,id,'Moved','Synced','--sync','--far','.24')
  const result=read(path.join(author,'versions',id+'-Synced.web.json'))
  assert.ok(result.preview.near.triangles>result.preview.far.triangles)
  assert.ok(result.made.far.modifiers>0&&result.check.independent&&!result.check.modelChanged)
  job('../tests/contacts.py',{out:partFile(id,'Height')},target)
  call(0,cli,id,'Height','WithContacts')
  const nav=read(path.join(author,'versions',id+'-WithContacts.web.json')).preview
  assert.deepEqual(nav.near.navigation,nav.far.navigation)
  assert.deepEqual([nav.far.navigation.floors,nav.far.navigation.posts],[2,1])
 }
}
assert.deepEqual(inputs.map(hash),before)
for(const id of ['su-stele','yuhu-jihong'])publish(id,'SiteQA',{far:true})
verifyPublished()
assert.deepEqual(inputs.slice(1).map(hash),before.slice(1))
if(process.argv.includes('--browser'))call(0,'tests/smoke.mjs','models')
console.log('PASS independent web layers, non-overwrite, 4 mm edit indicator, rebuilt static LODs, walking data, preview, GLB and local selection')
