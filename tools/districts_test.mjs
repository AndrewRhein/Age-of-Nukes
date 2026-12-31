// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World,cell,nations} from '../engine/sim.mjs'
import {finances} from '../engine/rules.mjs'
import {rate as civicRate,report as civicReport} from '../engine/initiatives.mjs'
import {brief} from '../engine/dispatch.mjs'
import {CHOICES,report,aidComputer} from '../engine/districts.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Results} from '../engine/results.mjs'
import {standing,scale} from '../engine/investment.mjs'
import {sellSurplus,quote,proceeds,RESERVE_INTERVAL} from '../engine/market.mjs'
const setup={map:0,seed:82,players:[{name:'A',civ:3},{name:'B',civ:3}],peace:true}
function game(overrides={}){
 const w=new World({...setup,...overrides})
 w.results=new Results(w)
 for(const p of w.players)p.stock.fill(2000)
 return w
}
const command=(w,p,u,key,kind='up')=>w.command(p.id,{kind,what:key,ids:[u.id],x:0,y:0,target:0})
const town=(w,p,x,y,build=false)=>{const u=w.add(p.id,'townCenter',x,y,build);w.recount();return u}
const run=(w,n)=>{while(n--)w.step()}
const findWorker=(w,p)=>w.army.find(u=>u.i===p.id&&u.k==='worker')

// Two sites can choose different services. Costs are charged once,
// installation has no immediate benefit, and normal worker queues continue.
{
 const w=game(),[p,q]=w.players,a=town(w,p,75.5,75.5),b=town(w,p,83.5,75.5),enemy=town(w,q,90.5,75.5)
 w.add(p.id,'office',66.5,75.5);w.recount()
 const baseline=finances(p).rate,cap=p.cap,civic=civicRate(p),stock=p.stock.slice(),spent=p.record.spent
 const incomplete=town(w,p,105.5,75.5,true)
 command(w,p,enemy,'districtHousing')
 command(w,p,incomplete,'districtHousing')
 command(w,p,p.hq,'districtHousing')
 assert.deepEqual(p.stock,stock)
 assert(!incomplete.district&&!enemy.district&&!p.hq.district)
 p.stock[1]=0;command(w,p,a,'districtHousing');assert(!a.district)
 p.stock=stock.slice()
 command(w,p,a,'districtHousing')
 assert.deepEqual(p.stock,stock.map((v,r)=>v-CHOICES.districtHousing.cost[r]))
 assert.equal(p.record.spent,spent+330)
 assert.equal(report(p,a).left,300)
 assert.equal(report(p,a).capacity,0)
 assert.equal(finances(p).rate,baseline)
 assert.equal(p.cap,cap)
 command(w,p,a,'districtExchange')
 command(w,p,a,'districtHousing')
 assert.equal(p.record.spent,spent+330)
 command(w,p,b,'districtExchange')
 const beforeCrew=w.army.filter(u=>u.i===p.id&&u.k==='worker').length
 command(w,p,a,'worker','train')
 run(w,299)
 assert.equal(a.district.left,1)
 assert.equal(p.cap,cap)
 assert.equal(finances(p).rate,baseline)
 assert.equal(w.army.filter(u=>u.i===p.id&&u.k==='worker').length,beforeCrew+1)
 run(w,1)
 assert.equal(a.district.left,0)
 assert.equal(b.district.left,0)
 assert.equal(report(p,a).capacity,16)
 assert.equal(p.cap,cap+16)
 // Two more resident blocks support the previously mostly vacant office.
 assert.equal(finances(p).rate,baseline+60+80)
 assert(civicRate(p)>=civic)
 assert.equal(p.residentialWings,1)
 const before=p.stock.slice()
 command(w,p,a,'districtCancel')
 command(w,p,a,'districtExchange')
 assert.deepEqual(p.stock,before)
 assert.match(w.notes.at(-1).text,/permanently installed/)
 a.hp=0;w.recount()
 assert.equal(p.cap,cap)
 assert.equal(finances(p).rate,baseline)
 assert.equal(p.residentialWings,0)
 assert.equal(b.district.kind,'districtExchange')
}

