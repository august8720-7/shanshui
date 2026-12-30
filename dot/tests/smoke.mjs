// Run with "npm run qa" or choose a subset (npm run qa -- controls seasons).
// Each test opens an isolated browser context. The temporary Vite listener is
// local only and is closed even if a test fails.
import {createServer} from 'vite'
import {spawn} from 'node:child_process'
const all=['controls','tour','sites','aquatic','mobile','seasons','stamps','models']
const picked=process.argv.length>2?process.argv.slice(2):all
if(!picked.every(name=>all.includes(name)))throw Error('Tests: '+all.join(', '))
const app=await createServer({server:{host:'127.0.0.1',port:3921,strictPort:false},clearScreen:false,logLevel:'error'})
const env={...process.env}
try{
 await app.listen()
 env.BASE='http://127.0.0.1:'+app.httpServer.address().port+'/'
 console.log('Smoke tests:',env.BASE)
 for(const name of picked){
  console.log('Running '+name)
  await new Promise((ok,fail)=>{
   const sub=spawn(process.execPath,['tests/'+name+'.mjs'],{env,stdio:'inherit'})
   sub.once('error',fail);sub.once('exit',code=>code===0?ok():fail(new Error(name+' exited '+code)))
  })
 }
 console.log('PASS browser checks:',picked.join(', '))
}finally{await app.close()}
