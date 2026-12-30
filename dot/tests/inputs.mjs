// Release check for an unmodified checkout. After making your own edits,
// run npm test instead. This test detects drift; it never updates any lock.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {author,root,read,ensure,hash,folderDigest} from '../pipeline/common.mjs'
import {verifyCache} from '../pipeline/cache.mjs'
import {base} from '../pipeline/compose.mjs'
import {verifyPublished} from '../pipeline/publish.mjs'
import {resources} from '../scripts/runtime-files.mjs'
const release=read(path.join(root,'assets/release.json'))
const cache=read(path.join(verifyCache(release.geometry),'inputs.json'))
assert.equal(cache.source,folderDigest(['src','scripts/bake.mjs','scripts/studio.mjs','assets/slots.json','package-lock.json']))
const converter=folderDigest(['scripts/blend.py','scripts/blender_materials.py','scripts/highres.py','pipeline'])
for(const [tag,name] of [[release.base,release.assembly],[release.studio,release.studioAssembly]]){
 if(tag===release.studio&&!fs.existsSync(path.join(author,'base',tag)))continue
 const dir=path.dirname(base(tag))
 const f=read(path.join(dir,'release.json'))
 assert.equal(f.tag,tag)
 assert.equal(f.inputs.converter,converter)
 assert.equal(f.inputs.cache,release.geometry)
 assert.deepEqual(f.inputs.files,cache.files)
 ensure(path.join(author,'scenes',name+'.blend'))
 console.log('PASS source, frozen inputs and generated base',tag)
}
const history=path.join(author,'history')
for(const h of fs.readdirSync(history)){
 if(h.endsWith('.json'))verifyPublished(read(path.join(history,h)))
}
verifyPublished()
for(const tag of release.webMaterialPacks)resources(tag)
for(const [key,s] of Object.entries(read(path.join(root,'checks/replay.json')))){
 assert.equal(s.sha256,s.reference)
 assert.equal(s.reference,hash(path.join(root,'public',key)))
}
console.log('PASS master-derived textures, lake data, GIS replay, active manifest and GLB rollback files')
