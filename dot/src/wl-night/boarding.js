import {onBank} from './shore.js'
// Small, removable timber ramps for the game-only shore transitions. No
// change to bathymetry, historical models, roads, or the real visitor atlas.
export function buildBoarding(game,all,Model){
 const {R,w}=game
 const mesh=new Model(),board=mesh.mat('beam')
 let pieces=0
 for(const d of all){
  if(!onBank(w,d))continue
  const top=w.floor(d.first.x,d.first.z),span=.91
  const c=(u,v,y)=>[d.x+d.nx*u+d.nz*v,y,d.z+d.nz*u-d.nx*v]
  const level=u=>.698+(top-.698)*((u+.72)/(1.20))
  const a=-.72,b=.48
  board.quad(c(a,-span*.5,level(a)),c(b,-span*.5,level(b)),c(b,span*.5,level(b)),c(a,span*.5,level(a)),0x92724e,1.8,1.2)
  for(const side of [-1,1]){
   const v=side*span*.5
   board.quad(c(a,v,level(a)-.075),c(a,v,level(a)),c(b,v,level(b)),c(b,v,level(b)-.075),0x765840,1.8,1)
  }
  const number=8
  for(let i=1;i<number;i++){
   const u=a+(b-a)*i/number,dy=level(u)+.004
   mesh.solid.tube(c(u,-span*.44,dy),c(u,span*.44,dy),.007,.007,0x543d30,4)
  }
  // Two short tapered support brackets terminate into the existing shore.
  for(const side of [-1,1]){
   const v=side*.324,u=.12
   mesh.solid.tube(c(a+.09,v,level(a+.09)-.06),c(u,v,.35),.028,.036,0x594532,6)
   mesh.solid.tube(c(u,v,.35),c(b,v,top-.07),.032,.034,0x614a34,7)
   mesh.solid.orb(...c(b-.051,v,level(b-.051)+.001),.017,.008,.017,0x776857,7,4)
  }
  pieces++
 }
 if(!pieces)return null
 const group=mesh.build(R.mats,'西湖漫游 · 靠岸踏步')
 group.userData.wlNightBerths=pieces;R.scene.add(group)
 return group
}
