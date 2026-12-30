// No page is modified. Replay one scene per saved record. With no arguments
// this tests the alarm logic against small, synthetic counter histories.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {assessment,checkSummary}=require('./circuit.cjs')
for(const [scene,counter,n] of [['mountain','nodes',150],['lake','geometries',100]]){
 const stable=Array.from({length:n},(_,i)=>({[counter]:2000+Math.min(i,46),location:[1,2],eye:[0,1,2],listeners:4}))
 const test=rows=>checkSummary(assessment(rows,scene,3,20))
 const early=stable.slice(0,23)
 assert.throws(()=>test(early))
 assert.deepEqual(assessment(early,scene,3,20).initial.review,[counter])
 test(stable)
 // Repeated allocation, late growth, additional retained listeners and
 // camera drift must all fail even if the early history looks plausible.
 assert.throws(()=>test(stable.map((row,i)=>({...row,[counter]:i}))))
 assert.throws(()=>test(stable.map((row,i)=>({...row,[counter]:row[counter]+Math.max(0,i-n+20)}))))
 assert.throws(()=>test(stable.map((row,i)=>({...row,listeners:4+i}))))
 assert.throws(()=>test(stable.map((row,i)=>({...row,eye:[0,i/10,2]}))))
}
console.log('PASS synthetic counter checks')
for(const name of process.argv.slice(2)){
 assert(/^[\w-]+$/.test(name))
 const data=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../.build',name,'cycles.json')))
 if(data.errors.length)console.log(name,'retained original alerts',data.errors)
 assert(data.errors.every(s=>s.includes('重复回到原处后资源仍在增长')))
 const scenes=new Set(data.places.map(q=>q.scene))
 assert(scenes.size)
 for(const scene of scenes){
   const rows=data.places.filter(q=>q.scene===scene&&Number.isInteger(q.nodes))
   assert(rows.length>=23&&rows.every((v,i)=>v.lap===i&&v.at===rows[0].at))
   const report=assessment(rows,scene,3,20)
   console.log(name,scene,rows.length,JSON.stringify(report))
   checkSummary(report)
 }
}
