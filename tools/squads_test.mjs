import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
// Rifle squads: one order trains 15 soldiers for 10 population, an order to
// one soldier goes to the squad, the squad keeps together, fallen soldiers
// free their share, tank rounds blast soldiers near the burst, and a saved
// match keeps its squads.
const run=(w,n)=>{while(n--)w.step()}
const alive=(w,sq)=>w.owned.filter(u=>u.sq===sq&&u.hp>0)
assert.equal(types.rifle.squad,15)
assert.equal(types.rifle.pop,10)

const w=new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:3},true)
const p=w.players[0]
w.godMode(p,true)
const camp=w.add(0,'camp',p.hq.x+12,p.hq.y)
w.recount()
const before=p.used
w.command(0,{kind:'train',what:'rifle',ids:[camp.id]})
assert.equal(p.pending,10,'a squad holds 10 population while it trains')
run(w,40)
const squad=w.owned.find(u=>u.sq)
assert(squad,'a squad left the barracks')
const sq=squad.sq
assert.equal(alive(w,sq).length,15)
// The three starting riflemen hold 2 population; 18 riflemen hold 12.
assert.equal(p.used,before+10)

// An order to one soldier moves all fifteen, in formation, and they arrive together.
const goal={x:p.hq.x+30,y:p.hq.y}
w.command(0,{kind:'go',ids:[squad.id],x:Math.round(goal.x*100),y:Math.round(goal.y*100)})
assert.equal(alive(w,sq).filter(u=>u.job==='move').length,15)
run(w,400)
let m=alive(w,sq),cx=m.reduce((t,u)=>t+u.x,0)/15,cy=m.reduce((t,u)=>t+u.y,0)/15
assert(Math.hypot(cx-goal.x,cy-goal.y)<2.5,'the squad reached its place')
assert(Math.max(...m.map(u=>Math.hypot(u.x-cx,u.y-cy)))<4,'the squad stands as one tight block')

// A soldier that strays far from the rest comes back.
const stray=m[7]
w.order(stray,stray.x,stray.y-14,null,false)
run(w,160)
w.idle(stray)
run(w,120)
cx=m.reduce((t,u)=>t+u.x,0)/15;cy=m.reduce((t,u)=>t+u.y,0)/15
assert(Math.hypot(stray.x-cx,stray.y-cy)<3.5,'the stray rejoined its squad')

// The fallen free their share of the squad's population.
for(const u of m.slice(0,6))u.hp=0
run(w,1)
assert.equal(alive(w,sq).length,9)
assert.equal(p.used,before+6)

// A saved match keeps its squads, and an order to one soldier still moves them all.
const copy=decode(encode(w))
const kept=copy.owned.filter(u=>u.sq===sq&&u.hp>0)
assert.equal(kept.length,9)
copy.command(0,{kind:'go',ids:[kept[0].id],x:Math.round((goal.x-10)*100),y:Math.round(goal.y*100)})
assert.equal(kept.filter(u=>u.job==='move').length,9)

// A tank round throws soldiers around its target off their feet.
{
 const f=new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:3},true)
 const crowd=[]
 for(let i=0;i<9;i++){const u=f.add(1,'rifle',100+(i%3)*1.04,100+Math.floor(i/3)*1.04);u.sq=1;crowd.push(u)}
 const tank=f.add(0,'tank',106,101.04)
 f.recount()
 f.command(0,{kind:'go',ids:[tank.id],target:crowd[4].id,x:10104,y:10104})
 for(let t=0;t<80&&!crowd.some(u=>u!==crowd[4]&&u.hp<u.max);t++)f.step()
 assert(crowd.filter(u=>u.hp<u.max).length>=3,'one round hurt several soldiers')
}
// Three squads sent together stand as three blocks: no soldier of one
// stands among another, and each stays tight on the march.
{
 const f=new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields?.fill(0);f.block?.fill(0);for(const o of f.objs)if(o.i<0)o.hp=0
 const squads=[90,100,110].map((y,k)=>{const m=[];for(let n=0;n<15;n++){const u=f.add(0,'rifle',40+(n%5)*1.04,y+Math.floor(n/5)*1.04);u.sq=900+k;m.push(u)}return m})
 f.recount()
 f.command(0,{kind:'go',ids:squads.map(m=>m[0].id),x:11000,y:10000})
 let worst=0
 const mid=m=>({x:m.reduce((t,u)=>t+u.x,0)/m.length,y:m.reduce((t,u)=>t+u.y,0)/m.length})
 for(let t=0;t<600;t++){f.step();for(const m of squads){const c=mid(m);worst=Math.max(worst,...m.map(u=>Math.hypot(u.x-c.x,u.y-c.y)))}}
 assert(worst<4,'each squad keeps within 4 tiles of its middle on the march: '+worst.toFixed(1))
 const centers=squads.map(mid)
 for(const [k,m] of squads.entries())for(const u of m){
  const own=Math.hypot(u.x-centers[k].x,u.y-centers[k].y)
  assert(centers.every((c,j)=>j===k||Math.hypot(u.x-c.x,u.y-c.y)>own),'a soldier stands nearest its own squad')
 }
}
console.log('Pass: squads of 15 for 10 population, one order for the squad, tight blocks that never mix, losses, saves and tank blasts')
