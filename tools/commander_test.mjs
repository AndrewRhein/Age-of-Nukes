// Computer players: the city, trade, what they know, what they train and how
// they fight. Whole matches run for minutes, so each one checks many things.
import assert from 'node:assert/strict'
import {World,cell,types} from '../engine/sim.mjs'
import {quote,BASE} from '../engine/market.mjs'
import {rating,odds,force} from '../engine/counters.mjs'
import {expected,garrison,corridor} from '../engine/intel.mjs'
import {ceiling} from '../engine/commander.mjs'
import {roadway} from '../engine/city.mjs'
import {MAX_FUEL,recall} from '../engine/airfields.mjs'
import {plan,point,refresh,reserve} from '../engine/oil.mjs'

const start=(options={})=>new World({
 players:[{civ:0},{civ:1,bot:true}],seed:921,map:0,conquest:true,...options
})
const run=(w,ticks)=>{for(let i=0;i<ticks;i++)w.step()}
const mine=(w,i=1)=>w.owned.filter(a=>a.i===i&&a.hp>0)
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const fighters=(w,i=1)=>mine(w,i).filter(u=>!u.b&&types[u.k].damage&&u.k!=='worker'&&!types[u.k].sea)

// Every client replays the same commanders, so the same start must give
// the same match, tick for tick.
function replay(){
 const w=start({seed:77}),p=w.players[1]
 run(w,900)
 assert(p.used+p.pending<=p.cap)
 assert(p.stock.every(n=>n>=0))
 return [p.stock,mine(w).map(a=>[a.id,a.k,a.x,a.y,a.job,a.target,a.q.map(q=>q.k)])]
}
assert.deepEqual(replay(),replay())
console.log('Pass: deterministic commanders')

// With the back of town full, a university can still fit on the open side.
{
 const w=start({peace:true}),p=w.players[1]
 p.era=2;p.stock.fill(5000)
 for(let i=0;i<20;i++)w.add(1,'worker',p.origin.x-6+i%5,p.origin.y-6+Math.floor(i/5))
 w.recount()
 // Only offer lots in front of headquarters. Keep the real terrain checks.
 const site=w.site.bind(w)
 const open=a=>{
  const angle=p.mind.facing
  return (a.x-p.origin.x)*Math.cos(angle)+(a.y-p.origin.y)*Math.sin(angle)>.65*gap(a,p.origin)
 }
 w.site=(k,a,i)=>k==='university'&&open(a)&&site(k,a,i)
 run(w,100)
 const schools=mine(w).filter(a=>a.k==='university')
 assert.equal(schools.length,1,'no university on the open side of town')
 assert(open(schools[0]))
}

// An established agricultural economy can invest the exact reserved
// price in crop rotation rather than waiting for a surplus that recruits
// consume. No cheaper/free research, no extra supplies, no relaxed test.
{
 const w=start({conquest:false,peace:true}),p=w.players[1]
 p.era=2
 for(let i=0;i<24;i++)w.add(1,'worker',p.origin.x-6+i%5,p.origin.y-6+Math.floor(i/5))
 w.recount()
 const farm=mine(w).find(a=>a.k==='farm')
 for(const u of mine(w).filter(u=>u.k==='worker').slice(0,12)){u.job='gather';u.resource=0}
 p.stock=types.agricultureII.cost.slice()
 w.site=()=>false // No new building lot in this already established test city.
 w.ai(p)
 assert(farm.q.some(q=>q.k==='agricultureII'),'AI failed to invest its reserved price in crop rotation')
 assert(p.stock.every(v=>v===0),'Research must pay its exact ordinary price')
}
console.log('Pass: mature-city research reserve uses normal purchase price')

