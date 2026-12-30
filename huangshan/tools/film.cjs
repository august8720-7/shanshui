// Resample by captured presentation timestamps. Between two recording
// sessions discard only the out-of-band events that arrived after stop.
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')

// Round when a captured frame first appears, rather than switching at
// the midpoint of the gap before it. During a long loading pause the
// previous frame must stay on screen until the next one actually exists.
function planVideo({events,frames,errors},rate){
  assert(Number.isInteger(rate)&&rate>0)
  assert(!errors.length)
  const plan=[]
  let first=null
  for(const event of events){
    if(event.event!=='cut'){
      first??=event
      continue
    }
    assert(first&&event.index>first.index)
    const start=frames[first.index].time,stop=frames[event.index-1].time
    let i=first.index
    const clip={name:first.event,first:i,last:event.index-1,seconds:stop-start,output:[],maxLeadMs:0,maxLagMs:0}
    for(let f=0;f<=Math.round((stop-start)*rate);f++){
      while(i+1<event.index&&Math.round((frames[i+1].time-start)*rate)<=f)i++
      if(clip.output.at(-1)!==i){
        const delay=(f/rate-(frames[i].time-start))*1000
        assert(Math.abs(delay)<=500/rate+1e-5)
        clip.maxLeadMs=Math.max(clip.maxLeadMs,-delay)
        clip.maxLagMs=Math.max(clip.maxLagMs,delay)
      }
      clip.output.push(i)
    }
    assert.equal(clip.output.at(-1),clip.last)
    clip.distinct=new Set(clip.output).size
    plan.push(clip)
    first=null
  }
  assert(!first&&plan.length>0)
  return plan
}

async function film(dir,name='tour.mp4',rate=60,out=dir){
  const timeline=require('./sequence.cjs')(dir)
  const {frames}=timeline
  const plan=planVideo(timeline,rate)
  const list=plan.flatMap(c=>c.output)
  const target=path.join(out,name)
  fs.mkdirSync(out,{recursive:true})
  for(const f of [target,path.join(out,'presentation.json'),path.join(out,'film.json')])
    assert(!fs.existsSync(f),'choose a new render destination')
  const ff=spawn('ffmpeg',['-n','-hide_banner','-loglevel','error','-nostdin','-f','image2pipe','-framerate',String(rate),'-c:v','mjpeg','-i','pipe:0',
    '-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
    '-c:v','libx264','-crf','18','-threads','5','-preset','fast','-pix_fmt','yuv420p',
    '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-movflags','+faststart',target],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const complete=once(ff,'close')
  ff.stdin.on('error',()=>{})
  let previous,bytes
  for(const index of list){
    if(previous!==index){
      bytes=fs.readFileSync(path.join(dir,frames[index].name));previous=index
    }
    if(!ff.stdin.write(bytes))await once(ff.stdin,'drain')
  }
  ff.stdin.end()
  assert.equal((await complete)[0],0)
  fs.writeFileSync(path.join(out,'presentation.json'),JSON.stringify(timeline,null,1),{flag:'wx'})
  fs.writeFileSync(path.join(out,'film.json'),JSON.stringify({rate,duration:list.length/rate,plan},null,1),{flag:'wx'})
  console.log('Video',list.length,rate,list.length/rate)
}
module.exports=film
module.exports.planVideo=planVideo
if(require.main===module)film(path.resolve(__dirname,'../.build',process.argv[2]),process.argv[3])
  .catch(e=>{console.error(e);process.exitCode=1})
