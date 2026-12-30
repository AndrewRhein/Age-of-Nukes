// Identity-only prototype. No combat, death, power or full match stepping.
// Existing HQ production is exercised in a passive fixture with no live hero.
import assert from 'node:assert/strict'
import {World,rng} from '../engine/sim.mjs'
import {heroModels,dealHeroes,heroChoiceRoom,availableHero,openingHero} from '../engine/heroes.mjs'
import {encode,decode} from '../engine/save.mjs'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const seed=724,players=Array.from({length:4},(_,i)=>({name:'Seat '+i,civ:i,bot:i>0}))
const room={players,map:0,size:0,seed,mode:0,reveal:2}
const seeded=players.map(()=>({}));dealHeroes(seeded,seed,rng)
const ids=world=>world.players.map(p=>p.heroModel)
const expected=seeded.map(p=>p.heroModel)
for(const id of heroModels){
 const deal=seeded.map(p=>({...p}));openingHero(deal,{...room,heroChoice:true,startingHero:id});assert.equal(deal[0].heroModel,id);assert.equal(new Set(deal.map(p=>p.heroModel)).size,deal.length)
}
const old=new World(room)
assert.deepEqual(ids(old),expected)
assert.deepEqual(ids(decode(encode(old))),expected)
assert(!Object.hasOwn(old.room,'heroChoice'))
const explicit={...room,heroChoice:true,startingHero:expected[2]}
const chosen=new World(explicit),swap=expected.slice()
;[swap[0],swap[2]]=[swap[2],swap[0]]
assert.deepEqual(ids(chosen),swap)
assert.equal(new Set(ids(chosen)).size,4)
const free=heroModels.find(id=>!swap.includes(id))
const wild=new World({...explicit,startingHero:free})
assert.deepEqual(ids(wild),[free,...expected.slice(1)])
assert.deepEqual(ids(new World({...room,heroChoice:true})),expected)
for(const bad of [null,'189',189.5,188,226,999]){
 assert.deepEqual(ids(new World({...explicit,startingHero:bad})),expected)
}
for(const opts of [{code:'online'},{watch:true},{city:true},{conquest:true},{front:true},{stress:true},{mode:5},...Array.from({length:5},(_,i)=>({scenario:{version:i+1}}))]){
 assert(!heroChoiceRoom({...explicit,...opts}))
}
const state={...explicit}
const fixture=new World(state),p=fixture.players[0],hq=p.hq
const removed=fixture.owned.find(u=>u.i===0&&u.k==='president')
// Remove the opening row from this static fixture, without a death event or
// stepping autonomous simulation. Keep the actual ordinary HQ and stocks.
assert(removed)
fixture.owned=fixture.owned.filter(u=>u!==removed)
fixture.objs=fixture.objs.filter(u=>u!==removed)
delete fixture.ids[removed.id]
fixture.recount()
p.stock=[10000,10000,10000,10000,10000]
assert(hq.k==='hq'&&fixture.orders(hq).includes('president'))
const before=p.stock.slice(),identity=p.heroModel
const order=(heroModel,kind='train',target=0)=>({kind,what:'president',ids:[hq.id],x:0,y:0,target,...heroModel===undefined?{}:{heroModel}})
for(const bad of [swap[1],999,'189',189.5]){
 fixture.command(0,order(bad))
 assert.equal(hq.q.length,0);assert.deepEqual(p.stock,before)
}
fixture.command(0,order(free))
assert.equal(hq.q.length,1)
assert.equal(hq.q[0].heroModel,free)
assert.notDeepEqual(p.stock,before)
assert.equal(p.heroModel,identity)
const saved=decode(encode(fixture))
assert.equal(saved.players[0].hq.q[0].heroModel,free)
assert.equal(saved.players[0].heroModel,identity)
fixture.command(0,order(undefined,'cancel',hq.q[0].serial))
assert.equal(hq.q.length,0);assert.deepEqual(p.stock,before)
assert.equal(p.heroModel,identity)
fixture.command(0,order(free))
const paid=p.stock.slice(),receipt=hq.q[0]
receipt.left=0
fixture.spawn=()=>null
fixture.stepUnit(hq)
assert.equal(hq.q[0],receipt);assert.equal(p.heroModel,identity)
delete fixture.spawn
// The existing HQ training step creates the unit through its existing legal
// exit. It must not retune the unit or change the paid receipt.
fixture.stepUnit(hq)
assert.equal(hq.q.length,0);assert.deepEqual(p.stock,paid)
assert.equal(p.heroModel,free);assert.equal(new Set(ids(fixture)).size,4)
assert(fixture.owned.some(u=>u.i===0&&u.k==='president'))
assert.equal(decode(encode(fixture)).players[0].heroModel,free)
assert(availableHero(fixture.players,0,free))

