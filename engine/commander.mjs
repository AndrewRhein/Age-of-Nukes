import {scout,objective} from './recon.mjs'
import {ferry} from './landings.mjs'
// Solo computer player. All spending and combat orders use the normal
// command path. A planning pass happens every two seconds of match time.
import {types,price,sight} from './roster.mjs'
import {requirement,tier,tierKey} from './rules.mjs'
import {maintain,restoreSupply} from './oil.mjs'
import {blastRadius} from './strategic.mjs'
import {regions} from './regions.mjs'
import {available} from './airfields.mjs'
import {buildDistance} from './construction.mjs'
import {access,fieldOwner,sourceFor,dropFor,deliver} from './economy.mjs'
import {quote} from './market.mjs'
const BOT_POP=500

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const affordable=(p,k)=>price(p,k).every((v,i)=>p.stock[i]>=v)
// Preserve the next epoch's building materials once oil is flowing.
const advancing=(w,p)=>p.sites.hq&&p.era===1&&p.fresh&&w.tick>=(w.room.conquest?480:1220)&&!p.hq.q.some(q=>q.k==='avi')
const eatsReserve=(p,k)=>types.avi.cost.some((cost,r)=>r>0&&(types[k].cost[r]||0)>0&&p.stock[r]-types[k].cost[r]<cost)
const extracting=u=>u.job==='gather'||u.job==='return'
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const nearest=(list,origin)=>list.reduce((best,a)=>!best||sq(a,origin)<sq(best,origin)?a:best,null)

// Select a new source only when there is a vacant job. Do not send a
// loaded worker to gather something else before delivering their cargo.
function balance(w,p,workers){
 const weight=[5,2,3]
 if(p.stock[0]<350)weight[0]+=4
 if(p.stock[1]<260)weight[1]+=4
 if(p.sites.oil&&!p.sites.refinery&&p.stock[1]<types.refinery.cost[1]+30)weight[1]+=5
 if(p.stock[2]<350)weight[2]+=4
 if(p.stock[3]<90&&!p.fresh)weight[0]+=2
 const counts=[0,0,0],assigned=new Map()
 const idle=[]
 for(const u of workers){
  if(u.job==='idle'&&u.cargo)deliver(w,u)
  if(extracting(u)){
   counts[u.resource]++
   assigned.set(u.source,(assigned.get(u.source)||0)+1)
  }else if(u.job==='idle'&&!u.cargo)idle.push(u)
 }
 const targets=weight.map(v=>v*(idle.length+counts.reduce((a,b)=>a+b,0))/weight.reduce((a,b)=>a+b,0))
 const deficit=r=>targets[r]-counts[r]
 // Prefer short hauls and spread workers across the available deposits.
 // Remote collection camps extend the working district without sending
 // every idle worker across the map or through a hostile gate.
 const drops=[0,1,2].map(r=>w.owned.filter(o=>dropFor({i:p.id,carry:r},o)))
 const sources=[[],[],[]]
 for(const a of w.objs){
  const r=a.r
  if(r===undefined||!sourceFor({i:p.id,resource:r},a))continue
  let haul=Math.sqrt(sq(a,p.hq))
  for(const d of drops[r])haul=Math.min(haul,distance(a,d))
  if(haul<=55)sources[r].push({a,haul})
 }
 function send(u,r){
  if(!drops[r].some(d=>access(w,u,d)))return false
  let best=null,score=Infinity
  for(const {a,haul} of sources[r]){
   const crowd=assigned.get(a.id)||0
   if(a.k==='field'?fieldOwner(w,a)||crowd:crowd>=4)continue
   const rank=haul*2+distance(a,u)*.35+crowd*5
   if(rank<score&&access(w,u,a)){best=a;score=rank}
  }
  if(!best)return false
  w.order(u,best.x,best.y,best)
  assigned.set(best.id,(assigned.get(best.id)||0)+1);counts[r]++
  return true
 }
 for(const u of idle){
  for(const r of [0,1,2].sort((a,b)=>deficit(b)-deficit(a)))if(send(u,r))break
 }
 // Limit transfers to one every four seconds to prevent oscillation.
 if(w.tick%40)return
 const [to,,from]=[0,1,2].sort((a,b)=>deficit(b)-deficit(a))
 if(deficit(to)<.8||deficit(from)>-.8||counts[from]<2)return
 const u=workers.find(a=>a.resource===from&&a.job==='gather'&&!a.busy&&!a.cargo)
 if(u)send(u,to)
}

