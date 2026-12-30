// A seat or keeper should disappear rather than jump onto another path
// when the source GIS changes order. These are shape fingerprints at 1 mm,
// not checksums for authenticity. Digital asset hashes live in hosts.js.
// Compare only the local outline and grade controls; weather, exploration,
// procedural planting, visitors and the terrain datum are intentionally free.
export const pins={
 p:[315,1399,610,10,11,120,122,136,139,142,144,150,2137,9,118,119,121,133,135,137,138,140,141,143,149,239,278,279,282,283,308,
    1498,1596,3325,3553,3554,3555,3556,3557,3558,3559,3560,3561,3563,3568,3570],
 c:[1439,1633,1634,2934,2935,2936],
 h:[258],j:[0]
}
export function stamp(kind,item){
 if(!item)return ''
 let parts
 if(kind==='p'){
  if(!item.f?.length||!item.segments?.length)return ''
  const arc=item.arch
  parts=[item.name||'',item.type,item.w,item.rise||0,item.f.length,...item.f,
    ...(arc?[arc.a,arc.b,arc.c,arc.joints]:[]),...item.segments.flatMap(e=>[...e.l,...e.r])]
 }else if(kind==='c')parts=[item.x,item.z,item.bx,item.bz,...item.l,...item.r]
 else if(kind==='j')parts=['platform',item.length,...item]
 else parts=[item.role,item.h,...item.f]
 let h=2166136261
 for(const entry of parts){
  const text=typeof entry==='string'?entry:String(Math.round(entry*1000))
  for(let j=0;j<text.length;j++)h=Math.imul(h^text.charCodeAt(j),16777619)
  h=Math.imul(h^47,16777619)
 }
 return (h>>>0).toString(16).padStart(8,'0')
}
export function register(w){
 const dict={}
 const refs={p:w.paths,c:w.coast,h:w.houses,j:w.jetties}
 for(const [k,ids] of Object.entries(pins))for(const i of ids)dict[k+i]=stamp(k,refs[k]?.[i])
 return dict
}
export const signature=Object.freeze({
 "p315": "02ba2157",
 "p1399": "d55280ad",
 "p610": "329dc5ad",
 "p10": "98c65120",
 "p11": "a9f6258b",
 "p120": "cd2592c2",
 "p122": "4bf6d201",
 "p136": "d9d0ed40",
 "p139": "35ec0fc1",
 "p142": "750e9486",
 "p144": "f494c7e1",
 "p150": "87aa40cd",
 "p2137": "e80675fd",
 "p9": "898869c3",
 "p118": "b0734e37",
 "p119": "3522f0fd",
 "p121": "6e9b7d22",
 "p133": "563ddaec",
 "p135": "4fc1ca5c",
 "p137": "dbc6e5df",
 "p138": "9bb8b691",
 "p140": "385085b5",
 "p141": "1ed6966a",
 "p143": "82d261dd",
 "p149": "64b9695b",
 "p239": "15a4c034",
 "p278": "02f6105e",
 "p279": "b83390e9",
 "p282": "3eaedbea",
 "p283": "0eaf475b",
 "p308": "ea0543d4",
 "p1498": "bc265726",
 "p1596": "2949934e",
 "p3325": "160497cc",
 "p3553": "279e30d0",
 "p3554": "117c0a4f",
 "p3555": "1492d56c",
 "p3556": "d8c29a32",
 "p3557": "8fa3f2b4",
 "p3558": "93b9127b",
 "p3559": "31c0748c",
 "p3560": "95943b25",
 "p3561": "7162ea08",
 "p3563": "b756e4ae",
 "p3568": "f35f0a0b",
 "p3570": "8818612b",
 "c1439": "0679fa7c",
 "c1633": "f55aa4be",
 "c1634": "33efb037",
 "c2934": "efae441e",
 "c2935": "b10ea3fa",
 "c2936": "baf81253",
 "h258": "09514ea7",
 "j0": "ff00bee8"
})
export function checkPins(w){
 const live=register(w)
 return Object.keys(signature).filter(k=>live[k]!==signature[k])
}
export function atPath(w,i){
 const p=w.paths[i]
 return p&&stamp('p',p)===signature['p'+i]?p:null
}
export function atCoast(w,i){
 const e=w.coast[i]
 return e&&stamp('c',e)===signature['c'+i]?e:null
}
export function atJetty(w,i){
 const f=w.jetties?.[i]
 return f&&stamp('j',f)===signature['j'+i]?f:null
}
export function atHouse(w,i){
 const h=w.houses[i]
 return h&&stamp('h',h)===signature['h'+i]?h:null
}