// A mature city's old market can be surrounded by buildings. After failed
// routes the next market must be a new anchor instead of repeating forever.
{
 const w=start({seed:15,conquest:false,peace:true}),p=w.players[1]
 w.land.fill(1);p.era=2
 for(let i=0;i<30;i++)w.add(1,'worker',p.origin.x-6+i%6,p.origin.y-6+Math.floor(i/6))
 const m=w.add(1,'market',p.origin.x-10,p.origin.y+10)
 w.recount();w.ai(p);p.stock.fill(20000)
 p.mind.trade={tries:3};w.tick=6000
 const site=w.site.bind(w);w.site=(k,a,i)=>k==='market'&&site(k,a,i)
 // A congested ring leaves no free two-tile road exit.
 for(let y=Math.floor(m.y)-4;y<=Math.floor(m.y)+4;y++)for(let x=Math.floor(m.x)-4;x<=Math.floor(m.x)+4;x++)if(Math.abs(x-m.x)>2||Math.abs(y-m.y)>2)w.block[cell(x,y)]=m.id
 w.layoutChanged()
 assert(!roadway(w,p,m,{x:m.x+40,y:m.y,size:4,span:4}),'fixture market is not boxed in')
 p.mind.towns=[{x:p.origin.x,y:p.origin.y,open:true}]
 w.ai(p)
 assert(w.ids[p.mind.trade.b]?.k==='market'&&p.mind.trade.b!==m.id,'boxed-in city market prevented a new freight anchor')
}
console.log('Pass: congested city finds a fresh freight anchor')

// ---- One long skirmish on each side of a difficulty setting ----------------
const grown={}
for(const hard of [false,true]){
 const w=start({conquest:false,peace:true,hard,map:0,seed:15}),p=w.players[1]
 // Workers build and gather at a quarter of the old pace (was 4200 ticks).
 run(w,16800)
 const own=mine(w),city=own.filter(a=>a.b&&!a.build&&!types[a.k].surface)
 if(process.env.SHOW)console.log('DBG',hard,'era',p.era,'workers',own.filter(u=>u.k==='worker').length,'city',city.length,JSON.stringify(p.sites),'flow',p.flow,'sold',w.market.sold,'tech',!!p.tech.agricultureII,!!p.tech.tools)
 assert.equal(p.era,2)
 assert(own.filter(u=>u.k==='worker').length>=45,'too few workers')
 assert(city.length>=45,'small city: '+city.length)
 assert(p.sites.office>=4&&p.sites.farm>=2&&p.sites.field>=8)
 assert(p.sites.market&&p.sites.refinery&&p.flow>0,'no oil')
 assert(w.market.sold.some(n=>n>0),'never sold at the market')
 assert(p.tech.agricultureII,'no crop rotation')
 assert(p.sites.university,'no completed university')
 assert(p.tech.tools,'no Logistics research')
 assert(p.stock.every(n=>n>=0)&&p.used<=p.cap)
 assert.equal(p.mind.events.length,0,'Peaceful planned an attack')
 assert(!fighters(w).some(u=>gap(u,w.players[0].origin)<30))
 grown[hard]={workers:own.filter(u=>u.k==='worker').length,w,p}
}
assert(grown.true.workers>grown.false.workers+8,'Veteran should out-build Standard')
{
 // Let the same city go on: more towns and a working trade road.
 const {w,p}=grown.false
 let paid=0
 for(let i=0;i<10400&&!(paid&&p.mind.towns.length>1);i++){
  const load=new Map(mine(w).filter(u=>u.trade?.load).map(u=>[u.id,u.trade.load]))
  w.step()
  for(const [id,n] of load)if(w.ids[id]?.trade&&!w.ids[id].trade.load)paid+=n
 }
 assert(p.mind.towns.length>1,'never founded a second town')
 assert(paid>0,'no Steel came home by truck')
 const [a,b]=[w.ids[p.mind.trade.a],w.ids[p.mind.trade.b]]
 assert(gap(a,b)>=20&&mine(w).filter(u=>u.k==='trade').length>1)
}
console.log('Pass: growing cities, research, market, oil, second town, trade road and difficulty')

// A road keeps to open ground and arrives in straight legs.
{
 const w=start({peace:true})
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0)
 // 4 x 4 markets on the even road grid.
 const a=w.add(1,'market',82,82),b=w.add(1,'market',112,82)
 for(let y=72;y<90;y++)w.block[95+w.n*y]=a.id
 const path=roadway(w,w.players[1],a,b)
 assert(path&&path.cells.every(j=>!w.block[j]))
 assert(path.legs.length<=6&&path.fresh===path.cells.length)
}

