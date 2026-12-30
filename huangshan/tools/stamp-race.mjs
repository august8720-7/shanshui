// Model the strongest lost-update case: each tab reads the same old snapshot,
// both finish their own writes, both close immediately, no event delivered.
// Replay every order preserving each tab's own order. A third tab must see
// the full union through precisely the same reader that runs in the game.
import assert from 'node:assert/strict'
import {joinEntries} from '../../dot/desktop/journal.js'
import {byClue} from '../../dot/src/wl-night/cast.js'
import {readSeen} from '../../dot/src/wl-night/story.js'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const items=Object.keys(byClue),key='westlake-h-folds-v1'
const rngNames=new Set(items)
assert.equal(items.length,8)
const stats={pairs:0,orders:0,counts:{},failures:0}

function open(map,write=()=>{}){
  const ids=readSeen(map.get(key)),events={}
  const env={addEventListener:(k,f)=>events[k]=f,localStorage:{
    getItem:k=>map.get(k)??null,
    setItem:(k,v)=>{map.set(k,v);write(k,v)}
  }}
  const save=joinEntries(ids,readSeen,key,()=>{},env)
  return {ids,events,add(id){ids.add(id);return save()}}
}

function check(old,a,b){
  const initial=JSON.stringify(old)
  function edits(id){
    const calls=[]
    const tab=open(new Map([[key,initial]]),(k,v)=>calls.push([k,v]))
    assert(tab.add(id))
    return calls
  }
  const left=edits(a),right=edits(b)
  const disk=new Map([[key,initial]])
  const expected=[...old,a,b]
  function apply(sequence,i,callback){
    const [k,v]=sequence[i],prior=disk.get(k)
    disk.set(k,v);callback()
    if(prior===undefined)disk.delete(k)
    else disk.set(k,prior)
  }
  function advance(i,j){
    if(i===left.length&&j===right.length){
      stats.orders++
      stats.counts[old.length]=(stats.counts[old.length]||0)+1
      const read=open(disk).ids
      if(read.size!==expected.length||expected.some(q=>!read.has(q))){
        stats.failures++
        stats.example??={old,a,b,read:[...read]}
      }
      return
    }
    if(i<left.length)apply(left,i,()=>advance(i+1,j))
    if(j<right.length)apply(right,j,()=>advance(i,j+1))
  }
  advance(0,0)
}
for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  stats.pairs++
  const rest=items.filter((_,k)=>k!==i&&k!==j)
  for(let n=0;n<=rest.length;n++)check(rest.slice(0,n),items[i],items[j])
}
// Also exercise a delayed update from a page using the older list format.
const store=new Map([[key,'["rain","moonmark","garbage"]']])
const oldPage=open(store)
oldPage.events.storage({key,newValue:'["rain","paddle","constructor"]'})
stats.delayed=[...oldPage.ids]
assert.deepEqual(new Set(stats.delayed),new Set(['rain','moonmark','paddle']))
assert(stats.delayed.every(k=>rngNames.has(k)))
assert.equal(open(store).ids.size,3)
const tag=process.argv[2]
if(tag){
  assert(/^[\w-]+$/.test(tag))
  const out=join(fileURLToPath(new URL('../.build/',import.meta.url)),tag)
  mkdirSync(out,{recursive:true})
  writeFileSync(join(out,'stamps.json'),JSON.stringify(stats,null,2))
}
console.log(stats)
assert.equal(stats.failures,0)
assert.equal(stats.pairs,28)
