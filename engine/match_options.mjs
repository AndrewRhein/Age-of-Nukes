// Ordinary new-match opt-outs. Old saves and authored scenarios retain
// their established behavior; raw relay extras cannot set these flags.
import {sharedEnabled} from './shared_rules.mjs'
const MODE=[0,1,5,6,7,8,9]
const local=room=>!!room&&!room.code&&!room.scenario&&!room.authored&&!room.watch&&!room.city&&!room.front&&!room.stress&&MODE.includes(room.mode)
const keys=['disableMagic','disableWildlife']
const disabled=(room,key)=>sharedEnabled(room,key)||local(room)&&room.matchOptionsVersion===1&&room[key]===true
export const magicEnabled=room=>!disabled(room,'disableMagic')
export const wildlifeEnabled=room=>!disabled(room,'disableWildlife')
export function localMatchOptions(packet,mode,viewer){
 if(packet?.op!=='solo'||viewer||!local({...packet,mode}))return {}
 const raw=packet.matchOptions
 if(!raw||Object.getPrototypeOf(raw)!==Object.prototype||raw.version!==1||Object.keys(raw).some(k=>k!=='version'&&!keys.includes(k))||
 keys.some(k=>Object.hasOwn(raw,k)&&typeof raw[k]!=='boolean'))return {}
 const enabled=keys.filter(k=>raw[k]===true)
 return enabled.length?{matchOptionsVersion:1,...Object.fromEntries(enabled.map(k=>[k,true]))}:{}
}
export function matchOptionsReport(room){
 const off=keys.filter(k=>disabled(room,k))
 return off.length?{version:1,...Object.fromEntries(off.map(k=>[k,true]))}:{}
}
