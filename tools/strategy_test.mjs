import assert from 'node:assert/strict'
import {World,types,nations} from '../engine/sim.mjs'
import {requirement} from '../engine/rules.mjs'
const players=nations.slice(0,7).map(([name],civ)=>({name,civ:civ===2?2:3}))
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
// A ready operator can spend one sortie locally. A long-range shot still
// needs a direct order. Don't let stand ground substitute range for sight.
for(const stance of ['stand','aggressive','defensive']){
 const w=field(),u=w.add(0,'operator',85,100),tank=w.add(1,'tank',103,100)
 u.stance=stance;tank.stance='passive'
 const road=w.add(1,'road',87.5,100.5)
 w.add(1,'airport',101.5,100.5) // wall in range, center unseen
 w.add(1,'apache',91,101).stance='passive'
 run(w,4)
 assert(!u.drone&&u.x===85&&road.hp===road.max)
 tank.x=96
 run(w,1)
 assert.equal(w.ids[u.drone]?.lock,tank.id)
 assert.equal(u.job,'idle')
 run(w,20)
 assert(u.cd>0&&!u.drone)
 run(w,u.cd-1)
 assert(!u.drone)
 run(w,1)
 assert.equal(w.ids[u.drone]?.lock,tank.id)
}
{
 // Inside the 14-tile circle but outside the visible rows of the fog grid.
 const w=field(),u=w.add(0,'operator',85,100.05),tank=w.add(1,'tank',85,114.01)
 tank.stance='passive'
 run(w,1)
 assert(!u.drone,'last hidden row')
 tank.y=113.99
 run(w,1)
 assert.equal(w.ids[u.drone]?.lock,tank.id)
}
{
 const w=field(),a=w.add(0,'operator',85,100),b=w.add(0,'operator',85,102)
 const soft=w.add(1,'rifle',93,100),tank=w.add(1,'tank',97,100)
 soft.stance=tank.stance='passive'
 run(w,1)
 assert.equal(w.ids[a.drone]?.lock,tank.id,'prefer armor')
 assert.equal(w.ids[b.drone]?.lock,soft.id,'share distinct targets in one tick')
 const c=w.add(0,'operator',85,104)
 run(w,1)
 assert(!c.drone,'do not duplicate an in-flight assignment')
 send(w,c,'go','line',tank.x,tank.y,tank.id)
 run(w,1)
 assert.equal(w.ids[c.drone]?.lock,tank.id,'explicit focus fire wins')
}
{
 const w=field(),u=w.add(0,'operator',85,100),tank=w.add(1,'tank',97,100)
 tank.stance=u.stance='passive'
 run(w,2)
 assert(!u.drone)
 u.stance='aggressive'
 send(w,u,'go','line',85,110)
 run(w,2)
 assert(!u.drone&&u.job==='move')
 w.command(0,{kind:'go',ids:[u.id],what:'line',x:8500,y:11000,attack:true})
 run(w,1)
 assert.equal(w.ids[u.drone]?.lock,tank.id)
 const y=u.y
 run(w,3)
 assert(u.job==='advance'&&u.y>y,'resume advance during flight')
}
{
 const w=field(),u=w.add(0,'operator',85,100),leader=w.add(0,'worker',86,100)
 w.add(1,'tank',93,100).stance='passive'
 w.dispatch(u,{id:leader.id,mode:'follow'})
 run(w,2)
 assert(!u.drone,'a plain follow is not a guard order')
 w.dispatch(u,{id:leader.id,mode:'guard'})
 run(w,1)
 assert(u.drone)
}
console.log('Pass: autonomous sorties, sight, armor priority, duplicate assignments and order overrides')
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
 const distant=w.add(1,'home',113,100)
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
 const detonations=w.fx.filter(f=>f.nuclear)
 assert.deepEqual(detonations,outcome==='hit'
  ?[{k:'silo',nuclear:true,t:150,x:100.5,y:100.5,radius:16}]:[])
 assert.equal(target.hp<=0,outcome==='hit')
 assert.equal(ally.hp<=0,outcome==='hit')
 assert.equal(distant.hp<distant.max,outcome==='hit')
 assert.equal(safe.hp,safe.max)
 if(outcome==='intercept'){
  assert.match(w.warning.text,/intercepted/)
  const before=w.players[0].stock.slice()
  send(w,s,'up','reloadSilo')
  assert.deepEqual(before.map((v,i)=>v-w.players[0].stock[i]),[0,0,1800,1300,4000])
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

// An operator cannot exploit the simulation's omniscient target list.
{
 const w=field(),p=w.players[1],op=w.add(1,'operator',88,100),tank=w.add(0,'tank',108,100)
 w.room.peace=false
 w.recount()
 w.ai(p)
 assert.notEqual(op.job,'attack')
 const spot=w.add(1,'rifle',101,100)
 w.recount()
 w.ai(p)
 assert.equal(op.target,tank.id)
 run(w,1)
 assert(op.drone)
 w.ai(p)
 assert(!op.target&&op.drone)
 assert(spot.hp>0)
}
{
 const w=field(),p=w.players[1],s=w.add(0,'silo',70.5,71.5)
 const convoy=['worker','rifle','rocket','operator','heavyTank','tank','arty'].map((k,i)=>w.add(1,k,98.5+i,100.5))
 const outsider=w.add(1,'rifle',135,120)
 p.bot=true
 fire(w,s)
 run(w,20)
 assert(convoy.every(u=>u.job==='move'&&u.evading===150))
 assert(!outsider.evading)
 run(w,130)
 for(const u of convoy)assert.equal(u.hp,u.max,u.k+' did not evacuate')
 assert(!w.strikes.length)
}
console.log('Pass: AI spotting limits, operator launch and public warning evacuation')

// The existing lock on a helicopter may be interrupted automatically,
// but not when the player explicitly ordered that helicopter destroyed.
for(const direct of [false,true]){
 const w=field(),op=w.add(0,'operator',82,100),victim=w.add(1,'tank',101,100)
 const aa=w.add(1,'manpad',100,101),decoy=w.add(0,'apache',98,101)
 victim.stance=decoy.stance='passive'
 aa.cd=20
 w.recount()
 if(direct)send(w,aa,'go','line',decoy.x,decoy.y,decoy.id)
 send(w,op,'go','line',victim.x,victim.y,victim.id)
 run(w,19)
 assert(op.drone)
 assert.equal(direct?aa.target:aa.foe,decoy.id)
 run(w,10)
 assert.equal(victim.hp<victim.max,direct)
 assert.equal(decoy.hp<decoy.max,direct)
 assert(op.cd>0)
}
{
 const w=field(),p=w.players[1],builder=w.add(0,'worker',92,100)
 w.add(0,'research',70,70)
 p.bot=true
 const h=p.hq
 // Give this isolated base its standard prerequisites and construction crew.
 for(const [k,dx,dy] of [['camp',-7,0],['home',7,0],['farm',0,7],['field',0,-7],['guard',5,6]])
  w.add(1,k,h.x+dx,h.y+dy)
 for(let j=0;j<8;j++)w.add(1,'worker',h.x-4+j,h.y+4)
 w.recount()
 assert(!p.siloWarning)
 send(w,builder,'build','silo')
 assert(p.siloWarning)
 run(w,800)
 const defenses=w.active.filter(u=>u.k==='samSite'&&u.i===1&&!u.build&&Math.hypot(u.x-h.x,u.y-h.y)<=12)
 assert.equal(defenses.length,2)
}
console.log('Pass: drone interception priority, manual focus, paired SAM construction after public silo announcement')

// The geometrically nearest escape tile is behind an unbroken wall.
// Pick the reachable side, even when a second strike overlaps the first.
{
 const w=field(),p=w.players[1]
 for(let y=0;y<208;y++)w.add(1,'wall',105.5,y+.5)
 const squad=Array.from({length:8},(_,j)=>w.add(1,'rifle',104.5,97+j))
 const s=w.add(0,'silo',70.5,75.5),other=w.add(0,'silo',80.5,75.5)
 fire(w,s)
 send(w,other,'go','line designate',94,100)
 send(w,other,'up','confirmStrike',94,100)
 p.bot=true
 run(w,20)
 const slots=new Set()
 for(const u of squad){
  assert(u.dest.x<105)
  assert(w.strikes.every(a=>Math.hypot(u.dest.x-a.x,u.dest.y-a.y)>17))
  slots.add(u.dest.x+','+u.dest.y)
 }
 assert.equal(slots.size,squad.length)
 run(w,130)
 assert(squad.every(u=>u.hp===u.max&&u.x<105))
}
console.log('Pass: evacuation respects wall connectivity and overlapping warnings')
