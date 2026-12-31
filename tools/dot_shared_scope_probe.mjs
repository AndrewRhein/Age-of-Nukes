import assert from 'node:assert/strict'
import {encode,decode,parse,roomTitle,readRoomTitle,roomCodeInfo} from '../engine/lobby.mjs'
import {biomes} from '../engine/maps.mjs'
import {sharedEnabled,activeSharedRules} from '../engine/shared_rules.mjs'
import {localPlaytestOptions,activeLocalPlaytestRoom} from '../engine/local_playtest_rules.mjs'
import {dropRescueRoom} from '../engine/civilian_drop_rescue.mjs'
import {housingRecoveryRoom} from '../engine/civilian_housing_recovery.mjs'
import {haulReallocationRoom} from '../engine/civilian_haul_reallocation.mjs'
import {localCivilianResearch} from '../engine/civilian_research.mjs'
import {localEconomicProfile} from '../engine/economic_personality.mjs'
import {mixedFreightAllowed} from '../engine/city.mjs'
import {municipalRoom} from '../engine/municipal.mjs'
import {arena,paidPort,decision} from './civilian_early_fishing_fixture.mjs'
const token='AoN2026123200',seats=n=>Array.from({length:n},(_,i)=>({civ:i%9,team:0,color:i,bot:i>1}))
const opts=(mask,map,n)=>({map,size:0,mode:0,level:0,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,cheats:false,seats:seats(n),...mask?{sharedRules:mask}:{}})
const local=localPlaytestOptions({op:'solo',mode:0,localPlaytestRules:{version:1,civilianPlanner:true,unifiedRoads:true}},0,false)
assert.equal(local.civilianPlanner,1);assert.equal(local.unifiedRoads,true)
for(const denied of [{code:'room'},{watch:true},{scenario:{}},{mode:1},{op:'join'}])assert.deepEqual(localPlaytestOptions({op:'solo',mode:0,localPlaytestRules:{version:1,civilianPlanner:true},...denied},0,false),{})
const p={bot:true}
function gate(room){return [activeLocalPlaytestRoom(room),dropRescueRoom(room),housingRecoveryRoom(room),haulReallocationRoom(room),localCivilianResearch({room},p),localEconomicProfile(room),mixedFreightAllowed({room},p),municipalRoom(room)]}
assert(gate({mode:0,...local}).every(Boolean))
let titles=0,maxTitle=0
for(let mask=0;mask<=63;mask++)for(let map=0;map<biomes.length;map++)for(const n of [2,4,12]){
 const o=opts(mask,map,n),c=encode(o),title=roomTitle(token,'cafe',{...o,title:'City Harbour'}),room={code:'ROOM',...decode(c)}
 assert.deepEqual(parse(c),o);assert.equal(readRoomTitle(title,token,'cafe').code,c)
 assert.equal(c[0],'ABCD'[mask>>4]);assert(title.length<=48)
 assert.equal(activeSharedRules(room),!!mask);assert.equal(sharedEnabled(room,'civilianPlanner'),!!(mask&4))
 assert(gate(room).every(v=>!v));assert(gate({...room,...local}).every(v=>!v))
 if(mask){assert(!activeSharedRules({...room,watch:true}));assert(!activeSharedRules({...room,scenario:{}}))}
 maxTitle=Math.max(maxTitle,title.length);titles++
}
assert.equal(roomCodeInfo.headerDigits,7);assert(roomCodeInfo.optionCount<roomCodeInfo.optionCapacity);assert.equal(roomCodeInfo.ruleDigit,10)
assert.throws(()=>encode(opts(64,0,2)),/valid Standard/)
for(const n of [2,4,12]){
 const w=arena(n),port=paidPort(w),p=w.players[0],stock=p.stock.slice()
 const localRoom={...w.room}
 for(const mask of [4,6,20,63]){
  const markers=decode(encode(opts(mask,6,n)))
  w.room={...localRoom,...markers,code:'ROOM'}
  delete w.room.localPlaytestRulesVersion;delete w.room.civilianPlanner
  assert(sharedEnabled(w.room,'civilianPlanner'));decision(w)
  assert.equal(port.q.length,0);assert.deepEqual(p.stock,stock)
 }
 w.room=localRoom;decision(w)
 assert.equal(port.q.length,1);assert.equal(port.q[0].k,'fishing')
 assert.deepEqual(p.stock,stock.map((v,r)=>v-(port.q[0].paid[r]||0)))
 console.log(JSON.stringify({seats:n,sharedMasks:[4,6,20,63],sharedPaidOrders:0,localPaidReceipt:port.q[0].paid}))
}
console.log(JSON.stringify({canonicalTitleCases:titles,maxTitle,optionCount:roomCodeInfo.optionCount,optionCapacity:roomCodeInfo.optionCapacity,existingDiscriminators:'ABCD',unallocatedTheoretical:'EFGH'}))
