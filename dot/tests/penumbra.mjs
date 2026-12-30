import assert from 'node:assert/strict'
import {baseFS} from '../src/shaders.js'
assert.match(baseFS,/\.5\*a\*a,\.75-x\*x,\.5\*b\*b/)
const q=x=>[.5*(.5-x)**2,.75-x*x,.5*(.5+x)**2]
const fn=x=>{
 const k=Math.floor(x),s=q(x-k-.5)
 return s.reduce((a,t,i)=>a+t*Number(((k+i)*173+37)%13>6),0)
}
let max=0,worstSeam=0,worstDerivative=0
for(let i=0;i<=32768;i++){
 const v=q(i/32768-.5)
 assert.ok(v.every(t=>t>=0&&t<=1))
 max=Math.max(max,Math.abs(1-v[0]-v[1]-v[2]))
}
for(let i=1;i<=500;i++){
 const f=1e-5,v=fn(i),a=fn(i-f),b=fn(i+f)
 worstSeam=Math.max(worstSeam,Math.abs(b-a))
 worstDerivative=Math.max(worstDerivative,Math.abs((b+a-2*v)/f))
}
assert.ok(max<1e-12&&worstSeam<.0000201&&worstDerivative<.000021)
console.log({max,worstSeam,worstDerivative})