// Full refund during installation, but not for an already destroyed wing
// or one belonging to someone else. The other choice can then be installed.
{
 const w=game(),p=w.players[0],a=town(w,p,75.5,75.5)
 const stock=p.stock.slice(),spent=p.record.spent
 command(w,p,a,'districtExchange')
 for(let j=0;j<150;j++)w.stepUnit(a)
 command(w,p,a,'districtCancel')
 assert(!a.district)
 assert.deepEqual(p.stock,stock)
 assert.equal(p.record.spent,spent)
 command(w,p,a,'districtHousing')
 assert(a.district)
 a.hp=0;w.recount()
 const before=p.stock.slice()
 command(w,p,a,'districtCancel')
 assert.deepEqual(p.stock,before)
}

// Exercise the actual worker delivery path at an installed exchange,
// a different center and a normal warehouse. Fractions are not lost; no
// resources are duplicated or altered and no cargo earns twice.
{
 const w=game(),p=w.players[0],a=town(w,p,75.5,75.5),b=town(w,p,83.5,75.5)
 command(w,p,a,'districtExchange')
 const worker=findWorker(w,p)
 // In the integrated game the nearby leader and exchange are independent
 // consumers of the same genuine delivery, before cargo is cleared.
 const leader=w.owned.find(u=>u.i===p.id&&u.k==='president')
 assert(leader,'Expected a starting hero in the combined build')
 leader.x=a.x+a.size/2+.25;leader.y=a.y+1;leader.job='idle'
 w.recount()
 const hand=(site,cargo,r=1)=>{
  worker.x=site.x+site.size/2+.25;worker.y=site.y;worker.job='return';worker.target=site.id;worker.cargo=cargo;worker.carry=r;worker.task=null
  w.land[cell(worker.x,worker.y)]=1;w.block[cell(worker.x,worker.y)]=0
  worker.path=null;w.work(worker)
 }
 const initial=p.stock.slice()
 hand(a,9)
 assert.equal(p.stock[1],initial[1]+9)
 assert.equal(p.stock[4],initial[4])
 assert.equal(a.district.earned,0)
 assert.equal(a.district.carry,0)
 assert.equal(p.heroXp,9)
 for(let j=0;j<300;j++)w.stepUnit(a)
 const stock=p.stock.slice(),income=w.results.rows[0].income.slice()
 hand(a,7.5)
 assert.equal(a.district.carry,7.5)
 assert.equal(a.district.earned,0)
 hand(a,12.5)
 assert.equal(a.district.earned,2)
 assert.equal(a.district.carry,0)
 assert.equal(p.stock[1],stock[1]+20)
 assert.equal(p.stock[4],stock[4]+2)
 assert.equal(w.results.rows[0].income[4],income[4]+2)
 assert.equal(worker.cargo,0)
 assert.equal(report(p,a).earned,2)
 assert.equal(p.heroXp,29,'Exchange commission must not suppress leadership XP')
 hand(b,20)
 assert.equal(p.stock[4],stock[4]+2)
 assert.equal(p.stock[1],stock[1]+40)
 assert.equal(p.heroXp,29,'Distant delivery must not award leadership XP')
 // Stewardship augments delivered stock only; Exchange still sees the
 // actual physical cargo. Unlocking a rank takes effect next delivery.
 p.heroXp=74
 let timber=p.stock[1], money=p.stock[4], recorded=w.results.rows[0].income[1]
 const delivered=p.delivered[1], score=p.record.income
 hand(a,10)
 assert.equal(p.heroXp,84);assert.equal(p.stock[1],timber+10)
 hand(a,20)
 assert.equal(p.stock[1],timber+31)
 assert.equal(w.results.rows[0].income[1],recorded+31)
 assert.equal(p.delivered[1],delivered+31)
 assert.equal(p.record.income,score+34)
 assert.equal(p.stock[4],money+3,'Exchange cannot commission bonus cargo')
 p.heroXp=450;timber=p.stock[1]
 hand(a,20)
 assert.equal(p.stock[1],timber+23)
 const steel=p.stock[2];hand(a,20,2);assert.equal(p.stock[2],steel+20)
 timber=p.stock[1];leader.job='move';hand(a,20);assert.equal(p.stock[1],timber+20)
 leader.job='idle';leader.hit=w.tick;hand(a,20);assert.equal(p.stock[1],timber+40)
 leader.hit=w.tick-50;hand(b,20);assert.equal(p.stock[1],timber+60)
 for(const restored of [decode(encode(w)),clone(w)]){
  assert.equal(brief(restored,0).hero.leadership.stewardship,15)
  assert.deepEqual(restored.players[0].stock,p.stock)
 }
 // An earned stewardship bonus can make a whole surplus lot available,
 // but the voluntary reserve still protects stock, and the Exchange earns
 // commission only on the physical delivery, not its bonus or market sale.
 const m=w.add(p.id,'market',98,98)
 w.recount();command(w,p,m,'reserve1')
 assert.equal(p.marketReserve[1],500)
 p.stock[1]=588.5
 const beforeSale=p.stock[4],commission=a.district.earned
 hand(a,10)
 assert.equal(p.stock[1],600)
 assert.equal(a.district.earned,commission+1)
 const sale=proceeds(p,quote(w.market,1).sell)
 w.tick=RESERVE_INTERVAL;sellSurplus(w)
 assert.equal(p.stock[1],500)
 assert.equal(p.stock[4],beforeSale+1+sale)
 assert.equal(w.market.sold[1],1)
 assert.equal(a.district.earned,commission+1)
 sellSurplus(w);assert.equal(w.market.sold[1],1,'reserve protected against another sale')
}