// ---- Emergencies -----------------------------------------------------------
{
 // The headquarters is hit with raiders beside it: repair it and fight.
 const w=start(),p=w.players[1]
 run(w,19)
 p.hq.hp*=.5;p.hq.hit=w.tick
 for(let i=0;i<4;i++)w.add(0,'rifle',p.hq.x-9+i,p.hq.y-8)
 w.recount();w.step()
 assert(p.mind.threats.length>=3)
 assert(p.respond>w.tick&&mine(w).some(a=>a.job==='advance'))
 assert(!p.mind.op,'Local defense started an offensive')
 run(w,200)
 assert(!mine(w,0).some(u=>u.k==='rifle'&&gap(u,p.hq)<12),'raiders survived')
 run(w,200)
 assert(p.hq.hp>p.hq.max*.6,'headquarters left damaged')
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
 assert.equal(p.flow,1,'only the seep of a spent field')
 run(w,20)
 assert(mine(w).some(a=>a.k==='camp'&&a.q.length),'infantry should not wait for oil')
 assert(!worker.cargo||worker.job==='return'&&types[w.ids[worker.target].k].b)
}
{
 // A builder is called away. Somebody else finishes the site.
 const w=start()
 run(w,40)
 const site=mine(w).find(a=>a.build&&!types[a.k].surface)
 assert(site)
 for(const u of mine(w))if(u.job==='build')w.idle(u)
 run(w,20)
 assert(!site.build||mine(w).some(a=>a.job==='build'&&a.target===site.id))
}
{
 // Reproduce a factory jam without waiting for hundreds of troops to train.
 const w=start({peace:true}),p=w.players[1]
 const mill=mine(w).find(a=>a.k==='mill'),tanks=[]
 for(let x=-9;x<=9;x+=2)for(let y=-9;y<=9;y+=2)tanks.push(w.add(1,'tank',mill.x+x,mill.y+y))
 w.recount()
 assert.equal(w.spawn(mill,'tank'),null)
 mill.q.push({k:'tank',left:0,serial:1})
 w.ai(p)
 const staged=tanks.filter(a=>a.job==='advance')
 assert(staged.length>0&&staged.length<=22)
 assert(!p.mind.op)
}
// Every purchase at the market is a normal, paid trade.
{
 const w=start({peace:true}),p=w.players[1]
 const market=w.add(1,'market',150.5,150.5)
 for(const u of mine(w))if(u!==p.hq&&u!==market)u.hp=0
 w.recount();p.hq.build=1
 const total=()=>p.stock.slice(0,4).reduce((a,b)=>a+b,0)
 p.stock=[2600,1900,0,0,0]
 w.ai(p)
 assert(p.stock[4]>0&&p.stock[0]<2600&&total()<4500)
 assert(w.market.price[0]<BASE[0])
 p.stock=[500,400,0,300,1000]
 const cost=quote(w.market,2).buy
 w.ai(p)
 assert(p.stock[2]>=100&&p.stock[4]<=1000-cost)
 market.build=10
 const before=p.stock.slice()
 w.ai(p)
 assert.deepEqual(p.stock,before,'an unfinished market trades nothing')
}
// A crew that walks far for steel gets a mining camp beside the ore.
{
 const w=start({peace:true}),p=w.players[1],pos={x:139,y:123}
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.layoutChanged()
 for(const a of w.objs)if(a.i<0)a.hp=0
 for(const u of mine(w))w.idle(u)
 const workers=mine(w).filter(a=>a.k==='worker')
 while(workers.length<12)workers.push(w.add(1,'worker',pos.x-6,pos.y+workers.length*.5))
 for(let i=0;i<8;i++){
  const source=i<4?w.node(pos.x+i,pos.y,2):null
  if(source)for(const u of workers.slice(i*2,i*2+2))w.order(u,source.x,source.y,source)
 }
 w.recount()
 p.stock=[500,1000,500,0,500]
 w.ai(p)
 const site=mine(w).find(a=>a.k==='mine')
 assert(site&&site.build&&gap(site,pos)<9)
}
console.log('Pass: defense, repairs, oil loss, abandoned sites, jams, legal trades and mining camps')

