// Contact prints and local frame comparisons for inspection. Source shots stay untouched.
const fs=require('node:fs'),path=require('node:path'),sharp=require('../../dot/node_modules/sharp')
const [tag,start='1',end='100',...compare]=process.argv.slice(2)
const base=path.join(__dirname,'../.build')
for(const part of [tag,...compare])if(!/^[\w-]+$/.test(part))throw Error('请给出本轮验收目录名')
const out=path.join(base,tag),plan=JSON.parse(fs.readFileSync(path.join(out,'plan.json'),'utf8'))
async function main(){
 const width=400,height=225,cols=4
 for(let startId=+start;startId<=+end;startId+=16){
   const items=plan.filter(q=>q.no>=startId&&q.no<=Math.min(+end,startId+15))
   const layers=[]
   for(const q of items){
     const id=String(q.no).padStart(3,'0')
     const left=((q.no-startId)%cols)*width,top=Math.floor((q.no-startId)/cols)*height
     const input=await sharp(path.join(out,id+'.jpg')).resize(width,height).toBuffer()
     const label=Buffer.from('<svg width="48" height="24"><rect width="48" height="24" fill="#0e2c2a" fill-opacity=".85"/><text x="6" y="17" fill="white" font-size="15" font-family="Arial">'+id+'</text></svg>')
     layers.push({input,left,top},{input:label,left,top})
   }
   await sharp({create:{width:cols*width,height:height*Math.ceil(items.length/cols),channels:3,background:'#172522'}})
     .composite(layers).jpeg({quality:93}).toFile(path.join(out,'contact-'+startId+'.jpg'))
 }
 if(compare.length){
   const other=path.join(base,compare[0])
   const deltas=[]
   for(const q of plan.filter(q=>q.no>=+start&&q.no<=+end)){
     const image=String(q.no).padStart(3,'0')+'.jpg'
     const read=folder=>sharp(path.join(folder,image)).resize(320,180).removeAlpha().raw().toBuffer()
     const a=await read(other),b=await read(out)
     let sum=0,changed=0
     for(let i=0;i<a.length;i++){
       const diff=Math.abs(a[i]-b[i])
       sum+=diff
       if(diff>32)changed++
     }
     deltas.push({no:q.no,mad:sum/a.length,change:changed/a.length})
   }
   fs.writeFileSync(path.join(out,'deltas.json'),JSON.stringify(deltas,null,2))
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
