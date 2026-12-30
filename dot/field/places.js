/** Additional optional visitor viewpoints live in the isolated build only. */
import {contract} from './slots.js'
import {places as initial} from './places-r2.js'
export * from './places-r2.js'
export const places=[...initial,...Object.values(contract.slots).filter(v=>v.additive&&v.place).map(v=>v.place)]
export const byId=Object.fromEntries(places.map(p=>[p.id,p]))
