// These hashes identify *only* the author-approved Park01 geometry that a
// trim fits. A replacement GLB always takes precedence over these overlays.
// The lookup is local & read-only. No model, contact, URL or loader mutation.
export const known={
 "su-stele": [
  "b4470e450269578308d8ff6b670a602e43795fb2b63084d89a26465858ca363b",
  "215a646ea2d321a2fe7cada14449ddf92e2e16eca68f0270ff6a4b1c58aceb3f"
 ],
 "yuhu-jihong": [
  "c0dec16add15d91c6c6a869e5e2274e0def990a1f87c99f7e2b0d84b3c47dbae",
  "da71331cd0fc35368fa157b12cccde7e634ebb7d57aea20cf91c6aee7a8d68df"
 ],
 "su-yingbo": [
  "a580f5846e2a2f4fbe92d907d590a182c0ec859a1c70e4e2075fb17be981e393",
  "89777c5e4a8ab35fd5ca093b41e8c8b98cb195f682d2e96db6f7010edbc096d2"
 ],
 "su-suolan": [
  "87e68194096f6e5fd524f89061bd57c17e29e604dc7beb51d8879a4391aaa6d7",
  "fd84d96fe44b47cc4881a6a6f556e00be0c2bf9ab16a6421b90748abc8f6a233"
 ],
 "su-wangshan": [
  "825106ba1e4c1ae5cf15017d90837f001084fd3007bf58cb2e1f9f64553d7da7",
  "2c17530f6a5235e1f4a053129c967ece285d9e045e80a7256522083bbe3fa721"
 ],
 "su-yadi": [
  "9f699e766af30da5098b080bf05506f07ae6e2cb1e07c04ed36d73c349940056",
  "311e35c7f142f15dd4b6352dbecf2b576b5fc863389463273063c648a40a4805"
 ],
 "su-dongpu": [
  "be01409cb526fef103b662a56c68a8c87dcc060ed7404b1e5f974edffb003573",
  "9f2a620ba805e6244632dbcbe27f8852dda2cb3613693ae631694d26df09de49"
 ],
 "su-kuahong": [
  "edb8f35c67ced792584a89c6ba413b0e679be3602b3030cd6061e4b11dbc908b",
  "f4188ff8551c7ff775f4b1be2f35051696de5adef560a4862bf88ea0c653be76"
 ],
 "field-record": [
  "4e4743a52ff112f53b9d37f095348af36d7c79842ff3f2a582bf6512770b9343",
  "82739d5c127e9d702ffdd779603d740a340b4707ff398cad51f9f692e41da7bb"
 ],
 "field-lotus": [
  "4ef7f373f104a375c2fa60752da010bea6833d9767e6885ce0b4f97d2041df55",
  "a54e610d519f98c1fb089240058ae7b32e9c017d1291997d1a68d4b28387a423"
 ],
 "field-opposite": [
  "eacdd8243cc1b5f18d00ef766164b668451287d892358deda9f8581da759a474",
  "cfad4b41c7aecf56938a64e36ec6a8fe5ea39a8c54416880b2ff940d32a9fd92"
 ],
 "field-gate": [
  "cc4e0fecf8bab3f4d8405ff57aea7b79f4c437bad72cd05d6c448bf3f7ca3f1c",
  "4efc7a27caf04fc271a2e8d0d73edf92f69ed89b00feafa9fc7023f56503a16a"
 ],
 "field-map": [
  "d3c69266472b2fef9c6b242e88d688f34eab34f7d955c044afeff7c86d22b07c",
  "81ead07e3df907e1afc0e6ba52a5ebfda5a56e98eb3234d0598d0137c6369ad7"
 ],
 "field-dawn": [
  "bb25f12b68685a6c0cd9ac4ebd718cb220968c46b30f2265dd611d61cd6bbf9d",
  "3cb8d28cc01070dae1db2e33b933709a2550a892b3a552a891f31949c36f9ece"
 ]
}
export function protect(group,id,refined){
 if(!id||!Object.hasOwn(known,id))return
 const additive=id.startsWith('field-')
 let enabled=true
 group.userData.fitTo=id
 Object.defineProperty(group,'visible',{enumerable:true,configurable:true,
  get(){
   if(!enabled)return false
   const entry=refined?.()?.entries?.get(id)
   const active=entry?.active
   if(!active)return !additive // Never show trim around an absent sign.
   return !!known[id]?.includes(active.sha256)
  },
  set(value){enabled=!!value}
 })
}
