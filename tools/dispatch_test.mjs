import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {encode,decode} from '../engine/save.mjs'
import {recall} from '../engine/airfields.mjs'
import {brief,damage,regicideReport} from '../engine/dispatch.mjs'
const setup={seed:612,map:0,code:'FIELD',players:[1,1,2].map((team,civ)=>({name:'P'+civ,team,civ}))}
const w=new World(setup),[p,q,r]=w.players
const say=(what,seat=0)=>w.command(seat,{kind:'chat',what,x:0,y:0,target:0,ids:[]})
say('/team Push north')
say('Good luck')
assert.deepEqual(brief(w,1).chat,[[0,'Push north',0,true],[0,'Good luck',0]])
assert.deepEqual(brief(w,2).chat,[[0,'Good luck',0]])
assert.deepEqual(brief(w,2).statusRows[0],[false])
say('/ping defend 18 21')
say('/ping help 7 8')
assert.equal(brief(w,2).dispatch.length,0)
assert.equal(brief(w,1).dispatch.length,1)
assert.equal(brief(w,1).dispatch[0].x,18.5)
const a=p.stock.slice(),b=q.stock.slice()
for(const text of ['/give 2 0 100','/give 0 0 100','/give 1 3 500','/give 1 0 -100','/give 1 9 100','/give 1 2 0'])say(text)
assert.deepEqual(p.stock,a)
assert.deepEqual(q.stock,b)
say('/give 1 1 100')
assert.equal(p.stock[1],a[1]-100)
assert.equal(q.stock[1],b[1]+100)
assert.equal(brief(w,2).chat.length,1)
const worker=w.army.find(u=>u.i===1&&u.k==='worker')
const hp=worker.hp
for(const n of [1,1,9999])damage(w,worker,n,2,r.hq.id)
assert.equal(r.record.kills,1)
assert.equal(q.record.lost,1)
assert.equal(r.record.damage,hp)
assert.equal(brief(w,1).dispatch.filter(e=>e.kind==='worker').length,1)
assert.equal(brief(w,0).lastAttack,undefined)
damage(w,q.hq,99999,2,r.hq.id)
assert.equal(r.record.buildings,1)
assert.equal(brief(w,1).lastAttack.kind,'lost')
for(let i=0;i<301;i++)w.step()
assert.equal(brief(w,1).dispatch.length,0)
assert.equal(brief(w,1).lastAttack.kind,'lost')
assert.equal(brief(w,0).report,undefined)
say('ignored',2)
w.command(2,{kind:'giveup',ids:[],x:0,y:0})
w.step()
const result=brief(w,0)
assert.equal(result.report[2].reason,'resigned')
assert.equal(result.report[2].kills,1)
assert.equal(result.report[2].lost,0)
assert.deepEqual(result.timeline.map(a=>a[0]),[0,300,302])
assert.equal(result.timeline.at(-1)[3][0],0)
assert(result.report[0].peak>0)
console.log('Pass: team dispatch, gifts, fog filtering, report cooldowns, overkill, elimination, final history')

// A delayed gift changes buying power, so verify both a rewind to the
// preceding checkpoint and a reconnect from tick zero, including receipts.
const {clone}=await import('../engine/clone.mjs')
const {Timeline}=await import('../engine/timeline.mjs')
const timeline=new Timeline(0,100)
const run=(world,until)=>{
 while(world.tick<until){
  for(const o of timeline.due(world.tick))world.command(o.seat,o.c)
  world.step()
 }
 return world
}
const state=run(new World(setup),100)
const before=clone(state)
run(state,201)
const item={seq:1,seat:0,nonce:'gift',stamp:10500}
const cmd={kind:'chat',what:'/give 1 1 100',x:0,y:0,ids:[]}
assert.equal(timeline.add(item,cmd),108)
assert.equal(timeline.add(item,cmd),-1)
timeline.add({...item,seq:2,nonce:'note',stamp:11000},{...cmd,what:'/team Delivered'})
timeline.add({...item,seq:3,nonce:'quit',seat:2,stamp:30300},{...cmd,kind:'giveup'})
timeline.rewind(100)
const corrected=run(clone(before),307)
timeline.rewind()
const rejoined=run(new World(setup),307)
assert.equal(corrected.players[0].stock[1],before.players[0].stock[1]-100)
assert.equal(corrected.players[1].stock[1],before.players[1].stock[1]+100)
assert.deepEqual(corrected.players.map(p=>p.stock),rejoined.players.map(p=>p.stock))
assert.deepEqual(brief(corrected,1),brief(rejoined,1))
assert(brief(rejoined,1).report)
assert.deepEqual(brief(rejoined,1).chat,[[0,'Delivered',113,true]])
assert.deepEqual(brief(rejoined,2).chat,[])
console.log('Pass: duplicate and late gift applied once, checkpoint and rejoin reports agree')

