import {rng,clamp,sin} from './math.js'
// Synthesized soundscape. The browser's audio context is created only after a user gesture.
export class Soundscape{
 constructor(){this.enabled=false;this.r=rng(14416);this.chirp=0;this.quiet=false}
 init(){
  if(this.ctx)return
  const ctx=new (window.AudioContext||window.webkitAudioContext)();this.ctx=ctx
  const mast=ctx.createGain();mast.connect(ctx.destination);mast.gain.value=0;this.master=mast
  const n=ctx.sampleRate*5,buf=ctx.createBuffer(2,n,ctx.sampleRate)
  this.buffer=buf
  for(let i=0;i<2;i++){
   const data=buf.getChannelData(i)
   for(let j=0;j<n;j++)data[j]=this.r(-1,1)
  }
  const loop=(hz,gain,q=1)=>{
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain()
   src.buffer=buf;src.loop=true;filter.type='bandpass';filter.Q.value=q;filter.frequency.value=hz;volume.gain.value=gain
   src.connect(filter);filter.connect(volume);volume.connect(mast);src.start(0,this.r(0,3))
   return volume
  }
  this.wind=loop(320,.06);this.water=loop(790,.036,1.43);this.air=loop(2800,.012,.85)
 }
 async toggle(){
  this.init()
  if(this.ctx.state==='suspended')await this.ctx.resume()
  this.enabled=!this.enabled;this.sync()
  if(this.enabled){this.bird();this.chirp=this.ctx.currentTime+2.9}
  return this.enabled
 }
 sync(){
  if(this.ctx)this.master.gain.setTargetAtTime(this.enabled&&!this.quiet?.62:0,this.ctx.currentTime,.11)
 }
 tone(freq,to,duration,amp,start,type='sine',pan=0){
  if(!this.enabled)return
  const c=this.ctx,n=c.createOscillator(),vol=c.createGain()
  n.type=type;n.frequency.setValueAtTime(freq,start);n.frequency.exponentialRampToValueAtTime(to,start+duration)
  vol.gain.setValueAtTime(.00001,start);vol.gain.exponentialRampToValueAtTime(amp,start+Math.min(.029,duration*.23))
  vol.gain.exponentialRampToValueAtTime(.00002,start+duration)
  const stereo=c.createStereoPanner();stereo.pan.value=pan
  n.connect(vol);vol.connect(stereo);stereo.connect(this.master);n.start(start);n.stop(start+duration+.03)
 }
 bell(){
  if(!this.enabled)return
  const now=this.ctx.currentTime
  for(const [k,t] of [[.5,.051],[1,.116],[1.006,.052],[1.51,.08],[2.05,.038],[2.71,.026],[3.16,.016],[4.31,.012]]){
   this.tone(178*k,176*k,Math.max(2,12-2*k),t,now)
  }
 }
 bird(){
  const now=this.ctx.currentTime,pan=this.r(-.9,.9),base=this.r(1300,2350)
  for(let j=0;j<this.r(2,5);j++){
   const p=now+j*.195
   this.tone(base,base*1.32,.132,.016,p,'sine',pan)
   this.tone(base*1.31,base*.94,.087,.008,p+.083,'sine',pan)
  }
 }
 noise(hz,level,duration){
  const c=this.ctx,t=c.currentTime,src=c.createBufferSource(),g=c.createGain(),filter=c.createBiquadFilter()
  src.buffer=this.buffer;filter.type='lowpass';filter.frequency.value=hz
  g.gain.setValueAtTime(.00002,t);g.gain.exponentialRampToValueAtTime(level,t+.021)
  g.gain.exponentialRampToValueAtTime(.00001,t+duration)
  src.connect(filter);filter.connect(g);g.connect(this.master);src.start(t,this.r(0,3));src.stop(t+duration+.024)
 }
 update(ex,sky){
  if(!this.enabled||this.quiet)return
  const now=this.ctx.currentTime,boat=ex.mode==='boat',night=sky==='night'
  this.water.gain.setTargetAtTime((.035+.011*sin(now*1.47)+.007*sin(now*2.12))*(boat?2.56:1),now,.15)
  this.wind.gain.setTargetAtTime(.05+.021*sin(now*.268),now,.48)
  if(ex.mode==='walk'&&ex.speed>.1){
   if(now>this.lastStep||!this.lastStep){
    this.noise(this.r(344,701),.128,.234)
    this.lastStep=now+clamp(1.15/ex.speed,.207,.49)
   }
  }
  if(now>this.chirp){
   if(night)this.tone(3817,3894,.186,.004,now,'sine',this.r(-.8,.8))
   else if(ex.mode==='walk')this.bird()
   if(boat)this.noise(1870,.074,1.25)
   this.chirp=now+(boat?2.1:this.r(3.8,11))
  }
 }
}
