// Compare actual adjacent browser frames. Scores are flags for visual review,
// not a promise that either a quick turn or a masked frame is a defect.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const sharp=require('../../dot/node_modules/sharp')
const dir=path.resolve(__dirname,'../.build',process.argv[2])
const file=n=>path.join(dir,n)
const {events,frames,errors,viewport,arrivalInversions}=require('./sequence.cjs')(dir)
const summary=[]
async function main(){
 assert.deepEqual(errors,[])
 const proof={frames:frames.length,arrivalInversions,intervals:0,triples:0,cuts:0,extra:0,zeroTime:0,disabled:[],boundaries:[]}
 let prior,prev
 for(let j=0;j<events.length;j++){
   const {event,index}=events[j]
   const end=events[j+1]?.index??frames.length
   if(event==='cut'){
     proof.cuts++
     proof.extra+=end-index
     prior=prev=null
     continue
   }
   if(end<=index)proof.disabled.push(event)
   let at=index,largest=-1,flash=0,flashAt=0
   const joined=!!prev
   const scores=[]
   for(let i=index;i<end;i++){
     const input=sharp(file(frames[i].name))
     if(viewport){
       const m=await input.metadata()
       assert.equal(m.width,viewport.width,frames[i].name)
       assert.equal(m.height,viewport.height,frames[i].name)
     }
     const cur=await input.resize(256,144).greyscale().raw().toBuffer()
     if(prev){
       proof.intervals++
       if(prior)proof.triples++
       let delta=0,reversal=0
       for(let k=0;k<cur.length;k++){
         delta+=Math.abs(cur[k]-prev[k])
         if(prior)reversal+=Math.max(0,Math.abs(prev[k]-cur[k])+Math.abs(prev[k]-prior[k])-Math.abs(prior[k]-cur[k]))*.5
       }
       const gap=(frames[i].time-frames[i-1].time)*1e3
       assert(Number.isFinite(gap)&&gap>=0,'timestamp '+i)
       if(!gap)proof.zeroTime++
       scores.push([i,delta/cur.length,reversal/cur.length,gap])
       if(i===index)proof.boundaries.push({event,from:i-1,to:i,change:delta/cur.length,flash:reversal/cur.length,gap})
       if(delta/cur.length>largest){largest=delta/cur.length;at=i}
       if(reversal/cur.length>flash){flash=reversal/cur.length;flashAt=i}
     }
     prior=prev;prev=cur
   }
   if(!scores.length)continue
   const median=scores.map(r=>r[1]).sort((a,b)=>a-b)[Math.floor(scores.length*.5)]
   const row={event,index,end,frames:end-index,seconds:frames[end-1].time-frames[index].time,
     median,largest,at,flash,flashAt,maxRecordedGap:Math.max(...scores.map(r=>r[3]))}
   summary.push(row);console.log(event,row.frames,at,largest.toFixed(2),flashAt,flash.toFixed(2))
   fs.writeFileSync(file(event+'-samples.json'),JSON.stringify(scores))
   const layers=[]
   for(const [r,center] of [at,flashAt||at].entries())for(let k=0;k<5;k++){
     const q=Math.max(0,index-(joined?2:0),Math.min(end-1,center-2+k))
     const input=await sharp(file(frames[q].name)).resize(336,189).jpeg({quality:93}).toBuffer()
     layers.push({input,left:k*336,top:r*189})
   }
   await sharp({create:{width:1680,height:378,channels:3,background:'#18352e'}}).composite(layers)
     .jpeg({quality:93}).toFile(file(event+'-review.jpg'))
 }
 fs.writeFileSync(file('motion.json'),JSON.stringify(summary,null,2))
 fs.writeFileSync(file('continuity.json'),JSON.stringify(proof,null,2))
 assert.deepEqual(proof.disabled,[])
 assert.equal(proof.intervals,frames.length-proof.cuts-proof.extra)
 assert.equal(proof.triples,proof.intervals-proof.cuts)
 console.log('Checked consecutive recordings',proof.intervals,proof.triples)
}
main().catch(e=>{console.error(e);process.exitCode=1})
