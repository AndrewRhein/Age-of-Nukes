// Local scenario epoch overrides reuse the exact existing research opening.
// No new technologies, purchases, unit types, or online rules.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {seatEra,localSeatEras,normalizedSeatEras} from '../engine/handicaps.mjs'
import {requirement} from '../engine/rules.mjs'
import {offered} from '../engine/doctrine.mjs'
import {report as prosperityReport} from '../engine/prosperity.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const players=Array.from({length:12},(_,i)=>({name:'Seat '+i,civ:i%7,team:i%3,color:i,bot:false}))
const base={mode:0,players,map:11,size:1,seed:19,resources:2,era:1,peace:true}
const opening=w=>({
 terrain:w.terrain,land:w.land,rng:w.random.state,bases:w.bases,
 units:w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.build,o.job]),
 stock:w.players.map(p=>p.stock),records:w.players.map(p=>p.record),
 heroes:w.players.map(p=>p.heroModel),limits:w.players.map(p=>p.limits)
})
const tech=w=>w.players.map(p=>[p.era,p.tech])
const original=new World(base)
const controls=Array.from({length:4},(_,era)=>new World({...base,era}))
const override=[0,1,2,3,-1,0,2,3,1,-1,0,3]
const varied=new World({...base,seatEras:override})
assert.deepEqual(opening(varied),opening(original),'An epoch override changed map/stock/opening units or RNG')
for(let i=0;i<players.length;i++){
 const epoch=override[i]<0?base.era:override[i],p=varied.players[i],q=controls[epoch].players[i]
 assert.equal(p.era,Math.min(2,epoch))
 assert.deepEqual(p.tech,q.tech,'The per-seat grant differs from its existing global grant')
 assert.deepEqual(p.limits,q.limits)
 // The pre-existing national and prerequisite checks are not bypassed.
 for(const d of Object.values(types)){
  assert.equal(requirement(p,d,types),requirement(q,d,types))
  if(p.tech[d.k]&&d.tech&&!d.line&&epoch===3)assert(offered(p.civ,d.k))
 }
 assert.deepEqual(varied.owned.filter(o=>o.i===i).map(o=>[o.id,o.hp,o.max,o.tier]),
  controls[epoch].owned.filter(o=>o.i===i).map(o=>[o.id,o.hp,o.max,o.tier]))
}
console.log('Pass: actual 12-seat seeded opening and resources identical; four existing research/era choices and national restrictions match each corresponding global configuration')

// Invalid, absent and explicit inheritance are the original behavior.
for(const value of [undefined,null,-2,-1,4,1.5,'3',true,{},Infinity,NaN])assert.equal(seatEra(value),-1)
assert.deepEqual(normalizedSeatEras([0,3,'2',null],6),[0,3,-1,-1,-1,-1])
assert.deepEqual(normalizedSeatEras([-1,'1',1.5],4),[])
assert.deepEqual(normalizedSeatEras({0:3},2),[])
const two={...base,map:0,size:0,players:players.slice(0,2)}
const normal=new World(two)
for(const value of [undefined,null,[-1,-1],[4,'2'],[NaN,true],{},'3']){
 const w=new World({...two,seatEras:value})
 assert.deepEqual(opening(w),opening(normal));assert.deepEqual(tech(w),tech(normal))
}
const early=new World({...two,era:3,seatEras:[0,-1]})
assert.equal(early.players[0].era,0);assert.deepEqual(early.players[0].tech,{})
assert.equal(early.players[1].era,2)
assert(Object.keys(early.players[1].tech).length>0)
assert.deepEqual(opening(early),opening(normal),'Epoch alone altered supplies')

for(const flags of [
 {code:'online',seats:two.players},{conquest:true,mode:1},{conquest:true},
 {city:true},{front:true},{stress:true},{deathMatch:true},{mode:6},
 {mode:5,regicide:true,victory:'regicide'},{regicide:true},{mode:7,victory:'hill'},
 {mode:8,victory:'wonder'},{mode:9,victory:'defend'},
 {victory:'hill'},{victory:'wonder'},{victory:'defend'},{victory:'regicide'}
]){
 assert(!localSeatEras({...two,...flags}))
 const a=new World({...two,...flags}),b=new World({...two,...flags,seatEras:[3,0]})
 assert.deepEqual(opening(b),opening(a));assert.deepEqual(tech(b),tech(a))
}
assert(localSeatEras({...two,watch:true}))
const local=new World({...two,seatEras:[3,0],handicaps:[25,400],aiTargets:[0,100],gatherPace:150,victory:'prosperity',minutes:90})
assert.deepEqual(local.players[0].stock,normal.players[0].stock.map(v=>Math.round(v*.25)))
assert.deepEqual(local.players[1].stock,normal.players[1].stock.map(v=>Math.round(v*4)))
assert.deepEqual(prosperityReport(local).earned,[0,0]);assert.equal(local.players[0].gatherPace,150)
console.log('Pass: invalid/legacy inheritance, explicit 1970s under postmodern global, all fixed/special/online isolation, exact other handicaps and zero race income')

