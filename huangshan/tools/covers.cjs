// Resize the unretouched player captures for the two local gallery panels.
// Keep all four edges, including the credit. The responsive crop belongs to
// the page CSS, never to the capture or the original release package.
const fs=require('node:fs'),path=require('node:path'),sharp=require('../../dot/node_modules/sharp')
const assert=require('node:assert/strict')
const [mountain,lake=mountain]=process.argv.slice(2)
const data={}
async function run(){
 for(const [folder,shot,screen] of [[mountain,'canyon','ridge'],[lake,'pagoda-sunset','lake']]){
   assert(folder&&/^[\w-]+$/.test(folder))
   const dir=path.join(__dirname,'../.build',folder),source=path.join(dir,shot+'.png')
   const record=JSON.parse(fs.readFileSync(path.join(dir,'prints.json')))
   const q=record.frames.find(x=>x.name===shot)
   assert.deepEqual(q.buffer,[3840,2160]);assert.deepEqual(record.errors,[])
   const raw=sharp(source)
   const {width,height}=await raw.metadata()
   assert(width===3840&&height===2160)
   const bytes=await raw.resize(2560,1440).webp({quality:90,effort:5,smartSubsample:true}).toBuffer()
   const target=path.join(__dirname,'../../shared/'+screen+'.webp')
   if(!fs.existsSync(target))fs.writeFileSync(target,bytes,{flag:'wx'})
   else assert(fs.readFileSync(target).equals(bytes),'保留已有封面，如有必要请使用新的版本名')
   data[screen]={shot:source,view:q.heading,width,height,bytes:bytes.length}
 }
 console.log(data)
}
run().catch(e=>{console.error(e);process.exitCode=1})