function develop(w,p,own,workers,sites,count){
 const hands=workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job))
 // A displaced crew may be holding loads with no surviving drop point.
 if(!hands.length&&!p.sites.hq)hands.push(...workers.filter(u=>u.job==='blocked'))
 if(!hands.length)return
 const buildJobs=workers.filter(u=>u.job==='build')
 const covered=new Set(buildJobs.flatMap(u=>[u.target,...u.follow||[]]))
 // Sealed foundations must not consume every planning pass. Reconsider
 // them when a gate opens or another worker can reach the far side.
 // Long lots can have a nearby end even when their center is far away.
 const builderFor=site=>{
  const reach=u=>buildDistance(site,u.x,u.y)
  return hands.filter(u=>access(w,u,site,buildDistance))
   .sort((a,b)=>reach(a)-reach(b)||sq(a,site)-sq(b,site))[0]
 }
 for(const unfinished of [true,false])for(const a of sites){
  if(covered.has(a.id)||Boolean(a.build)!==unfinished)continue
  if(!unfinished&&(a.hp>=a.max*.72||['pipe','field'].includes(a.k)))continue
  const u=builderFor(a)
  if(!u)continue
  w.order(u,a.x,a.y,a)
  return
 }
 if(buildJobs.length>=Math.max(1,Math.min(3,Math.floor(workers.length/4))))return
 const has=k=>count[k]||0
 const headroom=p.cap-p.used-p.pending+sites.reduce((n,a)=>n+(a.build?types[a.k].capacity||0:0),0)
 // Bots stop housing at 500 even when the match allows 2,000, so a
 // crowded lobby of computer players cannot outgrow the simulation.
 const housing=headroom<(w.room.conquest?15:6)&&p.cap<Math.min(w.pop??500,BOT_POP)
 const todo=[]
 if(housing||!has('home')&&!has('flats')){
  if(p.era&&p.stock[2]>=52&&p.stock[1]>=132)todo.push('flats')
  todo.push('home')
 }
 if(!has('camp'))todo.push('camp')
 if(!has('field'))todo.push('field')
 if(!has('farm'))todo.push('farm')
 if(w.islands&&!has('port'))todo.push('port')
 // If mining has slowed, exchange surplus goods rather than endlessly
 // waiting for a specialist or refinery. Keep an operating reserve for
 // construction and food; oil and taxes cannot be created by exchange.
 if((p.stock[2]<325&&p.stock[1]>650||has('oil')&&!has('refinery')&&p.stock[4]<types.refinery.cost[4])&&!has('market'))todo.unshift('market')
 const supply=sites.some(o=>['oil','refinery','pipe'].includes(o.k)&&o.build)
 if(!supply&&!todo.length&&restoreSupply(w,p,sites,hands))return
 if(p.era&&!p.fresh&&!supply&&!todo.length){
  const builder=nearest(hands,p.pad)
  if(maintain(w,p,own,builder)&&builder.job==='build')return
  if(has('oil')&&!has('refinery'))todo.push('refinery')
 }
 // Save for the first refinery instead of repeatedly buying small
 // buildings whenever timber arrives. Keep room for emergency housing.
 const saving=has('oil')&&!has('refinery')
 if(!has('guard'))todo.push('guard')
 if(p.era){
  // Public construction alerts give the defender time to prepare, even
  // when the actual launch site is still hidden under fog.
  if(p.era===2&&p.siloWarning&&sites.filter(a=>a.k==='samSite'&&sq(a,p.hq)<=144).length<2)todo.push('samSite')
  if(!has('office'))todo.push('office')
  if(!has('mill'))todo.push('mill')
  if(!has('armory'))todo.push('armory')
  if(!has('works'))todo.push('works')
  if(has('camp')<2&&p.used>30)todo.push('camp')
  // Add one barracks at a time, only after sustained recruitment.
  if(!w.room.peace&&p.era===2&&w.tick>=2400&&has('camp')>=2&&has('camp')<5&&
    headroom>=10&&p.stock[0]>has('camp')*800&&p.stock[4]>has('camp')*260&&
    p.stock[1]>400&&p.stock[2]>250&&sites.every(a=>a.k!=='camp'||!a.build&&a.q[0]?.left>0))
   todo.push('camp')
  if(!has('university'))todo.push('university')
  if(!has('airport')&&p.fresh&&p.stock[3]>=types.airport.cost[3]+types.jet.cost[3])todo.push('airport')
  if(!has('power')&&p.stock[3]>220)todo.push('power')
  if(!w.islands&&!has('port')&&w.tick%100===0)todo.push('port')
  if(p.era===2&&p.stock[4]>350){
   if(!has('research'))todo.push('research')
   if(!has('academy'))todo.push('academy')
  }
  if(has('office')<Math.min(5,has('flats'))&&p.stock[1]>300)todo.push('office')
  if(has('field')<Math.min(10,Math.floor(workers.length/2)))todo.push('field')
 }
 if(!has('hq'))todo.unshift('hq')
 for(const k of todo){
  if(advancing(w,p)&&!["home","flats","camp"].includes(k)&&eatsReserve(p,k))continue
  if(saving&&!['hq','home','flats','office','camp','refinery','farm','field','market'].includes(k))continue
  if(saving&&['camp','field'].includes(k)&&has(k))continue
  if(!affordable(p,k)||requirement(p,types[k],types))continue
  if(k==='refinery'&&!has('oil'))continue
  const origin=k==='hq'?(sites.find(a=>types[a.k].producer&&!a.build)||p.hq):
   sites.find(a=>a.k===({refinery:'oil',field:'farm',farm:'field'})[k])||p.hq
  const radius=k==='hq'?16:k==='samSite'?11:k==='port'?31:origin===p.hq?Math.min(30,15+Math.floor(p.used/26)):9
  for(let t=0;t<72;t++){
   const delta=()=>Math.floor(w.random()*(radius*2+1))-radius
   const s=w.snap(k,origin.x+delta(),origin.y+delta())
   if(k==='samSite'&&sq(s,p.hq)>144)continue
   if(!w.site(k,s))continue
   // Keep an access lane between large facilities and avoid sealing exits.
   if(k!=='port'&&sites.some(a=>!types[a.k].surface&&Math.abs(a.x-s.x)<((a.span||a.size)+(s.span||s.size))*.5+1&&Math.abs(a.y-s.y)<(a.size+s.size)*.5+1))continue
   const u=builderFor(s)
   if(!u)continue
   w.command(p.id,{kind:'build',ids:[u.id],what:k,x:s.x*100,y:s.y*100})
   return
  }
 }
}

