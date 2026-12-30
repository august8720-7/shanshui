// Run the same geometry and navigation code as the web app without a WebGL context.
import fs from 'node:fs'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {materialTypes} from '../src/renderer.js'
import {decode} from '../src/world.js'
import {prepareFocus,focus,labels} from '../src/focus.js'
import {monuments} from '../src/districts.js'
import {gardens} from '../src/gardens.js'
import {terrain,paths} from '../src/landscape.js'
import {city} from '../src/city.js'
import {Explorer} from '../src/explore.js'
export function model(full=false){
 const w=decode(fs.readFileSync('public/lake.bin'))
 prepareFocus(w)
 const R={mats:{},tex:{},scene:new T.Scene(),camera:new T.PerspectiveCamera(51,1.6,.122,15000),w:1280,h:800,uniforms:{clockTime:{value:13.5},waveMap:{value:null}}}
 for(const name in materialTypes){
  const mat=new T.ShaderMaterial()
  mat.name=name;R.mats[name]=mat
 }
 globalThis.document={createElement:(name)=>{if(name==='canvas')return createCanvas(256,256);throw new Error('Expected Canvas')}}
 labels(R)
 if(full)R.scene.add(terrain(w,R.mats),paths(w,R.mats,true))
 R.scene.add(focus(w,R.mats,full),monuments(w,R.mats))
 if(full)R.scene.add(city(w,R.mats))
 R.scene.add(gardens(w,R.mats))
 const ex=new Explorer(w,R)
 return {w,R,ex}
}
