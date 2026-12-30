import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
import {feedbackRows,FURY,LABOR,SHIELD,HUSH,TIDE,HEAL_FLASH_TICKS} from '../engine/unit_effect_feedback.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {SPELLS} from '../engine/prophet_spells.mjs'
import {protectedAt} from '../engine/invocation.mjs'
const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],seed:198,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:1},true)
const [p,q]=w.players
w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
const add=(i,k,x,y)=>{const u=w.add(i,k,x,y);u.stance='passive';return u}
const caster=add(0,'prophet',98,100)
const injured=Array.from({length:15},(_,j)=>add(0,'rifle',100+(j%5)*.85,100+Math.floor(j/5)*.85))
const healthy=add(0,'rifle',104,101),far=add(0,'rifle',126,126),foe=add(1,'rifle',100,105),worker=add(0,'worker',104,103)
injured.forEach(u=>u.hp=10)
far.hp=foe.hp=10
w.recount()
function pp(k){return w.command(0,{kind:'up',what:'pp'+k,x:10100,y:10100,ids:[]})}
const snapshot=(world=w,rows=world.active.map(u=>[u.id]),seat=0,watch=false,inv=true)=>feedbackRows(world,rows,seat,watch,inv,protectedAt)
w.tick=20
p.record.damage=10000000
for(const k of ['heal','fury','labor','shield','renew'])assert(pp('+'+k),k)
assert(pp('!heal'))
assert.equal(snapshot().length,15)
assert.deepEqual(snapshot().map(r=>r[0]),injured.map(u=>u.id))
assert(injured.every(u=>u.hp===10+u.max*.4))
assert.equal(healthy.effectHealAt,undefined)
assert.equal(far.effectHealAt,undefined)
assert.equal(foe.effectHealAt,undefined)
assert(pp('!fury'))
assert(pp('!labor'))
assert(pp('!shield'))
const all=new Map(snapshot().map(r=>[r[0],r.slice(1)]))
for(const u of injured)assert.deepEqual(all.get(u.id),[FURY|SHIELD,20])
assert.deepEqual(all.get(healthy.id),[FURY|SHIELD])
assert.deepEqual(all.get(worker.id),[FURY|LABOR|SHIELD])
assert(!all.has(far.id)&&!all.has(foe.id))
// Optional native graphical audit uses these actual confirmed World recipients,
// not a hand-assigned circle/power simulation. The committed tests need no display.
if(process.env.AON_UNIT_EFFECT_FIXTURE)writeFileSync(process.env.AON_UNIT_EFFECT_FIXTURE,JSON.stringify({tick:w.tick,units:[caster,...injured,healthy,foe,worker].map(u=>({id:u.id,k:u.k,i:u.i,x:u.x,y:u.y,hp:u.hp,max:u.max,effect:all.get(u.id)??[]}))}))
assert.deepEqual(snapshot(w,[[healthy.id]],1),[[healthy.id,FURY|SHIELD]],'only the supplied visible ID can be reported')
assert.deepEqual(snapshot(w,[],1),[],'no hidden IDs')
assert.deepEqual(snapshot(clone(w)),snapshot())
assert.deepEqual(snapshot(decode(encode(w))),snapshot())
w.tick+=HEAL_FLASH_TICKS
assert.equal(snapshot().find(r=>r[0]===injured[0].id).length,2)
assert(pp('!renew'))
assert(injured.every(u=>u.hp===u.max&&u.effectHealAt===w.tick))
assert.equal(healthy.effectHealAt,undefined,'full-health target never falsely flashes')
assert.equal(healthy.battleShield,220,'shorter overlapping shield does not erase original duration')
w.tick=219
assert.equal(snapshot().find(r=>r[0]===injured[0].id)[1],FURY|SHIELD)
w.tick=220
assert(!snapshot().some(r=>r[0]===injured[0].id),'exact Battle Cry and Shield expiry')
assert.equal(snapshot().find(r=>r[0]===worker.id)[1],LABOR)
w.tick=370
assert(!snapshot().length,'all expired markers disappear')
worker.invocationHushUntil=w.tick+10
assert.deepEqual(snapshot(w,[[worker.id]],0,false,true),[[worker.id,HUSH]])
assert.deepEqual(snapshot(w,[[worker.id]],1,false,true),[],'private invocation report remains private')
assert.deepEqual(snapshot(w,[[worker.id]],0,true,true),[])
const boat=add(0,'fishing',101,101);boat.invocationTideUntil=w.tick+50
assert.deepEqual(snapshot(w,[[boat.id]],0,false,true),[[boat.id,TIDE]])
worker.hp=0
assert.deepEqual(snapshot(w,[[worker.id]],0,false,true),[],'dead row cannot leak marker')
w.recount()
const patient=injured[0];patient.hp=10
assert(w.command(0,{kind:'up',what:'testVfx_verdantMend',ids:[caster.id],x:10100,y:10100,target:0,queue:false,attack:false}))
assert(!snapshot().some(r=>r[0]===patient.id),'not before pulse')
for(let i=0;i<SPELLS.verdantMend.pulses[0];i++)w.step()
assert(patient.hp>10)
assert(snapshot().some(r=>r[0]===patient.id&&r[2]===w.tick),'Prophet pulse records actual per-target heal tick')
console.log('Pass: actual squad healing targets, full-health and fog guards, exact overlapping status duration, save/clone, private invocation, delayed Prophet pulse and expiry')
