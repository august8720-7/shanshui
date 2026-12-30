import {atPath} from './anchors.js'
import {rail} from './rail.js'
import {course,approach,threshold} from './course.js'
import {eave} from './pavilions.js'
import {suBridges} from '../../src/bridgeNames.js'
const slots=['su-yingbo','su-suolan','su-wangshan','su-yadi','su-dongpu','su-kuahong']
const tone=['jade','fog','salt','pearl','black','jade']
export function causeway(w,m){
 for(const p of w.suPaths){
  const i=suBridges.indexOf(p.name)
  if(i<0||atPath(w,p.id)!==p)continue
  m.section(slots[i],132,b=>{
   rail(w,b,p,'su')
   for(const e of p.segments)course(w,b,e,{tone:tone[i]})
  })
 }
 const main=atPath(w,138)
 if(main)approach(w,m,main,true,37.4,{tone:'salt'})
}
export function duan(w,m){
 const p=atPath(w,121)
 if(!p)return
 rail(w,m,p,'duan')
 for(const e of p.segments)course(w,m,e,{tone:'pearl',block:1.32})
}
export function bai(w,m){
 const p=atPath(w,119),road=atPath(w,133)
 if(!p)return
 rail(w,m,p,'bai')
 for(const e of p.segments)course(w,m,e,{tone:'fog',block:1.26})
 if(road)approach(w,m,road,false,37.1,{tone:'salt'})
}
export function xiling(w,m){
 const p=atPath(w,118),road=atPath(w,9)
 if(p){
  rail(w,m,p,'xiling')
  if(road)threshold(w,m,p.segments[0],road.segments.at(-1))
  for(const e of p.segments)course(w,m,e,{tone:'black'})
 }
 eave(m,w,'慕才亭')
}
export function baybridge(w,m){
 if(!w.ji||w.ji!==atPath(w,308))return
 rail(w,m,w.ji,'jihong')
 course(w,m,w.ji.segments[4],{tone:'jade',border:.178,block:.906})
}
export function chang(w,m){
 const p=atPath(w,3325)
 if(!p)return
 rail(w,m,p,'double')
 for(const e of p.segments)course(w,m,e,{tone:'salt',border:.186})
}
export function fish(w,m){
 const p=atPath(w,1596)
 if(p){
  rail(w,m,p,'pond')
  for(const e of p.segments)course(w,m,e,{tone:'fog',border:.167,block:.94})
 }
 eave(m,w,'花港观鱼亭',{lite:true})
}
export function west(w,m){
 for(const i of [278,279,282,283]){
  const p=atPath(w,i)
  if(!p)continue
  rail(w,m,p,'west',{sides:[1]})
  for(const e of p.segments)course(w,m,e,{offset:3.939,half:.989,border:.178,tone:'fog'})
 }
}
