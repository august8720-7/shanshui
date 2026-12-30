// Position the names while leaving the map in projected metres. At first open
// and on return to the north-up view, a small beam search reserves the lodging,
// transport, all gates and landscape names together. No marker is moved in 3D.
// The small dots (not the label boxes) are the projected source coordinates.
const sq=x=>x*x,cap=(x,a,b)=>Math.min(Math.max(a,x),b)
const directions={
 '黄山东大门':[0,1], '黄山南大门':[.23,1], '黄山北大门':[0,-1], '黄山西大门':[0,-1],
 '排云型旅':[.16,-1], '光明顶':[.39,1],
 '东海索道':[0,-1], '玉屏索道':[-1,0], '西海地轨':[-1,.22], '太平索道':[-.84,-.64], '云谷索道':[.98,.38],
 '西海':[-.69,-.43], '北海':[.48,-.92], '前山':[-.96,.43], '后山':[.8,.52], '东海':[.36,-.85]
}
const keyNames=['排云型旅','光明顶','太平索道','西海地轨','玉屏索道','云谷索道','东海索道','黄山西大门','黄山北大门','黄山东大门','黄山南大门','北海','西海','东海','前山','后山']
const between=(x,a,b)=>x>a&&x<b
const inside=(q,x,y,pad=0)=>between(x,q.left-pad,q.right+pad)&&between(y,q.top-pad,q.bottom+pad)
const overlap=(a,b,r=5)=>a.left<b.right+r&&a.right+r>b.left&&a.top<b.bottom+r&&a.bottom+r>b.top
const near=(a,b)=>sq(Math.max(0,b.left-a.x,a.x-b.right))+sq(Math.max(0,b.top-a.y,a.y-b.bottom))
function through(a,b){
 // Segment from actual map point to nearest edge of the label vs. another label.
 if(a.region||Math.max(a.px,a.u)<b.left-1||Math.min(a.px,a.u)>b.right+1||Math.max(a.py,a.v)<b.top-1||Math.min(a.py,a.v)>b.bottom+1)return false
 const dx=a.u-a.px,dy=a.v-a.py
 let t0=(b.left-1-a.px)/(dx||1e-5),t1=(b.right+1-a.px)/(dx||1e-5)
 let u0=(b.top-1-a.py)/(dy||1e-5),u1=(b.bottom+1-a.py)/(dy||1e-5)
 return Math.max(0,Math.min(t0,t1),Math.min(u0,u1))<Math.min(1,Math.max(t0,t1),Math.max(u0,u1))
}
function cross(a,b){
 if(a.region||b.region)return false
 const dx=a.u-a.px,dy=a.v-a.py,u=b.u-b.px,v=b.v-b.py
 const det=dx*v-dy*u
 if(Math.abs(det)<.001)return false
 const x=b.px-a.px,y=b.py-a.py
 return between((x*v-y*u)/det,.045,1)&&between((x*dy-y*dx)/det,.045,1)
}
function options(item,env){
 const {w:W,h:H,obstacle,points,ends}=env
 const {name,kind,w,h,p:[px,py]}=item,region=kind==='region'
 const [a,b]=directions[name]||[0,-1],extra=region?3:7
 const list=[],seen=new Set()
 const crowded=W<550||H<490
 const dx=a*(region?w*.49:w*.48+extra),dy=b*(region?h*.41:h*.5+extra)
 const pivot=env.points.find(p=>p.name==='光明顶')?.p||[W*.43,H*.52]
 const gate=kind==='gate',tight=name==='排云型旅'||name==='光明顶'
 function add(x,y){
    const left=Math.round(cap(px+x-w/2,5,W-w-5)),top=Math.round(cap(py+y-h/2,4,H-h-6))
    const k=left*65536+top
    if(seen.has(k))return
    seen.add(k)
    const right=left+w,bottom=top+h,cx=(left+right)/2,cy=(top+bottom)/2
    const q={name,kind,region,px,py,left,right,top,bottom,cx,cy}
    if(obstacle.some(t=>t.right>t.left&&t.bottom>t.top&&overlap(q,t,4)))return
    if(!region&&inside(q,px,py,4))return
    q.u=cap(px,left+3,right-3);q.v=cap(py,top+3,bottom-3)
    let l=region?0:Math.hypot(q.u-px,q.v-py)
    if(l>Math.min(140,Math.max(89,Math.min(W,H)*.24)))return
    if(region){
       if(['西海','北海','东海'].includes(name)&&cy>pivot[1]+3)return
       if(['前山','后山'].includes(name)&&cy<pivot[1]-4)return
       if(['西海','前山'].includes(name)&&cx>pivot[0])return
       if(['东海','后山'].includes(name)&&cx<pivot[0]+9)return
       if(name==='北海'&&cx<pivot[0]-12)return
       if(name==='东海'&&cx<pivot[0]+Math.min(.1*W,56))return
    }
    if(gate){
       if(name==='黄山东大门'&&cx<W*.57||name==='黄山西大门'&&cx>W*.43)return
       if(name==='黄山北大门'&&cy>H*.49||name==='黄山南大门'&&cy<H*.51)return
    }
    q.score=(region?.4:.57)*Math.hypot(cx-px-dx,cy-py-dy)+l*(tight?2.23:1.01)+sq(l)*.005
    if(region)q.score+=Math.hypot(cx-px,cy-py)*.32
    if(!region&&obstacle.some(r=>through(q,r)))q.score+=58
    for(let p of points)if(item!==p&&p.kind!=='region'&&inside(q,p.p[0],p.p[1],4))q.score+=p.name==='排云型旅'?160:58
    for(const t of ends)if(inside(q,t[0],t[1],5))q.score+=region?7:18
    list.push(q)
 }
 add(dx,dy)
 if(region)add(0,0)
 const n=crowded?4:3
 for(let s of [-1,1])for(let m=0;m<n;m++){
    const v=s*(h/2+extra+m*(h+7))
    for(let k of [0,-.4,.4,-.71,.71,-1,1])add(k*w,v)
    const u=s*(w/2+extra+m*w*.43)
    for(let k of [0,-.68,.68,-1.25,1.25])add(u,k*h)
 }
 list.sort((a,b)=>a.score-b.score)
 return list
}
function fit(q,row,space){
 let cost=q.score
 for(let p of row){
   if(overlap(q,p,q.region||p.region?3:space))return Infinity
   if(through(p,q)||through(q,p))cost+=96
   if(cross(p,q))cost+=72
 }
 return cost
}
export function distribute(env){
 const tiny=env.w<555||env.h<455,space=tiny?4:6
 const order=env.focus?[env.focus,...keyNames.filter(n=>n!==env.focus)]:keyNames
 const items=order.map(n=>env.points.find(p=>p.name===n)).filter(Boolean)
 const limit=tiny?26:10
 let beam=[{row:[],cost:0}],skipped=0
 for(const item of items){
   let opts=options(item,env),next=[]
   for(let last of beam){
     let choice=[],row=last.row
     for(let q of opts){
       if(choice.length>=6&&q.score>=choice[5].cost)break
       const cost=fit(q,row,space)
       if(!isFinite(cost))continue
       if(choice.length>=6&&cost>=choice[5].cost)continue
       choice.push({q,cost});choice.sort((a,b)=>a.cost-b.cost)
       if(choice.length>6)choice.pop()
     }
     for(let c of choice)next.push({row:row.concat(c.q),cost:last.cost+c.cost})
     next.push({row,cost:last.cost+(item.name===env.focus?9000:item.kind==='region'?330:1200)})
   }
   next.sort((a,b)=>a.cost-b.cost);beam=next.slice(0,limit)
 }
 // Eliminate heavy leaders introduced by early choices once all names are known.
 const row=beam[0].row
 for(let iteration=0;iteration<2;iteration++){
   for(let item of items){
      const i=row.findIndex(q=>q.name===item.name)
      const others=i<0?row:row.filter(q=>q.name!==item.name)
      let win=i<0?null:row[i],minimum=win?fit(win,others,space):Infinity
      if(iteration&&win&&minimum<22)continue
      for(let q of options(item,env)){
         if(q.score>=minimum)break
         let s=fit(q,others,space)
         if(s<minimum){minimum=s;win=q}
      }
      if(win){if(i<0)row.push(win);else row[i]=win}
   }
 }
 return row
}
export function lens(){
 let cache='',results
 return function render({W,H,labels,boxes,camera,lines,c,text=true,hotels=true,focus=""}){
    const Project=v=>{let u=v.clone().project(camera);return [(1+u.x)*W*.5,(1-u.y)*H*.5]}
    const chosen=labels.filter(l=>l.name===focus||l.priority<=4&&(l.kind!=='lift'||lines.length)&&(l.kind!=='hotel'||hotels))
    const key=[W,H,focus,...Project(chosen[0].point).map(Math.round),...chosen.flatMap(l=>[l.name,l.w,l.h]),...boxes.flatMap(r=>[r.left,r.right,r.top,r.bottom].map(Math.round))].join('|')
    if(cache!==key){
      let points=chosen.map(l=>({name:l.name,kind:l.kind,w:l.w,h:l.h,p:Project(l.point)}))
      const ends=lines.flatMap(l=>[Project(l.at(0)),Project(l.at(1))])
      results=distribute({w:W,h:H,obstacle:boxes,points,ends,focus})
      cache=key
    }
    if(!text)return []
    if(c){
       c.save()
       c.setLineDash([]);c.lineCap='round'
       for(let q of results){
         if(q.region)continue
         const marked=q.name===focus,active=q.name==='排云型旅'||marked,stroke=active?'#ffe5a3':'#fff9df'
         c.beginPath();c.moveTo(q.u,q.v);c.lineTo(q.px,q.py)
         c.lineWidth=active?3.65:2.7;c.strokeStyle='#183b36b8';c.stroke()
         c.lineWidth=active?1.92:1.25;c.strokeStyle=stroke;c.stroke()
         if(marked){
            c.beginPath();c.arc(q.px,q.py,8.5,0,Math.PI*2);c.fillStyle='#7e351fd4';c.fill();c.strokeStyle='#ffe3a1';c.lineWidth=1.5;c.stroke()
         }
         c.beginPath();c.arc(q.px,q.py,active?3:2.05,0,Math.PI*2);c.fillStyle=stroke;c.fill();c.lineWidth=1.03;c.strokeStyle='#173830b0';c.stroke()
       }
       c.restore()
    }
    return results
 }
}

