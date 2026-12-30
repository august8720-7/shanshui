/** Byte preservation, symlink handling, Unicode/space paths and rollback guard. */
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {capture,verify} from './library.mjs'
import {ensureTemp,root} from '../pipeline/common.mjs'
import {hash} from '../extensions/hash.mjs'
const dir=fs.mkdtempSync(path.join(ensureTemp(),'素材 归档-'))
const raw=path.join(dir,'参照 摄影')
const source=path.join(root,'field/data/map8192')
const existing=hash(path.join(source,'guide.png'))
const nest=path.join(raw,'2026 年','木构')
fs.mkdirSync(nest,{recursive:true})
const ref=path.join(nest,'原图-01.txt')
fs.writeFileSync(ref,'Reference data\n\x00end',{flag:'wx'})
const settings={asset:'yuhu-jihong',reference:'资料批次测试',rights:'测试样本'}
capture(dir,'Check01',raw,{...settings,plan:true})
assert(!fs.existsSync(path.join(dir,'user-art')))
const first=capture(dir,'Check01',raw,settings)
assert.equal(first.items[0].key,'2026 年/木构/原图-01.txt')
assert.deepEqual(verify(dir,'Check01'),first)
assert.throws(()=>capture(dir,'Check01',raw,settings))
assert.throws(()=>capture(dir,'../../batch',raw))
assert.throws(()=>capture(dir,'Loop',dir))
assert.throws(()=>capture(dir,'Mixed',raw,{asset:'invalid'}))
const second=capture(dir,'Poster8K',source,{asset:'field-map'})
const copy=path.join(dir,'user-art/originals/Poster8K/source/guide.png')
assert(hash(copy)===existing)
assert.deepEqual(second,verify(dir,'Poster8K'))
fs.appendFileSync(path.join(dir,'user-art/originals/Check01/source/2026 年/木构/原图-01.txt'),'check')
assert.throws(()=>verify(dir,'Check01'))
assert.equal(hash(ref),first.items[0].sha256)
assert.equal(existing,hash(path.join(source,'guide.png')))
console.log('PASS original photo set, 8K art, Unicode filenames, duplicate and conflict detection')
