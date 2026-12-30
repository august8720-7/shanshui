// Recovered L2 engine changes. The original 2.5D release is an immutable input.
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const {unzipSync}=require('../../dot/node_modules/fflate')
const assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
const sig=x=>createHash('sha256').update(x).digest('hex')
const archive=fs.readFileSync('../原包/ShanShui-Pages-2.5D-Release.zip')
assert.equal(sig(archive),'b9fee6f14ac37dcb9011c981e2132800c75a8b93c9bd7696da10c80b4ed6c3ba')
const file='huangshan/experience-25d-5f7c956c7d81.js'
let js=Buffer.from(unzipSync(archive,{filter:i=>i.name===file})[file]).toString('utf8')
const ctrl='experience-h-controls-a9cc42e7b846.js'
function one(text,from,to,what){
 assert(text.includes(from)&&text.indexOf(from)===text.lastIndexOf(from),what)
 return text.replace(from,()=>to)
}
const fix=(a,b,why)=>js=one(js,a,b,why)
fix('oa=Z5({T:li,V:Fn,canvas:Go,by:ee,geo:Na,height:d,network:y,cable:u,route:ne,aim:le,setMode:Q,camera:a,ctrl:p,close:te})',
 'oa=hsHMount({T:li,V:Fn,canvas:Go,by:ee,geo:Na,height:d,network:y,cable:u,route:ne,aim:le,setMode:Q,camera:a,ctrl:p,close:te,land:h,sites:W,renderer:o,gateFixture:g})','mount seam')
fix('return{group:r,person:de,paving:oe,guidance:','return{group:r,person:de,paving:oe,visitorsH:Se,makeVisitorH:pe,guidance:','local visitor bridge')
fix('let fe=(n?0:be===(a%2?1:-1)?1:0)*gt*(1-He),De=', 'let Hw=Math.min(1,Math.max(0,le.greet??0))*(1-.81*He),fe=(n?0:be===(a%2?1:-1)?1:0)*Math.max(gt*(1-He),Hw),De=', 'bounded one-arm greeting, preserve foot animation')
fix('function je(z,ye){if(!ee){pe.delete(z);return}ye?(pe.add(z),z!=="shift"&&(U=!1,Qe.clearChoices())):pe.delete(z)}',
 'function je(z,ye){if(!ee){pe.delete(z);return}ye?(pe.add(z),z!=="shift"&&(U=!1,Htarget=null,Qe.clearChoices())):pe.delete(z)}','manual overrides tap destination')
fix('function ge(z){if(lt.active){ue(z);return}',
 'let Hdrive=null,Htarget=null,Hroute=null;function ge(z){if(lt.active){ue(z);return}','walk adapter private state')
fix('Ge=Math.sign(D)||Number(ye)-Number(ve)||Xe,Be=U?Math.min(T*Te,Pe?T>16?3.9:1.7:28):Ge*Te*(pe.has("shift")?1.75:1),st=Ge||U?.1:.088;',
 `Ge=Math.sign(D)||Number(ye)-Number(ve)||Xe,
 Haway=Htarget!==null&&Hroute===F?Htarget-j:null,
 Hadvance=Haway!==null&&Math.abs(Haway)>.035,
 Hdir=Ge||(Hdrive?Hdrive.n:0)||(Hadvance?Math.sign(Haway):0),
 Hmax=pe.has("shift")||Hdrive?.fast?1.75:1,
 Hpace=Hadvance?Math.min(1,Math.sqrt(Math.abs(Haway)*1.85)/Math.max(.36,Te)):1,
 Be=U?Math.min(T*Te,Pe?T>16?3.9:1.7:28):Hdir*Te*Hmax*Hpace,st=Hdir||U?.095:.1;`,'same certified route only, bounded true walking')
fix('let nt=j+Q(z*P,-1.3,1.3);if(U){','let nt=j+Q(z*P,-1.3,1.3);if(Haway!==null&&(!Hadvance||Math.sign(Htarget-nt)!==Math.sign(Haway))){nt=Htarget;Htarget=null;P=0}if(U){','stop precisely at tap target')
fix('zoom:Yt,setInput:je,clearInput:()=>{C(),U=!1,tt.clear()},deck:',
 `zoom:Yt,setInput:je,clearInput:()=>{C();U=!1;Htarget=null;Hdrive=null;tt.clear()},
 cancelH:()=>{Htarget=null;Hdrive=null},
 setDriveH:(n,fast=false)=>{Hdrive=Number.isFinite(n)?{n:Q(n,-1,1),fast:!!fast}:null;if(Hdrive){Htarget=null;U=!1}},
 walkToH:(d)=>{if(!ee||!F||!Number.isFinite(d))return false;C();U=!1;Hdrive=null;Hroute=F;Htarget=Q(d,0,F.length);return true},
 seekH:(d)=>{if(!ee||!F||!Number.isFinite(d))return false;C();Htarget=null;Hdrive=null;U=!1;j=Q(d,0,F.length);ue(.016,true);return true},
 getViewH:()=>({yaw:A,pitch:I,range:$}),
 restoreViewH:(o)=>{if(!ee||!F||!o||![o.yaw,o.pitch,o.range].every(Number.isFinite))return false;A=o.yaw;I=o.pitch;$=o.range;ue(.016,true);return true},deck:`,'scoped playback interface')
fix('T?T.update(x):G?ne.tick(k):oa?.tick(k)||p.update(k)', 'T?T.update(x):G?(ne.tick(k),oa?.tick(k)):oa?.tick(k)||p.update(k)','same walk clock for controller and gestures')
fix('a.updateMatrixWorld(),s.frame(a,x),h.court?.(W.hotels.visible)', 'a.updateMatrixWorld();if(oa?.renderOverview?.()){oa.hud(x);requestAnimationFrame(ot);return}s.frame(a,x),h.court?.(W.hotels.visible)', 'dedicated demand-driven overview draw; preserves roam render')
const transformed='import{launchH as hsHMount}from "./'+ctrl+'";\n'+js
const engineFile='experience-h-'+sig(transformed).slice(0,12)+'.js'

const baseline=fs.readFileSync('play/experience-h-37f74c352493.js')
assert.equal(sig(transformed),sig(baseline),'RC03 engine mismatch')
console.log('PASS: reconstructed engine',engineFile,Buffer.byteLength(transformed),'bytes')