// Income bonuses apply to real Money earnings, not only passive tax.
// Keep the weighted partial delivery across a save and a clone; leadership
// receives the actual raw resources and civic cooldowns survive independently.
{
 const israel=nations.findIndex(n=>n[0]==='Israel')
 const w=game({players:[{civ:israel,name:'A'},{civ:3,name:'B'}]}),p=w.players[0],a=town(w,p,75.5,75.5)
 command(w,p,a,'districtExchange')
 for(let j=0;j<300;j++)w.stepUnit(a)
 const worker=findWorker(w,p),hero=w.owned.find(u=>u.i===0&&u.k==='president')
 hero.x=a.x+a.size/2+.25;hero.y=a.y+1;hero.job='idle';w.recount()
 const hand=(v,cargo)=>{
  const u=v.ids[worker.id],site=v.ids[a.id]
  u.x=site.x+site.size/2+.25;u.y=site.y;u.job='return';u.target=site.id;u.cargo=cargo;u.carry=1;u.task=null;u.path=null
  v.land[cell(u.x,u.y)]=1;v.block[cell(u.x,u.y)]=0
  v.work(u)
 }
 p.civic={credits:6,carry:123,ready:{}}
 command(w,p,a,'civicRelief')
 const initial=p.stock.slice(),initialIncome=w.results.rows[0].income[4],initialWorkers=w.army.filter(u=>u.i===0&&u.k==='worker').length
 hand(w,5)
 assert.equal(p.stock[4],initial[4])
 const firstCarry=a.district.carry
 // Israel now earns 20% more game tax and exchange commission. A 100
 // resource delivery earns 10 base Money; the first 5 carries 6 weighted.
 const nationalRate=1.2,expectedCommission=12
 assert.equal(firstCarry,5*nationalRate)
 assert.equal(p.heroXp,5)
 const restored=decode(encode(w)),copy=clone(w)
 for(const v of [w,restored,copy]){
  const q=v.players[0],site=v.ids[a.id],balance=q.stock.slice()
  command(v,q,site,'civicRelief') // cooldown: no repeated grant
  assert.deepEqual(q.stock,balance)
  hand(v,95)
  assert.equal(q.stock[4]-initial[4],expectedCommission,'National tax/commission perk applies to local exchange commission')
  assert.equal(v.results.rows[0].income[4]-initialIncome,expectedCommission)
  assert.equal(site.district.earned,expectedCommission)
  assert.equal(report(q,site).commissionRate,nationalRate)
  assert.equal(firstCarry,6)
  assert.equal(site.district.carry,0)
  assert.equal(q.heroXp,100,'Leadership records raw delivered cargo, not bonus income')
  command(v,q,site,'civicSettlers')
  assert.equal(v.army.filter(u=>u.i===0&&u.k==='worker').length,initialWorkers+3)
 }
 for(const v of [restored,copy]){
  assert.deepEqual(v.players[0].stock,p.stock)
  assert.deepEqual(report(v.players[0],v.ids[a.id]),report(p,a))
  assert.deepEqual(civicReport(v,v.players[0]),civicReport(w,p))
  assert.deepEqual(brief(v,0).hero,brief(w,0).hero)
  assert.equal(v.players[0].heroModel,p.heroModel)
 }
}

