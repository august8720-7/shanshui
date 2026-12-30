// Dot03 · river folk. A separate replaceable layer over the classic visitor.
// A hand is modelled *around* the moving shaft, not as a sphere pierced by it.
// Its wrist closes the last centimetres to a solved forearm. Clones share meshes.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Batch} from './mesh.js'
import {sin,cos,TAU} from './math.js'
const skin=0xd29a72,stem=0xb87758,jacket=0x344e62,selvedge=0x253c4d
const near=new T.Vector3(),lift=new T.Vector3(),orientation=new T.Quaternion()
const grain=.121/.64
export const deckHeight=z=>.494+grain*(z-2.078)

export function closePalm(w,axis,pivot,side){
 const right=new T.Vector3(axis.z,0,-axis.x).normalize()
 const high=new T.Vector3().crossVectors(axis,right).normalize()
 const radial=right.clone().multiplyScalar(side>0?.68:-1).addScaledVector(high,side>0?.73:-.08).normalize()
 const tangential=new T.Vector3().crossVectors(axis,radial).multiplyScalar(side)
 const p=(u,r,a)=>pivot.clone().addScaledVector(axis,u).addScaledVector(radial,r*cos(a)).addScaledVector(tangential,r*sin(a)).toArray()
 const offset=side>0?.024:.011
 w.tube(p(offset,.066,0),p(.004,.039,0),.027,.031,skin,9,true)
 // Four staggered knuckles. Inside edge is tangent to the 46–52mm handle.
 for(let i=0;i<4;i++){
  const along=(i-1.5)*.0183+side*.001,tip=1-(i===3?.14:i===2?.013:0)
  const stops=[p(offset*.64+along*.61,.051,-.095),p(along,.041,.48),p(along,.036,1.03),p(along,.035,1.68*tip),p(along-.001,.034,2.37*tip),p(along-.003,.034,2.68*tip)]
  for(let j=0;j<5;j++){
   const a=stops[j],b=stops[j+1]
   const width=j===0?.0135:j===4?.0078:.0096
   w.tube(a,b,width,width*(j===4?.8:.92),j<2?skin:0xc98863,6,j===4)
   if(j===1)w.orb(...a,.0102,.0104,.0107,0xdba67f,6,4)
  }
 }
 const thumb=[p(.007,.05,-.1),p(-side*.023,.044,-.48),p(-side*.036,.037,-1.12),p(-side*.021,.035,-1.75)]
 for(let j=0;j<3;j++)w.tube(thumb[j],thumb[j+1],.015-j*.002,.013-j*.002,j===0?stem:skin,7,true)
 w.orb(...thumb[3],.009,.012,.009,0xd59a77,7,4)
 return new T.Vector3().fromArray(p(offset,.066,0))
}
function augment(part,b,replace=false){
 const object=part.children[0],old=object.geometry,record=old.userData.outfit
 const add=b.geometry()
 const result=replace?add:mergeGeometries([old,add],false)
 if(record)result.userData.outfit=record
 result.computeBoundingSphere()
 object.geometry=result
 if(!replace)add.dispose()
 old.dispose()
}
function mantle(b){
 const rings=[[.746,.191,.131,-.006],[.782,.186,.137,-.003],[.806,.19,.137,-.002],[.955,.187,.123,0],[1.00,.187,.126,0],[1.035,.186,.125,0],[1.065,.174,.119,-.002]]
 const count=22
 for(const [i,[y,x,z,d]] of rings.entries())for(let j=0;j<=count;j++){
  const a=j*TAU/count,f=1+(i<3?.026:.007)*sin(a*7+.22*i)
  const k=b.vertex([x*f*sin(a),y+(i<3?.007*cos(a*3+.62):0),d+z*f*cos(a)],
    [sin(a),i<2?-.17:.064,cos(a)],i===0||i===3||i===4?selvedge:i===1?0x576f77:jacket,j/count,i/6)
  if(i&&j)b.ind.push(k-count-2,k-count-1,k,k-count-2,k,k-1)
 }
 b.tube([-.012,.79,-.143],[-.016,1.25,-.139],.005,.006,0x182f42,5)
 for(let i=0;i<5;i++){
  const y=1.045+i*.078
  b.tube([-.041,y,-.137],[.012,y+.008,-.14],.005,.005,0x857655,5)
  b.orb(.014,y+.006,-.141,.007,.007,.006,0xcca465,6,4)
 }
 // Woven rain hat: rim, crown stitches, dyed cloth tie, bamboo ribs.
 for(let i=0;i<24;i++){
  const a=i*TAU/24
  b.tube([.026*sin(a),1.839,.026*cos(a)],[.243*sin(a),1.693,.243*cos(a)],.0023,.0029,i%3===0?0x87602f:0xb7904f,4)
 }
 for(const f of [.028,.076,.44,.927]){
  const h=1.696+f*.142,r=.245-f*.221
  b.post(0,h,0,r,.007,f===.44?0xbf9551:0x725638,r-.005,24,false,true)
 }
 for(const side of [-1,1])b.tube([.138*side,1.692,-.011],[.053*side,1.489,-.056],.0039,.0039,0x624d38,5)
}
function flatBoot(b){
 b.orb(0,.018,-.035,.061,.054,.124,0x344048,12,6)
 b.orb(0,.049,-.005,.056,.069,.073,0x263f49,10,5)
 b.orb(0,-.008,-.113,.062,.038,.067,0x334651,11,5)
 // Elliptical leather sole with flat heel and raised forefoot.
 let ring=[]
 for(const [h,w,d,c] of [[-.056,.064,.133,0x191d1d],[-.047,.067,.136,0x403426],[-.035,.066,.134,0xd3bf97],[-.018,.062,.127,0x222e35]]){
  const row=[]
  for(let i=0;i<14;i++){
   const a=i*TAU/14,x=sin(a),z=cos(a)
   row.push([w*x*(1-z*.11),h+(z<-.68?.021*(-.68-z):0),d*z-.048])
  }
  for(let i=0;i<14;i++){
   const j=(i+1)%14
   if(ring.length)b.quad(ring[i],ring[j],row[j],row[i],c)
   else b.tri([0,h,-.048],row[j],row[i],c)
  }
  ring=row
 }
 b.tube([-.049,.044,-.064],[.049,.044,-.071],.008,.007,0x79705c,6,true)
}
export function dressRower(pilot){
 const hem=new Batch();mantle(hem)
 // Woven raffia binding, crown. Its loops stay on the same cone.
 for(let i=0;i<27;i++){
  const a=i*TAU/27,b=(i+1)*TAU/27
  const f=(t,r,h)=>[r*sin(t),h,r*cos(t)]
  hem.tube(f(a,.248,1.692),f(b,.248,1.692),.005,.005,0x7a562e,5)
  if(i%3===0)hem.tube(f(a,.242,1.7),f(a,.036,1.833),.003,.002,0xe7b76d,4)
  for(const [r,y] of [[.18,1.739],[.137,1.768]])hem.tube(f(a,r,y),f(b,r,y),.002,.002,0xcba263,3)
 }
 for(const side of [-1,1]){
  hem.tube([side*.139,1.693,-.012],[side*.08,1.486,-.054],.0035,.0048,0x463524,5,true)
  hem.tube([side*.08,1.486,-.054],[side*.019,1.45,-.082],.005,.004,0x664824,5,true)
 }
 augment(pilot.torso,hem)
 for(const {forearm} of pilot.arms){
  const palm=new Batch()
  palm.tube([0,.002,0],[0,-.223,-.008],.047,.026,skin,10,true)
  palm.orb(0,-.22,-.008,.025,.028,.026,skin,8,5)
  augment(forearm,palm,true)
 }
 for(const {shoe} of pilot.legs){
  const sole=new Batch();flatBoot(sole);augment(shoe,sole,true)
 }
}
// Anchor the shoe's complete local XZ plane to the slope in the *hull's*
// reference system: both feet stay on the sloping boards when the hull rocks.
const floorQuat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.atan(grain))
const yawQuat=new T.Quaternion(),yAxis=new T.Vector3(0,1,0)
export function fitToBoard(character,bone){
 const {leg,shin,shoe,side}=bone
 orientation.copy(character.quaternion).multiply(leg.quaternion).multiply(shin.quaternion).invert()
 shoe.quaternion.copy(orientation).multiply(floorQuat).multiply(yawQuat.setFromAxisAngle(yAxis,side*.147))
 near.set(0,-.056,0).applyQuaternion(shoe.quaternion).add(shoe.position).applyQuaternion(shin.quaternion).add(shin.position).applyQuaternion(leg.quaternion).add(leg.position)
 lift.copy(near).multiply(character.scale).applyQuaternion(character.quaternion).add(character.position)
 leg.position.y+=(deckHeight(lift.z)+.0018-lift.y)/character.scale.y
}

