// Exercise the same player, host contacts and shoulder equations as the
// running application. All reported counts are simulated steps, not FPS.
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import * as T from 'three'
import {contract} from '../src/slots.js'
import {model} from '../scripts/studio.mjs'
import {ContactLayer,contactData} from '../src/contacts.js'
import {installPassages} from '../src/dot03-passage.js'
import {heritage} from '../field/dot03-heritage/index.js'
const {w,ex,R}=model()
const material=new T.MeshBasicMaterial()
material.uniforms={night:{value:0},season:{value:0},lodEye:{value:new T.Vector3()}}
const mats=new Proxy(R.mats,{get(){return material}})
const root='authoring/field/Park01/'
const park=JSON.parse(fs.readFileSync(root+'field.json'))
const hosts=new Map()
for(const [id,part] of Object.entries(park.parts))contract.slots[id]={additive:true,layer:'field',anchor:part.anchor,radius:part.radius}
for(const [id,a] of Object.entries(park.assets)){
 const b=fs.readFileSync(root+a.near.path)
 assert.equal(createHash('sha256').update(b).digest('hex'),a.near.sha256)
 const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const proxy=contactData(doc,id)
 if(proxy)w.contacts.set(id,new ContactLayer(id,proxy))
 hosts.set(id,{active:a.near})
}
R.refined={entries:hosts}
const kit=heritage(w,mats,{refined:()=>R.refined})
const proof=installPassages(w,ex,R)

export {R,ex,w,hosts,proof,kit}
