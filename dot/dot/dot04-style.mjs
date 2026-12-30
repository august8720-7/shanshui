import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=new URL('../src/',import.meta.url)
const style=fileURLToPath(new URL('style.css',root))
const main=fs.readFileSync(style,'utf8'),from=fs.readFileSync(new URL('dot04-atlas.css',root),'utf8')
const a='/* BEGIN DOT04 ATLAS */\n',b='/* END DOT04 ATLAS */'
assert.equal(main.split(a).length,2)
assert.equal(main.split(b).length,2)
const start=main.indexOf(a)+a.length,stop=main.indexOf(b,start)
assert(stop>start)
const body=from.trimStart().trimEnd()+'\n'
const current=main.slice(start,stop).trimStart().trimEnd()+'\n'
if(process.argv.includes('--write')){
 const next=main.slice(0,start)+body+main.slice(stop)
 if(next!==main)fs.writeFileSync(style,next)
 console.log('Updated one annotated atlas CSS block')
}else{
 assert.equal(body,current,'Map styles out of sync. Review, then use --write.')
 console.log('PASS one atlas styles block, matches src/dot04-atlas.css')
}