// ---- What it knows ---------------------------------------------------------
{
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,far=w.add(0,'heavyTank',60.5,70.5),near=w.add(0,'arty',p.hq.x-12,p.hq.y-12)
 w.recount();w.ai(p)
 assert(m.known.has(near.id)&&!m.known.has(far.id),'saw through the fog')
 assert(m.threats.some(e=>e.id===near.id))
 // Out of sight, it keeps the last place it saw and nothing newer.
 const last={...m.known.get(near.id)}
 near.x=70;near.y=60
 w.ai(p)
 assert.deepEqual([m.known.get(near.id).x,m.known.get(near.id).y],[last.x,last.y])
 assert(m.known.get(near.id).lost)
 assert.equal([...garrison(w,m,far,8)].length,0)
}
// The mix follows what scouts have seen, by role and never by nation.
{
 const w=start({seed:5}),p=w.players[1]
 run(w,20);p.era=2
 w.add(1,'armory',p.hq.x-20,p.hq.y-12)
 p.tech.sensors=p.tech.guns=true
 const shares=kinds=>{
  const m=p.mind
  m.known.clear()
  let id=1e6
  for(const [k,n] of Object.entries(kinds))for(let i=0;i<n;i++)m.known.set(++id,{id,k,i:0,x:20,y:20,hp:types[k].hp,t:w.tick,b:types[k].b})
  p.stock=[9000,9000,9000,9000,9000]
  w.recount();w.ai(p)
  const of=test=>[...m.plan].reduce((n,[k,v])=>n+(test(types[k])?v:0),0)
  // Artillery is armored but no answer to tanks: it shells from afar.
  return {air:of(d=>d.anti&&!d.air),armor:of(d=>d.k==='rocket'||d.armor&&!d.splash||d.air||d.against==='armor'),foot:of(d=>d.against==='foot'||d.splash)}
 }
 const planes=shares({jet:9,bomber:6,apache:8}),tanks=shares({tank:24,heavyTank:10}),infantry=shares({rifle:60,mg:12})
 assert(planes.air>tanks.air*1.5&&planes.air>infantry.air,'no answer to aircraft')
 assert(tanks.armor>infantry.armor,'no answer to armor')
 assert(infantry.foot>planes.foot,'no answer to infantry')
 // A reported game defense still changes the composition, beyond the
 // hypothetical city-defense prior already counted in every matchup.
 const fortified=shares({rifle:60,mg:12,guard:4})
 assert(fortified.armor>infantry.armor,'scouted defenses make no difference')
}
{
 const air=new Map([['jet',1],['apache',1]]),foot=new Map([['rifle',1]])
 assert(rating('aa',air)>rating('tank',air)&&rating('manpad',air)>rating('mortar',air))
 assert.equal(rating('manpad',foot),0)
 assert(rating('mg',foot)>rating('rocket',foot))
 assert(odds(force([{k:'tank'},{k:'tank'}]),force([{k:'rifle'}]))>1)
 assert(odds(foot,new Map([['tank',2]]))<1)
}
{
 // A quiet route goes round a strongpoint the scouts have reported.
 const w=start({peace:true}),p=w.players[1]
 run(w,20)
 w.land.fill(1);w.block.fill(0);w.layoutChanged()
 const m=p.mind,from={x:50,y:100},to={x:150,y:100},post={x:100,y:100}
 const direct=corridor(w,p,m,from,to,{careful:5})
 for(let i=0;i<5;i++)m.known.set(i-9,{id:i-9,k:'fort',i:0,b:true,...post,hp:1,t:w.tick})
 const sly=corridor(w,p,m,from,to,{careful:5})
 const clearance=path=>Math.min(...path.map(v=>gap(v,post)))
 assert(direct.reached&&sly.reached)
 assert(clearance(direct)<8&&clearance(sly)>12)
}
console.log('Pass: fog of war, last known positions, counters and quiet routes')

