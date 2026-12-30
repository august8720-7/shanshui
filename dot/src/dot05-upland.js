// Visual low shrub communities on the original slopes. One seed per tile,
// clustered rather than evenly scattered. No additional path, tree point,
// contact, navigational barrier or implied measured flora distribution.
import {rng,sin,cos,clamp} from './math.js'
export function uplandPatches05(w,i,j,size,sightline){
 const out=[],sx=i*size,sz=j*size
 const r=rng(731568+39107*i+58703*j)
 for(let p=0;p<5;p++){
  const ox=sx+r(4,size-4),oz=sz+r(4,size-4),Y=w.ground(ox,oz)
  if(Y<9.8||w.lake(ox,oz)||w.hardscape(ox,oz))continue
  const gx=(w.ground(ox+2,oz)-w.ground(ox-2,oz))/4
  const gz=(w.ground(ox,oz+2)-w.ground(ox,oz-2))/4
  const slope=Math.hypot(gx,gz)
  if(slope<.071&&Y<25||slope>.98)continue
  const filtered=.54+.26*sin(ox*.12+oz*.087)+.144*cos(oz*.34-ox*.16)
  if(filtered<.31||r()>.85)continue
  const across=Math.atan2(gz,gx)+Math.PI*.5
  const cold=Y>34||filtered>.62
  const n=Math.round(r(2,5)+filtered*2.3)
  const span=r(2.3,5.95)
  for(let k=0;k<n;k++){
   const az=r(-.8,.8)+across+Math.PI*(k%2),d=r(.17,1.)*span
   const x=ox+cos(az)*d,z=oz+sin(az)*d
   if(x<sx||x>=sx+size||z<sz||z>=sz+size||
      w.lake(x,z)||w.path(x,z,false,-3.03)||w.hardscape(x,z)||
      w.collision(x,z,false,.82)||!sightline({x,z}))continue
   const h=w.ground(x,z)
   if(h<9.6)continue
   const width=r(.94,1.72)*(1.+.135*filtered)
   const height=r(.54,.983)*(cold?1.06:.924)
   out.push({x,y:h-clamp(slope*.088,.0,.119),z,width,height,
    yaw:across+r(-1.77,1.96),kind:cold?3:2,slope,stone:false,dot05:true})
  }
 }
 return out
}
