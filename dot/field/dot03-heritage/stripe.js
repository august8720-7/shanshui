// Replace just the painted strip on >=7.5 m asphalt roads. The analytic
// coverage integrates the strip over a one-pixel footprint, including at a
// grazing angle. Its visible width is ALWAYS 0.172 m, never a screen stroke.
// If this host changes its shader source, return null and retain native paint.
import {Mesh,ShaderMaterial,DynamicDrawUsage,Matrix4} from 'three'
import {Batch} from '../../src/mesh.js'
import {conform} from '../../src/paving.js'
import {compact} from './compact.js'

const half=.925
const coverage=`
 {
  float lateral=(vUv.y-.5)*${2*half};
  float sampleWidth=max(1.e-4,length(vec2(dFdx(lateral),dFdy(lateral))));
  float lo=max(-.086,lateral-sampleWidth*.5);
  float hi=min(.086,lateral+sampleWidth*.5);
  float amount=clamp((hi-lo)/sampleWidth,0.,1.);
  amount*=1.-smoothstep(1.32,2.0,sampleWidth);
  amount*=1.-smoothstep(380.,720.,distanceToEye);
  if(amount<.00392)discard;
  gl_FragColor=vec4(col,amount);
 }
`
// src/landscape.js first decides whether to use the terrain tessellator
// for the FULL road. A much narrower band cannot repeat that decision
// using its own four heights: the two decisions differ on hillside bends.
// On uncut spans the full road's diagonal is the actual crown. Retain both
// planes of that crown under the decal instead of following a hypothetical
// centreline. In all cases the authored road and its routing stay intact.
export function placeMark(w,marks,point,e,a,b){
 const S=e.path.w*.5,colour=0xd6bb6a
 const A=point(w,e,a,-S),B=point(w,e,a,S),C=point(w,e,b,S),D=point(w,e,b,-S)
 const hill=w.ground(e.x,e.z)>1.16||w.ground(e.bx,e.bz)>1.16
 if(hill&&Math.max(A[1],B[1],C[1],D[1])>=1.25){
  const at=(d,t)=>point(w,e,d,t)
  conform(w,marks,[at(a,-half),at(a,half),at(b,half),at(b,-half)],
   [0,0,0,1,1,1,1,0],colour,[A,B,C,D].map(([x,y,z])=>y-w.ground(x,z)+.009))
  return 2
 }
 const mix=(x,y,t)=>[x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t+.009,x[2]+(y[2]-x[2])*t]
 const t=.5-half/(2*S),u=1-t
 const P=mix(A,B,t),Q=mix(D,C,t),R=mix(D,C,u),U=mix(A,B,u)
 if(Math.max(A[1],B[1],C[1],D[1])-Math.min(A[1],B[1],C[1],D[1])<1e-6){
  marks.face(P,U,R,Q,colour,[0,0,0,1,1,1,1,0])
  return 0
 }
 // The asphalt was split A-B-C and A-C-D. Intersect both edges of
 // the narrow paint support with A-C so that every vertex sits on one
 // of these triangles. UV.y is the across-road coordinate.
 const I=mix(A,C,t),J=mix(A,C,u)
 marks.face(P,U,J,I,colour,[0,0,0,1,u,1,t,0])
 marks.face(I,J,R,Q,colour,[t,0,u,1,1,1,1,0])
 return 1
}

