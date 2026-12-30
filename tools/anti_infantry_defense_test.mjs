// Fictional RTS roster/HP balance only. All results come from the normal
// game World, existing auto-targeting, squad commands and save/replay path.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {types,foot} from '../engine/roster.mjs'
import {advantage} from '../engine/ballistics.mjs'
import {spec} from '../engine/doctrine.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const defs=['guard','bunker']
const run=(w,n)=>{for(let i=0;i<n;i++)w.step()}
function arena(kind){
 const w=new World({players:[{name:'Defense',civ:3,bot:false},{name:'Roster',civ:3,bot:false}],seed:17,map:0,reveal:2,era:1},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.layoutChanged()
 const defense=w.add(0,kind,100,100)
 return {w,defense}
}
function fixture(kind,attacker,count=1,support=0){
 const {w,defense}=arena(kind),a=[],ids=[],armor=[]
 for(let g=0;g<count;g++){
  const n=types[attacker].squad||1,sq=n>1?w.newSquad():0
  const members=Array.from({length:n},(_,j)=>Object.assign(w.add(1,attacker,118+Math.floor(j/5)*.85,100+(j%5-2)*.85+(g-(count-1)/2)*6),{stance:'aggressive',...sq?{sq,squadCapacity:n}:{}}))
  ids.push(sq?-sq:members[0].id);a.push(...members)
 }
 for(let g=0;g<support;g++){const u=w.add(1,'tank',116.2,100+(g-(support-1)/2)*3);armor.push(u);ids.push(u.id)}
 w.recount()
 w.command(1,{kind:'go',what:'line',ids,target:defense.id,x:10000,y:10000,attack:false})
 return {w,defense,a,armor}
}
function fight(kind,attacker,count=1,support=0,max=900){
 const {w,defense,a,armor}=fixture(kind,attacker,count,support)
 const initial=a.length
 let t=0
 for(;t<max&&defense.hp>0&&[...a,...armor].some(u=>u.hp>0);t++)w.step()
 const result={kind,attacker,count,support,initial,t,alive:a.filter(u=>u.hp>0).length,armorAlive:armor.filter(u=>u.hp>0).length,defenseHP:Math.round(Math.max(0,defense.hp)),defenseMax:defense.max}
 console.log('Defense class game result',JSON.stringify(result))
 return result
}
for(const k of defs){
 const d=types[k]
 // Shared and national roster metadata describes exactly the same
 // game counter profile (no country-specific duplicate or cost change).
 assert.equal(d.against,'foot')
 assert.equal(d.armoredTargetMultiplier,.12)
 assert(d.desc.includes('Infantry/workers take +80% game damage'))
 assert(d.desc.includes('armored vehicles take 12% of normal'))
 for(let civ=0;civ<9;civ++){
  assert.equal(spec({civ},k).against,'foot')
  assert.equal(spec({civ},k).armoredTargetMultiplier,.12)
 }
 for(const target of ['rifle','mg','rocket','flamer','special','worker','dog']){
  assert(foot({k:target}))
  assert.equal(advantage(k,target),1.8,k+': '+target)
 }
 for(const target of ['tank','lightTank','apc','lav','humvee']){
  assert(types[target].armor)
  assert.equal(advantage(k,target),.12,k+': '+target)
 }
 for(const target of ['trade','boat','apache','hq','prophet','president'])assert.equal(advantage(k,target),1,k+': '+target)
 // Let the actual normal auto-target/game damage choose the recipient.
 // Same virtual class fixture at the same distance, no changed projectile,
 // game range, firing cadence or targeting code.
 for(const target of ['rifle','tank','worker']){
  const {w,defense}=arena(k),unit=w.add(1,target,104,100)
  unit.stance='passive';w.recount()
  const hp=unit.hp
  for(let i=0;i<25&&unit.hp===hp;i++)w.step()
  const amount=types[k].damage*(types[target].armor?.12:1.8)
  assert.equal(unit.attacker,defense.id)
  assert(Math.abs(hp-unit.hp-amount)<1e-7,k+'/'+target+' actual HP delta '+(hp-unit.hp)+' versus '+amount)
 }
 // Normal target choice remains intact. A nearer passive armor actor gets
 // the game attack while the other class remains unharmed; remove that
 // actor and the next ordinary eligible recipient is acquired.
 {
  const {w,defense}=arena(k),armor=w.add(1,'tank',103,100),footman=w.add(1,'rifle',105,100)
  armor.stance=footman.stance='passive';w.recount()
  run(w,30)
  assert(armor.hp<armor.max&&armor.hp>armor.max*.9)
  assert.equal(footman.hp,footman.max)
  armor.hp=0;run(w,25)
  assert(footman.hp<footman.max)
 }
 const one=fight(k,'rifle')
 assert.equal(one.alive,0,k+' must stop one exposed rifle squad')
 assert(one.defenseHP>=one.defenseMax*.8)
 const two=fight(k,'rifle',2)
 assert.equal(two.alive,0,k+' must punish two exposed rifle squads')
 assert(two.defenseHP>=two.defenseMax*.2)
 for(const attacker of ['mg','flamer']){
  const x=fight(k,attacker)
  assert.equal(x.alive,0,k+' must counter exposed specialist squad '+attacker)
  assert(x.defenseHP>x.defenseMax*.75)
 }
 // Game counter roles remain meaningful: existing armored classes can
 // defeat these durable static defenses without requiring more infantry.
 const armor=fight(k,'tank',k==='guard'?2:3,0,3600)
 assert.equal(armor.defenseHP,0,k+' armored-class counter should win')
 assert(armor.alive>0)
 const mixed=fight(k,'rifle',2,k==='guard'?1:2,1800)
 assert.equal(mixed.defenseHP,0,k+' mixed game roster counterplay should remain viable')
 assert(mixed.armorAlive>0)
 if(k==='guard')assert(mixed.alive>0,'mixed guard encounter should retain some infantry')
}
// Other existing counter roles are not globally changed.
assert.equal(advantage('mg','rifle'),1.8)
assert.equal(advantage('atGun','tank'),1.8)
assert.equal(advantage('fort','rifle'),1)
assert.equal(advantage('fort','tank'),1)
// Existing save/rollback uses the same game attacks after the snapshot.
{
 const {w,defense,a,armor}=fixture('guard','rifle',2,1)
 run(w,100)
 const copies=[clone(w),decode(encode(w))]
 const ids=[defense.id,...a.map(u=>u.id),...armor.map(u=>u.id)]
 for(let n=0;n<200;n++){w.step();for(const other of copies)other.step()}
 const state=world=>ids.map(id=>{
  const u=world.ids[id]
  return u?[u.hp,u.x,u.y,u.cd,u.target,u.sq]:null
 })
 for(const other of copies){
  assert.deepEqual(state(other),state(w))
  assert.deepEqual(other.players.map(p=>p.record),w.players.map(p=>p.record))
 }
}
console.log('Pass: fictional static anti-infantry role, real World squad encounters and armored/mixed counterplay, original auto-targeting, national metadata, save/replay')