// Build a drop point next to an active distant work site. Use the same
// placement and payment path as a player; no free depots or teleported cargo.
function expandCollection(w,p,workers,sites){
 if(advancing(w,p)||p.sites.oil&&!p.sites.refinery||p.stock[1]<220||workers.length<10||workers.filter(u=>u.job==='build').length>=2)return
 for(const r of [2,1]){
  const k=r===2?'mine':'lumber'
  if(p.stock[r]>(r===2?1100:800)||sites.filter(a=>a.k===k).length>=5||sites.some(a=>a.k===k&&a.build)||!affordable(p,k))continue
  const drops=sites.filter(a=>dropFor({i:p.id,carry:r},a))
  const active=workers.filter(u=>extracting(u)&&u.resource===r)
  let target=null,score=0
  for(const u of active){
   const a=w.ids[u.source]
   if(!sourceFor(u,a)||sq(a,p.hq)>70**2)continue
   const haul=Math.min(...drops.map(d=>distance(a,d)))
   if(haul<10)continue
   const peers=active.filter(v=>w.ids[v.source]&&sq(w.ids[v.source],a)<9**2).length
   const rank=haul*peers
   if(peers>=2&&rank>score){target=a;score=rank}
  }
  if(!target)continue
  const hands=workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job)&&access(w,u,target))
  if(!hands.length)continue
  const u=nearest(hands,target)
  for(let radius=2;radius<=7;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue
   const s=w.snap(k,target.x+dx,target.y+dy)
   if(!w.site(k,s)||!access(w,u,s)||sites.some(a=>!types[a.k].surface&&Math.abs(a.x-s.x)<((a.span||a.size)+(s.span||s.size))*.5+1&&Math.abs(a.y-s.y)<(a.size+s.size)*.5+1))continue
   w.command(p.id,{kind:'build',ids:[u.id],what:k,x:s.x*100,y:s.y*100})
   return
  }
 }
}