// A Regicide tank boards an airlift, returns for service and disembarks.
// Give both seats the same visible rows. Only the owner can identify the cargo.
{
 const players=[0,1].map(civ=>({name:'Player '+civ,civ}))
 const game=new World({players,map:0,seed:301,regicide:true,victory:'regicide'})
 const tank=game.ids[game.players[0].commandTank],rival=game.players[1].commandTank
 const base=game.add(0,'airport',81.5,88.5)
 const plane=game.spawn(base,'airlift')
 game.recount()
 function until(done){
  for(let i=0;i<1400&&!done()&&game.win===-1;i++){
   game.step()
   const visible=game.active.map(u=>[u.id,u.k,u.i])
   const owner=regicideReport(game,0,visible)
   const id=tank.inside?(plane.inside||plane.id):tank.id
   assert.equal(owner.commandFocus,id)
   assert.deepEqual(owner.commandTanks.slice().sort(),[id,rival].sort())
   const enemy=regicideReport(game,1,visible)
   assert.equal(enemy.commandFocus,rival)
   assert.deepEqual(enemy.commandTanks.slice().sort(),tank.inside?[rival]:[tank.id,rival].sort())
  }
  assert(done(),'Expected transport phase at tick '+game.tick)
 }
 game.command(0,{kind:'up',ids:[base.id],what:'dispatch',target:plane.id})
 until(()=>!plane.inside&&!plane.landed)
 game.command(0,{kind:'go',ids:[tank.id],what:'line',target:plane.id,x:plane.x*100,y:plane.y*100})
 until(()=>tank.inside===plane.id&&!plane.landed&&!plane.field)
 // A queued Delete can arrive after boarding. Check it on the simulation
 // side even if the UI has not received the new crown yet.
 const scrap=(w,id)=>w.command(0,{kind:'delete',ids:[id]})
 const flying=clone(game)
 scrap(flying,plane.id)
 assert.equal(flying.ids[plane.id].hp,plane.hp)
 assert.equal(flying.ids[tank.id].inside,plane.id)
 recall(game,plane)
 until(()=>plane.inside===base.id)
 assert.equal(tank.inside,plane.id)
 assert.deepEqual(regicideReport(game,0,[]),{commandTanks:[]})
 const parked=clone(game)
 scrap(parked,base.id)
 assert.equal(parked.ids[base.id].hp,base.hp)
 // Combat still destroys the hangar, plane and tank on the same tick.
 // A simultaneous opposing command loss must draw, even after a rewind.
 game.results=new Results(game)
 const saved=encode(clone(game))
 for(const mutual of [false,true]){
  const hit=clone(game),rejoined=decode(saved)
  for(const match of [hit,rejoined]){
   match.ids[base.id].hp=0
   if(mutual)match.ids[rival].hp=0
   match.step()
   match.results.record(match)
   assert.equal(match.win,mutual?-2:1)
   assert.equal(match.results.rows[0].reason,'lost the command tank')
   assert.equal(match.results.rows[0].lost,2)
   assert.equal(match.ids[tank.id],undefined)
   assert.equal(match.ids[plane.id],undefined)
  }
  assert.deepEqual(rejoined.results.rows,hit.results.rows)
 }
 const lost=clone(game)
 lost.ids[plane.id].hp=0
 assert.deepEqual(regicideReport(lost,0,[[base.id,base.k,0]]),{commandTanks:[]})
 until(()=>!plane.inside&&!plane.landed)
 game.command(0,{kind:'up',ids:[plane.id],what:'unload'})
 until(()=>!tank.inside)
 scrap(game,base.id)
 assert.equal(base.hp,0,'an empty airfield can be demolished')
 game.step()
 assert.equal(game.win,-1)
}
console.log('Pass: Regicide crown privacy, protected transports, simultaneous hangar losses and rejoin')
