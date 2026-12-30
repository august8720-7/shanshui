/** Place a small number of demonstrative park signs at genuine OSM nodes.
 * Directions, construction, lettering and viewer locations are artistic choices.
 */
import path from 'node:path'
import {read,put,root} from '../../pipeline/common.mjs'
import {model} from '../../scripts/studio.mjs'
const {w}=model()
const osm=read(path.join(root,'field/data/osm.json'))
// The front-facing normal azimuth is clockwise from project North.
const plans=[
 ['map',4427429072,'map',75.5,2.94,'苏堤导览图','从北端看全程六桥的位置与次序','su',1.48,43],
 ['record',4427429073,'board',289.7,2.3,'六桥修缮记','映波桥南侧的解说牌','su',1.18,39],
 ['dawn',4427429074,'board',118.6,2.5,'苏堤春晓牌','在御碑亭旁读一段景名介绍','su',1.18,40],
 ['lotus',4427428624,'board',162.4,2.3,'曲院风荷牌','走近东浦桥边的湖畔解说牌','su',1.18,40],
 ['gate',12730744381,'stop',177.3,4.71,'武状元坊站','经过公交站，去浴鹄湾的长廊','yuhu',1.45,43],
 ['opposite',12730744380,'stop',357.3,4.63,'武状元坊对站','从南侧站牌看武状元坊','yuhu',1.45,43]
]
const data=[]
for(const [id,node,kind,degrees,r,title,about,local,height,fov] of plans){
 const feature=osm.nodes.find(q=>q.id===node)
 const [x,y]=feature.grid
 const ground=w.floor(x,-y)
 const azimuth=degrees*Math.PI/180
 const lateral=kind==='stop'?-1.026:0
 const camera=[x+Math.sin(azimuth)*r-Math.cos(azimuth)*lateral,y+Math.cos(azimuth)*r+Math.sin(azimuth)*lateral]
 const [u,v]=camera
 const eye=w.floor(u,-v)+1.64
 const yaw=degrees-180
 const pitch=Math.atan2(ground+height-eye,r)*180/Math.PI
 if(!w.walkable(x,-y)||w.collision(x,-y,false,.64))throw Error('Check the mapped location '+id)
 if(!w.walkable(u,-v))throw Error('Viewer is off the footpath '+id)
 data.push({id:'field-'+id,node,kind,name:feature.tags.name,title,about,local,anchor:[x,y,ground],
  degrees,top:ground+height,visit:[u,v,yaw,pitch,fov],eye})
 console.log(id,x.toFixed(1),y.toFixed(1),ground.toFixed(2),pitch.toFixed(1))
}
put(path.resolve(process.argv[2]||'exports/Sites.json'),{world:'westlake-enu-v1',positions:data})
