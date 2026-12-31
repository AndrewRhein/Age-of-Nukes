import {sharedMarkers,sharedEnabled} from '../engine/shared_rules.mjs'
export const currentSharedMasks=[4,6,20,63]
export function markShared(room,mask,raw=false){
 Object.assign(room,{code:'SHARED-AUDIT',...sharedMarkers(mask,0)})
 if(!raw){delete room.localPlaytestRulesVersion;delete room.civilianPlanner}
 if(!sharedEnabled(room,'civilianPlanner'))throw Error('invalid current shared marker')
 return room
}