// Rebuilding the same local scenario, loading a save, and cloning give
// identical results through actual worker movement and resource activity.
const scenario={...two,era:1,seatEras:[3,0],watch:true,players:two.players.map(p=>({...p,bot:true})),gatherPace:150,victory:'time',minutes:45}
const game=new World(scenario)
assert.equal(game.deadlineTick,45*60*10)
for(let n=0;n<45;n++)game.step()
const loaded=decode(encode(game)),copied=clone(game),replayed=new World(scenario)
for(let n=0;n<45;n++)replayed.step()
function digest(w){return {tick:w.tick,era:tech(w),stock:w.players.map(p=>p.stock),units:w.objs.map(o=>[o.id,o.x,o.y,o.hp,o.job,o.target,o.build]),rng:w.random.state,deadline:w.deadlineTick}}
assert.deepEqual(digest(loaded),digest(game));assert.deepEqual(digest(copied),digest(game));assert.deepEqual(digest(replayed),digest(game))
for(const w of [game,loaded,copied,replayed])for(let n=0;n<55;n++)w.step()
for(const w of [loaded,copied,replayed])assert.deepEqual(digest(w),digest(game))
console.log('Pass: real World save, clone, deterministic scenario replay and time deadline')

const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'seat-eras'],{stdio:'inherit'})
const timeout=setTimeout(()=>{child.kill();throw Error('Seat eras bridge test timed out')},45000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const read=async check=>{for(;;){const v=await it.next();if(v.done)throw Error('Bridge closed');const p=JSON.parse(v.value);if(p.error)throw Error(p.error);if(check(p))return p}}
 await read(p=>p.token==='seat-eras')
 const setup={op:'solo',name:'Asymmetric scenario',civ:0,count:4,map:0,size:0,seed:301,mode:0,resources:1,era:2,level:0,reveal:2,victory:'time',minutes:30}
 async function start(extra={}){
  send({...setup,...extra})
  const init=await read(p=>p.init)
  const snap=await read(p=>p.units&&p.tick===0)
  return {init,snap}
 }
 const original=await start(),mixed=await start({seatEras:[0,3,1,2]})
 assert(!Object.hasOwn(original.init,'seatEras'))
 assert.deepEqual(mixed.init.seatEras,[0,3,1,2])
 assert.equal(mixed.snap.era,0);assert.deepEqual(mixed.snap.tech,{})
 assert.deepEqual(mixed.snap.stock,original.snap.stock)
 assert.equal(mixed.init.seed,original.init.seed)
 assert.equal(mixed.init.terrain,original.init.terrain)
 assert.equal(mixed.init.limit,original.init.limit)
 assert.deepEqual(mixed.init.players,original.init.players)
 const watched=await start({watch:true,level:1,seatEras:[3,0,2,1]})
 assert(watched.init.watch);assert.deepEqual(watched.init.seatEras,[3,0,2,1])
 assert.deepEqual(watched.snap.board.map(row=>row[2]),[2,0,2,1])
 assert.equal(watched.snap.era,2)
 assert(Object.keys(watched.snap.tech).length>0)
 const disabled=await start({conquest:true,seatEras:[0,3,1,2]})
 assert(!Object.hasOwn(disabled.init,'seatEras'))
 assert.equal(disabled.snap.era,2)
 const death=await start({mode:6,seatEras:[0,0,0,0]})
 assert(death.init.deathMatch);assert(!Object.hasOwn(death.init,'seatEras'))
 assert.equal(death.snap.era,2)
 const invalid=await start({seatEras:[-1,'3',99,1.2]})
 assert(!Object.hasOwn(invalid.init,'seatEras'));assert.deepEqual(invalid.snap.tech,original.snap.tech)
 socket.destroy()
 console.log('Pass: actual local desktop Solo/Watch different seat epochs, same seed/resources/deadline, observer table, invalid/fixed openings omitted')
}finally{clearTimeout(timeout);child.kill();server.close()}
