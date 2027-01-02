// Game-only, opt-out rules. Match-start flags cannot rewrite authored or old
// saved rooms. Existing civilization, terrain and opening entropy kept intact.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {nations} from '../engine/roster.mjs'
import {biomes} from '../engine/maps.mjs'
import {encode,decode,parse,fold,change,roomTitle,readRoomTitle,roomCodeInfo} from '../engine/lobby.mjs'
import {activeSharedRules,sharedEnabled,sharedRuleReport} from '../engine/shared_rules.mjs'
import {magicEnabled,wildlifeEnabled,localMatchOptions,matchOptionsReport} from '../engine/match_options.mjs'
import {report as battleReport,bot as battleBot,step as battleStep} from '../engine/battle_powers.mjs'
import * as influence from '../engine/powerbook.mjs'
import {localInvoker} from '../engine/invocation.mjs'
import {callStrike,visibleWildlife,wildlife} from '../engine/frontier.mjs'
import {clone} from '../engine/clone.mjs'
import {encode as save,decode as load} from '../engine/save.mjs'
const build='AoN2027010240'
const seats=n=>Array.from({length:n},(_,i)=>({name:'QA'+i,civ:i%nations.length,color:i,team:0,bot:i>1}))
const options=(mask,map,n,mode=0)=>({map,size:map>=15?5:0,mode,level:0,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,cheats:false,seats:seats(n).map(({name,...s})=>s),...mask?{sharedRules:mask}:{}})
for(let mask=0;mask<=63;mask++)for(let map=0;map<biomes.length;map++)for(let n=2;n<=12;n++){
 const o=options(mask,map,n),code=encode(o),r={code:'ROOM',...decode(code)}
 assert.deepEqual(parse(code),o)
 assert.equal(code[0],'ABCD'[mask>>4]);assert.equal(code.length,12+roomCodeInfo.seatWidths[n])
 const title=roomTitle(build,'cafe',{...o,title:'QA Long'})
 assert(title.length<=48);assert.equal(readRoomTitle(title,build,'cafe').code,code)
 assert(!readRoomTitle(title,'AoN2026123160','cafe'))
 for(const previous of ['AoN2026123190','AoN2026123200','AoN2027010100','AoN2027010110','AoN2027010120','AoN2027010190'])assert(!readRoomTitle(title,previous,'cafe'),'previous ordinary build')
 assert(!readRoomTitle(title,build,'aadd'),'same build but wrong custom mark')
 assert.equal(activeSharedRules(r),!!mask)
 assert.equal(magicEnabled(r),!(mask&16));assert.equal(wildlifeEnabled(r),!(mask&32))
 assert.equal(sharedEnabled(r,'heroChoice'),!!(mask&8))
 assert.deepEqual(sharedRuleReport(r),mask?{version:mask>15?3:2,mask}:null)
}
for(const mode of [1,5,6,7,8,9])for(const mask of [16,32,48]){
 const code=encode(options(mask,12,4,mode)),r={code:'ROOM',...decode(code)}
 assert.equal(parse(code).mode,mode);assert(activeSharedRules(r))
 assert.equal(magicEnabled(r),!(mask&16));assert.equal(wildlifeEnabled(r),!(mask&32))
 assert.throws(()=>encode(options(mask|1,12,4,mode)),/valid Standard/)
}
for(const mask of [16,32,48]){
 const original=encode(options(mask,12,12)),forged=encode(options(mask^16,14,12)),legit=encode(options(mask,14,12))
 assert.equal(fold(original,['Host: '+change(original,forged),'Host: sync '+original+' '+forged]).setup,original)
 assert.equal(fold(original,['Guest: '+change(original,legit)]).setup,legit)
 assert.equal(parse('E'+original.slice(1)),null)
}
const base={op:'solo',mode:0,players:seats(2),map:10,size:0,seed:194,peace:true,reveal:2}
const flags={version:1,disableMagic:true,disableWildlife:true}
assert.deepEqual(localMatchOptions({...base,matchOptions:flags},0,false),{matchOptionsVersion:1,disableMagic:true,disableWildlife:true})
for(const packet of [{...base,watch:true},{...base,scenario:{}},{...base,code:'QA'},{...base,stress:true},{...base,front:true},{...base,city:true}]){
 assert.deepEqual(localMatchOptions({...packet,matchOptions:flags},0,false),{})
 assert(magicEnabled({...packet,matchOptionsVersion:1,...flags}))
}
for(const malformed of [{version:2,disableMagic:true},{version:1,disableMagic:'true'},{...flags,unexpected:true}]){
 assert.deepEqual(localMatchOptions({...base,matchOptions:malformed},0,false),{})
}
assert(magicEnabled({code:'ROOM',sharedRulesVersion:2,sharedRules:16,mode:0}))
assert(wildlifeEnabled({code:'ROOM',sharedRulesVersion:3,sharedRules:7,mode:0,disableWildlife:true}))
assert(magicEnabled({mode:0,disableMagic:true}))
assert(wildlifeEnabled({mode:0,disableWildlife:true}))
const up=(w,what,ids=[],target=0)=>w.command(0,{kind:'up',what,ids,x:Math.round(w.players[0].origin.x*100),y:Math.round(w.players[0].origin.y*100),target})
for(const n of [2,4,12]){
 const players=seats(n).map(p=>({...p,bot:false})),room={...base,players}
 const legacy=new World(room)
 assert(legacy.wild.length>0);assert(legacy.cliffs.length>0)
 for(const mask of [0,16,32,48]){
  const options=localMatchOptions({...room,matchOptions:{version:1,disableMagic:!!(mask&16),disableWildlife:!!(mask&32)}},0,false)
  const w=new World({...room,...options}),p=w.players[0],other=w.players[1]
  const expected={...(mask&16?{disableMagic:true}:{}),...(mask&32?{disableWildlife:true}:{})}
  assert.deepEqual(matchOptionsReport(w.room),mask?{version:1,...expected}:{})
  assert.deepEqual(w.terrain,legacy.terrain);assert.deepEqual(w.cliffs,legacy.cliffs)
  assert.deepEqual(w.players.map(q=>[q.stock,q.heroModel]),legacy.players.map(q=>[q.stock,q.heroModel]))
  const vis=new Uint8Array(w.n*w.n).fill(255)
  if(mask&32){
   assert.deepEqual(visibleWildlife(w,vis),[]);assert.equal(w.wild.length,0);assert.equal(w.carcasses.length,0);assert(!w.block.includes(-2))
   w.tick=301;wildlife(w);assert.equal(w.wild.length,0);assert(!up(w,'harvestWild',[],1))
  }else assert.deepEqual(w.wild,legacy.wild)
  if(mask&16){
   assert(!battleReport(w,p,vis,false).battleBook)
   assert(!influence.powerbookRoom(w.room));assert(!localInvoker(w,p))
   assert(!w.orders(p.hq).includes('prophet'))
   p.record.damage=1e6
   assert(!up(w,'pp+heal'));assert(!up(w,'pp!heal'))
   w.godMode(p,true)
   assert(!up(w,'pp+heal'));assert(!up(w,'pp!heal'))
   assert(!w.command(0,{kind:'powerbook',what:'unlock:harvest',ids:[],x:0,y:0,target:0}))
   battleBot(w,other);battleStep(w)
   assert(!p.battleBook&&!other.battleBook&&!p.influence&&!w.battleEvents?.length)
   assert.deepEqual(battleReport(w,p,vis,false),{})
   w.godMode(p,false)
  }else assert(battleReport(w,p,vis,false).battleBook)
  const hero=w.owned.find(u=>u.i===p.id&&u.k==='president')
  assert(hero&&callStrike(w,hero,hero.x+1,hero.y),'Hero power remains available independently')
  for(const c of [clone(w),load(save(w))]){
   assert.deepEqual(matchOptionsReport(c.room),matchOptionsReport(w.room))
   assert.equal(c.wild.length,w.wild.length)
  }
 }
}
console.log('Pass: all 64 masks × all maps × 2–12 seat title capacity, immutable opt-outs and compatibility; actual new Worlds all four combinations, preserved terrain/ridges/opening heroes, no wildlife/caves or non-hero magic, even in God mode; hero ability and save/clone preserved')
