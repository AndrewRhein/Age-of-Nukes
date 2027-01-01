import assert from 'node:assert/strict'
import {World,nations,types,price,T,queueMembers,queuePrice,queuePopulation,queueDuration} from '../engine/sim.mjs'
import {spec,offered} from '../engine/doctrine.mjs'
import {setEpoch} from '../engine/rules.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Results} from '../engine/results.mjs'
import {squadRoutes} from '../engine/unit_rows.mjs'
import {slots} from '../engine/formations.mjs'

const expected={mg:6,rocket:4,manpad:4,sniper:2,mortar:2,medic:2,engineer:3,scout:4,operator:2,special:6,flamer:6,
 raider:8,breacher:4,gurkha:4,sas:4,legion:4,shield:6,samurai:3,warDog:3}
const nation={gurkha:'United Kingdom',sas:'United Kingdom',legion:'France',shield:'China',samurai:'Japan',exo:'United States',warDog:'Israel'}
assert.equal(types.rifle.squad,15);assert.equal(types.rifle.pop,10)
assert.deepEqual(Object.keys(types).filter(k=>types[k].category==='Infantry'&&!types[k].b&&k!=='dog').sort(),['rifle','exo',...Object.keys(expected)].sort())
for(const k of ['worker','dog','president','prophet','invoker','fpv'])assert(!types[k].squad,k+' is not an infantry squad')
function arena(civ=0){
 const w=new World({players:[{civ,bot:false},{civ:0,bot:false}],map:0,seed:3},true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 setEpoch(p,2);p.tech.guns=p.tech.sensors=true;p.stock.fill(100000)
 const camp=w.add(0,'camp',90,90),academy=w.add(0,'academy',90,106)
 w.add(0,'armory',80,90);w.add(0,'flats',80,105);w.add(0,'flats',73,105)
 w.recount()
 return {w,p,camp,academy}
}
const train=(w,site,k)=>w.command(0,{kind:'train',ids:[site.id],what:k})
const move=(w,ids,x,y,queue=false,what='unit')=>w.command(0,{kind:'go',ids,x:Math.round(x*100),y:Math.round(y*100),queue,what})
const run=(w,n)=>{while(n--)w.step()}
const troops=(w,k,site)=>w.owned.filter(u=>u.i===0&&u.k===k&&u.home===site.id&&u.hp>0)
for(const [k,count] of Object.entries(expected)){
 const {w,p,camp,academy}=arena(nation[k]?nations.findIndex(n=>n[0]===nation[k]):0),d=types[k],site=d.facility==='camp'?camp:academy
 assert(offered(p.civ,k),k+' fixture nation')
 assert.equal(d.squad,count);assert.equal(d.pop,count)
 // MG has a deliberate current whole-order discount; historic single
 // receipts remain independent. All other specialist quotes are unchanged.
 assert.deepEqual(price(p,k),k==='mg'?[216,0,0,0,18]:d.singleCost.map(n=>(k==='shield'?Math.round(n*.8):n)*count),k+' whole-order quote') // China: infantry -20%
 const stock=p.stock.slice(),used=p.used
 train(w,site,k);const q=site.q[0]
 assert(q&&q.members===count&&q.left===queueDuration(p,q)*T,k+' actual training offer')
 assert.equal(queuePopulation(q),count);assert.equal(p.pending,count);assert.equal(p.used,used)
 assert.deepEqual(p.stock,stock.map((v,r)=>v-(price(p,k)[r]||0)))
 w.command(0,{kind:'cancel',ids:[site.id],target:q.serial})
 assert.deepEqual(p.stock,stock,k+' exact paid refund');assert.equal(p.pending,0)
 train(w,site,k)
 if(k==='flamer'){
  // Real timed production; no members appear until the entire job is paid and ready.
  run(w,Math.ceil(spec(p,k).time*T)-1)
  assert.equal(troops(w,k,site).length,0)
  run(w,1)
 }else{site.q[0].left=0;w.stepUnit(site);w.recount()}
 const m=troops(w,k,site);assert.equal(m.length,count,k+' whole formation exit')
 const id=m[0].sq
 assert(id&&m.every(u=>u.sq===id&&u.squadCapacity===count),k+' persistent identity/capacity')
 assert.equal(p.used,used+count);assert.equal(p.pending,0)
 assert.equal(w.selection(0,{ids:[m[0].id]}).length,count)
 assert.equal(w.selection(1,{ids:[-id]}).length,0,'foreign squad selection forbidden')
 if(k==='flamer'){
  assert.deepEqual([new Set(m.map(u=>u.x)).size,new Set(m.map(u=>u.y)).size].sort(),[2,3],'six flamer spawn rectangle')
  const formation=slots(m,{x:120,y:100},'squad',1,u=>u,0)
  assert.equal(new Set(formation.map(s=>s.x)).size,2)
  assert.equal(new Set(formation.map(s=>s.y)).size,3)
 }
 for(const u of m)u.stance='passive'
 move(w,[-id],115,100);assert(m.every(u=>u.job==='move'))
 move(w,[-id],120,109,true,'unit@90');assert(m.every(u=>u.route.length===1&&u.route[0].squadLeg))
 const route=squadRoutes(w.active,0)[id];assert(route&&route.turns.length===1)
 const saved=decode(encode(w)),twin=saved.owned.filter(u=>u.sq===id)
 for(const match of [w,saved])run(match,230)
 assert.deepEqual(twin.map(u=>[u.x,u.y,u.job,u.rankFacing,u.route.length]),m.map(u=>[u.x,u.y,u.job,u.rankFacing,u.route.length]),k+' queued facing save continuation')
 assert(m.every(u=>u.route.length===0&&Math.hypot(u.x-120,u.y-109)<3.5),k+' arrived together')
 for(const u of m.slice(1))u.hp=0
 const last=m[0],truck=w.add(0,'apc',120,112)
 truck.passengers.push(last.id);last.inside=truck.id;w.recount()
 assert.equal(last.squadCapacity,count)
 assert.equal(p.used,used+count+types.apc.pop,k+' reserve whole squad while one survives aboard')
 const results=new Results(w);results.close(w,p);assert.equal(results.rows[0].pop,p.used)
 last.hp=0;w.recount()
 assert.equal(p.used,used+types.apc.pop,k+' final casualty refunds all population')
}
console.log('Pass actual production, cancellation, cohesive exit, squad command/queued facing/save, ownership and last passenger population for all eleven specialist infantry types')
{
 const {w,p,camp}=arena(),base=p.used
 // Old pre-squad order has no members field; preserve exact old cost,
 // work and individual population. New orders reserve the whole squad.
 const cost=spec(p,'mg').singleCost,stock=p.stock.slice()
 camp.q.push({k:'mg',left:30,paid:cost.slice(),serial:1})
 w.recount();assert.equal(p.pending,1)
 assert.equal(queueMembers(camp.q[0]),1);assert.equal(queueDuration(p,camp.q[0]),spec(p,'mg').singleTime)
 const old=decode(encode(w)),oldCamp=old.ids[camp.id]
 assert.deepEqual(oldCamp.q[0],camp.q[0])
 old.command(0,{kind:'cancel',ids:[camp.id],target:1})
 assert.deepEqual(old.players[0].stock,stock.map((v,r)=>v+(cost[r]||0)))
 camp.q[0].left=0;w.stepUnit(camp);w.recount()
 assert.equal(p.used,base+1);assert.equal(p.pending,0)
 const lone=troops(w,'mg',camp);assert.equal(lone.length,1);assert(!lone[0].sq)
 assert.deepEqual(queuePrice(p,{k:'mg',left:0}),cost,'unreceipted old order refund stays single')
 train(w,camp,'mg');assert.equal(p.pending,6)
 // Freeze terrain after the order (still paid), save and reopen enough
 // contiguous tiles. Partial deployment under a blocked exit is prohibited.
 w.land.fill(0);camp.q[0].left=0;w.stepUnit(camp);w.recount()
 assert.equal(troops(w,'mg',camp).length,1);assert.equal(p.pending,6)
 const blocked=decode(encode(w))
 for(const match of [w,blocked]){
  match.land.fill(1);match.layoutChanged();match.stepUnit(match.ids[camp.id]);match.recount()
  assert.equal(troops(match,'mg',match.ids[camp.id]).length,7)
  const squad=troops(match,'mg',match.ids[camp.id]).filter(u=>u.sq)
  assert.equal(squad.length,6);assert(squad.every(u=>u.squadCapacity===6&&u.sq===squad[0].sq))
 }
}
console.log('Pass old single-person paid queues, exact old no-receipt refund, legacy individuals and blocked new group save/reopen')
{
 // Keep previous civ-2 coverage and exercise actual China (seat 7),
 // whose specialist price is rounded per current order member.
 for(const civ of [2,7])for(const [k,n] of Object.entries(expected)){
  const d=spec({civ,tech:{}},k)
  const current=k==='mg'?(civ===7?[174,0,0,0,12]:[216,0,0,0,18]):d.singleCost.map(v=>v*n)
  assert.deepEqual(d.cost,current,k+' national rounding stays per member')
 }
 // Two medics remain distinct healers, not a duplicated one-person price.
 const {w,p,academy}=arena()
 train(w,academy,'medic');academy.q[0].left=0;w.stepUnit(academy);w.recount()
 const medics=troops(w,'medic',academy)
 const a=w.add(0,'rifle',medics[0].x+.6,medics[0].y),b=w.add(0,'rifle',medics[1].x+.6,medics[1].y)
 a.hp=a.max-40;b.hp=b.max-40;w.tick=T
 w.recount();w.stepUnit(medics[0]);w.stepUnit(medics[1])
 assert.equal(a.hp+b.hp,a.max+b.max-52,'two real healing pulses')
 // Engineers retain field-construction and repair jobs as a selected squad.
 train(w,academy,'engineer');academy.q[0].left=0;w.stepUnit(academy);w.recount()
 const engineers=troops(w,'engineer',academy)
 const x=117.5,y=100.5
 w.command(0,{kind:'build',ids:[-engineers[0].sq],what:'reinforced',x:x*100,y:y*100})
 const wall=w.owned.find(o=>o.k==='reinforced'&&o.plan)
 assert(wall&&engineers.every(u=>u.job==='build'))
 run(w,220);assert(!wall.build&&!wall.plan,'engineer squad completes field construction')
 const armor=w.add(0,'tank',engineers[0].x+1,engineers[0].y);armor.hp=armor.max-30;w.recount()
 run(w,T-w.tick%T);assert(armor.hp>armor.max-30,'engineer repair remains available')
}
console.log('Pass national per-member pricing, medic healing and engineer field construction/repair')

{
 const {w,p,academy}=arena()
 train(w,academy,'operator');academy.q[0].left=0;w.stepUnit(academy);w.recount()
 const operators=troops(w,'operator',academy),used=p.used
 const target=w.add(1,'tank',operators[0].x+10,operators[0].y)
 target.stance='passive';target.hp=target.max=1e6
 w.recount()
 w.command(0,{kind:'go',ids:[-operators[0].sq],what:'line',target:target.id,x:Math.round(target.x*100),y:Math.round(target.y*100)})
 run(w,3)
 assert(operators.every(u=>u.drone&&u.job==='attack'))
 const actors=operators.map(u=>w.ids[u.drone])
 assert.equal(new Set(actors.map(u=>u.id)).size,2)
 assert(actors.every(u=>u.k==='fpv'&&!u.sq&&!w.selection(0,{ids:[u.id]}).length))
 assert.equal(p.used,used,'transient support actors reserve no extra population')
}
console.log('Pass trained operator squad retains its existing per-member action and transient actor separation')
{
 const {w,camp}=arena()
 train(w,camp,'mg');camp.q[0].left=0;w.stepUnit(camp);w.recount()
 const m=troops(w,'mg',camp),x=m[0].x,y=m[0].y
 m.forEach((u,i)=>{u.x=x-i*.8;u.y=y;u.stance='aggressive';w.idle(u)})
 const other=w.add(1,'worker',x+10.5,y);other.hp=other.max=10000;other.stance='passive'
 w.recount()
 run(w,3)
 assert(m.every(u=>u.foe===other.id),'spotting by one specialist supplies the whole squad contact')
 run(w,70)
 assert(other.hp<other.max,'actual specialist squad engages the acquired game contact')
}
console.log('Pass specialist shared aggression and pursuit through the same squad-entity rules')
