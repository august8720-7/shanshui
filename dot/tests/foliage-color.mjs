import {createCanvas} from '@napi-rs/canvas'
import {camphor,cypress,willowLeaf} from '../src/dot03-paint.js'
import {surface} from '../src/textures.js'
import {strict as assert} from 'node:assert'
globalThis.document={createElement:()=>createCanvas(1,1)}
for(const shape of [camphor,willowLeaf,cypress]){
 const c=shape(surface).image,w=c.width,h=c.height,bytes=c.getContext('2d').getImageData(0,0,w,h).data
 const frac=[],clip=[]
 let touched=0,edge=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x)
  if(bytes[i+3]>=81){
   touched++
   const row=Math.floor(y/h*12);frac[row]=(frac[row]||0)+1
   if(x<3||x>=w-3)edge++
  }
 }
 for(const N of [32,64,128]){
  const ca=createCanvas(N,N),ctx=ca.getContext('2d')
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  ctx.drawImage(c,0,0,N,N)
  const data=ctx.getImageData(0,0,N,N).data
  let n=0
  for(let i=3;i<data.length;i+=4)n+=data[i]>70?1:0
  clip.push(Number((n/N/N).toFixed(3)))
 }
 const R=Number((touched/(w*h)).toFixed(3))
 const fractions=Array.from({length:12},(_,i)=>Math.round(1200*(frac[i]||0)/(w*h)))
 console.log(shape.name,JSON.stringify({R,clip,fractions,edge}))
 assert.equal(edge,0)
 if(shape===willowLeaf){
  assert(fractions[0]<fractions[4]*.5&&fractions[11]<fractions[6]*.37)
  assert(clip.every(r=>r>.12&&r<.65))
 }
}
