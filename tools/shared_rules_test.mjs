// Canonical room rules, not authored scenario or standalone playtest markers.
import assert from 'node:assert/strict'
import {encode,parse,decode,fold,merge,change,roomTitle,readRoomTitle,roomCodeInfo,roster} from '../engine/lobby.mjs'
import {biomes,sizes} from '../engine/maps.mjs'
import {nations,World,cell} from '../engine/sim.mjs'
import {sharedEnabled,activeSharedRules,sharedRuleReport} from '../engine/shared_rules.mjs'
import {finiteFarms,plantField} from '../engine/finite_farms.mjs'
import {unifiedRoads,infrastructureQuote} from '../engine/infrastructure.mjs'
import {price} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode as save,decode as load} from '../engine/save.mjs'
const code='AoN2027010240',seats=n=>Array.from({length:n},(_,i)=>({civ:i%nations.length,team:0,color:i,bot:i>1}))
const options=(mask,map,n=4)=>({map,size:map>=15?5:0,mode:0,level:0,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,cheats:false,seats:seats(n),...mask?{sharedRules:mask}:{}})
assert.equal(roomCodeInfo.ruleDigit,10);assert.equal(roomCodeInfo.optionCount,20065812480);assert(roomCodeInfo.optionCount<62**6)
for(let mask=0;mask<=15;mask++)for(let map=0;map<biomes.length;map++)for(let n=2;n<=12;n++){
 const opts=options(mask,map,n),encoded=encode(opts)
 assert.deepEqual(parse(encoded),opts);assert.equal(encoded[0],'A');assert.equal(parse('9'+encoded.slice(1)),null)
 assert.equal(encoded.length,12+roomCodeInfo.seatWidths[n])
 const title=roomTitle(code,'cafe',{...opts,title:'都市2026 Harbour'})
 assert(title.length<=48);assert.equal(readRoomTitle(title,code,'cafe').code,encoded)
 assert.equal(readRoomTitle(title,'AoN2026123120','cafe'),null)
 for(const previous of ['AoN2026123190','AoN2026123200','AoN2027010100','AoN2027010110','AoN2027010120','AoN2027010190'])assert.equal(readRoomTitle(title,previous,'cafe'),null)
 const room={code:'ROOM',...decode(encoded)}
 assert.equal(activeSharedRules(room),!!mask)
 assert.equal(finiteFarms(room),!!(mask&1));assert.equal(unifiedRoads(room),!!(mask&2));assert.equal(sharedEnabled(room,'civilianPlanner'),!!(mask&4));assert.equal(sharedEnabled(room,'heroChoice'),!!(mask&8))
 assert.deepEqual(sharedRuleReport(room),mask?{version:2,mask}:null)
 if(!mask){assert(!Object.hasOwn(room,'sharedRules'));assert(!Object.hasOwn(room,'mode'))}
}
for(const invalid of [-1,64,'7',true,{},1.5])assert.throws(()=>encode({...options(0,0),sharedRules:invalid}),/valid Standard/)
for(const mode of [1,5,6,7,8,9])assert.throws(()=>encode({...options(7,0),mode}),/valid Standard/)
// Prior v1 civilian saves remain readable; only new v2 permits the hero bit.
const prior={code:'ROOM',mode:0,sharedRulesVersion:1,sharedRules:7}
assert(activeSharedRules(prior)&&finiteFarms(prior)&&unifiedRoads(prior)&&sharedEnabled(prior,'civilianPlanner')&&!sharedEnabled(prior,'heroChoice'))
assert.deepEqual(sharedRuleReport(prior),{version:1,mask:7});assert(!activeSharedRules({...prior,sharedRules:8}))
const original=encode(options(7,0)),next=encode({...options(7,0),map:14}),off=encode(options(0,14)),other=encode(options(3,14)),special=encode({...options(0,14),mode:1})
for(const bad of [off,other,special]){
 const forged=['Host: '+change(original,bad),'Host: sync '+original+' '+bad]
 assert.equal(fold(original,forged).setup,original)
 assert.equal(fold(original,[...forged,'Guest: '+change(original,next)]).setup,next)
 assert.deepEqual(merge(parse(original),parse(original),parse(bad)),parse(original))
}
assert.equal(fold(off,['Host: '+change(off,original)]).setup,off)
const now=fold(original,['Same: '+change(original,next)])
assert.equal(fold(original,['Same: sync '+off+' '+other],now).setup,next)
for(const extra of [{code:''},{mode:1},{scenario:{}},{authored:true},{watch:true},{city:true},{front:true},{conquest:true},{stress:true},{regicide:true},{deathMatch:true},{sharedRulesVersion:'1'},{sharedRulesVersion:3},{sharedRules:16}]){
 const room={...decode(original),code:'ROOM',...extra};assert(!activeSharedRules(room));assert(!finiteFarms(room));assert(!unifiedRoads(room));assert(!sharedEnabled(room,'civilianPlanner'))
}
for(const raw of [{code:'ROOM',mode:0,sharedRules:7},{code:'ROOM',mode:0,localPlaytestRulesVersion:1,finiteFarmRules:1,unifiedRoads:true,civilianPlanner:1}]){
 assert(!activeSharedRules(raw));assert(!finiteFarms(raw));assert(!unifiedRoads(raw));assert(!sharedEnabled(raw,'civilianPlanner'))
}
// Actual peaceful Worlds at all representative seat scales. Finite opening
// field, immutable marker, own cost, legal normal road plans and save/clone.
for(const n of [2,4,12]){
 const setup=decode(encode(options(7,14,n))),players=roster(setup,[{name:'Host',civ:0},{name:'Guest',civ:1}],nations)
 const room={...setup,players,seed:301,code:'ROOM',start:1234},w=new World(room)
 const field=w.owned.find(o=>o.i===0&&o.k==='field'),p=w.players[0],worker=w.owned.find(o=>o.i===0&&o.k==='worker')
 assert.equal(field.fieldCapacity,300);assert.equal(field.stock,300)
 assert(w.players.some(x=>x.bot)=== (n>2))
 // Find a real legal dry civil corridor near the opening, not a fabricated
 // map mutation. The same paid path is exercised by the shared bridge later.
 let route
 find:for(let rad=8;rad<30;rad+=2)for(let k=0;k<8;k++){
  const a=k*Math.PI/4,x=Math.floor(field.x+Math.cos(a)*rad),y=Math.floor(field.y+Math.sin(a)*rad)
  for(const [dx,dy] of [[8,0],[0,8],[-8,0],[0,-8]]){
   const from=cell(x,y),to=cell(x+dx,y+dy),q=infrastructureQuote(w,0,from,to,w.n)
   if(q.valid&&q.roadCount>=3&&q.bridgeCount===0){route={q,from,x:x+dx,y:y+dy};break find}
  }
 }
 assert(route,'legal civilian road');const before=p.stock.slice();w.command(0,{kind:'buildInfrastructure',what:'road',ids:[worker.id],target:route.from,x:route.x*100,y:route.y*100})
 assert.deepEqual(before.map((v,i)=>v-p.stock[i]),route.q.cost)
 assert.equal(w.owned.filter(o=>o.i===0&&o.roadCorridor&&o.plan).length,route.q.segments.length)
 for(const copy of [clone(w),load(save(w))]){
  assert.deepEqual(sharedRuleReport(copy.room),{version:2,mask:7});assert.deepEqual(copy.players[0].stock,p.stock)
  assert.equal(copy.ids[field.id].fieldCapacity,300)
 }
 const legacyOpts=decode(encode(options(0,14,n))),legacy=new World({...room,...legacyOpts,sharedRules:undefined,sharedRulesVersion:undefined,mode:undefined})
 assert(!finiteFarms(legacy.room));assert.equal(legacy.ids[field.id].fieldCapacity,undefined)
}
console.log('Pass: all 16 masks x 18 maps x every 2–12 seats, new room format and title capacity, immutable forged set/sync/mode and exact exclusions; actual paid civilian road and finite crop in shared Worlds, clone/save')