// ---- How it fights ---------------------------------------------------------
{
 const w=new World({players:[{civ:0,bot:true},{civ:1,bot:true}],seed:31,map:0,hard:true})
 const orders=[],order=w.command.bind(w)
 w.command=(i,c)=>{
  const m=w.players[i].mind
  if(m?.op&&c.kind==='go'&&c.ids.length>12)orders.push({i,stage:m.op.stage,n:c.ids.length,tick:w.tick,ids:c.ids})
  order(i,c)
 }
 const seen=type=>w.players.flatMap(p=>p.mind?.events.filter(e=>e[1]===type)||[])
 while(w.tick<28800&&w.win===-1&&!(seen('assault').length&&seen('raid').length&&seen('withdraw').length))w.step()
 const attacks=seen('offensive'),raids=seen('raid')
 assert(attacks.length&&seen('assault').length,'never attacked')
 assert(attacks.every(e=>e[2]>=14),'sent a trickle: '+attacks.map(e=>e[2]))
 assert(raids.length&&raids.every(e=>e[2]>=5&&e[2]<=9),'no small task force')
 assert(attacks[0][0]>=1800,'attacked before anyone had a city')
}
{
 // A beaten army goes home instead of dying to the last man.
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,squad=[]
 for(let i=0;i<6;i++)squad.push(w.add(1,'rifle',90+i,100))
 for(let i=0;i<20;i++)w.add(0,'tank',93+i%5*2,106+Math.floor(i/5)*2)
 for(const [i,u] of squad.entries()){let r=0;while(!w.free(Math.floor(u.x),Math.floor(u.y))&&r++<30)u.x+=1}
 m.op={stage:'assault',victim:0,at:{...w.players[0].origin},form:{x:90,y:100},ids:squad.map(u=>u.id),start:30,t:w.tick,ordered:w.tick}
 w.recount();w.ai(p)
 assert.equal(m.op?.stage,'withdraw')
 assert(squad.some(u=>u.job==='move'&&gap(u.dest,m.stage)<14))
}
{
 // More computer players share a smaller simulation budget between them.
 const w=n=>({pop:2000,players:Array.from({length:n},()=>({bot:true}))})
 assert.deepEqual([2,4,6,8,10,12].map(n=>ceiling(w(n))),[500,400,300,240,200,170])
 assert.equal(ceiling({...w(2),pop:75}),75)
 const field=expected({tick:0,players:[]},{known:new Map(),strength:20,keen:false},{era:1})
 assert(field.size>3,'expects something even before scouting')
}
console.log('Pass: massed offensives, small raids, timely retreat and lobby population limits')

// A sealed crossing leaves a bot on its own bank. After a short retry
// window it can work a different patch with a reachable drop-off. A
// loaded worker cut off from its depot keeps the cargo for recovery.
{
 const w=start({peace:true,conquest:false}),p=w.players[1]
 const n=w.n
 const cut=90
 const others=w.players.map(a=>a.hq)
 p.hq.x=73.5;p.hq.y=101.5
 w.ids=Object.fromEntries(others.map(a=>[a.id,a]))
 w.owned=others.slice();w.objs=others.slice()
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0)
 for(const a of others)w.footprint(a,j=>{w.block[j]=a.id})
 for(let y=0;y<n;y++)w.land[cut+y*n]=0
 w.layoutChanged()
 const depot=w.add(1,'lumber',83,101)
 const stranded=w.add(1,'worker',85.5,101.5)
 const loaded=w.add(1,'worker',96.5,101.5)
 const remote=w.node(97,104,1)
 p.stock.fill(0)
 w.recount()
 w.order(stranded,remote.x,remote.y,remote)
 loaded.cargo=14;loaded.carry=1
 run(w,120)
 assert.equal(stranded.job,'blocked','keep retrying if there is no alternative')
 assert.equal(loaded.job,'blocked')
 assert.equal(loaded.cargo,14)
 const local=w.node(83,97,1)
 run(w,1680)
 assert.equal(stranded.task?.x,local.x)
 assert.equal(stranded.source,local.id)
 assert(p.delivered[1]>0,'cut-off crew did not resume delivering Timber')
 assert.equal(loaded.job,'blocked')
 assert.equal(loaded.cargo,14)
 // The computer spends as it earns: count what came in, not what is left.
 const income=p.record.income
 w.land[cut+101*n]=1
 w.layoutChanged()
 run(w,110)
 assert.equal(loaded.cargo,0)
 assert(p.record.income>=income+14)
}
console.log('Pass: empty-handed bot crews find reachable work; isolated loads survive until delivery')

