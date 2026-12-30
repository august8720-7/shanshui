/** Workset and multi-asset selection test. All write operations use an
 * isolated scratch checkout. The original public/models selection must match. */
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {env,root,ensureTemp,read,active,label} from '../pipeline/common.mjs'
import {hash} from './hash.mjs'
const tag=label(process.argv[2]||'Stone02')
const original=hash(active)
const dir=fs.mkdtempSync(path.join(ensureTemp(),'workset-'))
console.log('Sandbox',dir)
const starter='Tour-'+tag
const world=path.join(dir,'authoring/scenes')
const parts=path.join(dir,'authoring/assets')
const source=path.join(world,starter+'.blend')
for(const part of ['pipeline','src','extensions','assets','scripts','public','package.json','package-lock.json','index.html','vite.config.js','authoring/assets',
 'authoring/base/R2HD','authoring/base/R2','authoring/websets/'+tag,'authoring/scenes/'+starter+'.blend','authoring/links.json']){
 const dest=path.join(dir,part)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.cpSync(path.join(root,part),dest,{recursive:true})
}
for(const dep of ['node_modules','masters'])fs.symlinkSync(path.join(root,dep),path.join(dir,dep),process.platform==='win32'?'junction':'dir')
function test(status,...cmd){
 const child=spawnSync(process.execPath,cmd,{cwd:dir,stdio:'inherit',env})
 if(child.error)throw child.error
 assert.equal(child.status,status,cmd.join(' '))
}
const work='extensions/work.mjs'
const edition='extensions/edition.mjs'
const cfg=path.join(dir,'authoring/worksets')
const value=path.join(dir,'public/models/active.json')
const before=hash(source)
test(0,work,'GroupA','--from',starter)
const first=read(path.join(cfg,'GroupA/work.json'))
assert.equal(Object.keys(first.files).length,8)
for(const [id,item] of Object.entries(first.files)){
 assert(item.copy)
 assert.equal(hash(path.join(dir,item.source)),hash(path.join(parts,id,'GroupA.blend')))
 assert.equal(hash(path.join(dir,item.target)),item.sha256)
}
assert.equal(read(path.join(cfg,'GroupA/after.json')).cutMarkers,10)
const firstAssembly=hash(path.join(world,'GroupA.blend'))
const desk='extensions/desk.mjs'
test(0,desk,'list')
test(0,desk,'show','GroupA')
const deskInput=spawnSync(process.execPath,[desk,'menu','@latest'],{input:'L\n1\nB\nN\nS\n1\nN\nQ\n',encoding:'utf8',env,cwd:dir})
assert.equal(deskInput.status,0,deskInput.stderr)
assert.match(deskInput.stdout,/XH_MODEL/)
const selectionPath=path.join(cfg,'GroupA/selection.json')
const startSelection=read(selectionPath)
startSelection.assets['su-yadi'].near=102
fs.writeFileSync(selectionPath,JSON.stringify(startSelection))
test(1,work,'GroupA','--from',starter)
test(1,work,'Conflict','--from','GroupA','--only','leifeng')
test(0,work,'GroupB','--from','GroupA','--base','R2','--only','su-yadi,yuhu-jihong')
const selection=read(path.join(cfg,'GroupB/selection.json')).assets
for(const [k,r] of Object.entries(selection)){
 assert.equal(r.variant,['su-yadi','yuhu-jihong'].includes(k)?'GroupB':'GroupA')
}
assert.equal(read(path.join(cfg,'GroupB/after.json')).base,'R2')
assert.equal(selection['su-yadi'].near,102)
test(1,work,'BadSync','--from','GroupA','--only','su-yadi','--sync','su-stele')
test(0,work,'GroupC','--from','GroupB','--sync','su-yadi')
const third=read(path.join(cfg,'GroupC/work.json'))
assert.equal(third.files['su-yadi'].sync,true)
assert.notEqual(third.files['su-yadi'].sha256,third.files['su-yadi'].sourceSha256)
assert.equal(third.files['su-yadi'].sourceSha256,hash(path.join(parts,'su-yadi','GroupB.blend')))
assert.equal(third.files['su-yadi'].sha256,hash(path.join(parts,'su-yadi','GroupC.blend')))
assert.equal(read(path.join(cfg,'GroupC/after.json')).cutMarkers,10)
// One-item export exercises source inventory, reload, packaged runtime and rollback.
const set=read(path.join(cfg,'GroupC/selection.json'))
set.assets={'su-yadi':set.assets['su-yadi']}
fs.writeFileSync(path.join(cfg,'GroupC/selection.json'),JSON.stringify(set))
test(0,desk,'preview','GroupC','FirstLook','light')
assert(fs.statSync(path.join(dir,'exports/FirstLook.html')).size>10000000)
test(1,desk,'preview','GroupC','FirstLook','light')
// An edition with one part must leave the other seven actual links alone.
test(0,edition,'compose','FirstLook','R2','PartialUpdate','--from','GroupA')
test(0,work,'AfterUpdate','--from','PartialUpdate','--no-copy')
const partial=read(path.join(cfg,'AfterUpdate/after.json'))
assert.equal(partial.cutMarkers,10)
for(const [key,r] of Object.entries(partial.links))assert.equal(r.variant,key==='su-yadi'?'GroupC':'GroupA')
test(0,'extensions/dependencies.mjs','write','Local','authoring/worksets/GroupC/selection.json')
test(0,'extensions/dependencies.mjs','check','Local')
test(1,'extensions/dependencies.mjs','write','Local','authoring/worksets/GroupC/selection.json')
fs.appendFileSync(path.join(parts,'su-yadi','GroupC.blend'),'test-only edit in disposable checkout')
test(1,'extensions/dependencies.mjs','check','Local')
test(1,edition,'verify','FirstLook','--check-source')
test(0,edition,'verify','FirstLook')
assert.equal(hash(path.join(world,'GroupA.blend')),firstAssembly)
assert.equal(hash(source),before)
assert.equal(hash(value),original)
test(0,edition,'activate',tag)
const next=read(value)
assert.equal(Object.keys(next.assets).length,8)
assert.notEqual(hash(value),original)
const history=path.join(dir,'authoring/history')
const saved=fs.readdirSync(history).find(p=>/^\d{17}\.json$/.test(p))
assert(saved)
test(0,'pipeline/cli.mjs','restore',saved.slice(0,-5))
assert.equal(hash(value),original)
// A corrupt source GLB must abort before replacing the active manifest.
const file=path.join(dir,'authoring/websets',tag,next.assets['su-yadi'].far.path)
fs.appendFileSync(file,'fixture on disposable copy')
test(1,edition,'activate',tag)
assert.equal(hash(value),original)
assert.equal(hash(active),original)
console.log('PASS clone eight independent assets, selective second revision, upgraded world, ten cuts, non-overwrite, activation and restore, damaged GLB rejection')