// Use the shared market like a player: sell surplus goods for Money, buy
// Steel with Money. At most two lots per planning pass, so a bot cannot
// crash or corner a price on its own. Oil and taxes are never created.
const KEEP=[1000,650,500,400],LEAN=[600,400,300,400]
function exchange(w,p,sites){
 const market=sites.find(a=>a.k==='market'&&!a.build)
 if(!market)return
 const trade=what=>w.command(p.id,{kind:'up',ids:[market.id],what})
 // The first refinery is bought mostly with Money. While saving for it,
 // nothing else spends Steel, so keep a leaner reserve.
 const saving=p.sites.oil&&!sites.some(a=>a.k==='refinery')
 const keep=saving?LEAN:KEEP
 const surplus=()=>[0,1,2].filter(r=>p.stock[r]>=keep[r]+100).sort((a,b)=>p.stock[b]-keep[b]-p.stock[a]+keep[a])[0]
 for(let i=0;i<2;i++){
  if(p.stock[2]<325&&p.stock[4]>=quote(w.market,2).buy+100&&!saving){trade('buy2');continue}
  // Spare Money covers a starving stockpile, keeping a cushion for research.
  const short=saving?undefined:[0,1,3].find(r=>p.stock[r]<150&&p.stock[4]>=quote(w.market,r).buy+600)
  if(short!==undefined){trade('buy'+short);continue}
  const r=surplus()
  if(r===undefined||r===2&&p.stock[2]<325)return
  if(p.stock[2]<325||saving||p.stock[r]>keep[r]*3)trade('sell'+r)
  else return
 }
}

function production(w,p,sites,count,workers){
 const queued=new Set(sites.flatMap(u=>u.q.map(v=>v.k)))
 function train(a,k){
  if(!a||a.hp<=0||a.build||a.q.length||!k)return false
  const d=types[k]
  if(!d||requirement(p,d,types)||!affordable(p,k))return false
  if(k!=="avi"&&advancing(w,p)&&eatsReserve(p,k))return false
  if(d.tech&&(p.tech[k]||queued.has(k)))return false
  if(!d.tech&&p.used+p.pending+(d.pop||1)>p.cap)return false
  w.command(p.id,{kind:'train',ids:[a.id],what:k,x:0,y:0})
  if(!a.q.length)return false
  queued.add(k)
  count[k]=(count[k]||0)+1
  return true
 }
 const wantWorkers=w.room.conquest?26:Math.min(24,15+5*p.era)
 if(workers.length<8)train(p.hq,'worker')
 if(!p.era&&w.tick>=380)train(p.hq,'ind')
 if(p.era===1&&w.tick>=(w.room.conquest?560:1480))train(p.hq,'avi')
 if(workers.length<wantWorkers)train(p.hq,'worker')
 const n=k=>count[k]||0
 const canAdvance=p.sites.hq&&p.era<2&&w.tick>(p.era?1000:200)
 const foodReserve=workers.length<8?96:canAdvance?types[p.era?'avi':'ind'].cost[0]:50
 const oilReserve=p.era===1?types.avi.cost[3]:p.era===2&&p.fresh&&!n('jet')&&!n('bomber')?
  types.jet.cost[3]+(n('airport')?0:types.airport.cost[3]):0
 const steelReserve=!p.fresh&&p.era?120:0
 // Upgrade one tier at a time. A second barracks keeps producing during research.
 function upgrade(a,k){
  const next=tier(p,k)+1
  return next<=p.era&&train(a,tierKey(k,next))
 }
 const rich=p.stock[3]>oilReserve+220
 const gear=p.stock[2]>steelReserve+175
 const order=['rocket','mg','rifle','rifle','mortar','manpad','rifle','rocket','rifle']
 for(const a of sites){
  if(a.build||a.q.length)continue
  switch(a.k){
   case 'camp':{
    if(p.stock[0]>foodReserve+270&&p.stock[4]>240&&upgrade(a,'rifle'))break
    if(p.stock[0]<foodReserve+36)break
    const k=order[p.recruit%order.length]
    const preferred=p.stock[2]>=steelReserve+(types[k].cost[2]||0)&&p.stock[0]>=foodReserve+types[k].cost[0]
    if(preferred&&train(a,k)||train(a,'rifle'))p.recruit++
    break
   }
   case 'research':
    if(gear&&p.stock[3]>oilReserve+100)train(a,'sensors')
    break
   case 'academy':
    if(p.era===2&&p.tech.sensors&&n('operator')<3&&p.stock[0]>foodReserve+150&&p.stock[4]>200)train(a,'operator')
    break
   case 'university':
    if(p.stock[0]>foodReserve+200&&gear&&p.stock[1]>300)train(a,'tools')
    break
   case 'armory':
    if(gear&&rich&&!train(a,'guns'))train(a,'armorTech')
    break
   case 'mill':{
    if(!gear||p.stock[3]<oilReserve+types.lightTank.cost[3])break
    if(rich&&p.stock[4]>300&&upgrade(a,'tank'))break
    const k=n('tank')>2*n('lightTank')?'lightTank':'tank'
    if(p.stock[3]>=oilReserve+types[k].cost[3]&&train(a,k))break
    train(a,'lightTank')
    break
   }
   case 'works':
    if(!gear||p.stock[3]<oilReserve+85)break
    if(rich&&p.stock[4]>450&&upgrade(a,'arty'))break
    if(n('aa')*3<n('arty')+n('mlrs'))train(a,'aa')
    else if(n('arty')+n('mlrs')<2+n('tank')&&!(rich&&n('arty')>2*n('mlrs')&&train(a,'mlrs')))train(a,'arty')
    break
   case 'airport':
    if(gear&&available(a)>0)train(a,n('jet')<=n('bomber')?'jet':'bomber')
    break
   case 'port':
    if(w.islands){
     // Establish an escort before spending the next berth on a transport.
     const escort=p.era?n('frigate')+n('ship')>0:n('boat')>=2
     if(!w.room.peace&&escort&&!n('landing')&&train(a,'landing'))break
     if(!p.era&&n('boat')<2&&gear)train(a,'boat')
     else if(p.era&&gear&&rich&&n('frigate')+n('ship')<6)train(a,n('ship')<n('frigate')?'ship':'frigate')
    }else if(gear&&rich&&n('frigate')<2)train(a,'frigate')
  }
 }
 // Buy at most one economic upgrade per decision after military spending.
 if(p.era&&w.tick>=(w.room.conquest?1100:2200)&&p.stock[0]>500&&p.stock[1]>400&&p.stock[4]>300){
  for(const a of sites){
   if(a.k==='refinery'&&!p.fresh)continue
   const k=types[a.k].train.find(key=>types[key].program&&!p.tech[key])
   if(k&&p.stock[2]>=types[k].cost[2]+110&&train(a,k))break
  }
 }
}

