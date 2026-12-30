// Inspect actual rendered pixels, with no sharpening, inpainting or colour changes.
const sharp=require('../../dot/node_modules/sharp'),path=require('node:path'),fs=require('node:fs')
const dir=path.resolve(__dirname,'../.build',process.argv[2])
const spec=[
 ['pine',1480,1540],['pine',1800,360],['canyon',2600,1120],['clouds',3020,1100],
 ['bay',1920,1074],['gallery',1860,550],['pagoda-sunset',2500,998],['gate',1880,990],
 ['bridge',1010,1360],['station',1600,1160],['east',1910,1250],['pavilion',1920,780]
]
async function main(){
 for(let sheet=0;sheet<3;sheet++){
   const patches=[]
   for(let k=0;k<4;k++){
     const [name,x,y]=spec[sheet*4+k],size=sheet===2?4:2
     const w=640/size,h=360/size
     const input=await sharp(path.join(dir,name+'.png')).extract({left:x-w/2,top:y-h/2,width:w,height:h})
       .resize(640,360,{kernel:'nearest'}).png().toBuffer()
     patches.push({input,left:(k%2)*640,top:Math.floor(k/2)*360})
   }
   await sharp({create:{width:1280,height:720,channels:3,background:'#111'}}).composite(patches).png()
     .toFile(path.join(dir,'details-'+sheet+'.png'))
 }
 fs.writeFileSync(path.join(dir,'crops.json'),JSON.stringify(spec))
}
main().catch(e=>{console.error(e);process.exitCode=1})
