import assert from 'node:assert/strict'
import {World,types,nations} from '../engine/sim.mjs'
import {requirement} from '../engine/rules.mjs'
const players=nations.map(([name],civ)=>({name,civ}))
function field(){
 const w=new World({players,map:0,seed:301,peace:true})
 w.objs=w.players.map(p=>p.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.block.fill(0);w.land.fill(1);w.fields.fill(0)
 for(const p of w.players){p.era=2;p.stock.fill(9000);p.tech.sensors=true}
 w.recount()
 return w
}
function run(w,n){w.recount();while(n-->0)w.step()}
function send(w,u,kind,what,x=100.5,y=100.5,target=0){
 w.command(u.i,{kind,what,x:x*100,y:y*100,ids:[u.id],target})
}
for(const defend of [false,true]){
 const w=field(),u=w.add(0,'operator',85,100),v=w.add(1,'tank',103,100)
 v.stance='passive'
 if(defend)w.add(1,'manpad',101,101)
 run(w,10)
 assert(!u.drone)
 const used=w.players[0].used
 send(w,u,'go','line',v.x,v.y,v.id)
 run(w,3)
 const f=w.ids[u.drone]
 assert.equal(f.k,'fpv')
 assert.equal(w.players[0].used,used)
 assert.deepEqual(w.selection(0,{ids:[f.id]}),[])
 assert.equal(v.hp,v.max)
 assert.equal(u.cd,0)
 assert.equal(w.active.filter(a=>a.k==='fpv').length,1)
 run(w,28)
 assert(!w.ids[f.id]&&!u.drone&&u.cd>270)
 assert.equal(v.max-v.hp,defend?0:types.operator.damage)
 run(w,u.cd-1)
 assert(!u.drone)
 run(w,1)
 assert(u.drone)
 v.hp=0
 run(w,1)
 assert(!u.drone&&u.cd===300)
}
{
 const w=field(),u=w.add(0,'worker',92,100),p=w.players[0]
 w.add(0,'research',60,60);w.recount()
 assert(requirement(w.players[2],types.silo,types).includes('nation'))
 assert.equal(requirement(p,types.silo,types),'')
 delete p.tech.sensors
 assert(requirement(p,types.operator,types))
 send(w,u,'build','silo')
 assert(!w.warning)
 p.tech.sensors=true
 send(w,u,'build','silo')
 assert.match(w.warning.text,/building a nuclear/)
 const silo=w.owned.at(-1)
 assert(silo.build&&silo.k==='silo')
 send(w,silo,'go','line designate')
 assert(!silo.aim)
}
function fire(w,s){
 send(w,s,'go','line designate')
 assert(s.aim)
 send(w,s,'up','confirmStrike',99)
 assert(s.aim)
 send(w,s,'up','confirmStrike')
 assert(!s.aim&&s.spent)
}
for(const outcome of ['hit','intercept','destroy']){
 const w=field(),s=w.add(0,'silo',71.5,75.5),target=w.add(1,'home',100,100),ally=w.add(0,'home',102,102),safe=w.add(1,'home',113,113)
 w.add(1,'samSite',94.5,94.5)
 if(outcome==='intercept')w.add(1,'samSite',106.5,94.5)
 send(w,s,'go','line designate')
 send(w,s,'up','disarm')
 assert(!w.deadline&&!s.aim)
 fire(w,s)
 assert.equal(w.deadline.end,4800)
 run(w,49)
 if(outcome==='destroy')s.hp=0
 run(w,10)
 if(outcome==='hit')s.hp=0
 run(w,90)
 assert.equal(target.hp,target.max)
 run(w,1)
 assert.equal(w.strikes.length,0)
 assert.equal(target.hp<=0,outcome==='hit')
 assert.equal(ally.hp<=0,outcome==='hit')
 assert.equal(safe.hp,safe.max)
 if(outcome==='intercept'){
  assert.match(w.warning.text,/intercepted/)
  send(w,s,'up','reloadSilo')
  assert.equal(s.cd,600)
  assert(!s.spent)
 }
 fire(w,w.add(1,'silo',145.5,145.5))
 assert.deepEqual(w.deadline,{i:0,end:4800})
 w.tick=4799
 run(w,1)
 assert(w.players[0].dead&&!w.players[1].dead)
}
console.log('Pass: FPV sortie, interception, reload, strategic locks, warnings, confirmation, silo destruction, retaliation and first use')
