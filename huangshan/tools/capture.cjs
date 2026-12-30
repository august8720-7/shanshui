// Preserve raw input timestamps and encoded JPEGs before assembly. A
// repeated presentation frame is never counted as a game submission.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {viewport,screencast}=require('./desktop-view.cjs')

module.exports=async function record(page,dir,errors,everyNthFrame=1){
 const session=await page.context().newCDPSession(page)
 const events=[],frames=[]
 const log=event=>{
   events.push({event,index:frames.length})
   console.log(event,frames.length)
 }
 const capture=({sessionId,data,metadata})=>{
   const name='frame-'+String(frames.length).padStart(5,'0')+'.jpg'
   fs.writeFileSync(path.join(dir,name),Buffer.from(data,'base64'),{flag:'wx'})
   frames.push({name,time:metadata.timestamp})
   session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
 }
 session.on('Page.screencastFrame',capture)
 let active=false
 async function start(event){
   assert(!active)
   log(event)
   await session.send('Page.startScreencast',{...screencast,everyNthFrame})
   active=true
 }
 async function stop(){
   if(!active)return
   await session.send('Page.stopScreencast')
   log('cut');active=false
 }
 async function close(){
   try{await stop()}finally{
     session.off('Page.screencastFrame',capture)
     fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify({viewport,events,frames,errors},null,1))
   }
 }
 return {start,stop,log,close}
}
