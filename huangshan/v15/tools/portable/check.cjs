/* Audit the saved HTML, original resources, optional site directory, and QA results.
 * Node built-ins only. This reads files and hashes bytes, it does not execute the site.
 * node tools/check.cjs path/to/Huangshan-Offline.html [--site path/to/site] [--evidence ../evidence] [--strict]
 */
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const p=path.resolve(process.argv[2]||'Huangshan-Offline.html'),root=path.dirname(p)
function flag(key){
 const i=process.argv.indexOf(key);if(i<0)return null
 const v=process.argv[i+1];assert(v&&!v.startsWith('-'),key+' needs a folder');return path.resolve(v)
}
const web=flag('--site'),qa=flag('--evidence')
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const verify=(p,expected,why)=>{
 const f=fs.lstatSync(p);assert(f.isFile()&&!f.isSymbolicLink(),why)
 if(typeof expected==='string')expected={sha256:expected}
 const raw=fs.readFileSync(p)
 if(expected.bytes!=null)assert.equal(raw.length,expected.bytes,why+' file size')
 assert.equal(sha(raw),expected.sha256,why+' SHA256')
 return raw
}
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').trim().replace(/^\uFEFF/,''))
const basic=n=>assert(n&&n===path.basename(n)&&n!=='.'&&n!=='..'&&!/[\\/]/.test(n),'Unsafe file name')
assert(p.endsWith('.html'))
const report=json(p.slice(0,-5)+'.manifest.json')
assert.equal(report.file,path.basename(p),'HTML must retain the original file name')
const h=verify(p,report,'single-file HTML').toString('utf8')
assert(h.includes("default-src 'none'")&&h.includes('Content-Security-Policy'))
const hit=/<script id="package" type="application\/json">([\s\S]+?)<\/script>/.exec(h)
assert(hit,'missing embedded package')
const body=JSON.parse(hit[1])
assert.deepEqual(Object.keys(body.pages),report.pages)
assert.equal(Object.keys(body.assets).length,report.assets)
for(let [file,[kind,data]] of Object.entries(body.assets)){
 basic(file);const expected=report.files[file]
 assert(expected&&kind&&data.length,'missing or empty: '+file)
 const raw=Buffer.from(data,'base64')
 assert.equal(sha(raw),expected.sha256,'embedded bytes: '+file)
 assert.equal(raw.length,expected.bytes,'length: '+file)
}
for(let [name,data] of Object.entries(body.pages)){
 basic(name)
 assert(data.includes('parent.__HUANGSHAN')&&!/<script[^>]*\s+src="\.\//i.test(data),name+' incomplete')
 const refs=data.matchAll(/\[%HS:([A-Za-z0-9._-]+)%\]/g)
 for(const [,ref] of refs)assert(Object.hasOwn(body.assets,ref),'missing dependency '+ref)
}
for(const [name,entry] of Object.entries(report.files)){
 basic(name)
 if(web)verify(path.join(web,name),entry,'source '+name)
}
for(const [name,entry] of Object.entries(report.builder||{})){
 basic(name)
 verify(path.join(__dirname,name),entry,'build tool '+name)
}
let groups=0,frames=0,passed=0
const required=['world','field','ride','ridephone','fallback']
if(qa){
 const modes=fs.readdirSync(qa,{withFileTypes:true}).filter(x=>x.isDirectory()&&x.name.startsWith('file-')).map(x=>x.name.slice(5))
 if(process.argv.includes('--strict'))for(const mode of required)assert(modes.includes(mode),'missing '+mode)
 for(const mode of modes){
   basic(mode)
   const dir=path.join(qa,'file-'+mode),r=json(path.join(dir,'proof.json'))
   assert.equal(mode,r.mode)
   assert.equal(r.pack,report.file)
   assert.equal(r.sha256,report.sha256,mode+' version mismatch')
   assert(r.ok&&r.packed&&r.offline&&!r.external.length&&!r.errors.length&&r.frames.length,mode+' not accepted')
   assert(!r.warnings.some(s=>/INVALID_(?:OPERATION|VALUE|ENUM|FRAMEBUFFER_OPERATION)|OUT_OF_MEMORY|CONTEXT_LOST_WEBGL/.test(s)),mode+' rejected WebGL commands')
   if(mode==='source'||mode==='sourcephone')assert.equal(r.pointCSV,report.files['field-points.csv'].sha256,'point source export mismatch')
   if(mode==='field'||mode==='phone')assert.equal(r.official,report.files['official-original.jpg'].sha256,'official map export mismatch')
   assert(Object.entries(r.checks).length>=r.frames.length,mode+' not enough checks')
   assert.equal(new Set(r.frames.map(f=>f.name)).size,r.frames.length)
   for(const [n,v] of Object.entries(r.checks)){assert(v===true,n);passed++}
   for(const f of r.frames){
      basic(f.name)
      assert(f.overflow<2&&(!f.gl||f.err===0),mode+'/'+f.name+' visible area or WebGL')
      const f1=path.join(dir,f.name+'.jpg')
      if(fs.existsSync(f1)||process.argv.includes('--all-frames'))verify(f1,f.sha256,mode+'/'+f.name)
      frames++
   }
   groups++
 }
 assert(groups>0,'no tests')
}
console.log(JSON.stringify({file:report.file,sha256:report.sha256,bytes:report.bytes,assets:report.assets,pages:report.pages.length,verifiedInputs:web?Object.keys(report.files).length:0,verifiedBuilder:Object.keys(report.builder||{}).length,groups,frames,passed},null,2))