// Strike orders can start during takeoff, in the hangar or in flight.
// Fuel, fog and competing jobs still limit which aircraft can be sent.
{
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,{x,y}=p.hq,base=w.add(1,'airport',x+13,y)
 const bomber=w.spawn(base,'bomber'),jet=w.spawn(base,'jet'),heavy=w.spawn(base,'heavyBomber')
 const transport=w.spawn(base,'airlift'),radar=w.spawn(base,'awacs'),low=w.spawn(base,'cas')
 const fighter=w.spawn(base,'fighter'),second=w.spawn(base,'fighter'),third=w.spawn(base,'fighter')
 Object.assign(bomber,{inside:0,landed:false,flight:'airborne',fuel:MAX_FUEL-50,x:x+11,y:y+7})
 Object.assign(jet,{inside:0,landed:true,flight:'takeoff',fuel:MAX_FUEL,x:x+13,y:y+2})
 base.strip=jet.id
 Object.assign(low,{inside:0,landed:false,flight:'airborne',fuel:140,x:x+9,y:y-3})
 transport.resumeFlight={x:x+40,y:y+5,attack:false}
 const refinery=w.add(0,'refinery',x+16,y+12)
 const guard=w.add(0,'sam',x+16,y+17),extra=w.add(0,'sam',x+19,y+15)
 const raid=w.add(0,'apache',x+2,y+5)
 m.raidAt=w.tick+300
 w.recount();w.ai(p)
 assert(m.sighted.some(e=>e.id===refinery.id),'fixture must scout the refinery')
 assert(m.threats.some(e=>e.id===raid.id),'fixture must report the home raid')
 assert.equal(fighter.resumeFlight?.target,raid.id)
 assert.equal(second.resumeFlight?.target,raid.id)
 assert.equal(third.resumeFlight,undefined)
 assert(!m.events.some(e=>e[1]==='air strike'),'two SAMs should deter three available strike aircraft')

 guard.hp=extra.hp=0
 w.recount();w.ai(p)
 assert.equal(bomber.target,refinery.id,'airborne bomber was left behind')
 assert.equal(jet.target,refinery.id,'departing strike fighter was left behind')
 assert.equal(heavy.resumeFlight?.target,refinery.id,'hangared heavy bomber never got a target')
 assert.equal(radar.resumeFlight,undefined)
 assert.deepEqual(transport.resumeFlight,{x:x+40,y:y+5,attack:false})
 assert.equal(low.job,'idle','low-fuel aircraft was sent to strike')
 assert.equal(third.resumeFlight,undefined,'too many fighters assigned to one attacker')
 assert(m.events.some(e=>e[1]==='air strike'&&e[2]===3&&e[3]==='refinery'))
 recall(w,bomber)
 assert.equal(bomber.job,'fuel')
 assert(!bomber.resumeFlight,'the next bot mission needs a fresh decision')
}
{
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,{x,y}=p.hq,base=w.add(1,'airport',x+12,y)
 const wing=['bomber','cas','jet'].map(k=>w.spawn(base,k))
 const post=w.add(0,'refinery',x-42,y-22)
 const past={x:post.x,y:post.y}
 const ghost=w.add(0,'worker',x-21,y-30)
 m.known.set(ghost.id,{id:ghost.id,k:ghost.k,i:0,x:ghost.x,y:ghost.y,t:w.tick-1,lost:true})
 m.known.set(post.id,{id:post.id,k:post.k,i:0,b:true,...past,t:w.tick-10})
 m.raidAt=w.tick+300
 w.recount();w.ai(p)
 assert(!m.sighted.some(e=>e.id===post.id||e.id===ghost.id))
 for(const u of wing)assert.deepEqual(u.resumeFlight,{...past,target:0,attack:true})
}
console.log('Pass: selective air strikes, fuel reserves, fog-safe targets and fighter interception')

