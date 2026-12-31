// Match-clock-independent, damage-only progression and staged actual squad
// combat. No fake score injections in the progression/battle tests.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {damage} from '../engine/dispatch.mjs'
import {common,DAMAGE_PER_POINT,report} from '../engine/battle_powers.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {operations} from '../engine/operations.mjs'
const room={mode:0,players:[{civ:0,team:1},{civ:1,team:2},{civ:2,team:1}],map:0,seed:41,size:0,peace:true,reveal:2,resources:2,pop:200}
function arena(extra={}){
 const w=new World({...room,...extra},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const p=w.players[0],q=w.players[1];w.recount()
 return {w,p,q}
}
const view=(w,i=0,watch=false)=>report(w,w.players[i],new Uint8Array(w.n*w.n).fill(255),watch).battleBook
const order=(w,what,x=100,y=100)=>w.command(0,{kind:'up',what:'pp'+what,x:Math.round(x*100),y:Math.round(y*100),ids:[]})
const ticks=(w,n)=>{for(let j=0;j<n;j++)w.step()}
// The match budget is set by the eight battle powers. Operations are thirteen more
// branches to choose between, not a list one match is meant to finish.
const full=Object.entries(common).filter(([k])=>!Object.hasOwn(operations,k)).reduce((n,[,d])=>n+d.cost,0)
{
 const {w,p,q}=arena()
 assert.equal(view(w).points,0)
 // Actual genuine own cargo delivery and peaceful game time still do not
 // count. Keep the local civic/economic progression separate.
 const carrier=w.add(0,'worker',p.hq.x+3.5,p.hq.y+.5)
 carrier.job='return';carrier.target=p.hq.id;carrier.cargo=10;carrier.carry=0
 w.recount();const stock=p.stock[0];ticks(w,150)
 assert.equal(carrier.cargo,0);assert(p.stock[0]>stock);assert.equal(view(w).points,0)
 w.tick=18000;ticks(w,10);assert.equal(view(w).points,0)
 assert(!order(w,'+heal'))
 // Actual HP lost, not damage attempted or allied/self damage.
 const rifle=w.add(1,'rifle',101,102),ally=w.add(2,'rifle',101,105),own=w.add(0,'rifle',104,105)
 const hp=rifle.hp
 damage(w,rifle,hp+800,0,0);damage(w,rifle,800,0,0)
 damage(w,ally,99,0,0);damage(w,own,99,0,0)
 assert.equal(p.record.damage,hp)
 assert.equal(view(w).damageToNext,DAMAGE_PER_POINT-hp)
 assert.equal(view(w,1).points,0)
 assert.equal(view(w,0,true),undefined)
 const target=w.add(1,'tank',100,98)
 target.battleShield=w.tick+100
 const before=p.record.damage
 damage(w,target,100,0,0);assert.equal(p.record.damage-before,60)
 const saved=decode(encode(w)),copied=clone(w)
 for(const a of [saved,copied])assert.deepEqual(view(a),view(w))
 // Old saves keep purchased spells but no passive points; spent debt
 // remains until actual damage has covered previously purchased unlocks.
 p.battleBook={spent:5,ready:{heal:0},cargo:50000,godSince:10,godTicks:200}
 assert.equal(view(w).points,0);assert.equal(view(w).damageToNext,6*DAMAGE_PER_POINT-p.record.damage);assert.equal(view(w).progress,0)
 assert(view(w).ready.heal===0);assert(!order(w,'+fury'))
 assert.deepEqual(view(decode(encode(w))),view(w))
}
// Explicit God power effects landing late are covered by god_power_test.
// The allowed boundary here is ordinary combat that occurs after the toggle:
// accepted temporary buffs may still be live, but actual normal unit HP
// damage resumes counting at impact when the player's God flag is off.
{
 const {w,p}=arena(),soldier=w.add(0,'rifle',100,100),target=w.add(1,'tank',104,100)
 w.recount();w.godMode(p,true);assert(order(w,'!fury'))
 const until=soldier.battleFury;assert(until>w.tick)
 damage(w,target,100,0,soldier.id);assert.equal(view(w).damageToNext,DAMAGE_PER_POINT)
 w.godMode(p,false)
 assert.equal(soldier.battleFury,until,'Approved buff timing remains intact after toggling God off')
 damage(w,target,100,0,soldier.id)
 assert.equal(view(w).damageToNext,DAMAGE_PER_POINT-100,'Ordinary damage after exiting God is actual match progress')
 assert.equal(p.record.damage,200,'Result damage includes both actual hits')
}
// Actual rifle fire and normal commands: clearly large, staged 4-squad
// engagement with no damage score injection, no God, no altered hit points.
{
 const {w,p}=arena()
 const soldiers=[]
 for(let s=0;s<4;s++){
  const sqA=w.newSquad(),sqB=w.newSquad()
  for(let j=0;j<15;j++){
   const x=83+j%5*.85,y=78+s*6+Math.floor(j/5)*.85
   const a=w.add(0,'rifle',x,y);a.sq=sqA;a.squadCapacity=15
   const b=w.add(1,'rifle',x+10,y);b.sq=sqB;b.squadCapacity=15;b.stance='stand'
   soldiers.push(a)
  }
 }
 w.recount()
 w.command(0,{kind:'go',what:'line',ids:soldiers.map(a=>a.id),x:10000,y:9000,attack:true,target:0,queue:false})
 const fullHP=w.owned.filter(a=>a.i===1&&a.k==='rifle').reduce((n,a)=>n+a.hp,0)
 ticks(w,500)
 assert(p.record.damage>0,'Real combat must deal credited damage')
 assert(p.record.damage<=fullHP,'Cannot earn more damage than the defending army has HP')
 assert.equal(view(w).points,Math.floor(p.record.damage/DAMAGE_PER_POINT))
 assert(view(w).points<full/8,'A large four-squad battle cannot unlock much of the tree')
 const saved=decode(encode(w)),fork=clone(w)
 for(const a of [saved,fork]){ticks(a,60)}
 ticks(w,60);assert.deepEqual(view(w),view(saved));assert.deepEqual(view(w),view(fork))
 console.log(JSON.stringify({stagedBattle:{squadsPerSeat:4,riflesPerSeat:60,defenderHP:fullHP,damage:Math.round(p.record.damage),points:view(w).points,fullTreeCost:full}}))
}
// A conservative aggregate full-match HP budget with actual normal late-game
// roster values and actual 150-pop armies out of a 200-pop seat. This is a
// staged replacement budget, not a claim that every army is annihilated in
// a bot match. Credit the resolved HP through dispatch, never fake points.
{
 const {w,p,q}=arena({era:2})
 function freshArmy(){
  const group=[]
  for(let s=0;s<8;s++){
   const sq=w.newSquad()
   for(let j=0;j<15;j++){const u=w.add(1,'rifle',70+j%5*.9,70+s*4+Math.floor(j/5)*.9);u.sq=sq;u.squadCapacity=15;group.push(u)}
  }
  for(const [k,count] of [['tank',20],['heavyTank',15]])for(let j=0;j<count;j++)group.push(w.add(1,k,92+j%5*2,(k==='tank'?70:85)+Math.floor(j/5)*2))
  w.recount();return group
 }
 const population=q.used,army=freshArmy(),armyHP=army.reduce((n,u)=>n+u.hp,0)
 assert.equal(q.used-population,150,'Late-game fighting budget should fit a 200-pop match with 50 civilians')
 for(const u of army)damage(w,u,u.hp,0,0)
 assert.equal(view(w).points,Math.floor(armyHP/DAMAGE_PER_POINT))
 assert(view(w).points<full/2,'One very large late army cannot buy half the tree')
 const afterArmy=view(w).points
 // Alternate full conquest: one army plus a developed defended city.
 const city=clone(w),siteHP=[]
 for(const [k,num] of [['camp',2],['mill',1],['home',6]])for(let j=0;j<num;j++){
  const site=city.add(1,k,106+j*5,k==='camp'?70:k==='mill'?80:90)
  siteHP.push(site.hp);damage(city,site,site.hp,0,0)
 }
 const cityHQ=city.players[1].hq;siteHP.push(cityHQ.hp);damage(city,cityHQ,cityHQ.hp,0,0)
 assert(view(city).points>=full,'A full late-game army and developed city can fund the whole tree')
 const cityHP=siteHP.reduce((n,hp)=>n+hp,0)
 assert.equal(city.players[0].record.damage,armyHP+cityHP)
 w.step()
 const replacement=freshArmy();assert.equal(replacement.reduce((n,u)=>n+u.hp,0),armyHP)
 for(const u of replacement)damage(w,u,u.hp,0,0)
 const afterBoth=view(w).points
 assert(afterBoth<full,'Two large army losses are not the complete tree yet')
 const hqHP=q.hq.hp;damage(w,q.hq,q.hq.hp,0,0)
 assert.equal(view(w).points,Math.floor((armyHP*2+hqHP)/DAMAGE_PER_POINT))
 assert(view(w).points>=full,'Two full-sized late-game fighting armies plus the final HQ can earn all branches')
 for(const k of ['heal','fury','labor','shield','bolt','renew','raid','tempest'])assert(order(w,'+'+k),k)
 assert.equal(Object.keys(view(w).ready).length,8)
 console.log(JSON.stringify({lateMatchBudget:{population:150,armyHP,afterArmy,afterBoth,hqHP,cityHP,armyAndCity:armyHP+cityHP,cumulativeDamage:p.record.damage,fullTreeCost:full,remaining:view(w).points}}))
}
console.log('Pass: actual economy and elapsed time earn no Battlefield points; real hostile HP only, shield/overkill/allied guards, old-save unlock retention, World combat, seat privacy and save/clone')
