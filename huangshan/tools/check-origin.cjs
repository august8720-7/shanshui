// The RC03 equivalence test compares the untouched recovery sources, never L3.
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process')
const root=path.resolve(__dirname,'../..')
const dir=path.join(root,'huangshan/.build')
fs.mkdirSync(dir,{recursive:true})
const recovered=path.join(dir,'rc03-de1cd15')
const git=(...args)=>execFileSync('git',args,{cwd:root})
const ref='de1cd15'
const sources=git('ls-tree','-r','--name-only',ref,'huangshan/source').toString().trim().split('\n')
function cache(file,bytes){
  const target=path.join(recovered,file)
  fs.mkdirSync(path.dirname(target),{recursive:true})
  if(!fs.existsSync(target))fs.writeFileSync(target,bytes,{flag:'wx'})
  if(!fs.readFileSync(target).equals(bytes))throw Error('校验副本与原件不符 '+file)
}
for(const file of [...sources,'huangshan/tools/check.cjs'])cache(file,git('show',ref+':'+file))
const controller='huangshan/play/experience-h-controls-a9cc42e7b846.js'
cache(controller,fs.readFileSync(path.join(root,controller)))
execFileSync(process.execPath,['huangshan/tools/check.cjs'],{
  cwd:recovered,env:{...process.env,NODE_PATH:path.join(root,'dot/node_modules')},stdio:'inherit'
})
