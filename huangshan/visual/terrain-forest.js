import {terrainScree} from './terrain-scree.js'
import {finishMaps} from './alpine-finish.js'
import {seedBanks,bankShape} from './trailbed.js'
import {instanceWindow} from './instance-window.js'
import {pineSprays} from './pine-sprays.js'
import {landmarkClearings} from './landmark-views.js'
// Botanical layer. Everything here is illustration, never a navigable surface.
// Buildings are OSM footprints in local metres (models-sources.md).
import {buildings} from './models-geometry.js'
export function pineBelt({T,geo,height,forest,pines,radiance,lite,atlas,sunUniform,dawnUniform,layer}){
  const v=(...p)=>new T.Vector3(...p),tau=Math.PI*2
  let seed=344
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const canvas=document.createElement('canvas'),res=lite?480:768
  canvas.width=canvas.height=res
  const ctx=canvas.getContext('2d',{alpha:false}),mask=new T.CanvasTexture(canvas)
  const center=new T.Vector2(999999,999999)
  const stamp=document.createElement('canvas');stamp.width=stamp.height=80
  const ink=stamp.getContext('2d')
  function spot(x,y,r,a){
    let g=ink.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(.57,'rgba(0,0,0,'+a*.79+')');g.addColorStop(1,'rgba(0,0,0,0)')
    ink.fillStyle=g;ink.fillRect(x-r,y-r,2*r,2*r)
  }
  // Grounding of the nearest crowns follows the same sun vector as roofs and paths.
  const lobes=Array.from({length:17},()=>[rand()*tau,rand()*10,7+rand()*10])
  function pineShadow(){
    const sun=sunUniform.value,scale=38/Math.max(.01,Math.hypot(sun.x,sun.z))
    const dx=-sun.x*scale,dz=-sun.z*scale
    ink.clearRect(0,0,80,80);spot(50,57,11,.64)
    for(let [a,b,r] of lobes)spot(50+dx+Math.cos(a)*b,57+dz+Math.sin(a)*b,r,.142)
    for(let t=0;t<6;t++)spot(50+dx*t/6,57+dz*t/6,4+t*1.87,.147)
  }
  // Each atlas card is model space rather than screen-aligned. Real curved
  // trunks and stems are used for the closest trees, impostors farther out.
  const skeleton=[0,1,2].map(()=>({knots:[],arms:[]}))
  function template(type,id){
    let p=[],uv=[],color=[],ii=[],bend=[]
    const point=(pos,k,x,y,b,normal=null)=>{
      // Signed-byte radial axes for directional bark light. No new textures.
      if(normal)bend.push(Math.round(normal.x*127),Math.round(normal.y*127),Math.round(normal.z*127))
      else bend.push(0,0,0)
      p.push(...pos);uv.push((k%3+.021+.958*x)/3,(3-Math.floor(k/3)+.021+.958*y)/4);color.push(b)
    }
    function quad(a,b,c,d,k,light,up){
      let n=p.length/3
      point(a,k,0,0,light);point(b,k,1,0,light);point(c,k,1,1,up);point(d,k,0,1,up)
      ii.push(n,n+1,n+2,n,n+2,n+3)
    }
    function card(o,w,h,k,L=.79,H=1.19,root=.13){
      const q=(x,y)=>o.clone().addScaledVector(w,x).addScaledVector(h,y-root)
      if(k>2&&k<9||lite){quad(q(-.5,0),q(.5,0),q(.5,1),q(-.5,1),k,L,H);return}
      // A folded fan rather than a flat four-corner leaf: preserves volume at grazing angles.
      let n=p.length/3
      const e=h.clone().cross(w).normalize().multiplyScalar(Math.min(k>=9?.116:.301,.168*Math.min(w.length(),h.length())))
      point(q(-.5,0),k,0,0,L);point(q(.5,0),k,1,0,L)
      point(q(.5,1),k,1,1,H);point(q(-.5,1),k,0,1,H)
      point(q(0,.57).add(e),k,.5,.57,.95*H)
      ii.push(n,n+1,n+4,n+1,n+2,n+4,n+2,n+3,n+4,n+3,n,n+4)
    }
    function limb(a,b,r,R,count){
      const axis=b.clone().sub(a).normalize(),e=axis.clone().cross(v(0,0,1)).normalize(),f=axis.clone().cross(e)
      const rad=i=>e.clone().multiplyScalar(Math.cos(tau*i/count)).addScaledVector(f,Math.sin(tau*i/count))
      let n=p.length/3
      for(let i=0;i<=count;i++){
        let d=rad(i),q=.83+.15*d.x+.17*d.y+.16*rand()
        point(a.clone().addScaledVector(d,r),8,i/count,0,q,d)
        point(b.clone().addScaledVector(d,R),8,i/count,1,q+.16,d)
        if(i<count){ii.push(n,n+1,n+2,n+2,n+1,n+3);n+=2}
      }
    }
    // Fold the closest fine fans around their branch tip. At grazing angles
    // these still have a visible thickness instead of disappearing edge-on.
    function vane(a,b,c,d,k,L,H){
       const n=p.length/3
       point(a,k,0,0,L);point(b,k,1,0,L);point(c,k,1,1,H);point(d,k,0,1,H)
       const crest=a.clone().lerp(c,.53)
       crest.y+=Math.min(.144,.131*a.distanceTo(b))
       crest.y=Math.min(Math.max(a.y,b.y,c.y,d.y),crest.y)
       point(crest,k,.53,.53,H*.861)
       ii.push(n,n+1,n+4,n+1,n+2,n+4,n+2,n+3,n+4,n+3,n,n+4)
    }
    const horiz=(a,l)=>v(l*Math.cos(a),0,l*Math.sin(a))
    if(type==='near'){
      let o=v(0,-.52,0),chain=[]
      for(let i=0;i<=8;i++){
        let t=i/8,q=v(.45*t+.3*Math.sin(t*6+id)*t+.11*rand(),.37+5.12*t,.62*t+.22*Math.sin(t*9)*t)
        limb(o,q,.225-.16*t,.206-.158*t,6);chain.push(q);o=q
      }
      skeleton[id].knots=chain
      for(let i=0;i<9;i++){
        let k=i*.118,a=2.4*i+id*1.22,l=2.13-1.19*k+.36*rand(),o=chain[2+Math.floor(i*.72)]
        let A=o.clone().add(horiz(a,l*.55)).add(v(0,.056+rand()*.29,0))
        let B=o.clone().add(horiz(a-.2,l)).add(v(0,.42+rand()*.3,0))
        skeleton[id].arms.push({base:o,join:A,tip:B,a,t:k})
        limb(o,A,.081-.034*k,.058-.027*k,4);limb(A,B,.061-.025*k,.022,3)
        let size=1.97-.39*k+.32*rand()
        for(let j=0;j<2;j++){
          let b=a+(j===0?.36:-.63)
          let W=horiz(b+1.571,size),H=horiz(b,size*(j===1?.69:.43)).add(v(0,size*(j===1?.4:.64),0))
          const branch=j===0?B:A
          card(branch,W,H,(i+j+id)%3,.56+.19*k,1.06+.25*k)
          if(!lite||j===0){
            const axis=horiz(b+1.26,size*.71).add(v(0,size*(.22+.38*rand()),0))
            const crown=branch.clone().addScaledVector(H,.514)
            card(crown,horiz(b+.13,size*.677),axis,6,.591,.935,.51)
          }
        }
      }
      card(o,horiz(.66,2.84),v(.3,1.15,1.38),id,.8,1.25)
      card(o,horiz(-.9,2.65),v(-.88,.85,-.74),(id+1)%3,.83,1.21)
      card(o.clone().add(v(.11,.63,0)),v(2.57,.34,0),v(.22,.38,2.57),6,.827,1.096,.5)
    }else if(type==='sprays'){
      pineSprays({T,id,shape:skeleton[id],card,limb,quad:lite?quad:vane,horiz,lite})
    }else if(type==='mid'){
      card(v(0,-.48,0),v(6.76,0,0),v(0,7.48,.08),id+3,.57,1.18,.032)
      card(v(0,-.48,0),v(0,0,6.69),v(.05,7.34,.08),3+(id+2)%3,.62,1.21,.032)
      card(v(.136*id,4.85+.18*id,.19),v(4.12,.89,0),v(.02,.624,4.777),6,.773,1.094,.5)
    }else if(type==='bank'){
      bankShape(id,{card,point,v,p,ii})
    }else if(type==='under'){
      card(v(0,-.058,0),v(1.3,0,0),v(-.19,1.05,.25),9+id,.64,1.19,.05)
      card(v(0,-.052,0),v(0,0,1.33),v(.211,1.13,-.039),9+id,.61,1.21,.05)
      if(!lite)card(v(.125,-.061,-.03),v(.613,0,.52),v(.37,.709,-.309),9+(id+1)%3,.63,1.09,.052)
    }else{
      card(v(0,-.1,0),v(2.45,0,0),v(.03,1.36,.45),7,.68,1.27,.065)
      card(v(0,-.1,0),v(0,0,2.12),v(.63,1.21,.11),7,.64,1.11,.065)
    }
    if(type==='near'||type==='sprays'){
       // Wind-bent pines: apply one continuous in-model curve to both wood and
       // sprays. Keep every root, vertical extent and enclosing radius fixed.
       const oldRadius=p.reduce((m,x,i)=>i%3===0?Math.max(m,Math.hypot(x,p[i+2])):m,0)
       for(let j=0;j<p.length;j+=3){
          const y=p[j+1]
          if(y<.02)continue
          const r=Math.hypot(p[j],p[j+2]),t=T.MathUtils.smoothstep(y,.08,1.92)
          const yaw=.15*t*Math.sin(1.56*y+1.71*id)
          const u=Math.cos(yaw),v=Math.sin(yaw),gain=t*Math.max(0,1.-r/2.94)
          const dx=.291*Math.sin(y*1.29+id*1.32)+.122*Math.sin(y*2.33+id)
          const dz=.189*Math.sin(y*1.143+id*2.31)-.092*Math.sin(y*2.96)
          const x=p[j]*u+p[j+2]*v+gain*dx,z=p[j+2]*u-p[j]*v+gain*dz
          const t0=Math.min(1,oldRadius/Math.max(.0001,Math.hypot(x,z)))
          p[j]=x*t0;p[j+2]=z*t0
       }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('hsRadial',new T.Int8BufferAttribute(bend,3,true))
    for(let [key,values,n] of [['position',p,3],['uv',uv,2],['light',color,1]])g.setAttribute(key,new T.Float32BufferAttribute(values,n))
    g.setIndex(ii);g.computeBoundingSphere();return g
  }
  const outer=lite?331:489,inner=lite?41:68
  pines.premultiplyAlpha=true;pines.anisotropy=lite?1:4
  const focus={value:new T.Vector4(0,0,0,0)}
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    uniforms:{...finishMaps(T),uFocus:focus,uSun:sunUniform,uDawn:dawnUniform,uAtlas:{value:atlas},uPines:{value:pines},uTerrain:{value:radiance},uOuter:{value:outer}},
    vertexShader:`
      attribute float light; attribute vec2 silhouette; attribute vec3 hsRadial;
      uniform vec4 uFocus; varying float visibility;
      uniform float uOuter;
      uniform sampler2D uTerrain,uAtlas; uniform vec3 uSun; uniform float uDawn;
      varying vec3 tint,vGrove,vSpruce;
      varying float dist;
      varying vec2 u;
      void main(){
        vec3 foot=instanceMatrix[3].xyz;
        dist=distance(cameraPosition,foot);
        // Suppress whole unsurveyed tree instances whose crown/trunk masks the
        // focus in a close hero view. Real terrain & registered sights stay intact.
        visibility=1.;
        if(uFocus.w>.1 && dist<176.){
          vec3 ray=uFocus.xyz-cameraPosition;
          float metres=max(.01,length(ray));
          float stalk=instanceMatrix[1].y*silhouette.y;
          float crown=length(instanceMatrix[0].xyz)*abs(silhouette.x);
          vec3 to=foot-cameraPosition+vec3(0.,stalk*.52,0.);
          float t=clamp(dot(to,ray)/(metres*metres),0.,1.);
          vec3 gap=to-t*ray;
          float radial=max(.1,min(2.25,.098*t*metres))*uFocus.w;
          float d=length(gap/vec3(crown+radial,stalk*.565+radial,crown+radial));
          float side=1.-smoothstep(.98,1.38,d);
          float near=1.-smoothstep(0.,1.,max(0.,dist-.55*crown-1.5));
          float loss=max(side,near)*(1.-smoothstep(127.,168.,metres));
          visibility=1.-loss;
          if(visibility<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
        }
        if(silhouette.x<0.){
          if(silhouette.y<1.4){
             // The active 37-metre patch moves on the forest grid; 37 - 10√2
             // keeps the visible 21.4 m of ground cover inside every patch.
             visibility*=1.-smoothstep(13.3,21.4,dist);
          }
          visibility*=1.-smoothstep(${lite?'17.,28.':'30.,49.'},dist);
          if(visibility<.003){gl_Position=vec4(2.,2.,2.,1.);return;}
        }
        vec3 sun=texture2D(uTerrain,.5+foot.xz*vec2(1.,-1.)/23652.).rgb;
        vec3 pt=mat3(instanceMatrix)*position;
        vec2 horizon=texture2D(uAtlas,.5+foot.xz*vec2(1.,-1.)/23652.).rg;
        float slope=mix(horizon.r,horizon.g,uDawn)*79.-5.;
        sun.r=smoothstep(-1.54,1.98,degrees(asin(uSun.y))-slope);
        float side=clamp(dot(pt.xz,uSun.xz)*.166,-.247,.18);
        tint=instanceColor*(abs(light)+side)*mix(vec3(.65,.76,.91),vec3(1.02,.975,.91),sun.r)*(.86+.26*sun.g);
        float top=clamp(pt.y/max(.08,abs(instanceMatrix[1].y)*silhouette.y),0.,1.);
        float ambient=smoothstep(.07,.76,top);
        float facing=max(.0,dot(normalize(vec3(pt.x,.521,pt.z)),uSun))*.65+.35*ambient;
        tint*=mix(vec3(.822,.902,.962),vec3(1.062,1.033,.906),ambient*(.77+.23*facing));
        tint*=mix(vec3(.948,.994,.991),mix(vec3(.659,.756,.853),vec3(1.163,.856,.526),sun.r),uDawn);
        vGrove=foot+pt;
        vSpruce=vec3(sun.r,top,light<0.?1.:0.);
        if(dot(hsRadial,hsRadial)>.3){
           vec3 normalAxis=normalize(mat3(instanceMatrix)*hsRadial);
           float sunward=clamp(dot(normalAxis,uSun),.0,1.)*sun.r;
           tint*=mix(vec3(.748,.827,.991),vec3(1.229,1.111,.996),sunward);
        }
        if(light<0.)tint*=vec3(.991,.983,1.023);
        u=uv;
        // Fold the outermost individual silhouettes back into the canopy layer.
        pt*=1.-smoothstep(uOuter*.71,uOuter,dist);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(foot+pt,1.);
      }`,
    fragmentShader:`
     varying vec3 tint;
     varying float dist;
     varying vec2 u;
     varying vec3 vGrove;
     varying vec3 vSpruce; // incident, local height, rock flag
     uniform sampler2D hsPlate,hsQuartz;
     uniform vec3 uSun;
     uniform sampler2D uPines; varying float visibility;
     void main(){
       vec4 sprite=texture2D(uPines,u);
       float alpha=mix(.296,.176,smoothstep(2.,92.,dist));
       if(sprite.a<alpha||dist<1.97)discard;
       float bark=step(.67,u.x)*step(.255,u.y)*(1.-step(.498,u.y));
       vec3 col=sprite.rgb*tint/max(.302,sprite.a);
       float incident=vSpruce.x,top=vSpruce.y;
       if(visibility<.997){
          // Remove the old one-pixel screen-door pattern. Thin sprays recede
          // along their own fixed mask and luminance, never gl_FragCoord.
          float age=dot(sprite.rgb,vec3(.29,.57,.14))/max(.31,sprite.a);
          float keep=.54*sprite.a+.42*smoothstep(.042,.459,age)+.035*top;
          if(keep<1.-visibility)discard;
       }
       float a=dot(col,vec3(.253,.668,.079));
       if(bark>.5){
         if(vSpruce.z>.5){
            // Talus previously used the trunk swatch. Use the same fused
            // feldspar relief as the trail wall, in world-space metres.
            vec2 sampleP=vGrove.xz+vec2(.181,-.631)*vGrove.y;
            vec3 stone=texture2D(hsQuartz,sampleP*1.324).rgb;
            float tau=dot(stone,vec3(.299,.587,.114));
            vec2 ridge=(stone.rb-tau)*2.485;
            float albedo=.353+.632*(tau-.529)+.096*dot(ridge,uSun.xz);
            col=clamp(albedo,.174,.698)*vec3(.961,.982,1.)*tint;
         }else{
            vec2 barkU=vec2((fract(u.x*3.)-.021)/.958,vGrove.y*.808+dot(vGrove.xz,vec2(.137,.166)));
            vec3 detail=texture2D(hsPlate,barkU).rgb;
            float grain=dot(detail,vec3(.298,.57,.132));
            float groove=clamp(1.+.97*(grain-.315),.56,1.321);
            vec3 sunTint=mix(vec3(.794,.924,1.037),vec3(1.106,1.028,.89),incident);
            col=mix(col,detail*tint*sunTint*groove,.883);
            col*=.816+.184*smoothstep(.01,.27,top);
         }
       }else{
          float leaf=step(.501,u.y)+step(.258,u.y)*(1.-step(.499,u.y))*(1.-step(.332,u.x));
          float edge=smoothstep(.122,.428,a);
          float light=clamp(.4*top+.79*edge,.0,1.);
          vec3 penumbra=mix(vec3(.794,.899,1.015),vec3(.803,.948,1.006),edge);
          vec3 glint=mix(vec3(.99,1.032,.949),vec3(1.284,1.121,.886),edge);
          col*=mix(penumbra,glint,incident*light);
          float straw=(1.-step(.25,u.y))*step(.333,u.x)*(1.-step(.667,u.x));
          col*=mix(vec3(1.),vec3(.588,.617,.791),straw);
          col+=leaf*vec3(.018,.023,.026)*(1.-edge);
          col+=vec3(.067,.047,.012)*edge*edge*incident*leaf;
          // A soft shoulder preserves glints on dried blades without glowing
          // orange in a hollow. Tone the brightest values, not the shadows.
          float peak=max(max(col.r,col.g),col.b);
          if(peak>.642)col*=(.642+.296*(1.-exp((.642-peak)*2.96)))/peak;
          col=mix(col,vec3(a*.946,a,a*.983),.107);
       }
       // The far end of the instanced forests matches the silhouette layer:
       // an optical fade over metres, not a uniform blue tone past 90 m.
       float path=max(.0,dist-45.);
       float valley=exp(-max(.0,vGrove.y-493.)*.00093023);
       float haze=(1.-exp(-(0.000054+.000115*valley)*path))*.88;
       float sunshine=pow(max(.0,dot(normalize(vGrove-cameraPosition),uSun)),6.3);
       vec3 air=mix(vec3(.58,.675,.751),vec3(.881,.758,.581),sunshine*.346);
       col=mix(col,air,haze);
       gl_FragColor=vec4(col,1.);
     }`
  })
  const all=[]
  function pool(type,id,cap){
    const g=template(type,id),pair=({bank:[-.8,1.13],under:[.7,1.1],bush:[1.27,1.4],near:[3.34,7.4],sprays:[-3.34,7.4],mid:[3.45,7.6]})[type]
    const attr=new Float32Array(2*g.attributes.position.count)
    for(let i=0;i<attr.length;i+=2)attr.set(pair,i)
    g.setAttribute('silhouette',new T.BufferAttribute(attr,2))
    const m=new T.InstancedMesh(g,material,cap)
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.name='松林｜'+({near:'枝干',sprays:'针束枝梢',mid:'林缘',bush:'灌木',under:'林下草木',bank:'林缘冬草与碎砾'})[type]+(id+1);m.frustumCulled=false
    m.count=0;all.push(m);forest.add(m);return m
  }
  const near=[0,1,2].map(i=>pool('near',i,lite?110:212)),mid=[0,1,2].map(i=>pool('mid',i,lite?2830:6400)),bush=pool('bush',0,lite?750:1650)
  const sprays=[0,1,2].map(i=>pool('sprays',i,lite?37:97))
  const herbs=[0,1,2].map(i=>pool('under',i,lite?548:1320))
  const banks=lite?[]:[0,1,2].map(i=>pool('bank',i,1240))
  const roadside=new Map(),solid=new Set()
  const keep=new Set(),tileCache=new Map(),addr=(x,z)=>Math.round(x/2)*20000+Math.round(z/2)
  // ±12.288 km includes every clearing. At 8 m (12 m on budget devices)
  // a texel is a conservative canopy mask, not a new elevation measurement.
  const tiles=lite?2048:3072,k=tiles/12288
  const belt=new Uint8Array(tiles*tiles),coarse=new T.DataTexture(belt,tiles,tiles,T.RedFormat)
  coarse.magFilter=coarse.minFilter=T.NearestFilter
  function reserve(x,z,r){
    let X=Math.round(x/2),Z=Math.round(z/2),D=Math.ceil(r/2)
    for(let i=-D;i<=D;i++)for(let j=-D;j<=D;j++)if(i*i+j*j<=D*D)keep.add((X+i)*20000+Z+j)
  }
  function segment(x,z,X,Z,r){
    let n=Math.max(1,Math.ceil(Math.hypot(x-X,z-Z)/1.86))
    for(let i=0;i<=n;i++)reserve(x+(X-x)*i/n,z+(Z-z)*i/n,r)
  }
  let old=''
  function setTrails(edges=[],places=[],transit=[]){
    keep.clear();solid.clear();roadside.clear();tileCache.clear();old='';scree.reset()
    for(let p of places){
      let q=geo(p.lon,p.lat)
      reserve(q.x,q.z,p.kind==='station'?29:p.kind==='hotel'?15:9)
    }

    // Use the actual footprint as well as the POI. Six-metre dilation on a
    // two-metre grid leaves several metres of clearance near building corners.
    for(let poly of Object.values(buildings)){
      let zs=poly.map(p=>p[1]),len=poly.length
      for(let i=0;i<len;i++)segment(...poly[i],...poly[(i+1)%len],6)
      for(let z=Math.floor(Math.min(...zs));z<=Math.max(...zs);z++){
        let cuts=[]
        for(let j=0;j<len;j++){
          let [x,y]=poly[j],[X,Y]=poly[(j+1)%len]
          if((y>z)!==(Y>z))cuts.push(x+(X-x)*(z-y)/(Y-y))
        }
        cuts.sort((a,b)=>a-b)
        for(let j=0;j+1<cuts.length;j+=2)for(let x=cuts[j];x<=cuts[j+1];x++)keep.add(addr(x,z))
      }
    }
    for(let [x,z,r] of landmarkClearings)reserve(x,z,r)
    for(let [x,z,r] of transit)reserve(x,z,r)
    for(let p of keep)solid.add(p)
    for(let e of edges){
      let prev
      for(let [lon,lat] of e.points||[]){
        let q=geo(lon,lat)
        if(prev){
          segment(prev.x,prev.z,q.x,q.z,4)
          // Nearby ground cover may grow inside the trees' larger clearing,
          // but never intentionally on a tread, even at an abrupt bend.
          let x=prev.x,z=prev.z,dx=q.x-x,dz=q.z-z
          let obj={x,z,dx,dz,inv:1/Math.max(.0001,dx*dx+dz*dz)}
          let i0=Math.floor((Math.min(x,q.x)-2.3)/16),i1=Math.floor((Math.max(x,q.x)+2.3)/16)
          let j0=Math.floor((Math.min(z,q.z)-2.3)/16),j1=Math.floor((Math.max(z,q.z)+2.3)/16)
          for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
            let key=i*20000+j
            if(!roadside.has(key))roadside.set(key,[])
            roadside.get(key).push(obj)
          }
        }
        prev=q
      }
    }
    // No distant canopy intentionally on routes, POIs or surveyed building masks.
    belt.fill(0)
    for(let p of keep){
      const x=Math.round(p/20000),z=p-x*20000
      const a=Math.floor(x*k)+tiles/2,b=Math.floor(z*k)+tiles/2
      if(a>=0&&b>=0&&a<tiles&&b<tiles)belt[b*tiles+a]=255
    }
    coarse.needsUpdate=true
  }
  function canGrow(x,z){
    if(solid.has(addr(x,z)))return false
    const segments=roadside.get(Math.floor(x/16)*20000+Math.floor(z/16))
    if(segments)for(let s of segments){
      let u=x-s.x,v=z-s.z,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)*s.inv))
      if((u-s.dx*t)**2+(v-s.dz*t)**2<4.41)return false
    }
    return true
  }
  function tile(i,j){
    seed=(Math.imul(i,5329141)^Math.imul(j,682117)^75125983)>>>0
    const out=[]
    for(let k=0;k<64;k++){
      // Jittered lattice keeps naturally varied gaps without piles of overlapping trunks.
      let x=i*56+(k%8+rand())*7,z=j*56+((k>>3)+rand())*7
      let keepOut=keep.has(addr(x,z)),y=height(x,z)
      let slope=Math.hypot(height(x+1,z)-y,height(x,z+1)-y)
      let wet=1.01-.17*Math.sin(x*.018+z*.027)-.127*Math.sin(x*.051-z*.036)
      // Smooth exposure mosaic; proposals and hard reservations stay put.
      const clump=.50+.26*Math.sin(.071*x+.054*z+1.31*Math.sin(z*.059))+.18*Math.cos(.043*x-.104*z)
      const uprock=.125+.323*Math.max(0,slope-.4)
      let valid=slope<(.52+rand()*.62)*wet&&clump>uprock
      let r=(.69+rand()*.81)*Math.max(.44,1.06-.53*slope)*(.812+.331*clump),h=r*(.89+.37*rand())
      let t=rand()*tau,I=.68+rand()*.52,knd=Math.min(2,Math.floor(rand()*3)),G=.85+rand()*.21
      if(!keepOut&&valid)out.push({x,y:y-.044,z,r,h,t,I,knd,G})
    }
    return out
  }
  const M=new T.Matrix4(),A=new T.Color()
  function put(m,x,y,z,r,h,t,I,G,sx=0,sz=0){
    if(m.count>=m.instanceMatrix.count)return
    let c=Math.cos(t)*r,s=Math.sin(t)*r
    M.set(c,0,s,x,c*sx-s*sz,h,s*sx+c*sz,y,-s,0,c,z,0,0,0,1)
    m.setMatrixAt(m.count,M);m.setColorAt(m.count,A.setRGB(I*G,I,I*(1.91-G)));m.count++
  }
  function understory(a,b,camY){
    let A=Math.floor(a/12),B=Math.floor(b/12),d=lite?3:4
    for(let i=A-d;i<=A+d;i++)for(let j=B-d;j<=B+d;j++){
      seed=(Math.imul(i,97821291)^Math.imul(j,19349663)^910051)>>>0
      for(let n=0;n<(lite?31:54);n++){
        let x=(i+rand())*12,z=(j+rand())*12,r=.29+rand()*.58,size=r*(.34+rand()*.48)
        let tilt=rand()*tau,tint=.73+rand()*.46,k=Math.min(2,Math.floor(rand()*3))
        const r2=(x-a)**2+(z-b)**2
        if(r2>(lite?1225:2401)||!canGrow(x,z))continue
        let y=height(x,z),slope=Math.hypot(height(x+1,z)-y,height(x,z+1)-y)
        if(r2+(y-camY)**2>(lite?1225:2401)||slope>.76)continue
        // Fold the blades into the local slope. Preserve the original seeds
        // and remove the horizontal cut line of a floating vertical card.
        const sx=.872*(height(x+.5,z)-height(x-.5,z))
        const tiltZ=.872*(height(x,z+.5)-height(x,z-.5))
        const warm=.108+.168*Math.sin(.464*x+.625*z)+.093*Math.sin(.631*x-.428*z)
        const tuft=.768+.119*Math.sin(.982*x+.211*z)+.166*Math.sin(.325*x+.595*z)
        put(herbs[k],x,y-.021,z,r*1.06,size*tuft,tilt,tint*(1.027+warm*.33),.984+warm,sx,tiltZ)
        // Small contact shadows in the same local mask as the pine crowns.
        let q=res/480,sz=r*1.98*q
        ctx.drawImage(stamp,res*.5+(x-a)*q-sz*.52,res*.5+(z-b)*q-sz*.51,sz,sz)
      }
    }
  }
  // Only the nearest trunk/crown layer contributes dappled PCF shadows.
  // Cut out the same botanical alpha silhouettes as the visible colour pass;
  // keep nearby out-of-camera casters indexed, so orbiting doesn't pop shade.
  const shade=!lite&&!!T.MeshDepthMaterial
  if(shade){
    const caster=new T.MeshDepthMaterial({map:pines,alphaTest:.462,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
    caster.name='松枝 · 近景投影'
    for(const q of near){q.castShadow=true;q.customDepthMaterial=caster}
  }
  const visibleOnly=instanceWindow(T,shade?all.filter(m=>!near.includes(m)):all)
  const shadowTrees=shade?instanceWindow(T,near,{preserve:23}):null
  const safeScree=(x,z,r)=>{
    const a=Math.floor((x-r-1.415)/2),b=Math.ceil((x+r+1.415)/2)
    const c=Math.floor((z-r-1.415)/2),d=Math.ceil((z+r+1.415)/2)
    for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
      if(keep.has(i*20000+j)&&(2*i-x)**2+(2*j-z)**2<(r+1.415)**2)return false
    }
    return true
  }
  const nearTrunks=(x,z,r)=>{
    const w=r+.52,ra=w*w
    for(let i=Math.floor((x-w)/56);i<=Math.floor((x+w)/56);i++)
     for(let j=Math.floor((z-w)/56);j<=Math.floor((z+w)/56);j++){
       const k=i+','+j
       if(!tileCache.has(k))tileCache.set(k,tile(i,j))
       if(tileCache.get(k).some(p=>(x-p.x)**2+(z-p.z)**2<ra))return true
     }
    return false
  }
  const scree=terrainScree({T,forest,height,lite,guard:safeScree,wood:nearTrunks,layer,shadows:shade})

  const cull=(camera,renew)=>{visibleOnly(camera,renew);shadowTrees?.(camera,renew)}
  function update(x,z,alt,target,camera){
    if(target)focus.value.set(target.x,target.y,target.z,1)
    else focus.value.w=0
    scree.update(camera,alt)
    forest.visible=alt<outer
    if(!forest.visible){old='';center.set(999999,999999);return}
    const a=Math.round(x/20)*20,b=Math.round(z/20)*20,l=Math.round(alt/30)
    const key=a+','+b+','+l+','+Math.round(sunUniform.value.x*20)
    if(key===old){cull(camera);return}
    old=key;center.set(a,b);pineShadow()
    for(let m of all)m.count=0
    ctx.fillStyle='#fff';ctx.fillRect(0,0,res,res)
    let used=new Set(),C=Math.floor(a/56),D=Math.floor(b/56)
    const radius=Math.ceil(outer/56),camY=height(x,z)+alt
    for(let i=C-radius;i<=C+radius;i++)for(let j=D-radius;j<=D+radius;j++){
      if((i*56+28-a)**2+(j*56+28-b)**2>(outer+45)**2)continue
      let name=i+','+j;used.add(name)
      if(!tileCache.has(name))tileCache.set(name,tile(i,j))
      for(let p of tileCache.get(name)){
        let X=p.x-a,Z=p.z-b,rr=X*X+Z*Z
        if(rr>outer*outer)continue
        let {x,y,z,r,h,t,I,knd,G}=p
        const up=camY-y
        if(rr+up*up>(outer+29)**2)continue
        put((rr+up*up<inner*inner?near:mid)[knd],x,y,z,r,h,t,I,G)
        if(rr+up*up<(lite?41*41:67*67))put(sprays[knd],x,y,z,r,h,t,I,G)
        if(rr<147*147&&alt<185){
          let X=x+Math.sin(t)*2.28,Z=z+Math.cos(t)*2.28
          if(!keep.has(addr(X,Z))){
            const sx=.689*(height(X+.5,Z)-height(X-.5,Z))
            const sz=.689*(height(X,Z+.5)-height(X,Z-.5))
            if(sx*sx+sz*sz<.765)put(bush,X,height(X,Z)-.072,Z,r*1.52,r*.94,t,I,G,sx,sz);
            // A second smaller root on the damp lee of selected pines.
            // Terrain height and all buildings/paths share the old guard.
            if(!lite&&r>.82&&G>.929){
             const d=1.21+.46*Math.sin(t*3.61),a=X-Math.sin(t+.61)*d,b=Z-Math.cos(t+.67)*d
             if(canGrow(a,b)&&canGrow(a-.69,b)&&canGrow(a+.69,b)&&canGrow(a,b-.69)&&canGrow(a,b+.69)){
               const H=height(a,b),gx=(height(a+.4,b)-H)/.4,gz=(height(a,b+.4)-H)/.4
               if(gx*gx+gz*gz<.822)put(bush,a,H-.086,b,r*.71,r*.74,t+1.05,I*.96,G*.98,gx*.689,gz*.689)
             }
            }
          }
        }
        if(rr<239*239&&alt<260){
          let q=res/480,sz=r*14*q
          ctx.globalAlpha=shade?.764:1
          ctx.drawImage(stamp,res*.5+X*q-sz*.625,res*.5+Z*q-sz*.7125,sz,sz)
          ctx.globalAlpha=1
        }
      }
    }
    if(alt<66)understory(a,b,camY)
    if(!lite&&alt<48){
      const q=res/480
      ctx.globalAlpha=.646
      seedBanks(a,b,height,(x,z)=>canGrow(x,z),(id,x,y,z,r,h,t,I,G,sx,sz)=>{
        put(banks[id],x,y,z,r,h,t,I,G,sx,sz)
        const n=r*(id===2?2.49:2.12)*q
        ctx.drawImage(stamp,res*.5+(x-a)*q-n*.58,res*.5+(z-b)*q-n*.596,n,n)
      })
      ctx.globalAlpha=1
    }
    for(let k of tileCache.keys())if(!used.has(k))tileCache.delete(k)
    cull(camera,true)
    mask.needsUpdate=true
  }
  return {mask,coarse,center,update,setTrails}
}

