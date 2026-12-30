import {model} from './studio.mjs'
const {w,ex}=model()
for (const [k,t] of Object.entries(ex.trips)){
 let a=t.at(0),b=t.at(t.length)
 console.log(k,t.knots.length,[a.x,a.z,b.x,b.z])
}
for (const p of w.paths) {
 if(['长桥','双投桥','西泠桥','白堤','苏堤','杨公堤','湖滨路','南山路','孤山路','北山街'].includes(p.name))console.log(p.id,p.name,p.type,Math.round(p.len),p.f[0].toFixed(1),p.f[1].toFixed(1),p.f.at(-2).toFixed(1),p.f.at(-1).toFixed(1))
}
