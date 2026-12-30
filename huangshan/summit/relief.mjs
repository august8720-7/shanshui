// The triangle split must match the terrain's height() on either side
// of the diagonal. Shared by the paper view and offline route tests.
export function sampler(field){
 const size=Math.floor(Math.sqrt(field.length))
 const line=field.subarray(0,size),values=field.subarray(size)
 if(size*size!==values.length||line[size-1]!==11826)throw Error('Invalid elevation grid')
 function locate(x){
   let i=0,j=size-1
   while(j-i>1){
     const k=(i+j)>>1
     if(x<line[k])j=k;else i=k
   }
   return i
 }
 const clamp=x=>Math.max(0,Math.min(1,x))
 return (x,z)=>{
   const i=locate(x),j=locate(z),k=j*size+i
   const u=clamp((x-line[i])/(line[i+1]-line[i])),v=clamp((z-line[j])/(line[j+1]-line[j]))
   return u+v<=1?values[k]*(1-u-v)+values[k+1]*u+values[k+size]*v:
    values[k+size+1]*(u+v-1)+values[k+size]*(1-u)+values[k+1]*(1-v)
 }
}
