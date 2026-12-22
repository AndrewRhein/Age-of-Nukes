import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'

const start=(options={})=>new World({
 players:[{civ:0},{civ:1,bot:true}],seed:921,map:0,conquest:true,...options
})
const run=(w,ticks)=>{for(let i=0;i<ticks;i++)w.step()}
const mine=w=>w.owned.filter(a=>a.i===1&&a.hp>0)

function replay(){
 const w=start({peace:true}),p=w.players[1]
 run(w,1000)
 const own=mine(w)
 assert.equal(p.next,0,'Peaceful launched an assault')
 assert.equal(p.era,2)
 assert(p.tech.rifleTier3&&p.tech.tankTier3&&p.tech.artyTier3)
 for(const k of ['rocket','mg','mortar','manpad','aa','arty','tank','jet','bomber'])
  assert(own.some(u=>u.k===k),'Missing '+k)
 assert(p.used+p.pending<=p.cap)
 // Resume with a large second wave. Part of the force uses a flank
 // waypoint while the main group keeps its direct assault order.
 w.room.peace=false;p.waves=1
 w.ai(p)
 const attackers=own.filter(a=>a.job==='advance')
 assert(attackers.some(a=>a.route.length===1&&a.route[0].attack))
 assert(attackers.some(a=>!a.route.length))
 return [p.stock,own.map(a=>[a.id,a.k,a.x,a.y,a.job,a.target,a.q.map(q=>q.k)])]
}
assert.deepEqual(replay(),replay())

for(const map of [0,1,2]){
 const w=start({map,conquest:false}),p=w.players[1]
 run(w,2200)
 assert.equal(p.era,2)
 assert(p.next>0&&p.flow>0&&p.used>50)
 assert(mine(w).filter(u=>u.k==='worker').length>17)
 assert(p.stock.every(n=>n>=0))
}

{
 const w=start(),p=w.players[1]
 run(w,19)
 p.hq.hp*=.5;p.hq.hit=w.tick
 w.step()
 assert(mine(w).some(a=>a.job==='build'&&a.target===p.hq.id))
 assert(p.respond>w.tick&&mine(w).some(a=>a.job==='advance'))
 assert.equal(p.next,0,'Local defense consumed the next assault')
}
{
 const w=start(),p=w.players[1]
 run(w,19)
 for(const pad of w.reserves.values())pad.stock=0
 w.oilDirty=true;p.stock[3]=0
 const worker=mine(w).find(a=>a.k==='worker')
 w.idle(worker)
 Object.assign(worker,{resource:1,carry:1,cargo:14})
 w.step()
 assert.equal(p.flow,0)
 assert.equal(p.stock[3],0)
 assert(mine(w).some(a=>a.k==='camp'&&a.q.some(q=>q.k==='rocket'||q.k==='rifle')))
 assert(!worker.cargo||worker.job==='return'&&worker.target===p.hq.id)
}
{
 const w=start()
 run(w,20)
 const site=mine(w).find(a=>a.build)
 assert(site)
 for(const u of mine(w))if(u.job==='build')w.idle(u)
 run(w,20)
 assert(mine(w).some(a=>a.job==='build'&&a.target===site.id))
}
// Reproduce a jam without waiting for hundreds of troops to train.
{
 const w=start({peace:true}),p=w.players[1]
 const mill=mine(w).find(a=>a.k==='mill')
 const tanks=[]
 for(let x=-9;x<=9;x+=2)for(let y=-9;y<=9;y+=2)
  tanks.push(w.add(1,'tank',mill.x+x,mill.y+y))
 w.recount()
 assert.equal(w.spawn(mill,'tank'),null)
 mill.q.push({k:'tank',left:0,serial:1})
 w.ai(p)
 const staged=tanks.filter(a=>a.job==='advance')
 assert(staged.length>0&&staged.length<=8)
 assert(staged.every(u=>Math.hypot(u.dest.x-mill.x,u.dest.y-mill.y)<20))
 assert.equal(p.next,0)
}
console.log('Pass: deterministic commanders, mixed forces, three Skirmish maps, local defense, oil loss, cargo and abandoned construction')

// Late-game reserves used to seal paths between the factories and housing.
// Give the bot enough time to fill a district without sending out its army.
{
 const w=start({peace:true}),p=w.players[1]
 run(w,3200)
 assert(p.used>215&&p.used<=p.cap,'Housing and production stalled')
 assert(p.tech.sensors&&p.sites.research&&p.sites.academy)
 assert(mine(w).some(a=>a.k==='operator'))
 assert.equal(p.next,0)
}
console.log('Pass: late-game staging, expansion and specialist recruitment')

// A starving economy can only trade through a completed market, using
// precisely the player's exchange rates. Never create free oil or money.
{
 const w=start({peace:true}),p=w.players[1]
 const market=w.add(1,'market',150.5,150.5)
 for(const u of mine(w))if(u!==p.hq&&u!==market)u.hp=0
 w.recount()
 p.hq.build=1 // isolate exchange from HQ worker production
 p.stock=[2000,1400,0,0,0]
 w.ai(p)
 assert.deepEqual(p.stock,[2000,1200,150,0,0])
 p.stock=[2000,600,0,0,0]
 w.ai(p)
 assert.deepEqual(p.stock,[1900,575,75,0,0])
 market.build=10
 w.ai(p)
 assert.deepEqual(p.stock,[1900,575,75,0,0])
}
// Low steel with a cluster of miners far from HQ warrants a local camp.
{
 const w=start({peace:true}),p=w.players[1]
 const pos={x:139,y:123}
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.layoutChanged()
 for(const a of w.objs)if(a.i<0)a.hp=0
 for(const u of mine(w))w.idle(u)
 const workers=mine(w).filter(a=>a.k==='worker')
 while(workers.length<12)workers.push(w.add(1,'worker',pos.x-6, pos.y+workers.length*.5))
 for(let i=0;i<4;i++){
  const source=w.node(pos.x+i,pos.y,2)
  w.order(workers[i],source.x,source.y,source)
 }
 w.recount()
 p.stock=[500,1000,500,0,500]
 // All resources are finite; a mine is a normal paid drop point.
 w.ai(p)
 const site=mine(w).find(a=>a.k==='mine')
 assert(site&&site.build&&Math.hypot(site.x-pos.x,site.y-pos.y)<9)
}
console.log('Pass: legal emergency trade and forward collection camp planning')
