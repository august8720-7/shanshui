// Convert the upper half of an 8K HDRI to a 4096 × 1024 sky in the WebGL colour space.
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
const [src,out,key]=process.argv.slice(2)
const [alias,mul,gamma]=[['day',1.07,1],['afternoon',.96,1],['sunset',.46,1.05],['night',.23,1.1]][Number(key)]
const bytes=fs.readFileSync(src)
const {width,height,data}=new HDRLoader().setDataType(FloatType).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
const w=width/2,h=height/4
const pixels=Buffer.alloc(w*h*3)
for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++){
 const k=4*(y*2*width+x*2)+c
 const v=(data[k]+data[k+4]+data[k+width*4]+data[k+width*4+4])*mul*.25
 const curve=Math.min(1,(v*(1.4*v+.28))/(v*(1.38*v+.82)+.12))
 pixels[(y*w+x)*3+c]=Math.round(255*Math.pow(curve,gamma/2.2))
}
await sharp(pixels,{raw:{width:w,height:h,channels:3}}).jpeg({quality:95,mozjpeg:true}).toFile(path.join(out,alias+'.jpg'))
console.log('Baked',alias,w,h)
