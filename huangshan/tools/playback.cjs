// Run against the actual delivered file, separately from browser timing.
// Decoder errors, silent tracks, duplicate frames, abrupt changes and local
// reversals are measured on presentation frames. Cuts need human judgement.
const {execFileSync,spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {viewport}=require('./desktop-view.cjs')
const [tag,movie]=process.argv.slice(2)
assert(tag&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const input=path.resolve(movie)
const tool=(name,args)=>execFileSync(name,args,{windowsHide:true,encoding:'utf8',maxBuffer:24*1024*1024})
const seconds=(q,n)=>+(q/n).toFixed(4)
function checkClock(pts){
 const base=path.dirname(input)
 if(!fs.existsSync(path.join(base,'film.json')))return null
 const json=name=>JSON.parse(fs.readFileSync(path.join(base,name+'.json'),'utf8'))
 const {frames,events}=json('presentation')
 const {plan,rate}=json('film')
 let offset=0
 const takes=[]
 for(const {first,last,output,name} of plan){
   const take={name,at:pts[offset],source:last-first+1,shown:0,maxLeadMs:0,maxLagMs:0,actions:[]}
   for(const [j,i] of output.entries()){
     assert(i>=first&&i<=last&&(!j||i>=output[j-1]))
     const t=pts[offset+j]
     assert(Math.abs(t-(offset+j)/rate)<.000002,'video time discontinuity')
     if(j&&i===output[j-1])continue
     const lag=(t-take.at-(frames[i].time-frames[first].time))*1000
     take.shown++
     take.maxLeadMs=Math.max(take.maxLeadMs,-lag)
     take.maxLagMs=Math.max(take.maxLagMs,lag)
     assert(Math.abs(lag)<=500/rate+.002,'early or late image at '+t)
   }
   for(const e of events.filter(q=>q.index>=first&&q.index<=last&&q.event!=='cut')){
     const j=output.findIndex(i=>i>=e.index)
     take.actions.push({event:e.event,index:e.index,at:pts[offset+j]})
   }
   assert.equal(output.at(-1),last)
   takes.push(take)
   offset+=output.length
 }
 assert.equal(offset,pts.length)
 return takes
}
async function main(){
 const movie=JSON.parse(tool('ffprobe',['-v','error','-show_entries',
  'stream=index,codec_type,codec_name,width,height,r_frame_rate,pix_fmt,nb_frames,duration:format=duration,size:frame=best_effort_timestamp_time',
  '-of','json',input]))
 const [v]=movie.streams
 assert.equal(movie.streams.length,1)
 assert(v.codec_type==='video'&&v.codec_name==='h264'&&['yuv420p','yuvj420p'].includes(v.pix_fmt))
 assert(v.width===viewport.width&&v.height===viewport.height)
 const pts=movie.frames.map(f=>Number(f.best_effort_timestamp_time))
 assert(pts.length===Number(v.nb_frames)&&pts.length>100)
 const gaps=pts.slice(1).map((k,i)=>k-pts[i])
 assert(gaps.every(n=>n>0))
 const w=256,h=144,size=w*h
 const pipe=spawn('ffmpeg',['-v','error','-nostdin','-xerror','-threads','3','-i',input,'-an',
   '-vf','scale=256:144:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','pipe:1'],
   {windowsHide:true,stdio:['ignore','pipe','inherit']})
 const done=once(pipe,'close')
 const blank=[],frames=[],holds=[]
 let carry=Buffer.alloc(0),last,prior,from=0
 const duration=n=>+pts[n].toFixed(3)
 function held(end){
   if(end>from&&pts[end]-pts[from]>.24)holds.push({from,end,at:duration(from),seconds:duration(end)-duration(from)})
 }
 for await(const chunk of pipe.stdout){
   const q=carry.length?Buffer.concat([carry,chunk]):chunk
   let offset=0
   while(offset+size<=q.length){
     const view=q.subarray(offset,offset+size),index=frames.length
     let sum=0,sqr=0,delta=0,reversal=0,big=0
     for(let i=0;i<size;i++){
       const b=view[i]
       sum+=b;sqr+=b*b
       if(!last)continue
       const d=Math.abs(b-last[i]);delta+=d
       if(d>29)big++
       if(prior)reversal+=.5*(d+Math.abs(last[i]-prior[i])-Math.abs(b-prior[i]))
     }
     const mean=sum/size,std=Math.sqrt(Math.max(0,sqr/size-mean*mean))
     if(std<3||mean<4||mean>251)blank.push(index)
     if(delta/size>.025){held(index-1);from=index}
     frames.push({index,at:duration(index),mean:seconds(sum,size),stdev:+std.toFixed(2),
       change:seconds(delta,size),portion:seconds(big,size),reversal:seconds(reversal,size)})
     prior=last;last=view;offset+=size
   }
   carry=q.subarray(offset)
 }
 assert.equal((await done)[0],0)
 assert.equal(carry.length,0)
 assert.equal(frames.length,pts.length)
 held(frames.length-1)
 const pick=k=>{
   const top=[]
   for(const q of [...frames].sort((a,b)=>b[k]-a[k])){
     if(top.every(p=>Math.abs(p.at-q.at)>.48))top.push(q)
     if(top.length===10)break
   }
   return top
 }
 const report={file:path.basename(input),video:v,frames:frames.length,seconds:+movie.format.duration,
   bytes:+movie.format.size,minStep:Math.min(...gaps),maxStep:Math.max(...gaps),
   blank,holds:holds.sort((a,b)=>b.seconds-a.seconds).slice(0,20),changes:pick('change'),reversals:pick('reversal'),takes:checkClock(pts)}
 const save=(file,data)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(data,null,1))
 save('scan.json',frames);save('delivery.json',report)
 console.log(path.basename(input),v.width,v.height,v.r_frame_rate,frames.length,report.seconds,'blank',blank.length)
 const step=report.seconds/24
 tool('ffmpeg',['-n','-v','error','-nostdin','-threads','3','-i',input,'-vf',
   'fps=1/'+step+':round=up,scale=384:216:flags=lanczos,tile=4x6','-frames:v','1','-q:v','2',path.join(dir,'overview.jpg')])
 assert.deepEqual(blank,[],'uniform video frames, inspect scan.json')
}
main().catch(e=>{console.error(e);process.exitCode=1})
