// Overview only: measured G vertices and normals sampled from the same DEM.
// No scenic asset is simplified in the 2.5D player view.
const VERT=`
 varying vec3 e;varying vec3 n;varying vec2 t0;
 void main(){
  e=position;n=normal;t0=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const FRAG=`
 uniform sampler2D uTerrain;
 uniform vec3 uSun;
 varying vec3 e;varying vec3 n;varying vec2 t0;
 void main(){
  vec3 normalD=normalize(n);
  vec3 bake=texture2D(uTerrain,t0).rgb;
  float steep=1.-normalD.y;
  float bare=smoothstep(.115,.48,steep)*(.79+.21*smoothstep(910.,1515.,e.y));
  float mist=smoothstep(350.,7800.,length(e.xz)*.64+visionDistance()*0.);
  vec3 forest=mix(vec3(.359,.424,.307),vec3(.228,.359,.316),smoothstep(410.,1640.,e.y));
  vec3 granite=mix(vec3(.426,.449,.426),vec3(.598,.581,.503),max(.17,bake.g));
  float sunlit=clamp(dot(normalD,uSun)*.91+.098,0.,1.);
  float bump=.645+.545*bake.g;
  vec3 paint=mix(forest,granite,bare);
  vec3 light=vec3(.733,.846,.897)+vec3(.299,.225,.118)*sunlit;
  vec3 colour=paint*light*(bump+.08*sunlit);
  colour+=vec3(.028,.043,.059)*(1.-sunlit)*(.69+.31*bake.b);
  vec3 aerial=vec3(.585,.673,.660);
  float edge=smoothstep(8500.,11780.,max(abs(e.x),abs(e.z)));
  colour=mix(colour,aerial,edge*.81+.044*mist*(1.-edge));
  gl_FragColor=vec4(clamp(colour,0.,1.),1.);
 }`.replace('+visionDistance()*0.','')
export function overviewTerrain({T,land,renderer}){
 const src=land.ground?.geometry,base=src?.getAttribute('position'),norm=src?.getAttribute('normal'),uv=src?.getAttribute('uv')
 const n=Math.round(Math.sqrt(base?.count||0))
 if(!base||!norm||!uv||base.count!==n*n||n<24||!renderer?.isWebGLRenderer)return null
 const map=land.ground.material?.uniforms?.uTerrain?.value
 if(!map?.isTexture)return null
 const s=new T.Scene()
 s.background=new T.Color(0x96aca7)
 const sun=land.ground.material.uniforms.uSun?.value?.clone()??new T.Vector3(.38,.55,-.54)
 sun.normalize()
 const style=new T.ShaderMaterial({uniforms:{uTerrain:{value:map},uSun:{value:sun}},
   vertexShader:VERT,fragmentShader:FRAG,toneMapped:false,depthTest:true,depthWrite:true})
 const samples=new Float64Array(n)
 for(let a=0;a<n;a++)samples[a]=base.getX(a)
 for(let i=1;i<n;i++)if(samples[i]<=samples[i-1])return null
 const lower=(v)=>{
   let a=0,b=n-1
   while(b-a>1){const k=(a+b)>>1;if(samples[k]<v)a=k;else b=k}
   return a
 }
 const clampIndex=(x,min=0,max=n-1)=>Math.min(max,Math.max(x,min))
 const range=(lo,hi,stride)=>{
    const out=[];for(let i=lo;i<hi;i+=stride)out.push(i)
    out.push(hi);return out
 }
 function geometry(X,Z){
   const M=X.length,N=Z.length,count=M*N
   const p=new Float32Array(count*3),normal=new Float32Array(count*3),t=new Float32Array(count*2)
   let at=0
   for(const j of Z)for(const i of X){
      const q=j*n+i,d=at*3,e=at*2
      p[d]=base.getX(q);p[d+1]=base.getY(q);p[d+2]=base.getZ(q)
      normal[d]=norm.getX(q);normal[d+1]=norm.getY(q);normal[d+2]=norm.getZ(q)
      t[e]=uv.getX(q);t[e+1]=uv.getY(q);at++
   }
   const idx=count<=65535?new Uint16Array(6*(M-1)*(N-1)):new Uint32Array(6*(M-1)*(N-1))
   let b=0
   for(let z=0;z<N-1;z++)for(let x=0;x<M-1;x++){
      const v=z*M+x
      idx[b++]=v;idx[b++]=v+M;idx[b++]=v+1;idx[b++]=v+1;idx[b++]=v+M;idx[b++]=v+M+1
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('uv',new T.BufferAttribute(t,2))
   g.setIndex(new T.BufferAttribute(idx,1))
   return g
 }
 function globalMesh(maxRows){
   const indices=range(0,n-1,Math.max(1,Math.ceil((n-1)/maxRows)))
   const m=new T.Mesh(geometry(indices,indices),style)
   m.frustumCulled=false;s.add(m)
   return m
 }
 const coarse=globalMesh(152)
 coarse.name='Overlook, original DEM points at coarse stride'
 let mid=null,tile=null,tileKey=null,was='',frame='',alive=false,version=0
 function enable(){alive=true;frame='';was=''}
 function disable(){alive=false;frame='';was=''}
 function tileMesh(pivot,half,aspect){
    const span=Math.min(1880,Math.max(390,1.46*half*Math.max(aspect,1)+524))
    const a=clampIndex(lower(pivot.x-span)-1),b=clampIndex(lower(pivot.x+span)+2)
    const z=clampIndex(lower(pivot.z-span)-1),Z=clampIndex(lower(pivot.z+span)+2)
    // Replace once per roughly 340m shift, not for each pan or gesture.
    const left=clampIndex(Math.floor(a/19)*19),right=clampIndex(Math.ceil(b/19)*19)
    const front=clampIndex(Math.floor(z/19)*19),back=clampIndex(Math.ceil(Z/19)*19)
    if(right-left<3||back-front<3)return false
    const key=[left,right,front,back].join(':')
    if(key===tileKey)return true
    const stride=Math.max(1,Math.ceil(Math.max(right-left,back-front)/148))
    const g=geometry(range(left,right,stride),range(front,back,stride))
    if(!tile){tile=new T.Mesh(g,style);tile.frustumCulled=false;tile.name='Overlook, local detailed DEM vertices';s.add(tile)}
    else{tile.geometry.dispose();tile.geometry=g}
    tileKey=key;version++;return true
 }
 function render(camera,half,pivot){
    if(!alive||!Number.isFinite(half+camera.position.y+pivot.x+pivot.z))return false
    const aspect=camera.aspect
    const far=half>2600||(was==='far'&&half>2380)
    const near=half<645||(was==='near'&&half<725)
    let now='far'
    if(!far){
       if(near&&tileMesh(pivot,half,aspect))now='near'
       else {mid??=globalMesh(207);mid.name='Overlook, original DEM points at middle stride';now='mid'}
    }
    coarse.visible=now==='far'
    if(mid)mid.visible=now==='mid'
    if(tile)tile.visible=now==='near'
    was=now
    const key=now+':'+(now==='near'?version:0)+':'+map.version+':'+renderer.domElement.width+':'+renderer.domElement.height+':'+
       camera.matrixWorldInverse.elements.map(q=>Math.round(q*1e6)).join(',')+':'+camera.projectionMatrix.elements.map(q=>Math.round(q*1e9)).join(',')
    if(key!==frame){renderer.render(s,camera);frame=key}
    return true
 }
 return {enable,disable,render}
}

