import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {leadership,mentoring,mentorDelivery,mentorPulse} from '../engine/hero_leadership.mjs'
import {brief} from '../engine/dispatch.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const setup={players:[{name:'Blue',civ:1,team:1},{name:'Green',civ:2,team:1},{name:'Red',civ:0,team:2}],map:0,seed:194,size:1}
const w=new World(setup,true),p=w.players[0],q=w.players[1]
const hero=w.owned.find(u=>u.i===0&&u.k==='president'),other=w.owned.find(u=>u.i===1&&u.k==='president')
assert.equal(leadership(p).level,1,'Default rank for old saves and new matches')
assert.equal(leadership(p).rate,.5)
assert.equal(leadership(p).stewardship,0)

// Put the hero beside a real worker returning cargo to HQ. The actual
// work/delivery branch must increment XP once, not merely estimate labor.
const worker=w.owned.find(u=>u.i===0&&u.k==='worker')
worker.x=p.hq.x+3.5;worker.y=p.hq.y+.5
hero.x=p.hq.x+4.5;hero.y=p.hq.y-1.5
hero.job='idle';worker.job='return';worker.target=p.hq.id;worker.cargo=17.5;worker.carry=0
w.recount()
for(let i=0;i<80&&worker.cargo>0;i++)w.step()
assert.equal(worker.cargo,0,'Fixture worker did not deliver cargo')
assert.equal(p.heroXp,17.5,'Actual delivery awards the delivered resource amount')
for(let i=0;i<2;i++)w.step()
assert.equal(p.heroXp,17.5,'Empty cargo should not award more XP')

// Qualification, boundary, and rank math without having to wait for another
// harvest cycle in every branch. Only real cargo is accepted by the helper.
worker.job='return';worker.cargo=22.5;worker.x=hero.x;worker.y=hero.y
mentorDelivery(w,worker)
assert.equal(p.heroXp,40)
worker.x+=7.01;mentorDelivery(w,worker);assert.equal(p.heroXp,40)
worker.x-=7.01;hero.job='move';mentorDelivery(w,worker);assert.equal(p.heroXp,40)
hero.job='idle';hero.inside=p.hq.id;mentorDelivery(w,worker);assert.equal(p.heroXp,40)
hero.inside=0;hero.hit=w.tick;mentorDelivery(w,worker);assert.equal(p.heroXp,40)
hero.hit=w.tick-50;worker.cargo=35;mentorDelivery(w,worker);assert.equal(p.heroXp,75);assert.equal(leadership(p).level,2);assert.equal(leadership(p).stewardship,5)
worker.cargo=150;mentorDelivery(w,worker);assert.equal(leadership(p).level,3);assert.equal(leadership(p).stewardship,10)
worker.cargo=1000;mentorDelivery(w,worker);assert.equal(p.heroXp,450);assert.equal(leadership(p).level,4);assert.equal(leadership(p).stewardship,15);assert.equal(leadership(p).next,0)
assert.equal(leadership(q).level,1)
assert(types.president.melee&&types.president.damage>0)

// At rank four a pulse recovers at most six own workers of lowest health.
// Allies, soldiers, healthy, distant, aboard, defending, freshly treated,
// recently damaged and dead workers all remain unchanged.
const mk=(seat,k,x,y,hp)=>{const u=w.add(seat,k,x,y);u.hp=hp;return u}
hero.x=80;hero.y=80;other.x=125;other.y=125
hero.job='idle';w.tick=100
hero.hit=0
const patients=Array.from({length:8},(_,i)=>mk(0,'worker',78+i%4,77+Math.floor(i/4),10+i))
const foreign=mk(1,'worker',80,80,10),soldier=mk(0,'rifle',81,81,10),far=mk(0,'worker',88,80,10)
const aboard=mk(0,'worker',80,82,10);aboard.inside=p.hq.id
const defending=mk(0,'worker',79,81,10);defending.defending=1
const treated=mk(0,'worker',82,81,10);treated.treated=w.tick
const hurt=mk(0,'worker',80,79,10);hurt.hit=w.tick-49
const dead=mk(0,'worker',81,80,0)
// Keep starting workers full so the test examines only the explicit cohort.
for(const u of w.owned)if(u.k==='worker'&&u.id<patients[0].id)u.hp=u.max
w.recount()
mentorPulse(w)
assert.deepEqual(patients.map(u=>u.hp),[12,13,14,15,16,17,16,17])
assert.deepEqual([foreign,soldier,far,aboard,defending,treated,hurt,dead].map(u=>u.hp),[10,10,10,10,10,10,10,0])
// A normal World can only run one pulse per tick. Stop, move, cooldown and
// boarding all use the same predicate as the HUD status.
w.tick++
mentorPulse(w)
assert.equal(patients[0].hp,12)
hero.job='move';w.tick=110;assert(!mentoring(w,hero));mentorPulse(w);assert.equal(patients[0].hp,12)
hero.job='idle';hero.hit=109;assert(!mentoring(w,hero));mentorPulse(w);assert.equal(patients[0].hp,12)
hero.hit=20;hero.inside=p.hq.id;assert(!brief(w,0).hero.leadership.active)
hero.inside=0;assert(brief(w,0).hero.leadership.active)
assert.equal(brief(w,0).hero.leadership.level,4)
assert.equal(brief(w,1).hero.leadership.level,1)