// A completed queue can wait for an open exit. Move a small group of
// our own idle troops to a local staging area, leaving defenders engaged
// with enemies, work crews and already moving units alone.
function relieve(w,p,own,troops){
 const jam=own.find(a=>a.b&&a.q[0]?.left===0&&['camp','academy','mill','works','hq'].includes(a.k))
 if(!jam)return
 const nearby=troops.filter(u=>!types[u.k].air&&!u.foe&&!u.escort&&!u.braced&&u.stance==='aggressive'&&u.job==='idle'&&sq(u,jam)<100)
 nearby.sort((a,b)=>sq(a,jam)-sq(b,jam)||a.id-b.id)
 if(!nearby.length)return
 const center=Math.sqrt(w.land.length)/2
 const facing=Math.atan2(center-jam.y,center-jam.x)
 for(let j=0;j<12;j++){
  const angle=facing+(j%2?1:-1)*Math.ceil(j/2)*Math.PI/6
  const x=Math.floor(jam.x+14*Math.cos(angle)),y=Math.floor(jam.y+14*Math.sin(angle))
  if(!w.free(x,y))continue
  w.command(p.id,{kind:'go',what:'box',attack:true,ids:nearby.slice(0,8).map(a=>a.id),x:x*100+50,y:y*100+50})
  return
 }
}

