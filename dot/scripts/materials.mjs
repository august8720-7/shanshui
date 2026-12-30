// Bake compact sRGB sampler inputs for the GPU. No external requests at run time.
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import sharp from 'sharp'
import fs from 'node:fs'
import {resolve} from 'node:path'
const from=resolve(process.argv[2]||'../scratch/art'), out=resolve('public/materials')
fs.mkdirSync(out,{recursive:true})
for(const [name,alias,size] of [
 ['bark_willow','bark',512],['concrete_tiles_02','slab',768],['wood_floor_deck','wood',512],
 ['grey_stone_path','cobble',512],['grey_roof_tiles_02','tile',512],
 ['leafy_grass','grass',768],['rock_wall_08','wall',512],['stone_pavers','stone',768],
 ['asphalt_03','road',512],['rock_pitted_mossy','rock',512],['rough_wood','beam',512],
]){
 await sharp(from+'/'+name+'_diff_1k.jpg').resize(size).jpeg({quality:83,mozjpeg:true}).toFile(out+'/'+alias+'.jpg')
}
for(const [name,alias,mul,gamma] of [
 ['kloofendal_38d_partly_cloudy_puresky','day',1.07,1],
 ['qwantani_late_afternoon_puresky','afternoon',.96,1],
 ['industrial_sunset_02_puresky','sunset',.46,1.05],
 ['qwantani_moonrise_puresky','night',.23,1.1]
]){
 const b=fs.readFileSync(from+'/'+name+'_2k.hdr')
 const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))
 const pixels=Buffer.alloc(width*height/2*3)
 for(let i=0;i<width*height/2;i++)for(let c=0;c<3;c++){
    let v=data[4*i+c]*mul
    const curve=Math.min(1,(v*(1.4*v+.28))/(v*(1.38*v+.82)+.12))
    pixels[i*3+c]=Math.round(255*Math.pow(curve,gamma/2.2))
 }
 await sharp(pixels,{raw:{width,height:height/2,channels:3}}).jpeg({quality:94,mozjpeg:true}).toFile(out+'/'+alias+'.jpg')
}
