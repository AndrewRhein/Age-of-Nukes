// Immutable ordinary multiplayer rules, encoded only in the room title.
// The existing four Standard capabilities retain their version-2 semantics.
// Version 3 carries explicit match-wide disable bits without changing old codes.
export const SHARED_RULES_VERSION=2
export const MATCH_RULES_VERSION=3
export const SHARED_MASK_MAX=63
export const STANDARD_RULES_MASK=15
export const SHARED_FLAGS=Object.freeze({finiteFarms:1,unifiedRoads:2,civilianPlanner:4,heroChoice:8,disableMagic:16,disableWildlife:32})
const ORDINARY_MODES=[0,1,5,6,7,8,9]
export const validSharedMask=value=>Number.isInteger(value)&&value>=0&&value<=SHARED_MASK_MAX
export const sharedModeAllowed=(mask,mode)=>validSharedMask(mask)&&(!(mask&STANDARD_RULES_MASK)||mode===0)&&(!mask||ORDINARY_MODES.includes(mode))
export function sharedMask(value,mode){
 if(value===undefined)return 0
 if(!sharedModeAllowed(value,mode))throw RangeError('Shared rules require a valid Standard room setup for the optional civilian and hero rules.')
 return value
}
export function activeSharedRules(room){
 const mask=room?.sharedRules,version=room?.sharedRulesVersion
 if(!validSharedMask(mask)||!mask||!sharedModeAllowed(mask,room.mode)||!((version===1&&mask<=7)||(version===SHARED_RULES_VERSION&&mask<=15)||(version===MATCH_RULES_VERSION&&mask>15)))return false
 if(typeof room.code!=='string'||!room.code.length||room.scenario||room.authored||room.watch||room.city||room.front||room.stress)return false
 // The original four options never activate in another mode.
 return !(mask&STANDARD_RULES_MASK)||(!room.conquest&&!room.regicide&&!room.deathMatch)
}
export const sharedEnabled=(room,key)=>activeSharedRules(room)&&!!(room.sharedRules&SHARED_FLAGS[key])
export const sharedRuleReport=room=>activeSharedRules(room)?{version:room.sharedRulesVersion,mask:room.sharedRules}:null
export const sharedMarkers=(mask,mode=0)=>mask?{mode,sharedRulesVersion:mask>15?MATCH_RULES_VERSION:SHARED_RULES_VERSION,sharedRules:mask}:{}