function operations(w,p,own){
 const troops=own.filter(a=>!a.b&&types[a.k].damage&&!types[a.k].civilian&&!types[a.k].sea&&!a.landed&&a.job==='idle')
 // Respond to recent damage in our own city without inspecting hidden enemies.
 const alarm=own.find(a=>(a.b||a.k==='worker')&&w.tick-(a.hit??-1000)<=30)
 if(alarm&&w.tick>=p.respond){
  const guard=troops.filter(u=>distance(u,alarm)<32).sort((a,b)=>sq(a,alarm)-sq(b,alarm)).slice(0,10)
  if(guard.length){
   w.command(p.id,{kind:'go',what:'staggered',attack:true,ids:guard.map(a=>a.id),x:alarm.x*100,y:alarm.y*100})
   p.respond=w.tick+50
  }
 }
 if(!alarm)relieve(w,p,own,troops)
 if(w.room.peace||w.tick<(w.room.conquest?w.room.hard?230:400:w.room.hard?700:1580))return
 if(w.islands)for(const boat of own)if(boat.k==='landing')ferry(w,p,boat,own)
 if(w.tick<p.next)return
 const base=p.hq.hp>0?p.hq:own.find(a=>a.b&&!a.build&&types[a.k].producer)
 if(!base)return
 if(w.islands){
  // Avoid sending land formations to unreachable bases. Air and naval
  // forces patrol the nearest sea approach using the same fogged intel.
  const target=objective(w,p,base)
  if(!target)return
  const fleet=own.filter(a=>types[a.k].sea&&types[a.k].damage&&a.job==='idle')
  const air=troops.filter(a=>types[a.k].air)
  if(!fleet.length&&!air.length)return
  for(const group of [fleet,air])if(group.length)w.command(p.id,{kind:'go',what:'staggered',attack:true,
   ids:group.map(a=>a.id),x:target.x*100,y:target.y*100})
  p.next=w.tick+(w.room.hard?240:360)
  return
 }
 const reserve=new Set()
 for(const k of ['rocket','manpad','rifle','mg']){
  const defender=troops.find(a=>a.k===k&&a.job==='idle'&&distance(a,base)<18)
  if(defender)reserve.add(defender)
 }
 const wave=troops.filter(a=>!reserve.has(a)&&a.job==='idle')
 if(wave.length<5)return
 const target=objective(w,p,base)
 if(!target)return
 // Alternate approaches on larger reinforcement waves. The waypoint is
 // derived from the known or planned objectives, never from hidden workers.
 p.waves??=0
 const flank=p.waves++%3
 let detachment=[]
 if(flank&&wave.length>=10){
  const side=flank===1?1:-1
  const offset=side*36/Math.max(1,distance(target,base))
  const x=Math.floor((target.x+base.x)/2-(target.y-base.y)*offset)
  const y=Math.floor((target.y+base.y)/2+(target.x-base.x)*offset)
  if(w.free(x,y)){
   const candidates=wave.filter(a=>['lightTank','tank','rifle','rocket','mg'].includes(a.k))
    .sort((a,b)=>types[b.k].speed-types[a.k].speed).slice(0,Math.floor(wave.length*.4))
   if(candidates.length>=3){
    detachment=candidates
    w.command(p.id,{kind:'go',what:'box',attack:true,ids:detachment.map(a=>a.id),x:x*100+50,y:y*100+50})
   }
  }
 }
 const flanking=new Set(detachment)
 const attack={kind:'go',what:'staggered',attack:true,x:target.x*100,y:target.y*100}
 w.command(p.id,{...attack,ids:wave.filter(a=>!flanking.has(a)).map(a=>a.id)})
 if(detachment.length)w.command(p.id,{...attack,queue:true,ids:detachment.map(a=>a.id)})
 p.next=w.tick+(w.room.hard?310:510)
}

// Public warnings are available to every commander. Keep evacuees
// out of the work and attack pools until the threat has passed.
function disperse(w,p,own){
 if(!w.strikes.length)return own
 const width=Math.sqrt(w.land.length),reserved=new Set()
 const cell=a=>Math.floor(a.x)+Math.floor(a.y)*width
 const clear=a=>w.strikes.every(s=>sq(s,a)>(blastRadius+1.5)**2)
 for(const u of own)if(u.evading&&u.job==='move'&&u.dest)reserved.add(cell(u.dest))
 return own.filter(u=>{
  const d=types[u.k]
  if(u.b||d.air||u.depth==='submerged')return true
  const danger=w.strikes.find(s=>sq(u,s)<(blastRadius+1)**2)
  if(!danger)return !w.strikes.some(s=>u.evading===s.end)
  const {labels}=regions(w,u,width,d.sea)
  const region=labels[cell(u)]
  if(u.job==='move'&&u.dest&&clear(u.dest)&&labels[cell(u.dest)]===region){
   u.evading=danger.end
   return false
  }
  const angle=sq(u,danger)<2?u.id*2.4:Math.atan2(u.y-danger.y,u.x-danger.x)
  for(let j=0;j<120;j++){
   const a=angle+((j%2?1:-1)*Math.ceil(j%24/2))*Math.PI/12
   const r=blastRadius+3+Math.floor(j/24)*2
   const x=Math.floor(danger.x+Math.cos(a)*r),y=Math.floor(danger.y+Math.sin(a)*r)
   const cell=x+y*width
   if(x<1||y<1||x>=width-1||y>=width-1||reserved.has(cell)||!labels[cell]||region&&labels[cell]!==region)continue
   if(!clear({x:x+.5,y:y+.5}))continue
   reserved.add(cell)
   w.command(p.id,{kind:'go',ids:[u.id],what:'line',x:x*100+50,y:y*100+50})
   u.evading=danger.end
   break
  }
  return false
 })
}

