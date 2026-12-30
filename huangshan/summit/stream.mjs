// Shimen stream follows the public waterway, way 1454160720. Its banks,
// stage, bed and ripples are illustrative. Do not mutate the source heights.
import {T,Model,finish,fabric,rng,shade} from './craft.mjs'
import {ways,toGeo,mix,clamp,smooth} from './routes.mjs'
import {fragment} from './geology.mjs'
import {tufts} from './botany.mjs'
const spine=ways[1454160720].xz.slice(1,8)
export const creekReserves=[]
for(let j=1;j<spine.length;j++){
 const [x,z]=spine[j-1],[X,Z]=spine[j],n=Math.ceil(Math.hypot(X-x,Z-z)/4)
 for(let i=0;i<n;i++)creekReserves.push([mix(x,X,i/n),mix(z,Z,i/n),6.92])
}
export const creekMargin={points:spine.map(([x,z])=>toGeo(x,z))}
// Bake the stone footprints in stream coordinates. Dark contact and a
// soft downstream tongue stay attached to each stone while the fine
// reflection field passes over it.
function shoals(){
 const w=160,h=3240,metres=576,data=new Uint8Array(w*h*4)
 function add(d,across,width,radius,k=.75){
   const side=radius*.883,span=radius*1.32
   const x=across/width
   const left=Math.max(0,Math.floor(w*.5*(1+x-side*2.9/width)))
   const right=Math.min(w,Math.ceil(w*.5*(1+x+side*2.9/width)))
   const top=Math.max(0,Math.floor((d-span*2)*h/metres))
   const bottom=Math.min(h,Math.ceil((d+span*6)*h/metres))
   for(let j=top;j<bottom;j++){
     const u=(j*metres/h-d)/span
     for(let i=left;i<right;i++){
       const v=((i/w*2-1)*width-across)/side
       const edge=Math.sqrt(u*u+v*v)
       const back=Math.max(0,u-.63)
       const foam=Math.exp(-8.94*(edge-.779)**2)*clamp(.792-.39*u)*k
       const disturbance=(1-smooth(back/4.36))*(1-smooth(Math.abs(Math.abs(v)-.77-back*.218)/.836))*smooth(u+.267)
       const n=(j*w+i)*4
       data[n]=Math.max(data[n],Math.round(255*(1-smooth((edge-.48)/1.719))))
       data[n+1]=Math.max(data[n+1],Math.round(255*foam))
       data[n+2]=Math.max(data[n+2],Math.round(255*disturbance*k))
       data[n+3]=Math.max(data[n+3],Math.round(255*clamp(1-edge*.353)))
     }
   }
 }
 const map=new T.DataTexture(data,w,h,T.RGBAFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return {map,add,metres}
}
function water(mats,clock,contacts){
 const m=mats.plain.clone(),before=mats.plain.onBeforeCompile
 const r=rng(65418)
 // Two longitudinal bands and one shallower cross-current. Their fields
 // translate through the stone mask, with no camera-locked glints.
 const pattern=fabric(256,512,(g,w,h)=>{
   g.fillStyle='#62676b';g.fillRect(0,0,w,h)
   for(let j=0;j<17041;j++){
     const x=r(0,w),y=r(0,h),s=r(.86,9.7),ink=~~r(0,255)
     g.fillStyle='rgba('+ink+','+ink+','+ink+','+r(.09,.62)+')'
     for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
       if(i!==0&&x>12&&x<w-12||k!==0&&y>9&&y<h-9)continue
       g.beginPath();g.ellipse(x+i*w,y+k*h,s,s*r(.14,.653),r(-.54,.55),0,Math.PI*2);g.fill()
     }
   }
 })
 pattern.wrapS=pattern.wrapT=T.RepeatWrapping
 m.roughness=.48;m.metalness=.18
 m.customProgramCacheKey=()=> 'shimen-riffles'
 m.onBeforeCompile=s=>{
   before.call(m,s)
   s.uniforms.streamTime=clock;s.uniforms.stoneFoam={value:pattern}
   s.uniforms.waterline={value:contacts.map}
   s.vertexShader='varying vec2 reach; varying vec3 reachPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     reach=uv;reachPos=position;`)
   s.fragmentShader='varying vec2 reach; varying vec3 reachPos; uniform sampler2D stoneFoam,waterline; uniform float streamTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 here=vec2(reach.x*4.6,reach.y);
     vec4 rock=texture2D(waterline,vec2(reach.x*.5+.5,reach.y/${contacts.metres}.));
     vec2 u=here/vec2(4.1,9.7)-streamTime*vec2(.002,.091);
     vec2 v=here/vec2(3.1,13.8)-streamTime*vec2(-.004,.037);
     float a=texture2D(stoneFoam,u+rock.ra*vec2(.076,-.058)).r;
     float b=texture2D(stoneFoam,v+vec2(.12,.044)*a).r;
     float pool=smoothstep(.0,.737,1.-abs(reach.x)+.12*(a-.48));
     float swirl=rock.b*sin(reach.y*7.4-streamTime*3.8+rock.a*5.7);
     float chop=sin(here.x*6.84+here.y*2.9-streamTime*2.41)*.006;
     vec3 wave=normalize(vec3(.216*(a-.42)+.059*swirl,1.,.271*(b-.422)+chop+.164*rock.g));
     vec3 eye=normalize(cameraPosition-reachPos);
     float fr=pow(1.-abs(dot(eye,wave)),3.);
     vec3 refl=reflect(-eye,wave);
     float leaf=smoothstep(.213,.357,.44*refl.y+.089*sin(refl.z*11.)+.025*sin(refl.x*38.7));
     vec3 gleam=mix(vec3(.049,.105,.096),vec3(.499,.683,.762),leaf);
     float refraction=texture2D(stoneFoam,here/8.+wave.xz*.12).r;
     vec3 gravel=mix(vec3(.067,.102,.074),vec3(.313,.278,.192),refraction);
     float ford=.41+.29*cos(reach.y*.111)+.36*rock.a;
     vec3 bed=mix(gravel,vec3(.011,.107,.116),pool*(1.-.46*ford));
     float bank=smoothstep(.795,.956,abs(reach.x));
     float streak=smoothstep(.51,.74,b*.63+a*.37+bank*.051);
     vec3 blue=mix(outgoingLight,bed,.459);
     blue=mix(blue,gleam,.19+.53*fr+.058*(a-.44));
     float stars=pow(max(.0,dot(refl,normalize(vec3(.448,.73,.52)))),396.);
     blue*=1.-rock.r*.64*vec3(.99,.81,.7);
     float white=(rock.g*.34+rock.b*(.19+.12*swirl))*(.31+smoothstep(.289,.59,b));
     outgoingLight=blue+vec3(.381,.56,.576)*(streak*(.263+.54*bank)+white)+.31*stars;
     #include <opaque_fragment>`)
 }
 return m
}
// The same piecewise centreline defines the cut and both banks, keeping
// the two meshes overlapped. This is a render-only stream bed.
function cutChannel(land){
 const mat=land.ground.material
 const target='if(uCourt>.5 && r<580.'
 if(!mat.fragmentShader.includes(target))throw Error('river entry')
 let local='float mid=0.;'
 for(let i=1;i<spine.length;i++){
   const [x,z]=spine[i-1],[X,Z]=spine[i]
   local+='\n'+(i>1?'else ':'')+'if(p.x<='+X.toFixed(4)+')mid='+z.toFixed(4)+'+(p.x-'+x.toFixed(4)+')*'+((Z-z)/(X-x)).toFixed(9)+';'
 }
 const a=spine[0][0],b=spine.at(-1)[0]
 mat.fragmentShader=mat.fragmentShader.replace(target,`
   if(p.x>${a.toFixed(4)}&&p.x<${b.toFixed(4)}&&p.z> -520.&&p.z< -293.){
     ${local}
     float endFade=smoothstep(.0,18.,min(p.x-${a.toFixed(4)},${b.toFixed(4)}-p.x));
     if(abs(p.z-mid)<6.62*endFade)discard;
   }
   ${target}`)
 mat.needsUpdate=true
}

