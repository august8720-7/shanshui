import {ridgeAir} from './ridge-air.js'
// Distant layer only. Full attribution and reproducibility in terrain-source.md.
// GLO-30 local square meets this lower density GLO-90 annulus at every boundary vertex.
// Degrees and metres share the same tangent-plane approximation as the local project.
const INNER=11826,OUTER=64000,N=256,RINGS=156,SIDE=4*N,SCALE=Math.log(OUTER/INNER)/RINGS
export const mountainAir=String.raw`
   uniform float uLayer;
   vec3 distanceStudy(vec3 p,vec3 d,float r,vec3 n){
     float golden=pow(max(0.,dot(d,sun)),3.);
     float rise=smoothstep(-.112,.116,sun.y);
     float high=smoothstep(400.,10500.,uAlt);
     float peak=smoothstep(70.,1490.,p.y);
     float lit=clamp(.22+.8*dot(n,sun),.0,1.);
     vec3 air=edgeSky(d);
     vec3 day=vec3(.38,.536,.613)+lit*vec3(.132,.115,.087);
     vec3 cool=mix(vec3(.203,.284,.439),vec3(.426,.509,.589),rise);
     vec3 early=mix(cool,mix(vec3(.531,.384,.445),vec3(.883,.667,.492),rise),golden*.77);
     vec3 ridge=mix(day,early+vec3(.044,.021,.008)*lit,uDawn);
     float depth=1.-exp(-max(r-8000.,0.)/(16600.+13000.*high));
     float bank=smoothstep(2250.,12140.,r)*(1.-peak);
     float fog=clamp(.145+.622*depth+.344*bank-.125*peak,0.,1.);
     vec3 shade=mix(ridge,air,fog);
     if(uLayer<.5){
       vec4 media=hsAerial(p,d,length(p-cameraPosition));
       float silhouettes=(1.-smoothstep(25600.,46300.,r))*(1.-.81*uDawn);
       float facet=clamp(.381+.62*dot(n,sun),.0,1.);
       vec3 sleeping=mix(vec3(.375,.496,.583),vec3(.539,.616,.631),facet);
       vec3 distant=mix(sleeping,media.rgb,clamp(.277+.829*media.a,0.,.935));
       shade=mix(shade,distant,silhouettes*.638);
     }
     return mix(shade,air,smoothstep(34500.,62700.,max(abs(p.x),abs(p.z))));
   }
`
export function farMountains({T,scene,uniforms,airModel,vapourGL,lite,g,h,n,grid}){
 const group=new T.Group();group.name='远山｜Copernicus GLO-90 · 远景示意'
 if(grid.length!==SIDE*RINGS||g[n-1]!==INNER)throw Error('远山数据不完整')
 const heights=i=>INNER*Math.exp(SCALE*i)
 const radii=Array.from({length:RINGS+1},(_,i)=>heights(i))
 const tangent=i=>Math.tan((2*i/N-1)*Math.PI/4)
 const tangents=Array.from({length:N+1},(_,i)=>i===0?-1:i===N?1:tangent(i))
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,toneMapped:false,defines:lite?{HS_ECONOMY:1}:{},
   vertexShader:airModel+ridgeAir+mountainAir+`
      varying vec3 tint,ws;
      void main(){
        vec3 p=position;
        float r=length(p.xz-cameraPosition.xz);
        vec3 dir=normalize(p-cameraPosition);
        tint=distanceStudy(p,dir,r,normal);
        // Approximate local curvature only outside the detailed 23.65 km study area.
        float fade=smoothstep(11826.,18000.,max(abs(p.x),abs(p.z)));
        p.y-=r*r*fade/12742000.;ws=p;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
   fragmentShader:airModel+vapourGL+`
      varying vec3 tint,ws;
      void main(){
        vec3 shade=tint;
        if(uDawn>.01&&uHaze>.01){
           float jitter=hsCloudPhase(gl_FragCoord.xy);
           vec4 cloud=cloudPass(ws,uSun,uTime,jitter);
           shade=mix(shade,cloud.rgb,cloud.a);
        }
        gl_FragColor=vec4(shade,1.);
      }`
 })
 // Clockwise as seen on a north-up map; at any compass angle two consecutive
 // squares are neighbours, independent of their different angular resolutions.
 const turn=(s,x,z)=>s===0?[x,z]:s===1?[-z,x]:s===2?[-x,-z]:[z,-x]
 for(let side=0;side<4;side++){
   const pos=[],tri=[],indices=[]
   for(let i=0;i<n;i++){
     let [x,z]=turn(side,g[i],-INNER)
     let j=side===0?i:side===1?i*n+n-1:side===2?n*n-1-i:(n-1-i)*n
     pos.push(x,h[j],z)
   }
   for(let k=1;k<=RINGS;k++){
     const r=radii[k]
     for(let j=0;j<=N;j++){
       let [x,z]=turn(side,tangents[j]*r,-r)
       let y=grid[(k-1)*SIDE+(side*N+j)%SIDE]*.1
       pos.push(x,y,z)
     }
   }
   for(let i=0,j=0;i<n-1||j<N;){
     if(j===N||i<n-1&&g[i+1]/INNER<tangents[j+1]){tri.push(i,i+1,n+j);i++}
     else {tri.push(i,n+j+1,n+j);j++}
   }
   indices.push(tri)
   // Cull far strips as blocks without duplicating elevation attributes.
   const flat=new T.BufferAttribute(new Float32Array(pos),3)
   for(let start=0;start<N;start+=64){
     for(let first=0;first<RINGS-1;first+=54){
       const ids=[]
       for(let k=first;k<Math.min(first+54,RINGS-1);k++)for(let j=start;j<start+64;j++){
         const a=n+k*(N+1)+j,b=a+N+1
         ids.push(a,a+1,b,a+1,b+1,b)
       }
       indices.push(ids)
     }
   }
   const all=new T.BufferGeometry()
   all.setAttribute('position',flat);all.setIndex(indices.flat());all.computeVertexNormals()
   const v=new T.Vector3()
   for(let ids of indices){
     const geom=new T.BufferGeometry();geom.setAttribute('position',flat)
     geom.setAttribute('normal',all.getAttribute('normal'));geom.setIndex(ids)
     const bounds=new T.Box3()
     for(let id of ids)bounds.expandByPoint(v.fromBufferAttribute(flat,id))
     bounds.min.y-=820
     geom.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
     let m=new T.Mesh(geom,material)
     m.renderOrder=512;group.add(m)
   }
 }
 scene.add(group)
 function remoteRay(x,eye,z,angle){
   const dx=Math.sin(angle*Math.PI/180),dz=-Math.cos(angle*Math.PI/180)
   let horizon=-90,range=0,y=0
   for(let k=1;k<=RINGS;k++){
     const r=radii[k],tx=(Math.sign(dx)*r-x)/(dx||1e-13),tz=(Math.sign(dz)*r-z)/(dz||1e-13)
     const s=Math.min(Math.abs(dx)<1e-8?Infinity:tx,Math.abs(dz)<1e-8?Infinity:tz)
     const X=x+dx*s,Z=z+dz*s
     let theta=Math.atan2(X,-Z)+Math.PI/4
     let q=(theta*SIDE/(Math.PI*2)+SIDE)%SIDE
     const i=Math.floor(q),sector=Math.floor(i/N),j=i%N
     const v=(sector===0?X:sector===1?Z:sector===2?-X:-Z)/r
     const t=Math.max(0,Math.min(1,(v-tangents[j])/(tangents[j+1]-tangents[j])))
     let a=grid[(k-1)*SIDE+i],b=grid[(k-1)*SIDE+(i+1)%SIDE]
     const curv=s*s*T.MathUtils.smoothstep(r,INNER,18000)/12742000
     const top=(a+(b-a)*t)*.1-curv
     const elev=Math.atan2(top-eye,s)*180/Math.PI
     if(elev>horizon){horizon=elev;range=s;y=top}
   }
   return {horizon,range,y,remote:true}
 }
 return {group,remoteRay}
}

