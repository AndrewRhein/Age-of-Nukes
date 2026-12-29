// Civilian-only AI planning: ordinary local Watch/Solo seats can select
// workers on a connected bank, without changing manual or online orders.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {access} from '../engine/economy.mjs'
import {employ} from '../engine/city.mjs'
import {encode,decode} from '../engine/save.mjs'

function fixture({split=true,count=4,resource=0,stock=[5000,5000,0,0,0],patches=[2],extra={}}={}){
 const w=new World({players:[{civ:0,bot:true},{civ:1,bot:false}],seed:301,map:0,size:0,peace:true,mode:0})
 Object.assign(w.room,extra)
 const p=w.players[0]
 w.objs=[];w.owned=[];w.ids={};w.army=[]
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 if(split)for(let y=0;y<w.n;y++)w.land[90+y*w.n]=0
 const hq=w.add(0,'hq',76,84),farm=w.add(0,'farm',104,84),mine=w.add(0,'mine',105,97),lumber=w.add(0,'lumber',105,104)
 p.hq=hq
 const a=w.node(80,90,resource),b=w.node(101,90,resource)
 const nodes=Object.fromEntries(patches.map((r,i)=>[r,w.node(101,95+i*4,r)]))
 const workers=Array.from({length:count},(_,i)=>{
  const left=split&&i<count/2
  const n=left?a:b
  const u=w.add(0,'worker',left?79.5+(i%2):100.5,89.5+(i%2))
  w.order(u,n.x,n.y,n)
  return u
 })
 w.recount();w.tick=100;p.stock=stock.slice()
 const m={want:[380,330,220],sources:[[],[],[]],threats:[]}
 m.sources[resource].push({a,haul:8},{a:b,haul:8})
 for(const [r,node] of Object.entries(nodes))m.sources[r].push({a:node,haul:3})
 const s={sites:[hq,farm,mine,lumber],workers}
 assert(workers.every(u=>u.job==='gather'&&u.resource===resource&&!u.busy&&!u.cargo))
 return {w,p,m,s,workers,nodes}
}
const countAt=(workers,r)=>workers.filter(u=>u.resource===r&&u.job==='gather').length

// First two gatherers cannot reach the needed ore, but the two others
// have their own mine. Choose the one nearest the accessible resource.
{
 const {w,p,m,s,workers,nodes}=fixture()
 assert(!access(w,workers[0],nodes[2])&&access(w,workers[2],nodes[2]))
 const before=p.stock.slice()
 employ(w,p,m,s)
 assert.equal(countAt(workers,2),1)
 assert.equal(workers[3].resource,2)
 assert.equal(workers[3].source,nodes[2].id)
 assert.equal(m.moved,w.tick)
 assert.deepEqual(p.stock,before,'no money or resources for changing jobs')
 assert(workers.slice(0,2).every(u=>u.resource===0),'other bank keeps working')
}
// The legacy allocation is identical for online/fixed/scripted/human
// seats. Even the very same split-bank case cannot use the new choice.
for(const extra of [{code:'test'},{city:true},{front:true},{stress:true},{deathMatch:true},{conquest:true},{regicide:true},{mode:1},{victory:'hill'},{victory:'wonder'},{victory:'regicide'},{victory:'defend'},{human:true}]){
 const {w,p,m,s,workers}=fixture({extra})
 if(extra.human)p.bot=false
 employ(w,p,m,s)
 assert.equal(countAt(workers,2),0,JSON.stringify(extra))
 assert.equal(m.moved,undefined)
}
// Food is the largest deficit but no accessible food patch exists.
// A reachable steel site can still fill the second substantial deficit.
{
 const {w,p,m,s,workers}=fixture({split:false,count:12,resource:1,stock:[0,5000,0,0,0]})
 employ(w,p,m,s)
 assert(m.jobs[0]>m.jobs[2]&&m.jobs[2]>=1.2)
 assert.equal(countAt(workers,2),1)
 assert.equal(countAt(workers,0),0)
}
// No more than three transfers for a large crew per decision, no extra
// transfer before the established four-second minimum, and cargo/routes
// and emergency workers are never interrupted.
{
 const {w,p,m,s,workers}=fixture({split:false,count:48})
 workers[1].cargo=4;workers[1].carry=0
 workers[3].route.push({x:100,y:94})
 workers[5].fled=110
 workers[7].defending=true
 workers[9].busy=2
 const protectedWorkers=[1,3,5,7,9].map(i=>workers[i])
 employ(w,p,m,s)
 assert.equal(countAt(workers,2),3)
 for(const u of protectedWorkers)assert.equal(u.resource,0)
 assert.equal(workers[1].cargo,4);assert.equal(workers[3].route.length,1)
 w.tick+=39;employ(w,p,m,s)
 assert.equal(countAt(workers,2),3,'keep reassignment cadence')
 w.tick++;employ(w,p,m,s)
 assert.equal(countAt(workers,2),6)
 // A steel patch has six workers at most in the allocator; never stack
 // another one onto it when all six are kept at work.
 w.tick+=40;employ(w,p,m,s)
 assert.equal(countAt(workers,2),6)
}
// Actual peaceful local watch and solo worlds remain deterministic
// through a real saved match and resumption. No new saved mind fields.
const fingerprint=w=>JSON.stringify([w.tick,w.players.map(p=>[p.stock,p.used,p.cap,p.era,p.mind?.moved,p.mind?.jobs]),w.owned.map(u=>[u.id,u.k,u.i,u.x,u.y,u.job,u.resource,u.source,u.cargo,u.target,u.build])])
for(const watch of [false,true]){
 const room={map:0,size:0,seed:41,peace:true,mode:0,watch,players:[{name:'First',civ:0,bot:watch},{name:'Second',civ:1,bot:true}]}
 const a=new World(room)
 for(let i=0;i<1600;i++)a.step()
 const b=decode(encode(a))
 assert.equal(fingerprint(a),fingerprint(b))
 // Worlds share global dimension state, so these exact-size snapshots
 // play sequentially in the same process.
 for(let i=0;i<220;i++){a.step();b.step();assert.equal(fingerprint(a),fingerprint(b))}
 if(!watch)assert(a.owned.filter(u=>u.i===0&&u.k==='worker').every(u=>u.job==='idle'&&!u.task&&!u.cargo))
}
console.log('Pass: reachable local worker choice, secondary scarcity, stable legacy/scripted/human behavior, cargo and route safety, full patch capacity, cadence, deterministic solo/watch save')
