// Plan framing uses the available rectangle, not width / height breakpoints.
// It fits points from the actual path, never a connecting line across a gap.
const min=Math.min,max=Math.max,abs=Math.abs,round=Math.round
export function mapSafe(w,h,header,top,nav,panel,tools){
 const low=panel.width>w*.73
 const left=low?9:max(8,panel.right+10),right=min(w-10,tools.width?tools.left-7:w-9)
 const ceiling=max(header.bottom,top.bottom)+8,bottom=min(nav.top-9,low?panel.top-12:h-4)
 const width=max(82,right-left),height=max(78,bottom-ceiling)
 return {left,right,ceiling,bottom,width,height,dx:w/2-(left+right)/2,dy:h/2-(ceiling+bottom)/2}
}
export function fitRoute(V,points,box,h,fov=40){
 const a=62*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
 // A translation in the screen-up basis brings meandering north-south
 // runs back inside; evaluating perspective per point handles steep turns.
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
 for(let p of points){
   const y=p.y*c-p.z*s,z=p.y*s+p.z*c
   x0=min(x0,p.x);x1=max(x1,p.x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z)
 }
 const x=(x0+x1)/2,y=(y0+y1)/2,z=(z0+z1)/2
 const xx=max(13,box.width*.5-min(29,box.width*.21)),yy=max(13,box.height*.5-min(30,box.height*.22))
 const scale=h*.5/Math.tan(fov*Math.PI/360)
 let d=92
 for(let p of points){
   const a=abs(p.x-x)/xx,b=abs(p.y*c-p.z*s-y)/yy
   d=max(d,max(a,b)*scale+(p.y*s+p.z*c-z))
 }
 d+=max(9,d*.038)
 return {at:V(x,y*c+z*s,-y*s+z*c),offset:V(0,d*s,d*c),distance:d}
}
export function routeLens({$,V,fly,camera}){
 let group=[],rect=null,tracks=[],layoutKey='',revision=0,visible=false
 const measurements=()=>mapSafe(innerWidth,innerHeight,...['header','#top','nav','aside','#tools'].map(k=>$(k).getBoundingClientRect()))
 function layout(immediate=false){
   if(!group.length)return
   const box=measurements()
   const key=[innerWidth,innerHeight,box.left,box.ceiling,box.bottom,box.right].map(round).join(',')
   if(immediate&&key===layoutKey)return
   layoutKey=key;rect=box
   const {at,offset}=fitRoute(V,group,rect,innerHeight)
   revision++;fly(at,offset,immediate?0:.99)
 }
 function open(list){
   reset()
   for(let r of list)if(r)for(let road of r._roads)for(let v of road.pts)group.push(v)
   if(!group.length)return
   const active=list.filter(Boolean),start=active[0].stops[0].name
   const many=list.length>1
   const loop=active.some(r=>r.stops.at(-1).name===start)
   tracks=[{name:start,point:active[0].at(0),code:loop?'起终':'起',color:'#123f35',fg:'#fffbed'}]
   for(let [i,r] of list.entries())if(r&&r.stops.at(-1).name!==start){
     const ink=i?'#8ce5e5':'#fbd681'
     tracks.push({name:r.stops.at(-1).name,point:r.at(r.length),code:many?(i?'白云':'排云'):'终',color:ink,fg:'#18382c'})
   }
   visible=true;layout()
 }
 function reset(){group=[];rect=null;layoutKey='';tracks=[];visible=false;revision++}
 function draw(canvas,blocks){
   if(!visible||!rect)return
   const w=innerWidth,h=innerHeight,c=canvas.getContext('2d')
   c.save();c.font='bold 12px system-ui,"PingFang SC",sans-serif';c.textBaseline='middle';c.textAlign='center'
   const conflict=(x,y,r,t)=>x<3||r>w-3||y<3||t>h-3||blocks.some(b=>x<b.right+2&&r>b.left-2&&y<b.bottom+3&&t>b.top-3)
   for(const pin of tracks){
     const v=pin.point.clone().project(camera)
     if(abs(v.z)>1||abs(v.x)>1||abs(v.y)>1)continue
     const px=round((1+v.x)*w/2),py=round((1-v.y)*h/2)
     const opts=[pin.code]
     if(pin.code==='起'&&pin.name&&!pin.name.startsWith('路口'))opts.unshift('起 · '+pin.name)
     if(pin.code==='终'&&pin.name&&!pin.name.startsWith('路口'))opts.unshift('终 · '+pin.name)
     let stamp=false
     for(let text of opts){
       let a=Math.ceil(c.measureText(text).width/2)+8
       const dirs=[[0,-23],[0,22],[a+9,0],[-a-9,0],[-a*.75,-23],[a*.75,-23],[-a*.75,23],[a*.75,23],[0,0]]
       if(text.length>3&&Math.abs(px-rect.left)<a)dirs.unshift([a-8,-23])
       if(text.length>3&&Math.abs(px-rect.right)<a)dirs.unshift([-a+8,-23])
       for(let [dx,dy]of dirs){
          const x=round(px+dx),y=round(py+dy),left=x-a,right=x+a,top=y-11,bottom=y+11
          if(conflict(left,top,right,bottom))continue
          c.lineWidth=2.75;c.strokeStyle='#234539';c.beginPath();c.moveTo(x,y);c.lineTo(px,py);c.stroke()
          c.strokeStyle='#fffae9';c.lineWidth=1.2;c.stroke()
          c.fillStyle=pin.color;c.beginPath();c.arc(px,py,4,0,Math.PI*2);c.fill();c.stroke()
          c.beginPath()
          if(c.roundRect)c.roundRect(left,top,2*a,22,7);else c.rect(left,top,2*a,22)
          c.lineWidth=2;c.strokeStyle=pin.fg;c.fillStyle=pin.color;c.fill();c.stroke()
          c.fillStyle=pin.fg;c.fillText(text,x,y+.3)
          blocks.push({left:min(left,px)-2,right:max(right,px)+2,top:min(top,py)-2,bottom:max(bottom,py)+2})
          stamp=true;break
       }
       if(stamp)break
     }
   }
   c.restore()
 }
 function resize(){if(visible&&group.length&&!$('aside').hidden&&$('#summary, #editPlan'))layout(true)}
 // ResizeObserver updates on changing panel heights, not inner scrolling.
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe($('aside'))
 addEventListener('resize',resize)
 return {open,draw,reset,get nodes(){return tracks},get box(){return rect},get revision(){return revision}}
}

