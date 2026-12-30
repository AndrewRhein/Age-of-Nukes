import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {damage} from '../engine/dispatch.mjs'
import {COOLDOWN,MAX_CASTS,SPELLS,publicEvents} from '../engine/prophet_spells.mjs'
import {report,KEY,WARMUP} from '../engine/dome_surge.mjs'

const config={players:[{civ:0,bot:false},{civ:1,bot:false}],seed:198,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:1}
const arena=(extra={})=>{
 const w=new World({...config,...extra},true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const add=(i,k,x,y)=>{const u=w.add(i,k,x,y);u.stance='passive';return u}
 const caster=add(0,'prophet',100,100),second=add(0,'prophet',98,103)
 const foe=add(1,'rifle',104.5,100),far=add(1,'rifle',120,100),friend=add(0,'rifle',105,101.5)
 friend.hp=20
 w.recount()
 return {w,p,caster,second,foe,far,friend}
}
const cast=(w,u,key,x=105,y=100,ids=[u.id],i=u.i)=>w.command(i,{kind:'up',what:key,ids,x:x*100,y:y*100,target:0,queue:false,attack:false})
const step=(w,n)=>{for(let i=0;i<n;i++)w.step()}
const order=k=>'testVfx_'+k
assert.equal(Object.keys(SPELLS).length,16)
for(const [k,d] of Object.entries(SPELLS)){
 const {w,p,caster,foe,far,friend}=arena()
 const hp=foe.hp,farHp=far.hp,friendHp=friend.hp
 assert(report(w,p,caster).ready)
 assert(cast(w,caster,order(k)),k)
 assert.equal(publicEvents(w,p)[0].kind,k)
 assert.equal(report(w,p,caster).cooldown,COOLDOWN)
 assert(!cast(w,caster,KEY)&&!cast(w,caster,order('fireball')),'Shared cooldown: '+k)
 assert.equal(foe.hp,hp,"No premature damage: "+k)
 const restored=decode(encode(w))
 step(w,d.duration+2);step(restored,d.duration+2)
 assert.deepEqual(publicEvents(restored,restored.players[0]),[])
 assert.equal(restored.ids[foe.id]?.hp,w.ids[foe.id]?.hp)
 assert.equal(restored.ids[friend.id].hp,friend.hp)
 assert.equal(restored.ids[caster.id].surgeReady,caster.surgeReady)
 assert.equal(far.hp,farHp,k+' distant guard')
 if(d.heal){assert.equal(friend.hp,friendHp+friend.max*d.heal);assert.equal(foe.hp,hp)}
 else if(d.shield){assert.equal(friend.hp,friendHp);assert.equal(foe.hp,hp)}
 else{assert.equal(foe.hp,hp-d.amount*d.pulses.length,k+' exact hits');assert.equal(friend.hp,friendHp,k+' no allied damage')}
 assert.equal(report(w,p,caster).cooldown,COOLDOWN-d.duration-2)
}
{
 const {w,p,caster,second,friend}=arena()
 assert(cast(w,caster,order('sanctuaryVeil')))
 step(w,SPELLS.sanctuaryVeil.pulses[0])
 assert(friend.battleShield>w.tick)
 damage(w,friend,10,1,0);assert.equal(friend.hp,14,"Actual shield reduces damage by 40%")
 assert(cast(w,second,KEY));assert(!cast(w,second,order('fireball')))
 step(w,WARMUP)
 assert.equal(report(w,p,second).cooldown,COOLDOWN)
 assert(!cast(w,second,order('verdantMend')))
 step(w,COOLDOWN)
 assert(report(w,p,second).ready)
 assert(cast(w,second,order('fireball')))
 w.godMode(p,true)
 assert(report(w,p,second).ready&&report(w,p,second).cooldown===0)
 assert(cast(w,second,order('dawnWave')))
 assert(cast(w,second,KEY))
 assert(!cast(w,second,order('fireball')),'God mode bypasses recharge, not in-progress charge')
 step(w,WARMUP);assert(report(w,p,second).ready)
 w.godMode(p,false);assert(!report(w,p,second).ready)
}
{
 const {w,p,caster,second}=arena()
 assert(cast(w,caster,order('fireball'),150,150));assert(caster.abilityOrder&&!publicEvents(w,p).length);w.command(0,{kind:'stop',ids:[caster.id]});assert(!caster.abilityOrder)
 w.room.scenario={name:'scenario'};assert(!cast(w,caster,order('fireball')));delete w.room.scenario
 assert(!cast(w,caster,order('fireball'),NaN,100))
 assert(!cast(w,caster,order('fireball'),105,100,[caster.id,second.id]))
 assert(!cast(w,caster,order('fireball'),105,100,[caster.id],1))
 assert(report(w,p,caster).ready)
 w.godMode(p,true)
 for(let n=0;n<MAX_CASTS;n++)assert(cast(w,caster,order('fireball')))
 assert.equal(new Set(publicEvents(w,p).map(e=>e.id)).size,MAX_CASTS)
 assert(!cast(w,caster,order('fireball'))&&!cast(w,second,KEY))
 step(w,SPELLS.fireball.duration+2)
 assert(report(w,p,caster).ready)
}
for(const extra of [{watch:true},{code:'TEST'},{mode:1},{city:true},{stress:true},{players:[{civ:0,bot:true},{civ:1,bot:false}]}]){
 const {w,p,caster}=arena(extra)
 assert(!cast(w,caster,order('fireball'))&&!cast(w,caster,KEY))
 assert(!publicEvents(w,p).length)
}
console.log('Pass: all 16 existing test VFX have real game effects, exact timing/HP, own/allied eligibility, shared per-caster recharge, independent Prophets, Dome charge, God bypass, caps and save determinism')
