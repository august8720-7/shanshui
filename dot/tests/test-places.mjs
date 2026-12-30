import {decode} from '../src/world.js'
import {prepareFocus} from '../src/focus.js'
import {places,cruiseWaypoints} from '../src/places.js'
import fs from 'node:fs'
import * as T from 'three'
const w=decode(fs.readFileSync('public/lake.bin'))
prepareFocus(w)
for(const p of places){
 const {x,z,mode}=p
 const t=w.nearest(x,z,mode==='boat')
 console.log(p.id,x,z,'elev',w.floor(x,z).toFixed(2),'path',w.path(x,z)?.p?.type,'water',w.lake(x,z),'valid',t.x===x&&t.z===z?'yes':t)
}
const curve=new T.CatmullRomCurve3(cruiseWaypoints.slice(0,-1).map(([x,z])=>new T.Vector3(x,0,z)),true)
const d=curve.getLength(),bad=[]
for(let s=0;s<d;s++){
 const {x,z}=curve.getPointAt(s/d)
 if(!w.navigable(x,z,4.5))bad.push([x,z])
}
console.log('cruise',d,bad.length,bad[0],bad.at(-1))
