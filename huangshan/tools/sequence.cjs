// The browser encodes frames in parallel. A JPEG can arrive earlier than
// its neighbour while the browser's own presentation clock is monotone.
// Keep the original journal and filenames; order only within one take.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
module.exports=function timeline(dir){
 const source=JSON.parse(fs.readFileSync(path.join(dir,'frames.json')))
 const {events,frames}=source
 const order=frames.slice(),swaps=[]
 let start
 for(const {event,index} of events){
   if(event!=='cut'){start??=index;continue}
   assert(start!=null&&index>start)
   const section=frames.slice(start,index)
   for(const [j,f] of section.entries()){
     assert(Number.isFinite(f.time))
     if(j&&f.time<section[j-1].time)swaps.push([start+j-1,start+j])
   }
   section.sort((a,b)=>a.time-b.time)
   for(let j=0;j<section.length;j++)order[start+j]=section[j]
   start=null
 }
 assert(start==null)
 const result={...source,frames:order,arrivalInversions:swaps}
 return result
}
