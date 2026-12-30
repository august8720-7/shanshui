import assert from 'node:assert/strict'
import {summary,sample} from './dot03-metrics.mjs'
const mock={R:{frame:21,canvas:{width:850,height:588,dataset:{lens:'high'}},gl:{info:{render:{calls:1296,triangles:1300000}}},quality:'auto'},framePacer:{last:-Infinity},ex:{mode:'walk'}}
assert.equal(sample(mock),null)
assert.equal(summary([]),null)
mock.framePacer.last=100
const origin=sample(mock)
const points=Array.from({length:121},(_,n)=>({...origin,frame:origin.frame+n,t:origin.t+n*1000/60}))
const a=summary(points)
assert.equal(a.observations,121);assert.equal(a.p95Ms,16.67);assert.equal(a.drawsPerSecond,60)
const b=summary(points.filter((_,i)=>i!==43&&i!==44))
assert.equal(b.unobserved,2);assert.equal(b.drawsPerSecond,60);assert.equal(b.validIntervals,117)
const c=summary(points.slice(0,10))
assert.equal(c.medianMs,16.67);assert.equal(c.p95Ms,null)
assert.throws(()=>summary([origin,origin]))
const d=summary(points.map((p,i)=>i<110?p:{...p,t:p.t+73,throttle:true,quality:'high'}))
assert.equal(d.over50,1);assert.equal(d.adaptiveThrottleSamples,11);assert.deepEqual(d.qualities,['auto','high'])
console.log('PASS: immutable source, 60 Hz, missing samples, short sessions, discontinuities, changing tiers and stall')
