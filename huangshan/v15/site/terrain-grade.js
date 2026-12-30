// Visual, local cut-and-fill patches only. Never alter height(), route slopes,
// deck coordinates or daylight calculations. If trails are hidden, revert to
// the original uncut faces. tools/grade-ground.mjs reconstructs the binary.
export function roadGrade({T,local,main,mat,n,g,R,cut}){
 const lookup=new Map(),switches=[]
 if(cut[0]!==206132||cut[1]!==n)throw Error('道路切坡数据不匹配')
 let k=3
 for(let i=0;i<cut[2];i++){
   const id=cut[k++],size=cut[k++],rims=cut[k++]
   lookup.set(id,{k,size,rims})
   k+=(size+rims)*9
 }
 if(k!==cut.length)throw Error('道路切坡数据不完整')
 const root=new T.Group();root.name='步道贴地｜仅可视切坡';local.add(root)
 const normal=main.getAttribute('normal')
 const vector=id=>new T.Vector3().fromBufferAttribute(normal,id)
 const arr=new T.Vector3(),side=new T.Vector3()
 function patch(geom,ii){
   const kept=[],position=[],groups=[],UV=[],norm=[]
   for(let j=0;j<ii.length;j+=3){
     const A=ii[j],B=ii[j+1],C=ii[j+2],first=C-A===1,base=first?A:A-1
     const q=lookup.get(base*2+(first?0:1))
     if(!q){kept.push(A,B,C);continue}
     const x0=base%n,z0=Math.floor(base/n)
     const a=vector(A),b=vector(B),c=vector(C)
     for(let f=0;f<q.size+q.rims;f++){
       const offset=q.k+f*9,rim=f>=q.size
       if(rim){
         const dx=cut[offset+3]-cut[offset],dz=cut[offset+5]-cut[offset+2]
         if(Math.abs(dx)+Math.abs(dz)>.00001)side.set(-dz,.135*Math.hypot(dx,dz),dx).normalize()
         else side.set(0,1,0)
       }
       // Mirrored wall triangles make the short transition watertight even
       // when looking back uphill. Do not displace the uncut horizon surface.
       for(let pass=0;pass<(rim?2:1);pass++)for(let l=0;l<3;l++){
         const i=offset+(pass?2-l:l)*3,x=cut[i],y=cut[i+1],z=cut[i+2]
         position.push(x,y,z)
         UV.push(.5+x/(2*R),.5-z/(2*R))
         if(rim)arr.copy(side).multiplyScalar(pass?-1:1)
         else{
           const u=(x-g[x0])/(g[x0+1]-g[x0]),v=(z-g[z0])/(g[z0+1]-g[z0])
           if(first)arr.copy(a).multiplyScalar(1-u-v).addScaledVector(b,v).addScaledVector(c,u)
           else arr.copy(a).multiplyScalar(1-v).addScaledVector(b,1-u).addScaledVector(c,u+v-1)
           arr.normalize()
         }
         norm.push(arr.x,arr.y,arr.z)
       }
     }
   }
   if(!position.length)return
   const surface=new T.BufferGeometry()
   surface.setAttribute('position',new T.Float32BufferAttribute(position,3))
   surface.setAttribute('uv',new T.Float32BufferAttribute(UV,2))
   surface.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
   const mesh=new T.Mesh(surface,mat)
   root.add(mesh)
   switches.push({geom,full:geom.getIndex(),cut:new T.Uint32BufferAttribute(kept,1)})
 }
 let visible
 function show(yes){
   if(visible===yes)return
   root.visible=visible=yes
   for(const b of switches)b.geom.setIndex(yes?b.cut:b.full)
 }
 return {patch,show,root}
}