// Only commit the long reload to a contact actually spotted by our team.
// Let the operator move with the wave again while reloading.
function droneOrders(w,p,own){
 const claimed=new Set(own.filter(u=>u.k==='fpv').map(u=>u.lock))
 for(const u of own){
  if(u.k!=='operator')continue
  if(u.job==='attack'&&(u.drone||u.cd))w.idle(u)
  if(u.drone||u.cd||w.room.peace)continue
  let best=null,score=-Infinity
  for(const v of w.active){
   if(w.allied(v.i,u.i)||claimed.has(v.id)||!w.can(u,v)||w.gap(u,v)>types.operator.range)continue
   const rank=(['mlrs','arty','tank','heavyTank','sam'].includes(v.k)?5:types[v.k].armor?4:v.b?2:1)-distance(u,v)*.025
   if(rank<=score||!own.some(a=>!a.plan&&sq(a,v)<=sight(a,p)**2))continue
   best=v;score=rank
  }
  if(best){
   claimed.add(best.id)
   w.command(p.id,{kind:'go',ids:[u.id],what:'line',target:best.id,x:best.x*100,y:best.y*100})
  }
 }
}

// Park trained reserves on open ground outside the production district.
// Move only our idle recruits. Never push traffic blockers out of the way.
function muster(w,p,own){
 const width=Math.sqrt(w.land.length)
 const front=Math.atan2(width/2-p.hq.y,width/2-p.hq.x)
 const ids=[]
 for(const u of own){
  const d=types[u.k]
  if(u.b||d.air||d.sea||!d.damage||d.civilian||u.job!=='idle'||u.foe||u.escort||u.braced||u.stance!=='aggressive'||u.nextMuster>w.tick||sq(u,p.hq)>17**2)continue
  if(!u.home||!['camp','academy','mill','works'].includes(w.ids[u.home]?.k))continue
  ids.push(u.id)
  if(ids.length===10)break
 }
 if(!ids.length)return
 for(let i=0;i<24;i++){
  const a=front+((ids[0]+i*7)%19-9)*.13
  const r=21+(ids[0]+i)%7
  const x=Math.floor(p.hq.x+Math.cos(a)*r),y=Math.floor(p.hq.y+Math.sin(a)*r)
  if(x<3||y<3||x>=width-3||y>=width-3||!w.free(x,y))continue
  if(!own.every(u=>u.b||Math.abs(u.x-x)>1.6||Math.abs(u.y-y)>1.6))continue
  for(const id of ids)w.ids[id].nextMuster=w.tick+160
  w.command(p.id,{kind:'go',ids,what:'box',x:x*100+50,y:y*100+50})
  return
 }
}

export function commandBase(w,p){
 p.recruit??=0;p.respond??=0
 const own=w.active.filter(u=>u.i===p.id&&u.hp>0)
 const ready=disperse(w,p,own)
 const workers=ready.filter(u=>u.k==='worker')
 const sites=own.filter(u=>u.b),count={}
 for(const a of own){
  count[a.k]=(count[a.k]||0)+1
  for(const q of a.q)count[q.k]=(count[q.k]||0)+1
 }
 exchange(w,p,sites)
 develop(w,p,own,workers,sites,count)
 balance(w,p,workers)
 expandCollection(w,p,workers,sites)
 production(w,p,sites,count,ready===own?workers:own.filter(u=>u.k==='worker'))
 droneOrders(w,p,ready)
 if(!w.room.peace)scout(w,p)
 operations(w,p,ready)
 if(p.era===2&&p.used>=65&&!w.strikes.length&&w.tick>=p.respond)muster(w,p,ready)
}
