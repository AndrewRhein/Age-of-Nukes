// Immutable ordinary multiplayer rules, encoded only in the room title.
// Separate from local playtest markers and all authored scenario formats.
export const SHARED_RULES_VERSION=2
export const SHARED_MASK_MAX=15
export const SHARED_FLAGS=Object.freeze({finiteFarms:1,unifiedRoads:2,civilianPlanner:4,heroChoice:8})
export const validSharedMask=value=>Number.isInteger(value)&&value>=0&&value<=SHARED_MASK_MAX
export function sharedMask(value,mode){
 if(value===undefined)return 0
 if(!validSharedMask(value)||value&&mode!==0)throw RangeError('Shared rules require a valid Standard room setup.')
 return value
}
export function activeSharedRules(room){
 return (room?.sharedRulesVersion===SHARED_RULES_VERSION||room?.sharedRulesVersion===1&&room.sharedRules<=7)&&validSharedMask(room.sharedRules)&&room.sharedRules>0&&room.mode===0&&
 typeof room.code==='string'&&room.code.length>0&&!room.scenario&&!room.authored&&!room.watch&&!room.city&&!room.front&&!room.stress&&!room.conquest&&!room.regicide&&!room.deathMatch
}
export const sharedEnabled=(room,key)=>activeSharedRules(room)&&!!(room.sharedRules&SHARED_FLAGS[key])
export const sharedRuleReport=room=>activeSharedRules(room)?{version:room.sharedRulesVersion,mask:room.sharedRules}:null
export const sharedMarkers=mask=>mask?{mode:0,sharedRulesVersion:SHARED_RULES_VERSION,sharedRules:mask}:{}
