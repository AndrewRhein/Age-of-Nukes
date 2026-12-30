// Fictional RTS roster class gates and restrained area-support balance.
import assert from 'node:assert/strict'
import {World,types,excludedFlyingPlane} from '../engine/sim.mjs'
import {dps} from '../engine/counters.mjs'
import {arrive} from '../engine/ballistics.mjs'
import {encode,decode} from '../engine/save.mjs'
const arena=(seed=3,civ=1)=>{
 const w=new World({players:[{civ,bot:false},{civ,bot:false}],seed,map:0},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.recount()
 return w
}
const squad=(w,i,k,x,y)=>{
 const sq=w.newSquad(),count=types[k].squad
 return Array.from({length:count},(_,j)=>Object.assign(w.add(i,k,x+(j%5)*.65,y+Math.floor(j/5)*.65),{sq,squadCapacity:count,stance:'defensive'}))
}
const run=(w,n)=>{while(n--)w.step()}
const order=(w,men,x,y,target=0,attack=false,queue=false)=>w.command(men[0].i,{kind:'go',what:'unit',ids:[...new Set(men.map(u=>u.sq?-u.sq:u.id))],x:Math.round(x*100),y:Math.round(y*100),target,attack,queue})
// Every currently defined infantry class, including future airport-based
// one-way plane variants, is covered by the rule classification itself.
{
 const w=arena(),planes=Object.values(types).filter(d=>d.air&&d.facility==='airport').map(d=>w.add(1,d.k,100,100))
 assert(planes.some(u=>u.k==='kamikaze')&&planes.some(u=>u.k==='airlift'))
 for(const d of Object.values(types).filter(d=>d.category==='Infantry'&&!d.b)){
  const u=w.add(0,d.k,96,100)
  for(const t of planes){
   assert.equal(!!excludedFlyingPlane(d,types[t.k],false),d.k!=='manpad',d.k+' '+t.k+' class')
   assert.equal(w.can(u,t),d.k==='manpad',d.k+' '+t.k+' in flight')
   if(d.k!=='manpad')assert.equal(dps(d.k,t.k),0,d.k+' AI class rating must agree')
   else assert(dps(d.k,t.k)>0)
   t.landed=true;assert.equal(w.can(u,t),d.k!=='manpad',d.k+' landed aircraft is surface');t.landed=false
  }
 }
 const rifle=w.add(0,'rifle',96,100),aa=w.add(0,'manpad',96,101)
 for(const k of ['apache','lift','drone','strikeDrone','fpv','shahed']){
  const low=w.add(1,k,100,100)
  assert(w.can(rifle,low)&&w.can(aa,low),k+' retains prior low-air eligibility')
 }
 for(const k of ['rifle','tank','home']){
  const t=w.add(1,k,100,100);assert(w.can(rifle,t)&&!w.can(aa,t))
 }
 assert(w.can(w.add(0,'aa',96,100),planes[0]),'non-infantry AA unaffected')
}
console.log('Pass every roster infantry vs every airborne/landed plane, helicopter/drone and surface classes; AI rating agrees')
// Actual squad direct right-click, attack-move, shared aggression and stale
// contact: no prohibited shot, no false attack order, no squad pursuit.
for(const mode of ['direct','advance','idle','stale']){
 const w=arena(),men=squad(w,0,'rifle',96,100),plane=w.add(1,'airlift',100,100)
 plane.stance='passive';w.recount()
 if(mode==='direct')order(w,men,plane.x,plane.y,plane.id)
 if(mode==='advance')order(w,men,110,100,0,true)
 if(mode==='stale')for(const u of men){u.job='attack';u.target=plane.id;u.foe=plane.id}
 for(const u of men)if(mode==='direct')assert.notEqual(u.job,'attack')
 const health=plane.hp
 for(let n=0;n<65;n++){
  w.step()
  assert(!w.fx.some(f=>f.k==='rifle'&&f.seat===0&&f.to===plane.id),mode+' illegal shot')
  assert(men.every(u=>u.foe!==plane.id&&u.target!==plane.id),mode+' stale shared contact')
 }
 assert.equal(plane.hp,health,mode+' airborne plane unharmed')
}
// Manpad squad can explicitly and automatically acquire a real flying plane.
for(const explicit of [true,false]){
 const w=arena(),men=squad(w,0,'manpad',96,100),plane=w.add(1,'airlift',100,100)
 plane.stance='passive';w.recount();const hp=plane.hp
 for(const u of men)u.stance='stand'
 if(explicit){order(w,men,plane.x,plane.y,plane.id);assert(men.every(u=>u.job==='attack'&&u.target===plane.id))}
 run(w,20)
 assert(plane.hp<hp,'dedicated AA '+(explicit?'explicit':'automatic'))
}
// A rifleman's legal attack against a parked aircraft may not continue
// dealing damage after the plane takes off, including a shot in flight.
{
 const w=arena(),men=squad(w,0,'rifle',96,100),p=w.add(1,'airlift',100,100)
 p.landed=true;p.stance='passive';w.recount();order(w,men,p.x,p.y,p.id)
 assert(men.every(u=>u.job==='attack'&&u.target===p.id))
 w.fire(men[0],p);assert(w.hits.some(h=>h.target===p))
 p.landed=false;const hp=p.hp;w.tick=w.hits[0].due;arrive(w);assert.equal(p.hp,hp)
 const saved=decode(encode(w));run(w,1);run(saved,1)
 assert(men.every(u=>u.job!=='attack'&&u.target!==p.id))
 assert.deepEqual(saved.owned.filter(u=>u.sq===men[0].sq).map(u=>[u.job,u.target,u.foe,u.cd]),men.map(u=>[u.job,u.target,u.foe,u.cd]))
 assert.equal(saved.ids[p.id].hp,p.hp)
}
console.log('Pass real squad explicit orders, attack-move, automatic/shared acquisition, dedicated AA, parked-to-airborne contact and deterministic save continuation')
// Preserve a useful support role and squad identity/training economics.
const d=types.mortar;assert.equal(d.squad,2);assert.equal(d.pop,2);assert.equal(d.range,12);assert.equal(d.delay,30);assert.equal(d.splash,1.2)
assert.deepEqual(d.cost,d.singleCost.map(v=>v*2))
{
 const w=arena(),men=squad(w,0,'mortar',90,90),victims=squad(w,1,'rifle',90,100)
 for(const u of men)u.stance='stand';for(const u of victims)u.stance='passive'
 w.recount();const hp=victims.reduce((n,u)=>n+u.hp,0);let launches=0
 for(let n=0;n<100;n++){w.step();launches+=w.fx.filter(f=>f.k==='mortar'&&f.flight&&f.t===w.tick).length}
 const suffered=hp-victims.reduce((n,u)=>n+Math.max(0,u.hp),0)
 assert(launches>=4&&launches<=8&&suffered>100,'mortar retains real support role');assert(men.every(u=>u.hp===u.max&&u.sq===men[0].sq&&u.squadCapacity===2))
 console.log('Actual protected mortar squad: '+launches+' launches and '+Math.round(suffered)+' game HP of damage in 100 ticks')
}
// Equal order-priced rush comparison against the measured pre-change baseline
// in the same four deterministic fictional World encounters. Weaken area
// suppression without changing members, HP, per-hit attack, reach or cost.
for(const [civ,seed,spread,baselineLiving] of [[1,3,4,16],[1,11,7,13],[0,3,4,24],[0,11,7,20]]){
 const w=arena(seed,civ),M=[],R=[]
 for(let j=0;j<4;j++)M.push(...squad(w,0,'mortar',90+j*2,90))
 for(let j=0;j<2;j++)R.push(...squad(w,1,'rifle',90+j*spread,101))
 w.recount();for(const [units,y] of [[M,102],[R,90]])order(w,units,93,y,0,true)
 let n=0;for(;n<300&&M.some(u=>u.hp>0)&&R.some(u=>u.hp>0);n++)w.step()
 const living=R.filter(u=>u.hp>0).length
 assert(living>baselineLiving&&living<=30,`civ ${civ}, seed ${seed}, ${living}/${baselineLiving} surviving infantry`)
 assert(M.every(u=>u.hp<=0),'unsupported mortar no longer dominates the advancing squads')
 console.log('Fictional encounter rifle survivors: '+baselineLiving+' → '+living)
}