// An old save has no capability and no identity metadata on ordinary receipts.
const legacy=decode(encode(old)),lp=legacy.players[0],lhq=lp.hq
const legacyHero=legacy.owned.find(u=>u.i===0&&u.k==='president')
legacy.owned=legacy.owned.filter(u=>u!==legacyHero)
legacy.objs=legacy.objs.filter(u=>u!==legacyHero)
delete legacy.ids[legacyHero.id]
legacy.recount();lp.stock=[10000,10000,10000,10000,10000]
legacy.command(0,{kind:'train',what:'president',ids:[lhq.id],x:0,y:0,target:0,heroModel:free})
assert.equal(lhq.q.length,1);assert(!Object.hasOwn(lhq.q[0],'heroModel'))
assert.equal(lp.heroModel,expected[0])

// Actual local TCP init and first report, no orders or combat. Standard
// seeded fallback, explicit swap, invalid ID, Watch and old process switch.
async function bridge(enabled){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'hero-choice-ui'],{stdio:'inherit',env:{...process.env,CIVS:'none',AON_HERO_CHOICE_PROTOTYPE:enabled?'1':'0'}})
 const timer=setTimeout(()=>child.kill(),120000)
 try{
  const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
  const read=async pred=>{for(;;){const r=await it.next();assert(!r.done,'bridge closed');const p=JSON.parse(r.value);assert(!p.error,p.error);if(pred(p))return p}}
  await read(p=>p.token==='hero-choice-ui')
  const setup={op:'solo',name:'Identity QA',civ:0,count:4,map:0,size:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1,seed,mode:0,seats:players}
  const opening=async extra=>{
   socket.write(JSON.stringify({...setup,...extra})+'\n')
   const init=await read(p=>p.init),packet=await read(p=>p.units)
   return {init,packet}
  }
  const ordinary=await opening({})
  const base=ordinary.init.players.map(p=>p.heroModel)
  assert(!Object.hasOwn(ordinary.init,'heroChoice'));assert(!Object.hasOwn(ordinary.packet,'heroChoiceModel'))
  const choose=await opening({heroChoice:true,startingHero:base[2]})
  const desired=base.slice();[desired[0],desired[2]]=[desired[2],desired[0]]
  assert.deepEqual(choose.init.players.map(p=>p.heroModel),enabled?desired:base)
  if(enabled){assert.equal(choose.init.heroChoice,true);assert.equal(choose.packet.heroChoiceModel,desired[0])}
  else{assert(!Object.hasOwn(choose.init,'heroChoice'));assert(!Object.hasOwn(choose.packet,'heroChoiceModel'))}
  const invalid=await opening({heroChoice:true,startingHero:'189'})
  assert.deepEqual(invalid.init.players.map(p=>p.heroModel),base)
  const watch=await opening({heroChoice:true,startingHero:base[2],watch:true})
  assert.deepEqual(watch.init.players.map(p=>p.heroModel),base)
  assert(!Object.hasOwn(watch.init,'heroChoice'));assert(!Object.hasOwn(watch.packet,'heroChoiceModel'))

  // Exercise actual ordinary civilian scenario openings for every schema.
  // A client cannot add identity choice to an authored play request.
  for(let version=1;version<=5;version++){
   const v2=version>=2
   const scenario={format:'age-of-nukes-scenario',version,name:'Identity exclusion V'+version,
    ...v2?{description:'Ordinary initial roster only',tags:[]}: {},
    template:{map:'heartland',size:'small',seed,...v2?{kind:'generated',opening:'standard',fairStarts:false}:{}},
    rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
    seats:['builtin:france','builtin:united-states'].map((civ,i)=>({civ,team:i+1,color:i,bot:i>0,stock:null,era:null,...v2?{start:null}:{}})),
    terrain:[],resources:[],...v2?{removals:[],sites:[],units:[],triggers:null}: {},...version>=4?{berths:[]}:{}}
   socket.write(JSON.stringify({op:'reset'})+'\n')
   socket.write(JSON.stringify({op:'scenario_play',scenario,seat:0,watch:false,heroChoice:true,startingHero:base[2],name:'Author',requestId:version})+'\n')
   const init=await read(p=>p.init),packet=await read(p=>p.units)
   assert(init.scenarioHash)
   assert.equal(init.scenarioVersion??1,version)
   assert.deepEqual(init.players.map(p=>p.heroModel),base.slice(0,2))
   assert(!Object.hasOwn(init,'heroChoice'));assert(!Object.hasOwn(packet,'heroChoiceModel'))
  }
  socket.end()
 }finally{clearTimeout(timer);child.kill();server.close()}
}
await bridge(false)
await bridge(true)
console.log('Pass: exact seeded default, all stable choice IDs, unique swap/free, paid HQ identity receipt and cancellation, blocked completion, passive save roundtrip, actual local TCP, Watch and scenario V1–V5 opt-out')
