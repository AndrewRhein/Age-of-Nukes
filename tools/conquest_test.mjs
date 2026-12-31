import {resolve} from '../engine/ballistics.mjs'
import assert from 'node:assert/strict'
import {World,types,nations,POP,cell,price} from '../engine/sim.mjs'
import {finances,requirement} from '../engine/rules.mjs'
// The same nation throughout, one without bonuses. tools/doctrine_test.mjs covers the rest.
const players=nations.map(([name])=>({name,civ:3}))
const run=(w,n)=>{for(let i=0;i<n;i++)w.step()}
const command=(w,u,what,kind='train',target=0)=>w.command(u.i,{ids:[u.id],kind,what,x:0,y:0,target})
const options={players,conquest:true,seed:329,map:0}
for(let map=0;map<3;map++)for(const seed of [1,329,752]){
 const w=new World({...options,seed,map})
 for(const p of w.players){
  assert.equal(p.era,1)
  assert.equal(p.used,28) // 1 hero, 17 soldiers and workers (riflemen hold 2 population for every 3), 4 tanks, a patrol boat and an artillery piece
  const guard=w.army.filter(u=>u.i===p.id&&u.k==='rifle'&&u.home)
  assert.equal(guard.length,4)
  assert(guard.every(u=>u.sq===guard[0].sq&&u.squadCapacity===4&&u.home===guard[0].home))
  assert(guard.every(u=>Math.hypot(u.x-guard[0].x,u.y-guard[0].y)<1.5))
  assert.equal(p.cap,102)
  assert.equal(p.sites.camp,2)
  assert.equal(p.sites.works,1)
  assert.equal(p.sites.mill,1)
  assert.equal(finances(p).rate,450)
  assert.deepEqual(p.stock,[5500,3800,3800,2200,2600])
  for(const u of w.army.filter(a=>a.i===p.id&&types[a.k].tiers)){
   assert.equal(u.tier,1)
   assert.equal(u.attack,types[u.k].tiers[1].damage)
  }
 }
}
{
 const w=new World(options),p=w.players[0]
 const s=p.stock[4]
 run(w,600)
 assert.equal(p.stock[4],s+450)
 const office=w.owned.find(u=>u.i===0&&u.k==='office')
 office.hp=0;w.recount()
 assert.equal(finances(p).rate,330)
 const site=w.add(0,'office',80.5,90.5,true)
 w.recount()
 assert.equal(finances(p).rate,330)
 site.build=0;w.recount()
 assert.equal(finances(p).rate,450)
 // 84 apartment blocks house 2,016. The cap holds at the 2,000 maximum.
 for(let j=0;j<84;j++)w.add(0,'flats',30+j%28*5,90+Math.floor(j/28)*5)
 w.recount();assert.equal(p.cap,POP);assert.equal(POP,2000)
 const sample={sites:{home:1,office:1}}
 assert.equal(finances(sample).rate,70)
 assert.equal(finances(sample).gain.office,0)
 assert.equal(finances(sample).gain.home,70)
}
{
 const w=new World({...options,conquest:false}),p=w.players[0]
 const mill=w.add(0,'mill',85,80),tank=w.army.find(a=>a.i===0&&a.k==='tank')
 const camp=w.active.find(a=>a.i===0&&a.k==='camp')
 w.add(0,'flats',70,80);w.recount() // room for a rifle squad's 10 population
 assert.equal(p.era,0);assert.equal(tank.tier,0)
 p.stock.fill(12000);p.stock[4]=0
 command(w,camp,'rifle')
 assert.equal(camp.q.length,0)
 p.stock[4]=12000
 const before=p.stock.slice()
 command(w,camp,'rifle')
 assert.equal(before[4]-p.stock[4],price(p,'rifle')[4])
 command(w,camp,'','cancel')
 assert.deepEqual(p.stock,before)
 w.recount()
 command(w,mill,'tankTier2')
 assert.equal(mill.q.length,0)
 command(w,p.hq,'ind')
 run(w,170);assert.equal(p.era,1)
 assert.equal(tank.tier,0)
 tank.hp=tank.max*.5
 const other=w.add(0,'mill',70,80)
 command(w,mill,'tankTier2')
 command(w,other,'tankTier2')
 assert.equal(other.q.length,0)
 run(w,140)
 assert.equal(tank.tier,1)
 assert.equal(tank.hp/tank.max,.5)
 assert.equal(tank.attack,types.tank.tiers[1].damage)
 assert.equal(w.spawn(mill,'tank').tier,1)
 assert.equal(w.army.find(u=>u.i===1&&u.k==='tank').tier,0)
 command(w,p.hq,'avi');run(w,170)
 command(w,mill,'tankTier3');assert.equal(mill.q.length,0)
 w.add(0,'armory',72,86);w.recount()
 p.limits.tank=1
 assert.match(requirement(p,types.tankTier3,types),/nation/)
 command(w,mill,'tankTier3');assert.equal(mill.q.length,0)
 delete p.limits.tank
 command(w,mill,'tankTier3');run(w,180)
 assert.equal(tank.tier,2)
 assert.equal(w.spawn(mill,'tank').tier,2)
 assert.equal(w.spawn(mill,'lightTank').tier,0)
}
{
 const w=new World(options),camp=w.owned.find(o=>!o.i&&o.k==='camp')
 command(w,camp,'rifle')
 const land=w.land.slice()
 w.land.fill(0)
 camp.q[0].left=1
 w.stepUnit(camp)
 assert.equal(camp.q[0].left,0)
 w.land.set(land);w.stepUnit(camp)
 assert.equal(camp.q.length,0)
}
// Elimination includes recruits completed on the same tick, even in a
// continuing four-player match where active does not include them yet.
{
 const w=new World(options),camp=w.owned.find(o=>o.i===0&&o.k==='camp')
 command(w,camp,'rifle')
 camp.q[0].left=1
 w.command(0,{ids:[],kind:"giveup"})
 w.step()
 assert.equal(w.win,-1)
 assert(w.players[0].dead)
 assert(!w.owned.some(o=>o.i===0))
 assert.equal(w.players[0].used,0)
}
// Exit checks include other units trained this tick, even before recount.
{
 const w=new World(options),mill=w.owned.find(o=>o.i===0&&o.k==='mill')
 w.land.fill(1);w.block.fill(0)
 const queued=[]
 for(let i=0;i<8;i++){
  const next=w.spawn(mill,'tank')
  assert(next)
  assert(queued.every(u=>Math.hypot(next.x-u.x,next.y-u.y)>=2.1))
  queued.push(next)
 }
}
// A unit at a bin boundary and a multi-bin structure each take one splash hit.
{
 const w=new World(options),gun=w.add(0,'mortar',95,99)
 const aim=w.add(1,'tank',99.9,100),building=w.add(1,'mill',100,100)
 const close=w.add(1,'rifle',100.5,100.8),far=w.add(1,'rifle',103,100)
 const ally=w.add(0,'rifle',100.5,100.8)
 w.recount();w.indexTargets();w.fire(gun,aim)
 assert.equal(close.hp,close.max)
 w.tick=w.shells[0].due;resolve(w)
 assert.equal(close.hp,close.max-.38*types.mortar.damage)
 assert.equal(building.hp,building.max-types.mortar.damage)
 assert.equal(far.hp,far.max);assert.equal(ally.hp,ally.max)
}
// A formation slot inside a blocked square must choose the same nearest
// legal center without scanning the full map. Count probes, not wall time.
{
 const w=new World(options),unit=w.add(0,'rifle',85.5,100.5)
 w.land.fill(1);w.block.fill(0);w.fields.fill(0)
 for(let y=98;y<=102;y++)for(let x=98;x<=102;x++)w.land[cell(x,y)]=0
 let probes=0
 const valid=w.walkable.bind(w)
 w.walkable=(u,j)=>{probes++;return valid(u,j)}
 const goal={x:100.1,y:100.5}
 const path=w.route(unit,goal,.72)
 assert.equal(path[0],cell(97,100))
 assert(path.every(j=>valid(unit,j)))
 assert(probes<2000,'Blocked formation slot searched beyond the neighborhood')
 // The best geometric option may be on a separate island. Exhaust the
 // reachable component in this case instead of crossing water.
 w.land.fill(0)
 for(let y=98;y<=102;y++)for(let x=84;x<=93;x++)w.land[cell(x,y)]=1
 w.land[cell(99,100)]=1
 const fallback=w.route(unit,goal,.72)
 assert.equal(fallback[0],cell(93,100))
 assert(fallback.every(j=>valid(unit,j)))
}
// Orders to identical worlds must yield the same paths and targeting.
function replay(){
 const w=new World(options)
 w.land.fill(1);w.block.fill(0);w.fields.fill(0)
 for(let y=65;y<=115;y++)if(y<102||y>106)w.land[cell(104,y)]=0
 const group=Array.from({length:24},(_,j)=>w.add(0,'rifle',84+j%6,88+Math.floor(j/6)))
 w.recount()
 w.command(0,{kind:'go',what:'box',ids:group.map(a=>a.id),x:12200,y:9000})
 for(let i=0;i<340;i++){
  w.step()
  for(const u of group)assert.ok(w.land[cell(u.x,u.y)],'Formation crossed water')
 }
 assert.ok(group.every(u=>u.x>113&&u.job==='idle'))
 return group.map(u=>[u.id,u.x,u.y,u.walk])
}
assert.deepEqual(replay(),replay())
{
 const w=new World({...options,players:players.map(a=>({...a,bot:true}))})
 run(w,450)
 assert(w.players.every(p=>p.used>30&&p.next>450))
 assert(w.army.some(a=>a.job==='advance'))
}
console.log('Pass: equal Conquest starts, taxes, refunds, limits, existing and future upgrades, blocked exits, unreachable slots and shared routes')

