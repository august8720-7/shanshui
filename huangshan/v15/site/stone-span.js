// A fitted stone segmental arch. No invented extension beyond the OSM bridge.
// No carve into the DSM: it is too coarse to resolve a 6 m cleft; parts of the
// intrados meet the ground. The closed route is only viewable, not walkable.
export function stoneSpan({quad,post,r,w,along,indexAt,off,point,v}){
 const deck=(s,t,y=0)=>{
   let d=Math.max(0,Math.min(1,t))*r.length,i=indexAt(r.pts,d)
   const a=r.pts[i],b=r.pts[i+1]
   return point(off(a,s,y),off(b,s,y),(d-a.d)/(b.d-a.d))
 }
 function under(s,t,h=0){return deck(s,t,-1.77+1.452*Math.sqrt(Math.max(.004,1-(2*t-1)**2))+h)}
 const colors=[0xa8a293,0xb4afa3,0x8f8e80,0x9c9b8c,0xaaa696]
 for(let i=0;i<25;i++){
   let t=.5-.5*Math.cos(i*Math.PI/25),u=.5-.5*Math.cos((i+1)*Math.PI/25),c=colors[i%colors.length]
   quad(under(-w,t),under(w,t),under(w,u),under(-w,u),c,.68,3)
   for(let sign of [-1,1]){
     let s=sign*w
     quad(deck(s,t,-.216),deck(s,u,-.216),under(s,u),under(s,t),c,.84,3)
     const flare=sign*(w+.047),nose=i===12?.245:.19
     quad(under(flare,t,.0),under(flare,u,.0),under(flare,u,nose),under(flare,t,nose),c,1.06,1)
     quad(under(flare,t),under(flare,u),under(s,u),under(s,t),c,.736,1)
     quad(under(flare,t,nose),under(flare,u,nose),under(s,u,nose),under(s,t,nose),c,1.05,1)
   }
 }
 for(let sign of [-1,1]){
   const side=(w-.087)*sign
   for(let i=0;i<6;i++){
     const t=i/6,u=(i+1)/6,c=colors[(i+2)%5]
     post(deck(side,t,.031),deck(side,u,.031),.148,0x89867c)
     post(deck(side,t,.228),deck(side,u,.228),.138,c)
     post(deck(side,t,.898),deck(side,u,.898),.15,c)
     post(deck(side,t,.976),deck(side,u,.976),.12,0xbdb9ab)
     for(let j=1;j<4;j++){
        let b=t+(u-t)*j/4
        post(deck(side,b,.189),deck(side,b,.889),.084,colors[(j+1)%5])
        post(deck(side,b,.478),deck(side,b,.587),.132,0x989484)
     }
   }
   for(let i=0;i<7;i++){
     const t=Math.max(.012,Math.min(.988,i/6)),p=y=>deck(side,t,y)
     post(p(-.155),p(1.052),.151,0xb0aa9a)
     post(p(-.056),p(.184),.247,0x686860)
     post(p(.114),p(.226),.203,0x93948a)
     post(p(.982),p(1.049),.213,0x827e74)
     post(p(1.052),p(1.124),.184,0xb3ae9e)
     post(p(1.114),p(1.156),.137,0xcfc7b4)
   }
 }
}
