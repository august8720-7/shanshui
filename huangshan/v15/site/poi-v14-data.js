// Read-only companion to the original places/edges. No routes or access nodes.
import './poi-v14-registry.js'
export const {rows:poiData,alerts:poiAlerts,summary:poiStats}=globalThis.HS_GAZETTE
export const extraPOIs=poiData.filter(o=>o.geom==='point'&&!o.old)
export const referencePOIs=poiData.filter(o=>o.geom==='guide'||o.geom==='along'||o.geom==='axis')
export const poiIndex=new Map(poiData.map(o=>[o.name,o]))
