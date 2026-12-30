// At a confirmed or conservatively excluded trail edge, the red map line
// becomes a physical sign when the visitor reaches the fork. These are explanatory
// signs, not measured stations or assertions about an exact closure boundary.
const edgeId=(x,z)=>x*65536+z
export function collectBounds({adj,roads,along,blocked}){
 const buckets=new Map(),tile=6,grid=x=>Math.floor(x/tile)
 for(const r of roads){
   for(let i=1;i<r.pts.length;i++){
     const a=r.pts[i-1],b=r.pts[i],dx=b.x-a.x,dz=b.z-a.z,inv=1/(dx*dx+dz*dz)
     const arm={a,b,dx,dz,inv,r}
     const x=grid((a.x+b.x)*.5),z=grid((a.z+b.z)*.5)
     const id=edgeId(x,z),seq=buckets.get(id)||[]
     seq.push(arm);buckets.set(id,seq)
   }
 }
 function proposed(point,diameter,closed){
    let nearest=10
    for(let i=grid(point.x)-1;i<=grid(point.x)+1;i++)for(let j=grid(point.z)-1;j<=grid(point.z)+1;j++){
       const arr=buckets.get(edgeId(i,j));if(!arr)continue
       for(let {a,dx,dz,inv,r} of arr){
         if(blocked(r.e,closed))continue
         const u=(point.x-a.x),v=(point.z-a.z)
         const t=Math.max(0,Math.min(1,(u*dx+v*dz)*inv))
         // A shared half-edge can bulge farther than the nominal slab width.
         const clear=Math.hypot(u-t*dx,v-t*dz)-r.width*.5/.79-diameter*.5-.18
         if(clear<nearest)nearest=clear
       }
    }
    return nearest
 }
 function build(set=new Set()){
   const marks=[]
   for(let [name,list] of adj){
     if(!list.some(b=>!blocked(b.road.e,set)))continue
     for(let branch of list){
       if(!blocked(branch.road.e,set))continue
       const {road:r,rev}=branch,len=r.length
       const type=!r.e.closed?'sim':/待核|仅限|限向/.test(r.e.closed)?'hold':'closed'
       const width=Math.min(1.35,r.width*.72)
       let found
       for(let dist of [2.39,2.95,3.75,4.6,5.57,6.9,8.18,9.3]){
          if(dist+.28>=len)continue
          const d=rev?len-dist:dist
          const at=along(r.pts,d),entry=along(r.pts,rev?d+.19:d-.19),exit=along(r.pts,rev?d-.19:d+.19)
          const free=proposed(at,width,set)
          if(free<0||marks.some(m=>m.at.distanceToSquared(at)<1.72**2))continue
          found={name,at,d,angle:Math.atan2(entry.x-exit.x,entry.z-exit.z),type,width,free,index:roads.indexOf(r),rev}
          break
       }
       if(found)marks.push(found)
     }
   }
   return marks
 }
 return build
}
export function trailGates({T,group,adj,roads,along,blocked}){
 const build=collectBounds({adj,roads,along,blocked})
 const objects=new T.Group(),templates=new Map()
 objects.name='步道管制｜说明牌，非实测边界';group.add(objects)
 function make(type){
    if(templates.has(type))return templates.get(type)
    const stop=type==='sim'?'模拟封路':type==='closed'?'暂停通行':'通行待核'
    const msg=type==='sim'?'推演 · 非实际管制':type==='closed'?'冬季管制 · 示意':'保守排除 · 示意'
    const alert=type==='hold'?'#884123':'#892b21'
    const can=document.createElement('canvas');can.width=512;can.height=144
    const c=can.getContext('2d')
    c.fillStyle=alert;c.fillRect(0,0,512,144)
    c.strokeStyle='#f6ddbd';c.lineWidth=4;c.strokeRect(6,6,500,132)
    c.fillStyle='#f8efcf';c.beginPath();c.arc(67,71,39,0,2*Math.PI);c.fill()
    c.fillStyle=alert;c.fillRect(38,64,58,14)
    c.fillStyle='#fff4dd';c.font='700 58px sans-serif';c.textAlign='center';c.fillText(stop,292,74,340)
    c.font='500 32px sans-serif';c.fillText(msg,292,119,366)
    const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace
    const front=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x333333})
    const wood=new T.MeshLambertMaterial({color:0x66523b}),red=new T.MeshLambertMaterial({color:0x983734}),reflect=new T.MeshLambertMaterial({color:0xe5d3ba})
    const obj=new T.Group(),box=new T.BoxGeometry(1,1,1)
    function post(x,y,z,w,h,d,mat){
      const m=new T.Mesh(box,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;obj.add(m)
    }
    for(let sign of [-1,1]){
      post(sign*.389,.409,0,.067,1.104,.072,wood)
      post(sign*.389,.623,0,.072,.065,.078,reflect)
      post(sign*.389,.563,0,.072,.069,.078,red)
      post(sign*.389,.234,0,.072,.227,.078,red)
      post(sign*.389,.027,0,.101,.13,.186,wood)
    }
    post(0,.433,0,.864,.064,.053,red)
    post(0,.889,0,.997,.349,.072,red)
    const panel=new T.PlaneGeometry(1,.353)
    for(let sign of [-1,1]){
      const m=new T.Mesh(panel,front);m.position.set(0,.889,sign*.037);if(sign<0)m.rotation.y=Math.PI;obj.add(m)
    }
    templates.set(type,obj)
    return obj
 }
 const eye=new T.Vector3(),target=new T.Vector3()
 let marks=[]
 function restrict(set){
    objects.clear();marks=build(set)
 }
 restrict(new Set())
 function show(camera,walker,follow){
   for(let m of marks){
      const sq=camera.position.distanceToSquared(m.at)
      if(!m.obj&&sq<92*92){
        m.obj=make(m.type).clone();m.obj.scale.x=m.width;m.obj.rotation.y=m.angle;m.obj.position.copy(m.at)
        m.obj.userData.closure=m.name;m.obj.name=m.name+'｜管制提示'
        objects.add(m.obj)
      }
      if(!m.obj)continue
      let visible=sq<104*104
      if(visible&&follow&&walker.visible&&sq<19*19){
        target.copy(walker.position);target.y+=1.02;target.sub(camera.position)
        eye.copy(m.at);eye.y+=.732;eye.sub(camera.position)
        const w=eye.dot(target)/Math.max(1.e-8,target.lengthSq())
        if(w>0&&w<1&&eye.addScaledVector(target,-w).lengthSq()<1.04)visible=false
      }
      m.obj.visible=visible
   }
 }
 return {restrict,show,get marks(){return marks}}
}