// A legacy in-memory/serialized state with none of the new optional fields
// reports neutral defaults and continues ticking without silently awarding
// a hero rank, a service wing or a full balance of civic credits.
{
 const w=game(),p=w.players[0],a=town(w,p,75.5,75.5)
 for(const name of ['civic','heroXp','heroModel','residentialWings'])delete p[name]
 const resumed=decode(encode(w)),q=resumed.players[0]
 assert.equal(civicReport(resumed,q).credits,0)
 assert.equal(brief(resumed,0).hero.leadership.level,1)
 assert.equal(report(q,resumed.ids[a.id]).kind,'')
 resumed.step()
 assert.equal(q.civic.credits,0)
 assert(q.civic.carry>0)
 assert.equal(q.residentialWings,0)
 assert.equal(brief(resumed,0).hero.leadership.level,1)
}
// Time-limit standings count only completed, surviving site upgrades.
{
 const w=game(),p=w.players[0],a=town(w,p,75.5,75.5)
 const before=standing(w,p.id)
 command(w,p,a,'districtExchange')
 assert.deepEqual(standing(w,p.id),before)
 for(let j=0;j<300;j++)w.stepUnit(a)
 const value=CHOICES.districtExchange.cost.reduce((s,v)=>s+v,0)
 assert.deepEqual(standing(w,p.id),[before[0]+value*scale,before[1]])
 a.hp=0
 assert(standing(w,p.id)[0]<before[0])
}

// Alive site progress, choice and carry must survive clone and reconnect.
// A destroyed center's benefits must not survive as a free national upgrade.
{
 const w=game(),p=w.players[0],a=town(w,p,75.5,75.5)
 command(w,p,a,'districtHousing')
 run(w,89)
 const restored=decode(encode(w)),copy=clone(w)
 for(const v of [w,restored,copy])run(v,211)
 for(const v of [restored,copy]){
  assert.deepEqual(v.players[0].stock,w.players[0].stock)
  assert.equal(v.players[0].cap,p.cap)
  assert.deepEqual(report(v.players[0],v.ids[a.id]),report(p,a))
 }
}

// Only a rich, established AI with room for housing gains a site upgrade.
{
 const w=game(),p=w.players[0],a=town(w,p,75.5,75.5)
 p.bot=true;w.tick=300
 aidComputer(w,p)
 assert(!a.district)
 w.tick=3600
 aidComputer(w,p)
 assert.equal(a.district.kind,'districtHousing')
 const b=town(w,p,95.5,75.5)
 for(let j=0;j<5;j++)w.add(p.id,'home',100+j*3,65)
 for(const [j,u] of w.army.filter(u=>u.i===p.id&&u.k==='worker').slice(0,4).entries()){
  u.x=b.x+4+j*.6;u.y=b.y;u.job='gather'
 }
 w.recount();w.tick=3900
 aidComputer(w,p)
 assert.equal(b.district.kind,'districtExchange')
}
// A refund during the optional God mode must restore the actual paid
// stockpile rather than the unlimited temporary balance.
{
 const w=game(),p=w.players[0],a=town(w,p,75.5,75.5)
 const stock=p.stock.slice()
 command(w,p,a,'districtHousing')
 w.godMode(p,true)
 command(w,p,a,'districtCancel')
 w.godMode(p,false)
 assert.deepEqual(p.stock,stock)
}
console.log('Pass: local service choices, paid installation, refunds, queues, housing and tax loss, genuine deliveries, fractions, concurrent leadership XP, national income, combined and legacy checkpoints, investment, results, AI, saves and replay')

