// Work only inside .build. The test actually regenerates a new world after editing both sources.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {root,ensureTemp,label} from '../pipeline/common.mjs'
const initial=label(process.env.XH_BASE||'R2')
const temp=fs.mkdtempSync(path.join(ensureTemp(),'roundtrip-'))
console.log('Sandbox',temp)
for(const p of ['src','scripts','assets','pipeline','public','tests','package-lock.json','package.json',path.join('authoring','base',initial)]){
 fs.cpSync(path.join(root,p),path.join(temp,p),{recursive:true})
}
fs.symlinkSync(path.join(root,'node_modules'),path.join(temp,'node_modules'),process.platform==='win32'?'junction':'dir')
if(process.env.PROFILE==='studio'||initial.endsWith('HD'))fs.symlinkSync(path.join(root,'masters'),path.join(temp,'masters'),process.platform==='win32'?'junction':'dir')
const load=p=>import(pathToFileURL(path.join(temp,'pipeline',p+'.mjs')))
const {assetLinks,active,hash,job,partFile,sceneFile,baseFile,read,put,catalog}=await load('common')
const {extract,compose}=await load('compose')
const {generate}=await load('generate')
const {publish,unpublish,rollback,verifyPublished}=await load('publish')
const id='su-stele'
put(assetLinks,{schema:catalog.schema,world:catalog.world,assets:{[id]:'study'}})
const seed=extract(initial,id,'fresh')
const part=partFile(id,'study')
job('example.py',{out:part,id,variant:'study'},seed)
const original=compose(initial,'First')
const edited=sceneFile('Edited')
job('../tests/artist.py',{test:'edit',out:edited},original)
const inputs=[baseFile(initial),seed,part,original,edited,assetLinks]
const hashes=inputs.map(hash)
assert.throws(()=>generate(initial),/保留已有文件/)
assert.throws(()=>extract(initial,id,'study'),/保留已有文件/)
assert.throws(()=>compose(initial,'Edited','First'),/保留已有文件/)
generate('next',process.env.PROFILE||'portable')
const newFile=compose('next','Upgraded','Edited')
job('../tests/artist.py',{test:'audit'},newFile)
publish(id,'study',{far:true})
const prev=hash(active)
assert.ok(verifyPublished().assets[id].near.triangles>verifyPublished().assets[id].far.triangles)
unpublish(id)
assert.ok(!read(active).assets[id])
const history=path.join(temp,'authoring/history')
const last=fs.readdirSync(history).sort().at(-1)
rollback(last.slice(0,-5))
assert.equal(hash(active),prev)
assert.deepEqual(inputs.map(hash),hashes)
console.log('PASS regenerated base, retained edits, blocked three overwrites, exported near+far, restored manifest and matched input SHA-256',hashes)
