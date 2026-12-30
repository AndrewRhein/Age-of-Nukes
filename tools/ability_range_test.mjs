// Actual World.step targeted fantasy/hero approach, queue and replay.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {sight} from '../engine/roster.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {STRIKE_COOLDOWN} from '../engine/hero_power_status.mjs'
import {COOLDOWN} from '../engine/prophet_spells.mjs'
import {SPELLS,CHANNEL,FAITH_CAP} from '../engine/invocation.mjs'
const room={mode:0,players:[{civ:0,bot:false},{civ:1,bot:false}],seed:198,map:0,size:0,peace:true,reveal:2,resources:2,era:1}
function arena(extra={}){
 const w=new World({...room,...extra},true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const add=(i,k,x,y)=>{const u=w.add(i,k,x,y);u.stance='passive';w.recount();return u}
 return {w,p,add}
}
const cmd=(kind,what,u,x=100,y=100,extra={})=>({kind,what,ids:[u.id],x:Math.round(x*100),y:Math.round(y*100),target:0,queue:false,attack:false,...extra})
const order=(w,u,k,x,y,extra={})=>w.command(u.i,cmd('up',k,u,x,y,extra))
const step=(w,n=1)=>{for(let j=0;j<n;j++)w.step()}
const until=(w,check,n=400)=>{for(let j=0;j<n&&!check();j++)w.step();assert(check(),`Condition never reached at tick ${w.tick}: ${JSON.stringify(w.notes.at(-1))}`)}
const support=w=>w.owned.filter(u=>u.support&&u.i===0)
{
 const {w,p,add}=arena(),hero=add(0,'president',100,100)
 assert(order(w,hero,'airstrike',133,100));assert(hero.abilityOrder&&hero.job==='move'&&!hero.cd&&!support(w).length)
 step(w,20);assert(hero.x>100&&hero.abilityOrder&&!hero.cd&&!support(w).length)
 const saved=decode(encode(w)),copied=clone(w)
 for(const a of [w,saved,copied]){const h=a.ids[hero.id];until(a,()=>!h.abilityOrder);assert.equal(h.cd,STRIKE_COOLDOWN);assert.equal(support(a).length,2);assert(Math.hypot(h.x-133,h.y-100)<=sight(h,a.players[0]));assert(h.x>100&&h.x<133&&h.job==='idle')}
 assert.deepEqual([saved.tick,saved.ids[hero.id].x,saved.ids[hero.id].y],[w.tick,hero.x,hero.y]);assert.deepEqual([copied.tick,copied.ids[hero.id].x,copied.ids[hero.id].y],[w.tick,hero.x,hero.y]);const cast=w.tick;step(w,10);assert.equal(p.strikeReady,cast+STRIKE_COOLDOWN);assert(!order(w,hero,'airstrike',145,100))
}
{
 const {w,add}=arena(),u=add(0,'prophet',100,100),foe=add(1,'rifle',129,100),hp=foe.hp
 assert(order(w,u,'testVfx_fireball',129,100));assert(!u.surgeReady&&!w.prophetEvents);until(w,()=>!!w.prophetEvents?.length);assert(!u.abilityOrder&&u.surgeReady===w.tick+COOLDOWN);assert(Math.hypot(u.x-129,u.y-100)<=12);assert.equal(w.prophetEvents[0].x,129);assert.equal(foe.hp,hp);step(w,13);assert(foe.hp<hp)
}
{
 const {w,add}=arena(),u=add(0,'invoker',100,100),friend=add(0,'worker',129,100),foe=add(1,'worker',129,102);u.invocation.faith=FAITH_CAP
 assert(order(w,u,'invokerHush',129,100));assert(u.abilityOrder&&!u.invocation.cast&&u.invocation.faith===FAITH_CAP);w.command(0,cmd('go','line',u,109,110,{queue:true}));assert.equal(u.route.length,1);until(w,()=>!!u.invocation.cast);assert(Math.hypot(u.x-129,u.y-100)<=8&&u.route.length===1);const cast=w.tick;step(w,CHANNEL-1);assert(!friend.invocationHushUntil);step(w);assert.equal(u.invocation.faith,FAITH_CAP-SPELLS.invokerHush.cost);assert.equal(friend.invocationHushUntil,cast+CHANNEL+SPELLS.invokerHush.duration);assert.equal(foe.invocationHushUntil,friend.invocationHushUntil);until(w,()=>u.job==='idle'&&!u.route.length);assert(Math.hypot(u.x-109,u.y-110)<1)
}
{
 const {w,add}=arena(),u=add(0,'invoker',98,100),ship=add(1,'fishing',130,100);for(let x=125;x<140;x++)for(let y=90;y<111;y++)w.land[x+y*w.n]=0;w.layoutChanged();u.invocation.faith=FAITH_CAP;assert(!order(w,u,'invokerTide',120,100));assert(order(w,u,'invokerTide',130,100));until(w,()=>!!u.invocation.cast);assert(w.land[Math.floor(u.x)+w.n*Math.floor(u.y)]&&Math.hypot(u.x-130,u.y-100)<=8);step(w,CHANNEL);assert(ship.invocationTideUntil>w.tick)
}
{
 const {w,add}=arena(),hero=add(0,'president',100,100),t=add(1,'rifle',126,100);assert(order(w,hero,'airstrike',t.x,t.y,{target:t.id}));w.command(1,cmd('go','line',t,138,100));until(w,()=>!!support(w).length,500);assert(!hero.abilityOrder&&Math.abs(support(w)[0].support.x-t.x)<.6)
}
{
 // A moving actor's precise location may be between centitiles; compare the
 // same snapped point that the underlying game cast will receive.
 const {w,add}=arena(),u=add(0,'prophet',100.006,100),t=add(1,'rifle',112.005,100)
 assert(order(w,u,'testVfx_fireball',112.01,100,{target:t.id}));until(w,()=>!!w.prophetEvents?.length)
 assert(Math.hypot(u.x-w.prophetEvents[0].x,u.y-w.prophetEvents[0].y)<=12)
}
{
 const {w,add}=arena({reveal:0}),hero=add(0,'president',80,80),enemy=add(1,'rifle',125,80);assert(!order(w,hero,'airstrike',enemy.x,enemy.y,{target:enemy.id}));const scout=add(0,'worker',124,80);assert(order(w,hero,'airstrike',enemy.x,enemy.y,{target:enemy.id}));step(w,4);assert.equal(hero.abilityOrder.x,125);scout.hp=0;w.recount();enemy.x=140;step(w,8);assert(!hero.abilityOrder&&!support(w).length&&!hero.cd);assert(order(w,hero,'airstrike',125,80));assert(!hero.abilityOrder.target);until(w,()=>!!support(w).length,500);assert.equal(support(w)[0].support.x,125)
}
{
 const {w,add}=arena(),hero=add(0,'president',100,100);for(let x=111;x<w.n;x++)for(let y=0;y<w.n;y++)w.land[x+y*w.n]=0;w.layoutChanged();assert(order(w,hero,'airstrike',142,100));until(w,()=>!hero.abilityOrder,600);assert(!hero.cd&&!support(w).length&&hero.x<111);assert(w.notes.some(n=>n.text.includes('reachable position')))
}
{
 const {w,p,add}=arena(),hero=add(0,'president',100,100),u=add(0,'prophet',100,104),inv=add(0,'invoker',100,108);inv.invocation.faith=FAITH_CAP
 assert(order(w,hero,'airstrike',133,100));step(w,5);w.command(0,cmd('stop','',hero));assert(!hero.abilityOrder);assert(order(w,u,'testVfx_fireball',133,104));w.command(0,cmd('go','line',u,105,115));assert(!u.abilityOrder);assert(order(w,inv,'invokerHush',133,108));w.command(0,cmd('up','invokerCancel',inv));assert(!inv.abilityOrder&&inv.invocation.faith===FAITH_CAP);assert(order(w,hero,'airstrike',133,100));hero.inside=p.hq.id;w.recount();assert(!hero.abilityOrder);assert(order(w,u,'testVfx_fireball',133,104));u.hp=0;step(w,160);assert(!w.prophetEvents&&!support(w).length)
}
{
 const {w,add}=arena(),hero=add(0,'president',100,100);w.command(0,cmd('go','line',hero,108,103));assert(order(w,hero,'airstrike',138,103,{queue:true}));w.command(0,cmd('go','line',hero,109,125,{queue:true}));assert(hero.route.length===2&&hero.route[0].ability&&!hero.abilityOrder);const copies=[w,decode(encode(w)),clone(w)];for(const a of copies){const h=a.ids[hero.id];until(a,()=>h.abilityOrder);assert(Math.hypot(h.x-108,h.y-103)<1);until(a,()=>!!support(a).length);assert.equal(h.route.length,1);until(a,()=>h.job==='idle'&&!h.route.length);assert(Math.hypot(h.x-109,h.y-125)<1)}assert.deepEqual(copies.map(a=>[a.tick,a.ids[hero.id].x,a.ids[hero.id].y]),Array(3).fill([w.tick,hero.x,hero.y]))
}
{
 const {w,p,add}=arena(),u=add(0,'prophet',100,100);u.surgeReady=w.tick+1000;w.godMode(p,true);assert(order(w,u,'testVfx_fireball',135,100));step(w,5);w.godMode(p,false);step(w);assert(!u.abilityOrder&&!w.prophetEvents);assert(!order(w,u,'testVfx_fireball',135,100));w.godMode(p,true);assert(order(w,u,'testVfx_fireball',135,100));until(w,()=>!!w.prophetEvents?.length);assert(w.prophetEvents[0].god)
}
{
 const {w,add}=arena({code:'PLAY',cheats:false}),hero=add(0,'president',100,100),start=clone(w),timeline=new Timeline(0,100),move=cmd('go','line',hero,103,106),cast=cmd('up','airstrike',hero,135,106,{queue:true});const item=(seq,stamp)=>({seat:0,seq,nonce:`ability-${seq}`,stamp});const advance=(a,n)=>{while(a.tick<n){for(const t of timeline.due(a.tick))a.command(t.seat,t.c);a.step()}return a};timeline.add(item(1,100),move);const predicted=advance(clone(start),3),checkpoint=clone(predicted);advance(predicted,100);assert(!predicted.ids[hero.id].abilityOrder&&!support(predicted).length);assert.equal(timeline.add(item(2,200),cast),5);timeline.rewind(3);const corrected=advance(checkpoint,260);timeline.rewind();const replay=advance(clone(start),260);const state=a=>{const h=a.ids[hero.id];return [h.x,h.y,h.cd,h.abilityOrder,h.route,a.players[0].strikeReady,support(a).map(u=>[u.x,u.y,u.support])]};assert.deepEqual(state(corrected),state(replay));assert(corrected.players[0].strikeReady>0)
}
console.log('Pass: actual hero, Prophet and Invoker ability approach/release, shore and unreachable routes, moving visible target and fog loss, cancellation/transport/death, queue, God, save and deterministic late-order replay')
