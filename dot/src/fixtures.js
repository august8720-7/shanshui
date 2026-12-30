import {engraved} from './dot03-engrave.js'
import {sin,cos} from './math.js'
import {surface} from './textures.js'
import {drawSteles} from './craft.js'
import {suBridges} from './bridgeNames.js'
const signs=[...suBridges,'苏堤春晓','浴鹄湾','霁虹桥','断桥残雪','锦带桥','平湖秋月','曲院风荷','三潭印月','花港观鱼','雷峰塔','柳浪闻莺','湖心亭','武状元坊','双投桥','集贤亭','南屏晚钟','双峰插云','西泠桥','子久草堂','白堤','苏堤','长桥公园','仁风亭','酿叶亭','御碑亭','三台云水','城隍阁','雷峰塔景区','净慈禅寺','岳王庙','苏堤六桥','慕才亭','曲院风荷水榭','九曲桥']
export function labels(R){
 const classic=typeof location!=='undefined'&&new URLSearchParams(location.search).get('sign')==='park'
 const texture=surface(2048,2048,g=>{
  drawSteles(g)
  for(let j=0;j<signs.length;j++){
   const x=j%4*512,y=Math.floor(j/4)*128
   if(!classic){engraved(g,x,y,signs[j],j);continue}
   g.fillStyle='#20433e';g.fillRect(x,y,512,128)
   g.strokeStyle='#d3b873';g.lineWidth=4;g.strokeRect(x+10,y+10,492,108)
   g.fillStyle='#fff2c5';g.textAlign='center';g.textBaseline='middle'
   g.font='bold 77px "Noto Serif CJK SC","Songti SC",STSong,serif'
   const s=signs[j],w=s.length*90
   for(let i=0;i<s.length;i++)g.fillText(s[i],x+256-w/2+45+90*i,y+64)
  }
 })
 if(!classic)texture.anisotropy=Math.min(6,R.gl?.capabilities?.getMaxAnisotropy?.()||2)
 const mat=R.mats.slab.clone()
 delete mat.defines.RELIEF;delete mat.defines.MASONRY
 mat.uniforms={...R.mats.slab.uniforms,tex:{value:texture},gain:{value:1}}
 mat.name='plaque';mat.polygonOffsetFactor=-1
 R.tex.plaque=texture;R.mats.plaque=mat
}
export function plaque(m,name,x,y,z,angle,w=1.76){
 const k=signs.indexOf(name)
 if(k<0)return
 const ca=cos(angle),sa=sin(angle),h=w/4
 const sx=k%4*.25,sy=1-(Math.floor(k/4)+1)/16
 m.solid.box(x,y,z,w+.066,h+.068,.084,0x684633,angle)
 for(let q of [-1,1]){
  const point=(a,b)=>[x+q*(ca*w*a*.5-sa*.046),y+b*h*.5,z+q*(sa*w*a*.5+ca*.046)]
  m.mat('plaque').quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),0xffffff,.25,.0625,null,sx,sy)
 }
}
export function bench(m,x,y,z,a=0){
 const w=2.13,ca=cos(a),sa=sin(a)
 ;(m.xhFixtures??=[]).push({name:'seat',x,y,z,w,l:.65,a})
 const point=(u,v,h)=>[x+ca*u-sa*v,y+h,z+sa*u+ca*v]
 const s=m.solid,planks=m.mat('beam')
 for(let side of [-.81,.81]){
  for(let f of [-.19,.19])s.tube(point(side,f,0),point(side,f,.43),.045,.045,0x303732,5)
  s.tube(point(side,-.22,.31),point(side,-.31,.92),.037,.037,0x303732,5)
  s.tube(point(side,-.25,.396),point(side,.25,.396),.043,.042,0x303732,5)
 }
 for(let i=0;i<4;i++){
  const p=point(0,i*.128-.19,.457)
  for(let post of [-.81,.81]){
   const bolt=point(post,i*.128-.19,.487)
   s.post(...bolt,.015,.006,0x695746,.012,7)
  }
  planks.box(...p,w,.055,.119,0xc78759,a,2.34)
 }
 for(let i=0;i<2;i++){
  const p=point(0,-.263-i*.015,.681+i*.135)
  planks.box(...p,w,.12,.05,0xcb8d59,a)
 }
}
export function gardenLamp(m,x,y,z,h=3.8){
 ;(m.xhFixtures??=[]).push({name:'lamppost',x,y,z,w:.384,l:.384})
 const s=m.solid
 s.post(x,y,z,.182,.26,0x585e55,.11,6)
 s.post(x,y+.26,z,.082,h-.27,0x334039,.052,7,false,true)
 s.post(x,y+h-.25,z,.074,.263,0x565948,.223,6)
 m.mat('lantern').orb(x,y+h+.19,z,.225,.284,.225,0xffedbb,9,5)
 s.post(x,y+h+.42,z,.207,.095,0x46524b,.051,8)
 // Bronze foot mouldings, finial and a restrained iron cage.
 for(const [dh,r] of [[.045,.186],[.234,.134],[.30,.106],[h-.28,.089],[h-.055,.213],[h+.417,.218]])
  s.post(x,y+dh,z,r,.034,0x896d43,r-.008,10)
 s.post(x,y+h+.50,z,.057,.13,0x715740,.021,7)
 s.orb(x,y+h+.628,z,.043,.056,.043,0x956b3e,6,4)
 for(let i=0;i<4;i++){
  const dx=cos(i*1.570796)*.228,dz=sin(i*1.570796)*.228
  s.tube([x+dx*.82,y+h-.03,z+dz*.82],[x+dx,y+h+.17,z+dz],.012,.009,0x435049,4)
  s.tube([x+dx,y+h+.17,z+dz],[x+dx*.81,y+h+.449,z+dz*.81],.009,.012,0x435049,4)
 }
}
