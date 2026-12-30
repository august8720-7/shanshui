// Re-run the actual L4 servers against the original sources. No checkout,
// new project copy, changed player port, or per-request proxy on the test.
// Only the isolated loopback ports and the provenance of the files change.
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../..')
const hash='8040bd9d15560acbad3e3581a9bcac7f6cf996a9'
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true})
const source=file=>git('show',hash+':'+file)
const ports=old=>old?{gallery:8127,lake:8126}:{gallery:8125,lake:8124}
const url=port=>'http://127.0.0.1:'+port
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))

// Read the small, original mountain modules straight from Git into memory.
// The released engine, survey data and other large inputs must still match.
function mountain(){
  const preamble=`
import io
with zipfile.ZipFile(io.BytesIO(subprocess.check_output(
        ['git','archive','--format=zip','${hash}','huangshan/source']))) as archive:
    stock = {Path(k).name:archive.read(k) for k in archive.namelist() if not k.endswith('/')}
def original(p):
    return stock[p.name] if p.parent==ROOT/'source' else p.read_bytes()
`
  const server=source('huangshan/tools/serve.py')
    .replace('ROOT = Path(__file__).resolve().parents[1]',"ROOT = Path.cwd() / 'huangshan'\n"+preamble)
    .replaceAll('8125','8127').replaceAll('8124','8126')
    .replace(/def ensure_lake\(\):[\s\S]*?lake_start = threading\.Lock\(\)/,`def ensure_lake():
    with urlopen("http://127.0.0.1:8126/local-version.json", timeout=3) as response:
        return json.load(response).get('version') == 'H09W'`)
    .replace('if p.is_file() and not p.is_symlink():',"if p.name in stock and not p.is_symlink():")
    .replace('(ROOT / "source/engine-hooks.json").read_text(encoding="utf8")','stock["engine-hooks.json"].decode("utf8")')
    .replace('(ROOT / "source/h-finish.css").read_bytes()','stock["h-finish.css"]')
    .replaceAll('public[path].read_bytes()','original(public[path])')
  assert(!server.includes('tools/open_dot.py')&&!server.includes('ROOT / "source/engine-hooks.json"'))
  return server
}

async function reference(action){
  git('diff','--exit-code','--quiet',hash,'--','dot/src','dot/authoring','dot/field','dot/index.html',
    'dot/dot/vendor','dot/public','huangshan/play')
  const {lake,gallery}=ports(true)
  const children=[]
  const run=async(program,args,cwd,endpoint,expected)=>{
    const child=spawn(program,args,{cwd,windowsHide:true,stdio:['ignore','ignore','pipe']})
    let reason=''
    child.stderr.on('data',buf=>{reason=(reason+buf).slice(-1200)})
    const closed=once(child,'close')
    children.push({child,closed})
    for(let i=0;i<120&&child.exitCode===null;i++){
      if(i%4===0){
        try{
          const res=await fetch(endpoint,{signal:AbortSignal.timeout(1500)})
          if(res.ok&&(await res.text()).includes(expected)){
            await pause(120)
            if(child.exitCode===null)return
          }
        }catch{/* waiting for this specific local service */}
      }
      await pause(60)
    }
    throw Error('旧版独立预览未就绪 '+endpoint+' '+reason)
  }
  try{
    const code=source('dot/dot.mjs').replaceAll('127.0.0.1:8125','127.0.0.1:8127')
    await run(process.execPath,['--input-type=module','-e',code,'--','dot.mjs','dev',String(lake)],
      path.join(root,'dot'),url(lake)+'/local-version.json','H09W')
    await run('python',['-B','-X','utf8','-c',mountain(),'--serve'],root,url(gallery)+'/local-version.txt','huangshan-L4-desktop')
    await action()
  }finally{
    for(const {child,closed} of children.reverse()){
      if(child.exitCode===null&&!child.killed)child.kill()
      await closed
    }
  }
}
module.exports={hash,ports,url,reference}
