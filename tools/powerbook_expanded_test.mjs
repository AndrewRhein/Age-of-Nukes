import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {report,EXPANDED,EXTENDED_MILESTONES,expandedRoom,workerTraining,aidComputer} from '../engine/powerbook.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const room={map:0,size:0,seed:41,peace:true,mode:0,expandedPowerbook:true,players:[{name:'A',civ:0},{name:'B',civ:2}],victory:'conquest'}
const order=what=>({kind:'powerbook',what,ids:[],x:0,y:0,target:0})
const act=(w,what,i=0)=>w.command(i,order(what))
const view=(w,i=0)=>report(w,w.players[i])
const buildWorld=(flags={})=>new World({...room,...flags},true)
const count=(w,i)=>w.owned.filter(u=>u.i===i&&u.k==='worker'&&u.hp>0).length
const step=(w,t)=>{for(let i=0;i<t;i++)w.step()}
assert.equal(EXTENDED_MILESTONES.length,10)
assert.equal(Object.values(EXPANDED).reduce((n,p)=>n+p.cost,0),10)
for(const flags of [{expandedPowerbook:false},{expandedPowerbook:'true'},{city:true},{code:'abc'},{front:true},{stress:true},{conquest:true},{mode:6},{victory:'hill'},{scenario:{}}])assert(!expandedRoom({...room,...flags}))
const w=buildWorld(),p=w.players[0],hq=p.hq
assert.equal(view(w).max,10)
assert.equal(p.influence,undefined)
assert(!act(w,'unlock:workshop'))
// Focused late-game state for deterministic tier-three behavior; actual
// earned progression without injection is separately proven in Watch below.
p.influence={rawMilli:3600000,unlocked:{},ready:{},until:{},event:null}
assert(!act(w,'unlock:workshop'))
for(const key of ['harvest','mason','renewal','workshop','wayfarer'])assert(act(w,'unlock:'+key),key)
assert.equal(view(w).points,0)
assert(!act(w,'unlock:wayfarer'))
const stock=p.stock.slice(),delivered=(p.delivered||[0,0,0]).slice(),spent=p.record.spent,raw=view(w).raw,old=count(w,0)
const previousCap=p.cap
p.pending=1;p.cap=p.used+p.pending
assert(!act(w,'cast:wayfarer'));assert.equal(view(w).powers.wayfarer.remaining,0)
p.cap=p.used+p.pending+1
assert(act(w,'cast:wayfarer'))
assert.equal(count(w,0),old+1)
assert.equal(view(w).event.markers.length,1)
assert.deepEqual(p.stock,stock);assert.deepEqual(p.delivered||[0,0,0],delivered);assert.equal(p.record.spent,spent);assert.equal(view(w).raw,raw)
assert.equal(view(w).powers.wayfarer.remaining,1800)
assert(!act(w,'cast:wayfarer'))
// Train a normal paid worker; the effect exclusively changes ordinary
// front-of-queue worker progress, never grants or duplicates a worker.
p.stock.fill(9000);p.cap=previousCap
w.command(0,{kind:'train',what:'worker',ids:[hq.id],x:0,y:0,target:0})
assert.equal(hq.q[0].k,'worker')
const q=hq.q[0],left=q.left,paid=q.paid.slice()
assert(act(w,'cast:workshop'));assert.equal(workerTraining(w,p,hq),1.5)
assert.equal(workerTraining(w,p,{...hq,q:[{k:'ind'}]}),1)
assert.equal(workerTraining(w,w.players[1],hq),1)
step(w,1);assert.equal(q.left,left-1.5);assert.deepEqual(q.paid,paid)
const saved=decode(encode(w)),copied=clone(w)
for(const game of [w,saved,copied])step(game,260)
for(const game of [saved,copied]){assert.deepEqual(view(game),view(w));assert.deepEqual(game.players[0].stock,p.stock);assert.equal(count(game,0),count(w,0))}
assert.equal(view(w).powers.workshop.active,0);assert(view(w).powers.workshop.remaining>0)
const timeline=new Timeline(0,100),first=clone(w),late=clone(w)
const due=timeline.add({seat:0,seq:1,stamp:(w.tick+1)*100,nonce:'c'},order('cast:harvest'))
const replay=game=>{while(game.tick<due+25){for(const o of timeline.due(game.tick))game.command(o.seat,o.c);game.step()}}
replay(first);timeline.rewind(late.tick);replay(late);assert.deepEqual(view(first),view(late))
// AI must not spend on useless casts. An unlocked, uninjured, idle seat
// cannot manufacture a cooldown by simply existing.
const bot=buildWorld({watch:true,players:room.players.map(o=>({...o,bot:true}))}),bp=bot.players[0]
bp.influence={rawMilli:3600000,unlocked:Object.fromEntries(Object.keys(EXPANDED).map(k=>[k,true])),ready:{},until:{},event:null}
for(const o of bot.owned.filter(u=>u.i===0&&u.k==='worker'))bot.idle(o)
bp.mind={crew:count(bot,0)};aidComputer(bot,bp);assert.equal(bp.influence.event,null)
assert.equal(view(bot).readOnly,true)
bp.mind.crew=count(bot,0)+5;const botCount=count(bot,0)
aidComputer(bot,bp);assert.equal(bp.influence.event.key,'wayfarer');assert.equal(count(bot,0),botCount+2)
bp.mind.crew=count(bot,0);bp.stock.fill(5000)
bot.command(0,{kind:'train',what:'worker',ids:[bp.hq.id],x:0,y:0,target:0})
assert.equal(bp.hq.q[0].k,'worker')
aidComputer(bot,bp);assert.equal(bp.influence.event.key,'workshop')
assert.equal(view(bot).powers.workshop.active,250)
delete bp.mind // Restore ordinary planner initialization after the focused need fixture.
const twin=decode(encode(bot)),copy=clone(bot)
for(const game of [bot,twin,copy])step(game,200)
for(const game of [twin,copy])assert.deepEqual(game.players.map(p=>view(game,p.id)),bot.players.map(p=>view(bot,p.id)))
console.log('Pass: tier III unlocks, capacity and true spawn, no free stock/income, paid worker speed only, exact save/clone and rewind, idle AI no cast')