// The local PC bridge places a real town center using its own placement
// preview, installs/cancels a wing through an actual command, and sends the
// same site-local status consumed by the Godot panel. No external service.
const {createServer}=await import('node:net')
const {spawn}=await import('node:child_process')
const {once}=await import('node:events')
const {createInterface}=await import('node:readline')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'districts'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('Town center bridge test timed out')},40000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const read=async check=>{
  for(;;){
   const next=await it.next()
   if(next.done)throw Error('Town center bridge closed')
   const p=JSON.parse(next.value)
   if(p.error)throw Error(p.error)
   if(check(p))return p
  }
 }
 const order=(kind,what,ids=[],x=0,y=0)=>send({op:'command',data:{kind,what,ids,x:x*100,y:y*100,target:0}})
 await read(p=>p.token==='districts')
 send({op:'solo',name:'Town services',civ:3,level:0,map:0,size:0,count:2,god:true})
 await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 const opening=await read(p=>p.units&&p.pause)
 assert(opening.god)
 const hq=opening.units.find(u=>u[2]===0&&u[1]==='hq')
 const workers=opening.units.filter(u=>u[2]===0&&u[1]==='worker').map(u=>u[0])
 let spot,request=0
 for(const r of [7,10,13,16])for(let a=0;a<12&&!spot;a++){
  send({op:'check',request:++request,k:'townCenter',x:hq[3]+Math.cos(a*Math.PI/6)*r,y:hq[4]+Math.sin(a*Math.PI/6)*r})
  const t=await read(p=>p.check==='townCenter'&&p.request===request)
  if(t.valid&&!t.uncertain)spot=t
 }
 assert(spot,'Expected a reachable, legal town center placement preview')
 order('build','townCenter',workers,spot.x,spot.y)
 send({op:'speed',speed:2,pause:false})
 const tcOf=p=>p.units?.find(u=>u[1]==='townCenter'&&u[2]===0&&u[34]?.district&&!u[9])
 const built=tcOf(await read(p=>!!tcOf(p)))
 assert.equal(built[34].district.kind,'')
 send({op:'speed',speed:1,pause:true})
 await read(p=>p.pause)
 order('chat','god mode')
 const normal=await read(p=>p.units&&!p.god&&p.pause)
 order('up','districtHousing',[built[0]])
 const paid=await read(p=>tcOf(p)?.[34].district.kind==='districtHousing')
 assert.equal(tcOf(paid)[34].district.left,300)
 assert.deepEqual(paid.stock,normal.stock.map((v,r)=>v-CHOICES.districtHousing.cost[r]))
 order('up','districtCancel',[built[0]])
 const canceled=await read(p=>tcOf(p)?.[34].district.kind==='')
 assert.deepEqual(canceled.stock,normal.stock)
 order('chat','god mode')
 await read(p=>p.god&&p.pause)
 order('up','districtExchange',[built[0]])
 await read(p=>tcOf(p)?.[34].district.kind==='districtExchange')
 send({op:'speed',speed:2,pause:false})
 const open=await read(p=>tcOf(p)?.[34].district.kind==='districtExchange'&&tcOf(p)[34].district.left===0)
 assert.match(tcOf(open)[34].district.options.districtHousing.blocked,/permanently installed/)
 socket.destroy()
 console.log('Pass: real desktop bridge placement, local upgrade purchase/refund, and completed service snapshot')
}finally{
 clearTimeout(timer)
 child.kill()
 server.close()
}