// Progress is per identity rather than one disposable unit. Saved and
// replay-cloned worlds preserve rank and readiness, including retraining.
for(const saved of [decode(encode(w)),clone(w)]){
 assert.deepEqual(brief(saved,0).hero,brief(w,0).hero)
 assert.equal(saved.players[0].heroXp,450)
 const leader=saved.owned.find(u=>u.i===0&&u.k==='president')
 leader.hp=0
 const replacement=saved.spawn(saved.players[0].hq,'president')
 assert(replacement)
 saved.recount()
 assert.equal(brief(saved,0).hero.focus,replacement.id)
 assert.equal(brief(saved,0).hero.leadership.level,4)
}
// Exercise the normal game-step hook and continuation from an actual
// checkpoint, not just the helper. Replacement is trained at the real HQ.
const live=new World(setup,true),liveP=live.players[0]
const liveHero=live.owned.find(u=>u.i===0&&u.k==='president')
const patient=live.owned.find(u=>u.i===0&&u.k==='worker')
liveHero.x=liveP.hq.x+4.5;liveHero.y=liveP.hq.y-1.5
patient.x=liveP.hq.x+4.5;patient.y=liveP.hq.y+1.5
patient.job='idle';patient.hp=10
liveP.heroXp=75
live.recount()
const replay=clone(live),resumed=decode(encode(live))
for(const game of [live,replay,resumed]){
 for(let t=0;t<10;t++)game.step()
 assert.equal(game.ids[patient.id].hp,11,'Game step should apply one rank-two pulse')
 assert.equal(game.players[0].heroXp,75)
}
assert.deepEqual(brief(live,0).hero,brief(replay,0).hero)
assert.deepEqual(brief(live,0).hero,brief(resumed,0).hero)
liveHero.hp=0
live.step()
live.godMode(liveP,true)
live.command(0,{kind:'train',ids:[liveP.hq.id],what:'president'})
for(let t=0;t<10;t++)live.step()
const trained=live.owned.find(u=>u.i===0&&u.k==='president')
assert(trained&&trained.id!==liveHero.id)
assert.equal(brief(live,0).hero.leadership.level,2)
assert.equal(liveP.heroXp,75)
// Delivery lookup uses the active membership snapshot only. The cache
// must retain live references rather than remember a prior eligibility
// result. Exercise both multiple same-owner candidates and a nearby
// allied hero, moving and boarding within the *same* active snapshot.
{
 const game=new World(setup,true),p=game.players[0]
 const worker=game.owned.find(u=>u.i===0&&u.k==='worker')
 const first=game.owned.find(u=>u.i===0&&u.k==='president')
 const ally=game.owned.find(u=>u.i===1&&u.k==='president')
 const second=game.add(0,'president',100,100)
 worker.x=100;worker.y=100;worker.task=null;worker.job='return';worker.carry=0;worker.cargo=20
 first.x=110;first.y=100;first.job='idle'
 ally.x=100;ally.y=100;ally.job='idle'
 second.job='idle'
 p.heroXp=225
 game.recount()
 const snapshot=game.active
 const bonus=()=>mentorDelivery(game,worker)
 assert.equal(bonus(),2);assert.equal(p.heroXp,245)
 second.inside=p.hq.id;assert.equal(bonus(),0)
 second.inside=0;second.hit=game.tick;assert.equal(bonus(),0)
 first.x=100;first.job='move';assert.equal(bonus(),0)
 first.job='idle';assert.equal(bonus(),2)
 first.hp=0;assert.equal(bonus(),0)
 assert.equal(game.active,snapshot)
 // A recruit created after the current snapshot is not visible to the
 // original lookup either. Recount includes it and starts a fresh index.
 const recruit=game.add(0,'president',100,100);recruit.job='idle'
 assert.equal(bonus(),0)
 game.recount();assert.notEqual(game.active,snapshot)
 assert.equal(bonus(),2);assert.equal(p.heroXp,285)
 // Clone and save restoration create a new snapshot array and must
 // reconstruct the derived index. Restore before a new recount and
 // compare actual returned bonuses and exact XP.
 for(const copy of [clone(game),decode(encode(game))]){
  assert.equal(mentorDelivery(copy,copy.ids[worker.id]),2)
  assert.equal(copy.players[0].heroXp,305)
  copy.ids[recruit.id].inside=p.hq.id
  assert.equal(mentorDelivery(copy,copy.ids[worker.id]),0)
  assert.equal(copy.players[0].heroXp,305)
 }
 assert.equal(p.heroXp,285)
}
console.log('Pass: actual delivery XP, rank thresholds, active mentor bounds, civilian-only recovery, ownership, save/clone and replacements')
