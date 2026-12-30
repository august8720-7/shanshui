import assert from 'node:assert/strict'
import {seat,boxFor} from '../src/dot03-labels.js'
import {places} from '../src/places.js'
const ctrl={left:657,top:356,right:824,bottom:394}
const found=seat({x:623,y:405,...boxFor('浴鹄湾',false,false,846,545)},846,545,[ctrl])
assert(found&&found.body.right<=ctrl.left-7)
assert.equal(found.cx+found.dx,623)
const bad=(a,b)=>a.left<b.right+7&&a.right>b.left-7&&a.top<b.bottom+7&&a.bottom>b.top-7
let tests=0,admitted=0,slid=0,hidden=0
for(const [w,h] of [[320,568],[390,844],[568,320],[846,545],[1280,720],[1440,900]]){
 for(const pl of places)for(const air of [true,false]){
  const rects=[
   {left:14,right:155,top:12,bottom:162},
   {left:w-191,right:w-17,top:h-212,bottom:h-87},
   {left:w*.5-131,right:w*.5+131,top:h-87,bottom:h-9}
  ]
  for(let x=17;x<w;x+=37)for(let y=61;y<h;y+=41){
   const q=seat({x,y,...boxFor(pl.title,air,false,w,h)},w,h,rects)
   tests++
   if(!q){hidden++;continue}
   admitted++
   if(q.dx)slid++
   assert(q.body.left>1&&q.body.right<w-1&&q.body.top>0&&q.body.bottom<h)
   assert.equal(q.cx+q.dx,x)
   for(const r of rects)assert(!bad(q.anchor,r)&&!bad(q.body,r))
  }
 }
}
assert(slid>10&&admitted>tests*.4&&hidden>10)
console.log('PASS captions fit without displacing the anchors',{tests,admitted,slid,hidden,gate846:found})
