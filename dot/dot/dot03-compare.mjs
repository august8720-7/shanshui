// Build a redistributable private comparison, from unaltered browser output.
// Example: node dot/dot03-compare.mjs QA03/base QA03/after exports/WestLake-Dot03-51Views.html QA03/pairs.json
import fs from 'node:fs'
import {notes} from './dot03-notes.mjs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {districts,shots,sky,season,lens} from './dot03-shots.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const [a='QA03/base',b='QA03/after',html='exports/WestLake-Dot03-51Views.html',out='QA03/pairs.json',flag]=process.argv.slice(2)
assert.ok(!flag||flag==='--fixture')
const fixture=flag==='--fixture'
if(fixture)assert.ok([html,out].every(x=>path.resolve(x).startsWith(path.resolve('QA03')+path.sep)))
const metadata=d=>{
 const row=JSON.parse(fs.readFileSync(path.join(d,'report.json'),'utf8'))
 assert.deepEqual(row.errors,[])
 assert.deepEqual(row.plan,shots.map(s=>s.key))
 assert.equal(row.results.length,51)
 return row.results
}
const A=metadata(a),B=metadata(b)
const audit=[],data=[],payload=[]
for(const [i,s] of shots.entries()){
 const p=A[i],r=B[i],work=notes[s.anchor]
 assert.ok(work?.length===3&&work.every(v=>typeof v==='string'&&v.length>=16),'Editor notes: '+s.anchor)
 for(const k of ['input','origin','lens','mode','follow','sky','season','pixel','file'])assert.deepEqual(p[k],r[k],s.key+' changed '+k)
 assert.deepEqual(p.active.toSorted(),r.active.toSorted(),s.key+' changed primary assets')
 assert.equal(p.file,s.url+'.jpg')
 const sums=[],lengths=[]
 for(const [v,d,j] of [[p,a,'a'],[r,b,'b']]){
  assert.equal(v.glErr,0);assert.deepEqual(v.errors,[])
  assert.deepEqual(v.pixel,[1440,900])
  assert.ok(v.lens.length===8&&v.lens.every(Number.isFinite))
  const bytes=fs.readFileSync(path.join(d,p.file))
  assert.equal(v.bytes,bytes.length)
  assert.ok(bytes.length>4000&&bytes.readUInt16BE(0)===0xffd8&&bytes.readUInt16BE(bytes.length-2)===0xffd9)
  sums.push(createHash('sha256').update(bytes).digest('hex'))
  lengths.push(bytes.length)
  payload.push('<script type="image/jpeg" id="image'+i+j+'">'+bytes.toString('base64')+'</script>')
 }
 const same=sums[0]===sums[1]
 audit.push({...s,work,origin:p.origin,lens:p.lens,sky:p.sky,season:p.season,mode:p.mode,follow:p.follow,active:p.active.toSorted(),file:p.file,pixel:p.pixel,bytes:lengths,sha256:sums,identical:same})
 data.push({...s,work,sky:sky[p.sky],time:p.sky,season:season[p.season],lens:lens(p),sums,identical:same})
}
if(!fixture)assert.ok(audit.filter(x=>!x.identical).length>=31,'Insufficient unique captures')
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c').replaceAll('>','\\u003e')
const template=fs.readFileSync('dot/dot03-viewer.html','utf8')
for(const key of ['__METADATA__','__PAIRS__'])assert.equal(template.split(key).length,2)
const code=template.replace('__METADATA__',()=>json({districts,data,fixture})).replace('__PAIRS__',()=>payload.join('\n'))
for(const s of [html,out]){assert.ok(!fs.existsSync(s),'Use a new destination: '+s);fs.mkdirSync(path.dirname(s),{recursive:true})}
fs.writeFileSync(html,code,{flag:'wx'})
fs.writeFileSync(out,JSON.stringify({format:1,fixture,capture:'WebGL2 1440 × 900, high quality, t=13.5, canvas JPEG 0.94, raw bytes',versions:['Dot02','Dot03'],pairs:audit},null,2)+'\n',{flag:'wx'})
console.log('PASS',audit.length,'matched exposures; identical',audit.filter(v=>v.identical).length,'size',fs.statSync(html).size)

