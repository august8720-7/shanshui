/** A fixed-size buffer also handles multi-gigabyte high-poly scene files.
 * GLBs remain bounded by the viewer. They are not artist source containers. */
import fs from 'node:fs'
import {createHash} from 'node:crypto'
export function hash(file){
 const h=createHash('sha256')
 const descriptor=fs.openSync(file,'r')
 try{
  const before=fs.fstatSync(descriptor,{bigint:true})
  const bytes=Buffer.allocUnsafe(4*1024*1024)
  let total=0n,n
  while((n=fs.readSync(descriptor,bytes,0,bytes.length,null))>0){
   h.update(bytes.subarray(0,n))
   total+=BigInt(n)
  }
  const after=fs.fstatSync(descriptor,{bigint:true})
  if(total!==before.size||after.size!==total||before.mtimeNs!==after.mtimeNs)throw Error('校验时文件发生变动 '+file)
 }finally{fs.closeSync(descriptor)}
 return h.digest('hex')
}
