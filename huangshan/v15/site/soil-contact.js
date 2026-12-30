// Rapid local grounding strokes follow the actual terrain so they cannot float
// above a sloping path. This only shades already painted fragments.
export function soilContact(T,lite){
 const N=lite?320:576,L=lite?62:86,scale=N/L
 const bytes=new Uint8Array(N*N).fill(255)
 const mask=new T.DataTexture(bytes,N,N,T.RedFormat)
 mask.magFilter=mask.minFilter=T.LinearFilter;mask.generateMipmaps=false;mask.needsUpdate=true
 const view=new T.Vector3(1e5,1e5,L)
 function begin(p){
   view.x=Math.round(p.x*scale)/scale;view.y=Math.round(p.z*scale)/scale
   bytes.fill(255)
 }
 function paint(x,z,r,weight){
   if(r<.01||weight<.005)return
   const a=N*.5+(x-view.x)*scale-.5,b=N*.5+(z-view.y)*scale-.5
   const R=Math.max(1.4,r*scale),inv=1/(R*R)
   let i0=Math.max(0,Math.floor(a-R)),i1=Math.min(N-1,Math.ceil(a+R)),j0=Math.max(0,Math.floor(b-R)),j1=Math.min(N-1,Math.ceil(b+R))
   for(let j=j0;j<=j1;j++){
      let d=(b-j)*(b-j)
      for(let i=i0;i<=i1;i++){
         const q=1-((a-i)*(a-i)+d)*inv
         if(q>0){let s=j*N+i;bytes[s]=Math.round(bytes[s]*(1-q*q*weight))}
      }
   }
 }
 function end(){mask.needsUpdate=true}
 function reset(){view.x=view.y=1e6}
 return {mask,view,begin,paint,end,reset}
}