// Real seeded all-bot Watch worlds. No artificial raw stock or jobs.
// Include twelve seats (small map stretches using normal game rules).
for(const [seats,map,seed,ticks] of [[2,0,41,3200],[4,1,123,3200],[12,0,321,2200]]){
 const game=buildWorld({map,seed,watch:true,players:Array.from({length:seats},(_,i)=>({name:'Bot '+i,civ:i%4,bot:true})),aiTargets:Array(seats).fill(50)})
 // Record actual successful casts by cooldown transitions, not guesses.
 const casts=new Set()
 for(let i=0;i<ticks;i++){game.step();for(const p of game.players)if(p.influence?.event)casts.add(p.id+':'+p.influence.event.key+':'+p.influence.event.tick)}
 const reports=game.players.map(p=>view(game,p.id))
 assert(reports.every(v=>v.raw>0&&v.earned>=1&&v.readOnly))
 assert(reports.every(v=>v.points>=0&&v.earned<=10))
 assert(casts.size>=seats,'At least one real cast per seat expected in healthy seeded Watch')
 assert(game.players.every(p=>p.influence.unlocked.harvest))
 console.log(JSON.stringify({seats,map,seed,ticks,earned:reports.map(r=>r.earned),casts:casts.size,castKinds:[...new Set([...casts].map(s=>s.split(':')[1]))]}))
}
// Actual bridge with enabled Watch, read-only seat switching and strict
// rejection of client commands; no artificial influence or test-only hook.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test,timeout=25000){const end=Date.now()+timeout;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out');await new Promise(ok=>{wake=ok;setTimeout(ok,60)})}}
async function open(extra={}){send({op:'solo',name:'Expansion test',civ:0,count:2,map:0,size:0,seed:41,level:0,gatherPace:200,resources:3,era:0,reveal:2,expandedPowerbook:true,...extra});send({op:'speed',speed:1,pause:true});await next(p=>p.init);return next(p=>p.stock&&p.pause)}
try{
 await next(p=>p.token==='token')
 let packet=await open({watch:true});assert.equal(packet.powerbook.max,10);assert.equal(packet.powerbook.readOnly,true);assert.equal(packet.powerbook.seat,0)
 send({op:'follow',seat:1});packet=await next(p=>p.powerbook?.seat===1);assert(packet.powerbook.readOnly)
 send({op:'command',data:order('unlock:harvest')});send({op:'speed',speed:2,pause:false})
 packet=await next(p=>p.powerbook?.powers.harvest.unlocked,60000);assert(packet.powerbook.raw>=100&&packet.powerbook.seat===1)
 send({op:'speed',speed:1,pause:true});await next(p=>p.stock&&p.pause)
 const solo=await open();assert.equal(solo.powerbook.max,10);assert.equal(solo.powerbook.readOnly,false)
 for(const flags of [{watch:true,expandedPowerbook:'true'},{mode:6},{city:true},{front:true}]){packet=await open(flags);assert(!packet.powerbook)}
 console.log('Pass: real TCP expanded local Watch seat selection, genuine AI earning, Solo, strict scope')
}finally{socket.destroy();server.close();child.kill()}