// Keep ONE transparent draw, but don't transform all 86 km of paint in
// front of every camera. Group original triangles by 192 m squares and copy
// only nearby index spans on crossing a 96 m cell. Source positions, leads,
// weather and projection do not change. Each group uses its *measured*
// bounds rather than assuming a mitre belongs to the cell of its first point.
function reduceIndex(mesh,uniform){
 const g=mesh.geometry,attr=g.index,index=attr.array,pos=g.attributes.position.array
 const cells=new Map(),stride=192,step=96
 for(let i=0;i<index.length;i+=3){
  const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
  const X=Math.floor(pos[a]/stride),Z=Math.floor(pos[a+2]/stride)
  const key=32768*X+Z
  let group=cells.get(key)
  if(!group){
   group={x:Infinity,z:Infinity,X:-Infinity,Z:-Infinity,indices:[]}
   cells.set(key,group)
  }
  group.x=Math.min(group.x,pos[a],pos[b],pos[c])
  group.z=Math.min(group.z,pos[a+2],pos[b+2],pos[c+2])
  group.X=Math.max(group.X,pos[a],pos[b],pos[c])
  group.Z=Math.max(group.Z,pos[a+2],pos[b+2],pos[c+2])
  group.indices.push(index[i],index[i+1],index[i+2])
 }
 for(const group of cells.values())group.indices=new index.constructor(group.indices)
 attr.setUsage(DynamicDrawUsage)
 const reach2=(720+Math.SQRT2*.5*step+1)**2
 let lastX,lastZ
 function update(){
  const eye=uniform?.value
  const fixed=mesh.matrixWorld.equals(identity)
  const all=!fixed||!Number.isFinite(eye?.x+eye?.z)
  const x=all?Infinity:Math.round(eye.x/step)*step
  const z=all?Infinity:Math.round(eye.z/step)*step
  if(x===lastX&&z===lastZ)return
  lastX=x;lastZ=z
  let n=0
  for(const group of cells.values()){
   const dx=Math.max(0,group.x-x,x-group.X)
   const dz=Math.max(0,group.z-z,z-group.Z)
   if(!all&&dx*dx+dz*dz>reach2)continue
   index.set(group.indices,n)
   n+=group.indices.length
  }
  g.setDrawRange(0,n)
  if(n){
   attr.clearUpdateRanges?.()
   attr.addUpdateRange?.(0,n)
   attr.needsUpdate=true
  }
 }
 const identity=new Matrix4()
 mesh.onBeforeRender=update
 mesh.userData.paint.tiles=cells.size
}

// The caller supplies deckPoint to avoid importing (and creating a cycle in)
// src/landscape.js. Invalid refs take the stock, already tested drawing path.
export function paintedStripe(w,mats,point,enabled=true){
 const parent=mats?.plain
 if(!enabled||typeof point!=='function'||!parent?.isShaderMaterial)return null
 const src=parent.fragmentShader
 const ending=['gl_FragColor=vec4(col,xhMask);','gl_FragColor=vec4(col,1.);'].find(s=>src.split(s).length===2)
 if(!ending||!src.includes('float distanceToEye=')||!src.includes('varying vec2 vUv;'))return null
 let marks=new Batch()
 const profiles={level:0,fold:0,terrain:0}
 let spans=0,installed=false,length=0
 const span=(e,a,b)=>{
  if(installed)throw Error('Road paint has already been mounted.')
  if(e.path?.type!==1||e.path.w<7.5||!(b>a))return false
  const shape=placeMark(w,marks,point,e,a,b)
  if(shape===2)profiles.terrain++
  else if(shape===1)profiles.fold++
  else profiles.level++
  spans++;length+=b-a
  return true
 }
 function install(root){
  if(installed)throw Error('Road paint has already been mounted.')
  installed=true
  if(!marks.ind.length)return null
  const material=new ShaderMaterial({
   side:parent.side,defines:{...parent.defines},uniforms:{...parent.uniforms},
   vertexShader:parent.vertexShader,fragmentShader:src.replace(ending,coverage),
   polygonOffset:true,polygonOffsetFactor:-.391,polygonOffsetUnits:-4.06,
   transparent:true,depthWrite:false,forceSinglePass:true
  })
  material.name='湖上造物 / 薄涂路面标线'
  material.userData.noShadow=true
  const g=marks.geometry()
  marks=null
  compact(g)
  const mesh=new Mesh(g,material)
  mesh.name='道路 · 防闪烁路面标线'
  mesh.userData.key='heritageStripe'
  mesh.userData.paint={spans,length,width:.172,profiles}
  if(enabled!=='all')reduceIndex(mesh,material.uniforms.lodEye)
  // Keep one batch for all source roads. Do not leave an extra sheet in
  // each road tile; fade before the bases' first distance-cull threshold.
  root.add(mesh)
  let released=false
  mesh.userData.disposePaint=()=>{
   if(released)return
   released=true
   mesh.removeFromParent()
   material.dispose()
   g.dispose()
  }
  return mesh
 }
 return {span,install}
}