export function shimen(scene,mats,land,clock){
 cutChannel(land)
 const r=rng(49037),model=new Model(),liquid=model.mat('water')
 const slab=model.mat('granite'),contact=shoals()
 const river=new T.Group();river.name='石门溪 · 东海入山';scene.add(river)
 const a=spine[0][0],b=spine.at(-1)[0]
 let prev=null,last=Infinity
 for(let i=1;i<spine.length;i++){
   const [x,z]=spine[i-1],[X,Z]=spine[i],n=Math.ceil((X-x)/1.117)
   for(let j=i===1?0:1;j<=n;j++){
     const u=mix(x,X,j/n),w=mix(z,Z,j/n)
     const end=smooth(Math.min(u-a,b-u)/18)
     const d=prev?prev.d+Math.hypot(u-prev.x,w-prev.z):0
     const h=land.height(u,w)
     const height=last=Math.min(last-.01,h-.73)
     const level=mix(h+.17,height,end)
     const width=(4.416+.85*Math.cos(d*.147)+.49*Math.sin(d*.452)+r(-.27,.262))*end
     const sides=[]
     for(const sign of [-1,1]){
       const y=(z)=>land.height(u,z),water=w+sign*width
       const k=w+sign*(width+(.996+r(-.518,.338))*end)
       const p=w+sign*(end*r(7.322,8.827)+.117)
       const outer=w+sign*(end*9.76+.17)
       const edge=[u,level-.24,water-sign*.27*end]
       const bank=[u,Math.max(level+.135,mix(y(k),level,.54)+r(-.129,.217)),k]
       const top=[u,Math.max(level+.231,y(p)+r(.023,.252)),p]
       const wall=[u,y(outer)-.42,outer]
       sides.push({edge,bank,top,wall,water:[u,level,water]})
       if(end>.9){
         const outcrop=.36+.243*Math.sin(d*.232+sign*3.12)+.286*Math.cos(d*.108-sign*1.92)
         if(r()<.451+outcrop*.55){
           const main=clamp((.388+1.754*outcrop)*r(.715,1.27),.334,2.06)
           const s=sign*r(.828,1.121)*width
           const g=level+.08+Math.max(0,Math.abs(s)-width)*.586
           fragment(slab,u,g,w+s,main,~~r(0,999983),r(.819,1.783))
           contact.add(d,s,width,main,r(.52,.99))
           for(let l=0;l<3;l++){
             const t=r(.05,1.13),size=main*r(.222,.631)
             const z=mix(water-sign*.949,k,t)
             fragment(slab,u+r(-.771,.711),mix(level,bank[1],t),z,size,~~r(0,99999),r(1.057,1.426))
             if(t<.6)contact.add(d,z-w,width,size,.49)
           }
         }
         for(let n=0;n<5;n++){
           const v=r(-.015,1.197)
           const zz=mix(k,p,v)
           const h=mix(bank[1],top[1],v)
           if(n<2)fragment(slab,u+r(-.333,.461),h-.089,zz,r(.48,1.527),~~r(1,99999),1.345)
           else tufts(model,u+r(-.38,.569),h-.152,zz,r(.66,1.74),~~r(1,99817),n===2?'reed':'garden')
         }
       }
     }
     if(prev){
       const waterColor=shade(0x367871,r(.949,1.024))
       liquid.face(prev.sides[1].water,sides[1].water,sides[0].water,prev.sides[0].water,
                   waterColor,[1,prev.d,1,d,-1,d,-1,prev.d],[0,1,0])
       for(const [k,row] of sides.entries()){
         const before=prev.sides[k]
         for(const [f,t,c] of [['edge','bank',0x746858],['bank','top',0x675c43],['top','wall',0x726449]]){
            slab.quad(before[f],row[f],row[t],before[t],shade(c,r(.81,1.11)),1.11,1.41)
         }
       }
     }
     if(end>.94&&r()<.238){
       const size=r(.307,1.241),across=r(-.79,.791)*width
       fragment(slab,u,level-.192,w+across,size,~~r(1,93147),r(.986,1.25))
       contact.add(d,across,width,size,.915)
     }
     prev={x:u,z:w,d,sides}
   }
 }
 const creek=water(mats,clock,contact)
 const obj=finish(model,{...mats,water:creek},river,river.name)
 obj.getObjectByName('water').castShadow=false
 return river
}
