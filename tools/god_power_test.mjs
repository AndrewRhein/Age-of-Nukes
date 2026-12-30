// All fictional RTS power categories under the actual match cheat switch.
// The ordinary point/Influence budget remains real and resumes on exit.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {damage,heroStatus} from '../engine/dispatch.mjs'
import {common,report as battleReport,DAMAGE_PER_POINT} from '../engine/battle_powers.mjs'
import {report as influenceReport,earnRaw,gatheringRate} from '../engine/powerbook.mjs'
import {SPELLS,report as invokerReport,CHANNEL} from '../engine/invocation.mjs'
import {report as prophetReport,KEY,WARMUP} from '../engine/dome_surge.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'

const config={players:[{civ:0,bot:false},{civ:1,bot:false}],seed:198,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:1,expandedPowerbook:true}
function arena(extra={}){
 const w=new World({...config,...extra},true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const add=(i,k,x,y)=>{const u=w.add(i,k,x,y);u.stance='passive';return u}
 const hero=add(0,'president',100,100),rifle=add(0,'rifle',103,100),worker=add(0,'worker',102,103),prophet=add(0,'prophet',100,104)
 const enemy=add(1,'tank',105,100),other=add(1,'rifle',105,102)
 w.recount()
 return {w,p,hero,rifle,worker,prophet,enemy,other,add}
}
const cmd=(w,kind,what,u=null,x=100,y=100,i=0)=>w.command(i,{kind,what,ids:u?[u.id]:[],x:Math.round(x*100),y:Math.round(y*100),target:0,queue:false,attack:false})
const god=(w,i=0)=>cmd(w,'chat','/god',null,0,0,i)
const power=(w,k,x=103,y=101)=>cmd(w,'up','pp'+k,null,x,y)
const cast=(w,k,u,x=103,y=101)=>cmd(w,'up',k,u,x,y)
const view=(w,i=0)=>battleReport(w,w.players[i],new Uint8Array(w.n*w.n).fill(255),false).battleBook
const ticks=(w,n)=>{for(let i=0;i<n;i++)w.step()}

{
 const {w,p,rifle,worker,enemy,add}=arena()
 // Legitimate dispatch damage buys a normal branch before the temporary God overlay.
 for(let n=common.heal.cost*DAMAGE_PER_POINT;n>0;){const t=add(1,'tank',135,135),hit=Math.min(t.hp,n);damage(w,t,hit,0,0);n-=hit}
 assert(power(w,'+heal'));rifle.hp=1;assert(power(w,'!heal'))
 assert(!power(w,'!heal'));assert(!power(w,'!tempest'))
 const permanent=structuredClone(p.battleBook.ready),spent=p.battleBook.spent
 w.tick=280
 const before=view(w)
 god(w);assert(p.god)
 assert(view(w).unlimited)
 assert.deepEqual(Object.keys(view(w).ready),Object.keys(common))
 assert(Object.values(view(w).ready).every(t=>t===0))
 assert(power(w,'+tempest'))
 assert.deepEqual(p.battleBook.ready,permanent,'God unlock cannot become permanent')
 rifle.hp=1;assert(power(w,'!heal'));rifle.hp=1;assert(power(w,'!heal'))
 for(const k of ['fury','labor','shield','bolt','renew','raid','tempest'])assert(power(w,'!'+k),k)
 assert(rifle.hp===rifle.max&&rifle.battleShield>w.tick&&rifle.battleFury>w.tick)
 assert(worker.battleLabor>w.tick)
 assert(!power(w,'!tempest',NaN,0))
 // Exact same tick and same kind get unique event IDs; stop before an
 // unbounded queue forms even when the match is paused in God mode.
 while(power(w,'!fury')){}
 assert(w.battleEvents.length===12)
 assert.equal(new Set(w.battleEvents.map(e=>e.id)).size,12)
 assert(view(w).blocked)
 damage(w,enemy,15,0,0)
 const copy=decode(encode(w)),fork=clone(w)
 for(const a of [copy,fork,w]){
  assert(view(a).unlimited)
  ticks(a,10)
  god(a);assert(!a.players[0].god)
  assert(!view(a).unlimited)
  assert.deepEqual(Object.keys(view(a).ready),['heal'])
  assert.equal(a.players[0].battleBook.spent,spent)
  assert.equal(view(a).points,before.points)
  assert.equal(view(a).progress,before.progress)
  const paidDamage=a.players[0].record.damage-(a.players[0].battleGodDamage||0)
  ticks(a,50) // Accepted God-born delayed effects still finish, without points.
  assert.equal(a.players[0].record.damage-(a.players[0].battleGodDamage||0),paidDamage)
  assert(!power(a,'!tempest')&&!power(a,'!heal'))
  assert(view(a).ready.heal>a.tick)
  assert.equal(view(a).points,before.points,'Ordinary elapsed time never earns power points')
 }
}
{
 const {w,p,hero}=arena()
 assert(cast(w,'airstrike',hero,104,100))
 assert(!cast(w,'airstrike',hero,104,100))
 god(w);assert.equal(heroStatus(w,0).cd,0)
 assert(cast(w,'airstrike',hero,175,175),'Out-of-sight order approaches even in God mode');assert(hero.abilityOrder&&hero.cd>0);assert.equal(w.owned.filter(u=>u.support).length,2,'Sight still required for release')
 for(let n=0;n<3;n++)assert(cast(w,'airstrike',hero,104,100))
 assert(!cast(w,'airstrike',hero,104,100),'Live support cap')
 assert(heroStatus(w,0).strikeBlocked)
 assert(w.owned.filter(u=>u.support).length===8)
 god(w);assert(heroStatus(w,0).cd>0)
 assert(!cast(w,'airstrike',hero,104,100))
 const a=decode(encode(w));assert.equal(heroStatus(a,0).cd,heroStatus(w,0).cd)
}
{
 const {w,p,hero}=arena()
 p.heroXp=0;hero.hit=-100;hero.job='idle'
 assert(!cast(w,'communityWorkday',hero))
 god(w);assert(cast(w,'communityWorkday',hero))
 assert.equal(heroStatus(w,0).workday.cooldown,0)
 assert(!cast(w,'communityWorkday',hero),'Active workday does not stack')
 w.tick=p.workday.until
 assert(cast(w,'communityWorkday',hero),'Cooldown bypass after active effect')
 god(w)
 assert(heroStatus(w,0).workday.cooldown>0)
 assert(!cast(w,'communityWorkday',hero))
 assert.equal(p.heroXp,0,'Temporary God access did not grant leadership rank')
}
{
 const {w,p,worker}=arena()
 const influence=()=>influenceReport(w,p)
 p.influence={rawMilli:100000,unlocked:{},ready:{},until:{},event:null}
 assert(cmd(w,'powerbook','unlock:harvest'))
 assert(cmd(w,'powerbook','cast:harvest'))
 assert(!cmd(w,'powerbook','cast:harvest'))
 const originalPoints=influence().points,originalUnlocks={...p.influence.unlocked},originalUntil={...p.influence.until}
 god(w)
 assert(influence().unlimited)
 assert(Object.values(influence().powers).every(a=>a.unlocked&&a.remaining===0))
 assert(!cmd(w,'powerbook','unlock:wayfarer'),'No permanent cheat unlock')
 worker.hp=1
 for(const k of ['harvest','mason','renewal','workshop','wayfarer'])assert(cmd(w,'powerbook','cast:'+k),k)
 assert(worker.hp>1)
 assert(cmd(w,'powerbook','cast:harvest'),'Instant recast without stacking')
 assert.equal(gatheringRate(w,p,0,worker),1.25)
 assert.deepEqual(p.influence.until,originalUntil)
 worker.carry=0;worker.cargo=25;worker.job='return';earnRaw(w,p,worker)
 assert.equal(p.influence.rawMilli,100000)
 const a=decode(encode(w));assert(influenceReport(a,a.players[0]).unlimited)
 god(w)
 assert(!influence().unlimited)
 assert.deepEqual(p.influence.unlocked,originalUnlocks)
 assert.equal(influence().points,originalPoints)
 assert(!p.influence.godUntil)
 assert(!cmd(w,'powerbook','cast:mason'))
 assert(!cmd(w,'powerbook','cast:harvest'),'Previously learned power returns to cooldown')
 assert.equal(p.influence.rawMilli,100000)
}
{
 const {w,p,add,worker}=arena()
 const inv=add(0,'invoker',100,100)
 inv.invocation.faith=0
 const friendly=add(0,'home',103,104),rival=add(1,'home',104,100),fishing=add(1,'fishing',105,100)
 w.land[Math.floor(fishing.x)+Math.floor(fishing.y)*w.n]=0
 friendly.hp=friendly.max/2
 worker.x=102;worker.y=103
 w.recount()
 assert(!cast(w,'invokerHush',inv,102,103))
 god(w)
 assert(invokerReport(w,p,inv).unlimited)
 assert(Object.values(invokerReport(w,p,inv).options).every(a=>!a.blocked))
 for(const [key,x,y,target,field] of [
  ['invokerHush',102,103,worker,'invocationHushUntil'],
  ['invokerStone',104,100,rival,'hp'],
  ['invokerTide',105,100,fishing,'invocationTideUntil'],
  ['invokerMend',103,104,friendly,'hp']
 ]){
  const before=target[field]||0
  assert(cast(w,key,inv,x,y),key)
  assert(!cast(w,key,inv,x,y),'Concentration still active')
  ticks(w,CHANNEL)
  assert.notEqual(target[field],before,key+' effect occurred')
  assert.equal(inv.invocation.faith,0,'God Faith was temporary, not awarded')
 }
 assert(cast(w,'invokerHush',inv,102,103))
 god(w)
 assert(!invokerReport(w,p,inv).unlimited)
 ticks(w,CHANNEL)
 assert(!inv.invocation.cast)
 assert.equal(inv.invocation.faith,0,'Approved active God cast completes without minting Faith')
 assert(!cast(w,'invokerHush',inv,102,103))
}
{
 const {w,p,prophet}=arena()
 assert(cast(w,'testVfx_fireball',prophet,103,104))
 assert(!cast(w,KEY,prophet))
 god(w);assert(prophetReport(w,p,prophet).ready)
 assert(cast(w,KEY,prophet));assert(!cast(w,'testVfx_fireball',prophet,103,104))
 ticks(w,WARMUP)
 assert(prophetReport(w,p,prophet).ready)
 god(w);assert(prophetReport(w,p,prophet).cooldown>0)
 assert(!cast(w,'testVfx_fireball',prophet,103,104))
}
{
 const {w,p,add}=arena({era:2})
 const mill=add(0,'mill',80,90),pad=add(0,'heliport',90,90),base=add(0,'airport',110,80)
 p.stock.fill(9000)
 w.recount()
 cmd(w,'train','tank',mill)
 mill.q[0].left=1
 w.step()
 const regular=w.owned.find(u=>u.k==='tank'&&u.i===0)
 assert(regular&&regular.skyTick===undefined,'Ordinary factory completion must drive out')
 god(w)
 cmd(w,'train','tank',mill)
 cmd(w,'train','apache',pad)
 cmd(w,'train','bomber',base)
 cmd(w,'train','worker',p.hq)
 const before=w.last
 w.step()
 const recruits=w.owned.filter(u=>u.id>before&&u.i===0)
 assert.deepEqual(recruits.filter(u=>u.skyTick===w.tick).map(u=>u.k).sort(),['apache','tank'])
 assert(recruits.some(u=>u.k==='bomber'&&u.inside===base.id&&!u.skyTick))
 assert(recruits.some(u=>u.k==='worker'&&!u.skyTick))
 const saved=decode(encode(w))
 for(const u of recruits)assert.equal(saved.ids[u.id].skyTick,u.skyTick)
}
for(const extra of [{code:'TEST',cheats:false},{victory:'prosperity'}]){
 const {w,p}=arena(extra)
 god(w);assert(!p.god&&!view(w).unlimited)
 assert(!power(w,'!tempest'))
}
{
 const {w,p}=arena({code:'TEST',cheats:true})
 god(w);assert(p.god&&view(w).unlimited)
 assert(!influenceReport(w,p),'Online God mode cannot expose local powers')
}
console.log('Pass: all fictional power categories in God mode; unlimited temporary access, ordinary point/Faith/unlock restoration, delayed effect accounting, bounded active state, ownership, save/replay and mode restrictions')