// Separate an air raid from a surface threat, including aircraft on the
// ground. An interceptor with only an air weapon leaves local workers alone.
for(const kind of ['apache','fighter','landing jet','tank and helicopter']){
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,{x,y}=p.hq
 const armor=w.add(1,'tank',x+3,y+2),sam=w.add(1,'manpad',x+4,y+2)
 const worker=w.add(1,'worker',x+4,y+3)
 const k=kind==='fighter'?'fighter':kind==='landing jet'?'jet':'apache'
 const threat=w.add(0,k,x+5,y+3)
 if(kind==='landing jet')threat.landed=true
 if(kind==='tank and helicopter')w.add(0,'tank',x+6,y+3)
 // Preserve a current advance through the response, and isolate the local
 // response from regular muster orders and the next planned campaign.
 for(const u of mine(w))if(!u.b&&u.k!=='worker'&&u!==armor&&u!==sam)u.hp=0
 w.order(armor,x-12,y,null,true)
 p.next=Infinity;p.respond=0
 const calls=[],command=w.command.bind(w)
 w.command=(i,c)=>{if(i===1&&c.kind==='go')calls.push(c);return command(i,c)}
 w.recount();w.ai(p)
 assert(m.threats.some(e=>e.id===threat.id),kind)
 const sent=u=>calls.some(c=>c.ids.includes(u.id))
 assert.equal(sent(armor),kind==='landing jet'||kind==='tank and helicopter',kind)
 assert.equal(sent(sam),kind!=='landing jet',kind)
 assert.equal(worker.fled>w.tick,kind!=='fighter',kind)
 if(!sent(armor))assert.deepEqual(armor.dest,{x:x-12,y})
}

{
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,{x,y}=p.hq
 const tank=w.add(1,'tank',x-38,y-4),base=w.add(1,'airport',x+12,y),interceptor=w.spawn(base,'fighter')
 m.stage={x:x-40,y:y-4}
 m.op={stage:'march',victim:0,at:{x:x-62,y:y-22},form:{x:x-62,y:y-22},ids:[tank.id],start:1,t:w.tick,due:w.tick+500}
 for(const mob of mine(w))if(mob!==tank&&mob!==interceptor&&!mob.b&&mob.k!=='worker')mob.hp=0
 const raid=w.add(0,'apache',x+4,y+4)
 p.respond=0
 w.recount();w.ai(p)
 assert(m.threats.some(e=>e.id===raid.id))
 assert.equal(interceptor.resumeFlight?.target,raid.id)
 assert.equal(m.op.stage,'march','an air raid recalled a ground offensive that could not fight it')
}

{
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,{x,y}=p.hq,garrison=w.add(0,'camp',x+11,y+4)
 const guard=w.add(0,'rifle',x+10,y+4)
 w.recount();w.ai(p)
 assert(m.sighted.some(e=>e.id===garrison.id))
 assert(m.sighted.some(e=>e.id===guard.id)&&!m.threats.some(e=>e.id===guard.id))
 p.hq.hit=w.tick
 guard.x=x+5
 w.recount();w.ai(p)
 assert(m.threats.some(e=>e.id===guard.id),'a known garrison should not mask an active attack')
}


{
 class KnownContacts extends Map{
  scans=0
  values(){this.scans++;return super.values()}
 }
 const w=start(),p=w.players[1]
 run(w,20)
 const m=p.mind,{x,y}=p.hq
 m.known=new KnownContacts(m.known)
 for(let i=0;i<240;i++)w.add(0,'rifle',x+3+(i%24)*.2,y+3+Math.floor(i/24)*.2)
 for(let i=0;i<30;i++)w.add(0,'home',x+21+(i%6)*.5,y+16+Math.floor(i/6)*.5)
 w.recount();w.ai(p)
 assert.equal(m.threats.length,240)
 assert(m.known.scans<120,'every attacker rescanned the known city')
}
// Fliers with only air-to-air weapons should not stall the builders.
for(const k of ['fighter','apache']){
 const w=start(),p=w.players[1]
 run(w,20)
 const {x,y}=p.hq
 p.hq.hp*=.5;p.hq.hit=w.tick
 const threat=w.add(0,k,x+5,y+3)
 for(const u of mine(w))if(u.k==='worker')w.idle(u)
 w.recount();w.ai(p)
 assert(p.mind.threats.some(e=>e.id===threat.id))
 const repair=mine(w).some(u=>u.k==='worker'&&u.job==='build'&&u.target===p.hq.id)
 assert.equal(repair,k==='fighter','city repair responded incorrectly to '+k)
}
console.log('Pass: bot defense and repairs distinguish air weapons, ground threats and dense contacts')

