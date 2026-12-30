// Labels are drawn using original vector art and the same type as the HUD.
// Render order: web scene, fade, opaque/alpha title strip. No post camera warps.
import path from 'node:path'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
const dir=path.resolve(process.env.SHOTS||'../scratch/film')
const out=path.resolve(process.argv[2]||'../delivery/西湖漫游.mp4')
const {fps,width,height,seq}=JSON.parse(fs.readFileSync(path.join(dir,'timeline.json')))
const folder=path.join(dir,'titles')
fs.mkdirSync(folder,{recursive:true})
fs.mkdirSync(path.dirname(out),{recursive:true})
GlobalFonts.registerFromPath(path.resolve('public/fonts/brush.ttf'),'Brush')
const scale=height/1080
const h=Math.ceil(288*scale/2)*2
const serif='"Noto Serif CJK SC","Songti SC","STSong","Microsoft YaHei",serif'
const sans='"Noto Sans CJK SC","Microsoft YaHei","PingFang SC",sans-serif'
function strip(index,amp){
 const [label,,,name]=seq[index]
 const canvas=createCanvas(width,h)
 const g=canvas.getContext('2d')
 g.scale(scale,scale)
 const W=width/scale
 const grad=g.createLinearGradient(0,0,0,288)
 grad.addColorStop(0,'rgba(10,26,31,0)')
 grad.addColorStop(.37,'rgba(10,26,31,.096)')
 grad.addColorStop(.71,'rgba(10,26,31,.292)')
 grad.addColorStop(1,'rgba(10,26,31,.48)')
 g.fillStyle=grad;g.fillRect(0,0,W,290)
 g.textBaseline='middle'
 g.textAlign='right'
 g.fillStyle='#fff8e2'
 g.shadowColor='#122222a0';g.shadowBlur=3
 g.font='19px '+sans
 g.fillText('© OpenStreetMap contributors   ·   Copernicus',W-53,243)
 g.shadowBlur=0
 g.globalAlpha=amp
 g.translate(0,9*(1-amp))
 g.beginPath();g.roundRect(79,159,36,69,5);g.fillStyle='#b04229';g.fill()
 g.beginPath();g.roundRect(81.8,162,30.4,63,3);g.strokeStyle='#ffeec9d9';g.lineWidth=1.2;g.stroke()
 g.fillStyle='#fff6df';g.font='26px Brush,'+serif;g.textAlign='center'
 g.fillText('杭',97,180);g.fillText('州',97,207)
 g.shadowBlur=5;g.shadowColor='#08110cb3';g.shadowOffsetY=1.6
 g.font=index===0?'78px Brush,'+serif:'600 55px '+serif
 const step=index===0?77:62
 const main=index===0?'西湖漫游':name
 const detail=index===0?name+'  ·  '+label:label
 for(const [i,ch] of [...main].entries())g.fillText(ch,134+step*(i+.5),index===0?194:190)
 const right=134+main.length*step+34
 g.fillStyle='#ffe8bc';g.fillRect(right,173,1.6,42)
 g.fillStyle='#fff8e9';g.textAlign='left';g.font='30px '+serif
 g.fillText(detail,right+32,193)
 return canvas.toBuffer('image/png')
}
function name(i){return String(i).padStart(5,'0')}
const transition=Math.round(fps*.29)
let offset=0
let chapters=';FFMETADATA1\ntitle=西湖漫游 · 杭州\ncomment=当代西湖三维游览实录。© OpenStreetMap contributors / Copernicus DEM GLO-30 / modified Copernicus Sentinel data (2026)\n'
for(const [index,[label,duration,,place]] of seq.entries()){
 const count=Math.round(duration*fps)
 const frames=new Map()
 for(let i=0;i<count;i++){
  const opacity=Math.min(i+1,count-i,transition)
  if(!frames.has(opacity)){
   const t=opacity/transition
   const data=strip(index,t*t*(3-2*t))
   const png=path.join(folder,'shot'+index+'-'+opacity+'.png')
   fs.writeFileSync(png,data)
   frames.set(opacity,png)
  }
  const f=path.join(folder,name(offset+i)+'.png')
  if(!fs.existsSync(f)){
   try{fs.linkSync(frames.get(opacity),f)}catch{fs.copyFileSync(frames.get(opacity),f)}
  }else if(fs.statSync(f).ino!==fs.statSync(frames.get(opacity)).ino)fs.copyFileSync(frames.get(opacity),f)
 }
 chapters+='[CHAPTER]\nTIMEBASE=1/'+fps+'\nSTART='+offset+'\nEND='+(offset+count)+'\ntitle='+place+' · '+label+'\n'
 offset+=count
}
fs.writeFileSync(path.join(dir,'chapters.ffmeta'),chapters)
if(process.env.TITLES_ONLY==='1'){
 console.log('Title overlays ready at',folder)
 process.exit(0)
}
const n=process.env.LIMIT?Math.min(+process.env.LIMIT,offset):offset
const ff=(args)=>{
 const r=spawnSync('ffmpeg',['-hide_banner','-y','-loglevel','error',...args],{stdio:'inherit'})
 if(r.status!==0)throw Error('ffmpeg failed: '+r.status)
}
for(let i=0;i<n;i++){
 const shot=path.join(dir,name(i)+'.jpg')
 if(!fs.existsSync(shot)||fs.statSync(shot).size<5000)throw Error('Missing render '+shot)
}
const chain='[0:v]scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p[scene];'+
 '[1:v]scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuva420p[caption];'+
 '[scene][caption]overlay=0:H-h:shortest=1,fade=t=in:st=0:d=0.33,fade=t=out:st='+(n/fps-.63)+':d=.59,format=yuv420p[film]'
ff(['-filter_complex_threads','2','-threads','2','-framerate',String(fps),'-i',path.join(dir,'%05d.jpg'),
 '-threads','2','-framerate',String(fps),'-i',path.join(folder,'%05d.png'),
 '-i',path.join(dir,'score.wav'),'-i',path.join(dir,'chapters.ffmeta'),
 '-filter_complex',chain.replace(':d=.59',':d=0.59'),
 '-map','[film]','-map','2:a','-map_metadata','3','-map_chapters',n===offset?'3':'-1',
 '-t',(n/fps).toFixed(4),'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-threads:v','4',
 '-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
 '-af','volume=-0.8dB','-c:a','aac','-b:a','192k',out])
console.log('Encoded',n,'frames at',fps,'fps',out)
