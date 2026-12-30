// Use the West Lake mesh builder so both scenes share metre and dye conventions.
import * as T from 'three'
import {Batch,Model} from '../../dot/src/mesh.js'
import {rng,shade} from '../../dot/src/math.js'
export {T,Batch,Model,rng,shade}
export const vec=(x,y,z)=>new T.Vector3(x,y,z)
export const tau=2*Math.PI
export function fabric(w,h,paint){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=8
 return map
}
function grain(style){
 const r=rng(8427+style)
 const size=512,noise=[]
 for(let j=0;j<=9;j++){
   const field=new Float32Array(4**j)
   for(let i=0;i<field.length;i++)field[i]=r()-.5
   noise.push(field)
 }
 function sample(x,y,o){
   const n=1<<o,m=n-1,v=noise[o]
   x*=n;y*=n
   const i=Math.floor(x),j=Math.floor(y)
   const a=x-i,b=y-j
   return (1-b)*((1-a)*v[(j&m)*n+(i&m)]+a*v[(j&m)*n+((i+1)&m)])+
      b*((1-a)*v[((j+1)&m)*n+(i&m)]+a*v[((j+1)&m)*n+((i+1)&m)])
 }
 return fabric(size,size,(g,w,h)=>{
   const im=g.createImageData(w,h)
   for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
     const x=i/w,y=j/h
     let a=sample(x,y,3),b=sample(x,y,5),f=sample(x,y,8)
     let value=234+(r()-.5)*22+f*18+a*20+b*18
     if(style===1){
       const v=y+a*.009+b*.002
       value=227+Math.sin(628*v)*4+sample(x,v*16,4)*28+sample(x*4,v*16,5)*13+(r()-.5)*8
     }
     if(style===2){
       const ry=y*8,row=Math.floor(ry),cx=(x*4+(row%2)*.5)%1,cy=ry-row
       const d=Math.min(cx*2,2-cx*2,cy,1-cy)+.008*f
       value*=d<.009?.49:d<.022?(cy<.5?1.095:.91):1
       value+=sample(x-cx*.25,y-cy*.125,3)*19
     }
     im.data[k]=value;im.data[k+1]=value-.6-a*3;im.data[k+2]=value-1.2-b*5;im.data[k+3]=255
   }
   g.putImageData(im,0,0)
 })
}
export function materialSet(){
 const stone=grain(0),wood=grain(1),tile=grain(2)
 for(const t of [stone,wood,tile])t.wrapS=t.wrapT=T.RepeatWrapping
 function body(map=null,extra={}){
   const m=new T.MeshStandardMaterial({vertexColors:true,map,roughness:.84,metalness:.015,side:T.DoubleSide,...extra})
   // The lake's procedural clothes and architecture use display-space bytes.
   m.onBeforeCompile=s=>{
     s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb=vColor.rgb*(vColor.rgb*(vColor.rgb*.305306+.682171)+.012523);')
   }
   return m
 }
 const mats={stone:body(stone),tile:body(tile),timber:body(wood),plain:body(),
   bronze:body(stone,{metalness:.32,roughness:.44}),leaf:body(stone,{roughness:1}),cloth:body(stone),
   light:body(null,{emissive:0xffca75,emissiveIntensity:.69})}
 const decode=mats.plain.onBeforeCompile
 // A cool horizon, broken by needles and pale sky, above a darker
 // reflection of the foot of the hill. Keep the lower part transparent
 // on moving vehicles so the traveller remains visible through the glass.
 function glazing(mobile){
   const m=body(null,{metalness:.12,roughness:.29,transparent:mobile,opacity:mobile?.464:1,depthWrite:!mobile,side:mobile?T.FrontSide:T.DoubleSide})
   m.userData.glazing=true
   m.customProgramCacheKey=()=>mobile?'rolling-glass':'hill-glass'
   m.onBeforeCompile=s=>{
     decode(s)
     s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 eye=normalize(vViewPosition);
       vec3 reflectRay=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
       float angle=atan(reflectRay.z,reflectRay.x);
       float x=angle;
       float hills=.173+.081*sin(3.*x)+.054*sin(9.*x)+.025*cos(17.*x)+.017*sin(43.*x);
       float needles=.015*sin(112.*x)+.006*sin(287.*x)+.004*sin(491.*x);
       float horizon=smoothstep(hills-.041,hills+.055,reflectRay.y-needles+sin(x*13.06)*.022);
       float edge=.5+.5*sin(54.*x+reflectRay.y*4.);
       float shade=smoothstep(-.37,.36,reflectRay.y);
       vec3 trees=mix(vec3(.008,.036,.047),vec3(.064,.153,.132),shade)*(.856+.143*edge);
       vec3 sky=mix(vec3(.436,.572,.617),vec3(.127,.325,.494),clamp(reflectRay.y,0.,1.));
       vec3 glint=mix(trees,sky,horizon);
       float fr=pow(1.-abs(dot(eye,normal)),3.);
       float rim=1.-smoothstep(.004,.039,abs(reflectRay.y-hills-needles));
       glint+=vec3(.042,.083,.047)*rim*edge;
       outgoingLight=mix(outgoingLight*.58,glint,.314+.465*fr);
       outgoingLight+=vec3(.006,.014,.017)*(1.-horizon);
       diffuseColor.a=clamp(diffuseColor.a+.19*fr+.136*horizon,0.,1.);
       #include <opaque_fragment>`)
   }
   return m
 }
 mats.glass=glazing(false)
 mats.window=glazing(true)
 return mats
}
export function finish(model,mats,group,name,shadow=true){
 const obj=model.build(mats,name,shadow)
 for(const q of obj.children){q.castShadow=shadow&&!q.material.transparent;q.receiveShadow=true}
 group.add(obj)
 return obj
}
export function caption(parent,label,p,w,h,angle,opts={}){
 const {fg='#fff8d9',bg=null,weight=600,font='Microsoft YaHei',gap=0,small='',margin=.09}=opts
 const H=opts.size||160,W=Math.round(H*w/h)
 const map=fabric(W,H,(g,x,y)=>{
   if(bg){g.fillStyle=bg;g.fillRect(0,0,x,y)}
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg
   const size=small?y*.51:y*.81
   g.font=weight+' '+size+'px "'+font+'", "SimSun", serif'
   const mid=y*(small?.36:.5)
   const textWidth=x*(1-2*margin)
   if(gap){
      const a=Array.from(label),step=Math.min(textWidth/a.length,size*(1+gap))
      a.forEach((t,j)=>g.fillText(t,x/2+(j-(a.length-1)/2)*step,mid,step*.96))
   }else g.fillText(label,x/2,mid,textWidth)
   if(small){
     g.font='500 '+y*.176+'px "Segoe UI",sans-serif'
     g.fillText(small,x/2,y*.805,textWidth)
   }
 })
 const m=new T.MeshBasicMaterial({map,transparent:!bg,depthWrite:!!bg,alphaTest:bg?0:.09,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false})
 const obj=new T.Mesh(new T.PlaneGeometry(w,h),m)
 obj.position.fromArray(p)
 obj.rotation.y=angle
 obj.name=label
 parent.add(obj);return obj
}
export function blot(parent,radius=1,alpha=.35){
 const t=fabric(96,96,(g,w)=>{
   const a=g.createRadialGradient(w/2,w/2,1,w/2,w/2,w/2)
   a.addColorStop(0,'#130e09');a.addColorStop(.48,'#110e0969');a.addColorStop(1,'#110e0900')
   g.fillStyle=a;g.fillRect(0,0,w,w)
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(radius,radius),new T.MeshBasicMaterial({map:t,opacity:alpha,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 mesh.rotation.x=-Math.PI/2;parent.add(mesh);return mesh
}
