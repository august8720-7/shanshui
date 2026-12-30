// Public destinations only. 两段辅助路止于已绘路端，绝不替用户推断限行区的内部通法。
export const gapWarning='百步云梯接驳待核，禁止跨空白'
export const gapEnd=name=>name==='路口061'||name==='路口075'
export const edgeName=name=>name==='路口075'?'云梯北界':name==='路口061'?'云梯南界':name
export const approaches=Object.freeze([['鳌鱼洞','路口075'],['路口061','迎客松']])
export const gapLeg=names=>names.length===2&&approaches.some(([a,b])=>names[0]===a&&names[1]===b||names[0]===b&&names[1]===a)
// Four explicitly named, mapped junctions are also present in the 2D itinerary.
export const ordinary=({name='',kind,access,closed}={})=>!closed&&(kind==='junction'?!/^路口\d/.test(name):!!access)
export const isMouth=n=>n==='西海大峡谷北口'||n==='西海大峡谷南口'
// These terminal fragments must never acquire a synthetic detour if a part is blocked.
// The two lists are indices in the versioned data.js edges array; checked in tools/cross-net.
const halves=[[161,175,136,137,128,129],[109,135,159,51,50]]
export function legalFragment(names,r,roads){
 if(!names.some(gapEnd))return true
 if(!gapLeg(names)||!r)return false
 const side=names.includes('路口075')?0:1,ids=halves[side]
 const forward=names[0]===approaches[side][0]
 return ids.length===r._roads.length&&ids.every((k,i)=>roads[k]===r._roads[forward?i:ids.length-1-i])
}
export const publicLeg=(names,by)=>names.length>=2&&names.length<=4&&(gapLeg(names)||names.every(n=>ordinary(by.get(n))))