// Mixed formations can arrive behind units already parked on their route.
// A soldier must take a detour instead of circling the same occupied tile.
for(const count of [120,250,500]){
 const columns=count>=250?20:10
 const w=new World({map:0,seed:921,players:[{civ:1},{civ:0}]})
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 for(let y=40;y<166;y++)if(y<100||y>108)w.add(0,'reinforced',104.5,y+.5)
 const troops=Array.from({length:count},(_,i)=>w.add(0,i%6===0?'tank':'rifle',70+(i%columns)*1.4,92+Math.floor(i/columns)*1.4))
 w.recount()
 w.command(0,{kind:'go',ids:troops.map(a=>a.id),what:'box',x:13100,y:10400})
 for(let i=0;i<1500;i++){
  w.step()
  assert(troops.every(a=>!w.block[cell(a.x,a.y)]))
  if(troops.every(a=>a.job==='idle'))break
 }
 assert(troops.every(a=>a.x>105&&a.job==='idle'))
 console.log('Pass: '+count+' mixed units crossed a wall opening and settled')
}
{
 // Population: soldiers and workers 1, heavy vehicles, aircraft and ships 2,
 // drones and small soft vehicles 1. The UI reads the same pop field.
 const small=new Set(['trade','truck','humvee','radar','fishing','drone','strikeDrone','shahed','kamikaze'])
 const vast=new Set(['heavyBomber','superTank','superArty'])
 for(const d of Object.values(types)){
  if(d.b||d.tech||d.transient||d.national)continue
  // A rifle order is a squad of 15 for 10 population; specialist squads
  // reserve one seat per member. The local-only
  // fictional Invoker takes three seats; the local visual-testing Prophet
  // takes one. Neither is a Conquest offer.
  const want=d.k==='invoker'?3:d.k==='prophet'?1:d.k==='rifle'?10:d.specialistSquad?d.squad:d.hero||d.k==='worker'||d.category==='Infantry'||small.has(d.k)?1:vast.has(d.k)?4:2
  assert.equal(d.pop,want,d.k)
 }
 for(const k of ['tank','heavyTank','arty','mlrs','apache','fighter','bomber','carrier','battleship','sub','cargo'])assert.equal(types[k].pop,2,k)
 // Big hulls keep their wide launch clearance independent of population.
 for(const k of ['ship','cruiser','battleship','carrier'])assert(types[k].large,k)
 const w=new World({...options,seed:1,map:0}),p=w.players[0]
 const mill=w.owned.find(o=>o.i===0&&o.k==='mill'),camp=w.owned.find(o=>o.i===0&&o.k==='camp')
 w.recount();const before=p.pending
 command(w,mill,'tank');command(w,camp,'rifle');w.recount()
 assert.equal(p.pending,before+12) // a tank 2, a rifle squad 10
}
console.log('Pass: population costs by unit class')
