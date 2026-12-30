/* 近景图层：地物轮廓、等高线、可视范围标高、步道里程。无坐标时不造物。
 * 缓存为局部米制 Path2D，不用数千个 DOM 标记。在高清屏幕下仍可缩放。
 * © OpenStreetMap contributors; Copernicus WorldDEM-30；见 winter-check.html#sources。 */
(function(root){
'use strict'
const site=root.HS_SITES||{areas:[],points:[]}
const cap=(v,a,b)=>Math.min(b,Math.max(a,v))
const shape=(p,closed)=>{
  const path=new Path2D()
  for(let i=0;i<p.length;i++)i?path.lineTo(...p[i]):path.moveTo(...p[i])
  if(closed)path.closePath()
  return path
}
function create(wake,note){
 const outlines=site.areas.map(([kind,id,p])=>({kind,id,p,path:shape(p,kind!=='stream')}))
 const hue={
  stream:['','#428b9a'],water:['#86b9be','#598984'],rock:['#c8bea7','#a59a83'],
  paiyun:['#be8638','#613e1e'],building:['#ddd2ba','#6f715f'],station:['#91aebe','#24536a']
 }
 let contours=null,requested=false,image,requestedSat=false,ready=false,markers=[],grades=[],altitudes=[]
 const satReady=()=>ready
 function requestContours(){
   if(root.HS_ISO&&!contours){
     contours=root.HS_ISO.map(([level,p])=>({level,p,path:shape(p,false)}))
     return
   }
   if(requested)return
   requested=true
   const f=document.createElement('script');f.src='./field-isolines.js'
   f.onload=()=>{if(root.HS_ISO){requestContours();wake(true)}}
   f.onerror=()=>note('等高线未载入；晕渲地形与步道仍可使用。')
   document.head.append(f)
 }
 function requestSatellite(){
   if(requestedSat)return
   requestedSat=true
   image=new Image()
   image.onload=()=>{ready=true;wake(true)}
   image.onerror=()=>{requestedSat=false;note('卫星层暂不可用，已保留晕渲地形。')}
   image.src='./terrain-sentinel-map.webp'
 }
 function satellite(c,view,point,w,h){
   if(!ready){requestSatellite();return false}
   const [x,y]=point([-11300,-11300]),size=view.k*22600,fx=image.naturalWidth/size,fz=image.naturalHeight/size
   const sx=Math.max(0,-x),sy=Math.max(0,-y),sw=Math.min(w-x,size)-sx,sh=Math.min(h-y,size)-sy
   if(sw<1||sh<1)return false
   c.save()
   c.globalAlpha=.96
   c.drawImage(image,sx*fx,sy*fz,sw*fx,sh*fz,x+sx,y+sy,sw,sh)
   c.fillStyle='rgba(13,49,44,.14)';c.fillRect(x+sx,y+sy,sw,sh)
   c.restore()
   return true
 }
 function paint({c,point,seen,view,overlay,st,w,h,sat}){
   markers.length=0;grades.length=0;altitudes.length=0
   const k=view.k
   if(k<.074)return
   if(!contours&&k>.12&&overlay.contours)requestContours()
   c.save()
   const [ox,oz]=point([0,0]);c.translate(ox,oz);c.scale(k,k)
   c.lineJoin='round';c.lineCap='round'
   if(contours&&overlay.contours&&k>=.155){
    const major=k>.31?50:100
    const fade=cap((k-.155)/.25,0,1)
    for(const {level,p,path} of contours){
      if(level%major&&k<.57||!seen(p,12))continue
      const big=level%100===0
      c.globalAlpha=fade*(sat? .5:1)*(big?.46:level%50===0?.30:.19)
      c.strokeStyle=sat?'#fff4d9':'#8a7354';c.lineWidth=(big?1:.69)/k;c.stroke(path)
      if(big&&fade>.6){
        for(let i=1;i<p.length-1;i+=7){
          const [x,y]=point(p[i])
          if(x<43||y<76||x>w-58||y>h-64)continue
          let a=Math.atan2(p[i+1][1]-p[i-1][1],p[i+1][0]-p[i-1][0]);if(a>1.571)a-=Math.PI;if(a< -1.571)a+=Math.PI
          if(Math.abs(a)<1.30)altitudes.push({x,y,a,level})
        }
      }
    }
   }
   for(const {kind,id,p,path} of outlines){
    if(k<.23&&kind==='building'||!seen(p,9))continue
    const [fill,col]=hue[kind],isRoof=kind==='building'||kind==='station'||kind==='paiyun'
    if(isRoof){
      const pri=kind==='paiyun'||kind==='station'
      c.globalAlpha=cap(k*(pri?6:2.25),.2,1)
      c.save();c.translate(1.3,2.5);c.fillStyle='rgba(32,55,43,.43)';c.fill(path);c.restore()
      c.lineWidth=(pri?3.3:1.6)/k;c.strokeStyle='#fffdf0dc';c.stroke(path)
      c.fillStyle=fill;c.fill(path)
      if(k>.69){
       // Cartographic roof hatch indicates an OSM polygon only, not a survey of its eaves.
       c.save();c.clip(path);c.strokeStyle='#fff4d4a6';c.lineWidth=.7/k
       let l=1e5,r=-l,t=l,b=r
       for(const [x,z] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)}
       c.beginPath()
       for(let x=l-b+t;x<=r+2;x+=4){c.moveTo(x,t);c.lineTo(x+b-t,b)}
       c.stroke();c.restore()
      }
      c.strokeStyle=col;c.lineWidth=(pri?1.44:.94)/k;c.stroke(path)
    }else{
      c.globalAlpha=(kind==='rock'?.49:.74)*cap(k/.34,.35,1)*(sat?.41:1)
      if(fill){c.fillStyle=fill;c.fill(path)}
      c.strokeStyle=col;c.lineWidth=(kind==='stream'?1.25:.66)/k;c.stroke(path)
    }
   }
   c.globalAlpha=1;c.restore()
   if(k>=.29){
     for(const [type,id,xy,name] of site.points){
        if(!overlay.more&&type!=='support'||k<.55&&type==='support')continue
        const [px,py]=point(xy)
        if(px<10||py<10||px>w-10||py>h-10)continue
        if(type==='support'){
          c.save();c.fillStyle=sat?'#faf3de':'#17455f';c.strokeStyle=sat?'#225674':'#fffbea';c.lineWidth=1.2
          c.fillRect(px-2.1,py-2.1,4.2,4.2);c.strokeRect(px-2.45,py-2.45,4.9,4.9);c.restore()
        }else if(k>=.35){
          const txt=type==='wc'?'WC':name
          if(txt)markers.push({name:'@'+id,k:'aux',type:'aux',txt,pri:89,r:89,sz:10.9,px,py,col:type==='wc'?'#245e7b':'#545f40',noninteractive:true})
        }
     }
   }
   if(st?.s?.foot&&k>.17&&overlay.milestones){
     const track=st.s.track,line=track.p,step=[50,100,200,250,500,750,1000].find(a=>a*k>=113)||1000
     for(let i=1,m=step;m<track.m-Math.min(48,step*.4);m+=step){
       while(i<line.length-1&&line[i][4]<m)i++
       const p=line[i-1],q=line[i],t=cap((m-p[4])/(q[4]-p[4]||1),0,1)
       const [x,y]=point([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])
       if(x<16||x>w-16||y<24||y>h-46)continue
       const a=Math.atan2(q[1]-p[1],q[0]-p[0])
       grades.push({x,y,a,m,txt:m<1000?m+' m':+(m/1000).toFixed(2)+' km',col:st.s.flag==='sun2'?'#8b472a':st.s.flag==='sun'?'#8d5109':'#115e52'})
     }
   }
 }
 function finish({c,w,h,text,round,circle,used,intersect,sat,point,st}){
   for(const {x,y,a,m,txt,col} of grades){
     const dx=-Math.sin(a),dy=Math.cos(a)
     if(used.some(b=>intersect(b,[x-6,y-6,x+6,y+6],3)))continue
     circle(c,x,y,2.8,'#fffbec',col,1.5)
     for(const side of [1,-1]){
       const cx=x+dx*side*26,cy=y+dy*side*23,box=[cx-22,cy-9,cx+22,cy+9]
       if(cx<29||cy<23||cx>w-30||cy>h-36||used.some(q=>intersect(q,box,5)))continue
       c.save();c.beginPath();c.moveTo(x+dx*side*3,y+dy*side*3);c.lineTo(cx,cy)
       c.strokeStyle=col+'99';c.lineWidth=1;c.stroke()
       round(c,box[0],box[1],44,18,5,'#fffdf0eb',col+'55')
       text(c,txt,cx,cy-.3,10.6,col,700)
       c.restore();used.push(box);break
     }
   }
   const entries=[],banned=[]
   if(st?.s?.foot){
    const p=st.s.track.p
    for(let i=0;i<p.length;i+=4){
      const [x,y]=point(p[i])
      if(x>-45&&x<w+45&&y>-30&&y<h+30)banned.push([x-8,y-8,x+8,y+8])
    }
   }
   for(const {x,y,a,level} of altitudes){
     if(entries.length>24)break
     const box=[x-19,y-17,x+19,y+17]
     if(entries.some(e=>Math.hypot(e[0]-x,e[1]-y)<100)||used.some(q=>intersect(q,box,5))||banned.some(q=>intersect(q,box,3)))continue
     entries.push([x,y]);used.push(box)
     c.save();c.translate(x,y);c.rotate(a)
     text(c,String(level),0,0,10.7,sat?'#fff9db':'#7a684f',560,'center',sat?'#20311cbb':'#f7f4e5ae')
     c.restore()
   }
 }
 return {paint,finish,markers,satellite,satReady}
}
root.HS_DETAIL={create}
})(window);

