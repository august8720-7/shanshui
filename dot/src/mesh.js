// CPU geometry builder. Outputs ordinary indexed BufferGeometry for both the live scene and Blender.
import * as T from 'three'
import earcut from 'earcut'
import {TAU, PI,sin,cos,hypot,mix,shade,min,max,abs} from './math.js'
const up=[0,1,0],v1=new T.Vector3(),v2=new T.Vector3(),va=new T.Vector3(),vb=new T.Vector3()
const norm=(a,b,c)=>{
 va.fromArray(a)
 v1.fromArray(b).sub(va);v2.fromArray(c).sub(va)
 return v1.cross(v2).normalize().toArray()
}
export const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
export const lerpPt=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]
export function lathePt(x,y,z,r,a){return [x+r*sin(a),y,z+r*cos(a)]}
export class Batch{
 constructor(){
  this.pos=[];this.nor=[];this.col=[];this.tex=[];this.ind=[]
 }
 vertex(p,n,c,u,v){
  this.pos.push(p[0],p[1],p[2])
  this.nor.push(n[0],n[1],n[2])
  this.col.push(c>>16,(c>>8)&255,c&255)
  this.tex.push(u,v)
  return this.pos.length/3-1
 }
 tri(a,b,c,col,uv=null,n=norm(a,b,c)){
  const i=this.vertex(a,n,col,uv?.[0]||0,uv?.[1]||0)
  this.vertex(b,n,col,uv?.[2]??1,uv?.[3]||0)
  this.vertex(c,n,col,uv?.[4]||0,uv?.[5]??1)
  this.ind.push(i,i+1,i+2)
 }
 quad(a,b,c,d,col=0xffffff,w=1,h=1,n=null,u=0,v=0,top=null){
  n=n||norm(a,b,d)
  const i=this.vertex(a,n,col,u,v)
  this.vertex(b,n,col,u+w,v)
  this.vertex(c,n,top??col,u+w,v+h)
  this.vertex(d,n,top??col,u,v+h)
  this.ind.push(i,i+1,i+2,i,i+2,i+3)
 }
 face(a,b,c,d,col,uvs,n=norm(a,b,d)){
  const i=this.vertex(a,n,col,uvs[0],uvs[1])
  this.vertex(b,n,col,uvs[2],uvs[3])
  this.vertex(c,n,col,uvs[4],uvs[5])
  this.vertex(d,n,col,uvs[6],uvs[7])
  this.ind.push(i,i+1,i+2,i,i+2,i+3)
 }
 polygon(rings,y,col,scale=3){
  const points=[],holes=[]
  for(const r of rings){if(points.length)holes.push(points.length/2);points.push(...r)}
  const offset=this.pos.length/3,indices=earcut(points,holes)
  for(let i=0;i<points.length;i+=2){
   let x=points[i],z=points[i+1]
   this.vertex([x,typeof y==='function'?y(x,z):y,z],up,col,x/scale,z/scale)
  }
  for(let i=0;i<indices.length;i+=3)this.ind.push(offset+indices[i],offset+indices[i+2],offset+indices[i+1])
 }
 box(x,y,z,w,h,d,col=0xffffff,a=0,uv=2,topCol=col){
  const u=cos(a)*w*.5,v=sin(a)*w*.5,r=-sin(a)*d*.5,s=cos(a)*d*.5,
  y0=y-h*.5,y1=y+h*.5
  const A=[x-u-r,y0,z-v-s],B=[x+u-r,y0,z+v-s],C=[x+u+r,y0,z+v+s],D=[x-u+r,y0,z-v+s],
        E=[A[0],y1,A[2]],F=[B[0],y1,B[2]],G=[C[0],y1,C[2]],H=[D[0],y1,D[2]]
  this.quad(B,A,E,F,col,w/uv,h/uv)
  this.quad(C,B,F,G,col,d/uv,h/uv)
  this.quad(D,C,G,H,col,w/uv,h/uv)
  this.quad(A,D,H,E,col,d/uv,h/uv)
  this.quad(H,G,F,E,topCol,w/uv,d/uv)
  this.quad(A,B,C,D,shade(col,.8),w/uv,d/uv)
 }
 // A tapered beam along any axis. Faceted for dressed stone, smooth for wood and branches.
 tube(a,b,r,r2=r,col=0xffffff,sides=7,caps=false,smooth=true,rep=1,angle=0,endCol=col){
  const axis=va.fromArray(b).sub(vb.fromArray(a)),length=axis.length()
  if(length<1e-5)return
  axis.multiplyScalar(1/length)
  const u=v1.set(0,0,1)
  if(abs(axis.z)>.93)u.set(1,0,0)
  u.cross(axis).normalize()
  const v=v2.crossVectors(axis,u).normalize()
  let pt,qt,nt,first,second
  for(let i=0;i<=sides;i++){
   const t=TAU*i/sides+angle,ct=cos(t),st=sin(t)
   const n=[u.x*ct+v.x*st,u.y*ct+v.y*st,u.z*ct+v.z*st],p=add(a,n,r),q=add(b,n,r2)
   if(!i){first=p;second=q}
   else{
    const ix=this.pos.length/3,nn=smooth?nt:[(nt[0]+n[0])*.5,(nt[1]+n[1])*.5,(nt[2]+n[2])*.5]
    const w=(r+r2)*PI/sides/rep,h=length/rep
    this.vertex(pt,nn,col,(i-1)*w,0);this.vertex(p,smooth?n:nn,col,i*w,0)
    this.vertex(q,smooth?n:nn,endCol,i*w,h);this.vertex(qt,nn,endCol,(i-1)*w,h)
    this.ind.push(ix,ix+1,ix+2,ix,ix+2,ix+3)
    if(caps&&i>1&&i<sides){
     // Avoid temporary normals disturbing the local basis.
     if(r>.0001)this.tri(first,p,pt,col,null,[-axis.x,-axis.y,-axis.z])
     if(r2>.0001)this.tri(second,qt,q,endCol,null,[axis.x,axis.y,axis.z])
    }
   }
   pt=p;qt=q;nt=n
  }
 }
 post(x,y,z,r,h,col=0xffffff,r2=r,n=8,caps=true,smooth=false,angle=0){
  this.tube([x,y,z],[x,y+h,z],r,r2,col,n,caps,smooth,1,angle)
 }
 orb(x,y,z,rx,ry,rz,col,sides=9,stacks=6,a=0){
  const base=this.pos.length/3,ca=cos(a),sa=sin(a)
  for(let i=0;i<=stacks;i++){
   const b=PI*(i/stacks-.5),cb=cos(b),sy=sin(b)
   for(let j=0;j<=sides;j++){
    const q=j/sides*TAU,sx=sin(q)*cb,sz=cos(q)*cb
    this.vertex([x+ca*rx*sx-sa*rz*sz,y+ry*sy,z+sa*rx*sx+ca*rz*sz],
     [ca*sx-sa*sz,sy,sa*sx+ca*sz],col,j/sides,i/stacks)
    if(i&&j){const k=base+i*(sides+1)+j
     this.ind.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1)}
   }
  }
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(this.col,3,true))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.tex,2))
  if(this.sprouts)g.userData.xhSprouts=this.sprouts
  g.setIndex(this.ind)
  g.computeBoundingSphere()
  return g
 }
}
export class Model{
 constructor(){this.sheets={}}
 mat(key='plain'){return this.sheets[key]??(this.sheets[key]=new Batch())}
 get solid(){return this.mat('plain')}
 build(mats,name='',shadow=true){
  const root=new T.Group();root.name=name
  if(this.xhCaps)root.xhCaps=this.xhCaps
  if(this.xhFixtures)root.xhFixtures=this.xhFixtures
  for(const [key,b] of Object.entries(this.sheets)){
   if(!b.ind.length)continue
   const g=b.geometry(),m=mats[key]
   if(!m)throw Error('Missing material: '+key)
   const obj=new T.Mesh(g,m)
   obj.name=key;obj.userData.key=key
   if(shadow&&!m.userData.noShadow)obj.layers.enable(1)
   root.add(obj)
  }
  return root
 }
}
export function place(obj,x,y,z,a=0,s=1){
 obj.position.set(x,y,z);obj.rotation.y=-a;obj.scale.setScalar(s)
 return obj
}
export function destroy(obj){
 obj.removeFromParent()
 obj.traverse(o=>{if(o.geometry)o.geometry.dispose()})
}
export function tileKey(x,z,size){return Math.floor(x/size)*32768+Math.floor(z/size)}
export class Tiles{
 constructor(size=260){this.size=size;this.items=new Map()}
 tile(x,z){
  const k=tileKey(x,z,this.size)
  if(!this.items.has(k))this.items.set(k,new Model())
  return this.items.get(k)
 }
 build(mats,root,tag,shadow=true,dist=Infinity){
  let j=0
  for(const model of this.items.values()){
   const obj=model.build(mats,tag+' '+(++j),shadow)
   if(dist!==Infinity)obj.traverse(o=>{if(o.geometry)o.userData.range=dist})
   root.add(obj)
  }
  this.items.clear()
 }
}
