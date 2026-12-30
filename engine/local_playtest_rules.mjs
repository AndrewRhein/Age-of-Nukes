// Explicit versioned capabilities for a new Standard Solo match only.
// This is deliberately not an ordinary lobby option or authored scenario rule.
import {knownHero} from './heroes.mjs'
export const LOCAL_PLAYTEST_VERSION=1
const FLAGS=['heroChoice','finiteFarms','unifiedRoads','civilianPlanner','governmentCenters']
const governmentMode=room=>!room?.deathMatch&&!room?.regicide&&!room?.sharedRules&&!room?.sharedRulesVersion&&['conquest','hq','time','prosperity'].includes(room?.victory??'conquest')
const allowed=new Set(['version','startingHero',...FLAGS])
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype

export function localPlaytestOptions(packet,mode,viewer){
 if(packet?.op!=='solo'||packet.mode!==0||mode!==0||viewer||packet.watch||packet.city||packet.conquest||packet.front||packet.stress||packet.code||packet.scenario)return {}
 const raw=packet.localPlaytestRules
 if(!plain(raw)||raw.version!==LOCAL_PLAYTEST_VERSION||Object.keys(raw).some(k=>!allowed.has(k))||
    FLAGS.some(k=>Object.hasOwn(raw,k)&&typeof raw[k]!=='boolean')||
    Object.hasOwn(raw,'startingHero')&&raw.heroChoice!==true)return {}
 const government=raw.governmentCenters===true&&governmentMode(packet)
 if(!FLAGS.some(k=>k==='governmentCenters'?government:raw[k]===true))return {}
 // Invalid explicit identity falls back to the ordinary seeded Random deal,
 // not an arbitrary model. Invalid flag shapes reject the whole extension.
 return {localPlaytestRulesVersion:LOCAL_PLAYTEST_VERSION,
  ...raw.heroChoice===true?{heroChoice:true,...knownHero(raw.startingHero)?{startingHero:raw.startingHero}:{}}:{},
  ...raw.finiteFarms===true?{finiteFarmRules:1}:{},
  ...raw.unifiedRoads===true?{unifiedRoads:true}:{},
  ...raw.civilianPlanner===true?{civilianPlanner:1}:{},
  ...government?{governmentCenters:true}:{}}
}

export const activeLocalPlaytestRoom=room=>room?.localPlaytestRulesVersion===LOCAL_PLAYTEST_VERSION&&
 !room.code&&!room.scenario&&!room.watch&&!room.city&&!room.conquest&&!room.front&&!room.stress&&room.mode===0

// Separate, opt-in civilian progression capability. Never inferred from
// the older planner or activated by an online/shared/authored room.
export const localGovernmentCenters=room=>activeLocalPlaytestRoom(room)&&room.governmentCenters===true&&governmentMode(room)

// Only confirmed local room capabilities, not a preference or test fixture.
export function localPlaytestReport(room){
 if(!activeLocalPlaytestRoom(room)||!(room.heroChoice===true||room.finiteFarmRules===1||room.unifiedRoads===true||room.civilianPlanner===1||localGovernmentCenters(room)))return {}
 return {version:LOCAL_PLAYTEST_VERSION,
  ...room.heroChoice===true?{heroChoice:true}:{},
  ...room.finiteFarmRules===1?{finiteFarms:true}:{},
  ...room.unifiedRoads===true?{unifiedRoads:true}:{},
  ...room.civilianPlanner===1?{civilianPlanner:true}:{},
  ...localGovernmentCenters(room)?{governmentCenters:true}:{}}
}