// A raid at the opening well must not shut down repairs across the map.
// Leave the cut within reach of the raiders alone while fixing the other.
{
 const w=start(),p=w.players[1],seat=p.id
 const halls=w.players.map(a=>a.hq)
 w.owned=halls.slice();w.objs=halls.slice();w.ids=Object.fromEntries(halls.map(a=>[a.id,a]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const hall of halls)w.footprint(hall,j=>w.block[j]=hall.id)
 w.layoutChanged()
 p.stock.fill(5000)
 const split=(x,y)=>{
  assert(reserve(w,x,y))
  const pad=w.reserves.get(cell(x,y)),pump=w.add(seat,'oil',pad.x,pad.y)
  const refinery=w.add(seat,'refinery',x+10.5,y+.5)
  const route=plan(w,seat,cell(pump.x,pump.y),cell(refinery.x,refinery.y))
  assert(route.length>=3)
  const pipes=route.map(j=>{const a=point(j);return w.add(seat,'pipe',a.x,a.y)})
  const cut=pipes[1]
  return {pad,pump,cut}
 }
 const near=split(171,146),far=split(171,176)
 p.pad=near.pad
 const tank=w.add(0,'tank',near.cut.x,near.cut.y+4)
 tank.stance='passive'
 const worker=w.add(seat,'worker',far.cut.x,far.cut.y+4)
 refresh(w)
 assert(near.pump.linked&&far.pump.linked)
 near.cut.hp=far.cut.hp=0
 w.tick=40;w.recount();w.step();refresh(w);w.ai(p)
 assert(p.mind.threats.some(a=>a.id===tank.id),'the raid must be in sight')
 assert(w.fields[cell(far.cut.x,far.cut.y)],'safe remote repair was skipped during a local raid')
 assert.equal(w.fields[cell(near.cut.x,near.cut.y)],0,'the bot sent a worker under fire')
 assert.equal(worker.job,'build')
 tank.hp=0
 for(let t=0;t<650&&!near.pump.linked;t++)w.step()
 assert(near.pump.linked&&far.pump.linked,'both networks should deliver oil once the raid is over')
}
console.log('Pass: bot oil repairs continue in safe districts during a raid')

// An allied scout can supply the last stretch of vision. The operator
// shares target reservations with allies and should leave the market alone.
for(const expected of ['tank','arty',null]){
 const w=start({players:[{civ:0},{civ:1,bot:true,team:1},{civ:2,team:1}]}),p=w.players[1]
 const operator=w.add(1,'operator',105.5,105.5)
 const tank=w.add(0,'tank',121.5,105.5),arty=w.add(0,'arty',124.5,108.5)
 const market=w.add(0,'market',122.5,102.5)
 if(expected){
  w.add(2,'scout',126.5,105.5)
  if(expected==='arty'){
   const drone=w.add(2,'fpv',117.5,105.5)
   drone.lock=tank.id
  }
 }
 w.recount();w.ai(p)
 assert.equal(p.mind.sighted.some(a=>a.id===tank.id),Boolean(expected),'fixture must distinguish team sight from fog')
 assert.equal(w.ids[operator.target]?.k??null,expected)
 if(expected){
  w.idle(operator);tank.hp=arty.hp=0
  w.recount();w.ai(p)
  assert(p.mind.sighted.some(a=>a.id===market.id))
  assert.notEqual(operator.target,market.id,'opportunistic drone order targeted a market')
 }
}
console.log('Pass: drone operators use team sightings and split live strikes')
