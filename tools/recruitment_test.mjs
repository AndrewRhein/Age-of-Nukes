// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
// Civilian repeat recruitment uses the real production command and exit search.
import assert from 'node:assert/strict'
import {World,cell,T,price} from '../engine/sim.mjs'
import {target,count} from '../engine/recruitment.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

function arena(workers=9){
 const w=new World({players:[{name:'A',civ:0},{name:'B',civ:0}],seed:301,map:0,peace:true},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 for(const h of w.owned)w.footprint(h,j=>w.block[j]=h.id)
 w.reserves.clear();w.layoutChanged();w.wild=[]
 const p=w.players[0],h=p.hq,c=w.add(0,'townCenter',h.x+25,h.y)
 for(let j=0;j<workers;j++)w.add(0,'worker',h.x-15+j%10,h.y+10+Math.floor(j/10))
 for(const p of w.players)p.stock.fill(5000)
 w.recount()
 return {w,p,h,c}
}
const cmd=(w,u,kind,what,target=0,seat=u.i)=>w.command(seat,{kind,what,ids:[u.id],x:0,y:0,target})
const repeat=(w,u,n)=>cmd(w,u,'up','repeatWorkers',n)
const run=(w,n)=>{while(n--)w.step()}
const units=w=>count(w,0)
const spend=p=>p.record.spent
const nextTick=w=>run(w,10-w.tick%10)
function seal(w,h){
 const cells=[]
 const n=Math.ceil(h.size/2)+9
 for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++){
  const j=cell(h.x+x,h.y+y)
  cells.push([j,w.block[j]])
  w.block[j]=-1
 }
 // The true production probe must find no connected exit.
 w.layoutChanged()
 return ()=>{for(const [j,old] of cells)w.block[j]=old;w.layoutChanged()}
}

// No default automation; validate only own, complete civilian sites.
{
 const {w,p,h,c}=arena()
 const before=p.stock.slice()
 run(w,20)
 assert.deepEqual(units(w),{workers:9,queued:0})
 assert.equal(spend(p),0)
 assert.equal(target(h),0)
 cmd(w,c,'up','repeatWorkers',25,1)
 repeat(w,h,13)
 c.build=50;c.plan=true;repeat(w,c,25)
 assert.equal(target(h),0);assert.equal(target(c),0)
 const last=w.last
 assert.equal(w.spawn(h,'worker',true),true)
 assert.equal(w.last,last)
 assert.deepEqual(units(w),{workers:9,queued:0})
 assert.equal(p.stock[0],before[0])
}
{
 const {w,p,h,c}=arena()
 const cost=price(p,'worker'),before=spend(p),food=p.stock[0]
 repeat(w,h,10);repeat(w,c,10)
 nextTick(w)
 assert.deepEqual(units(w),{workers:9,queued:1})
 assert.equal(h.q.length,1);assert.equal(c.q.length,0)
 assert.equal(spend(p),before+cost.reduce((a,b)=>a+b,0))
 assert.equal(p.stock[0],food-cost[0])
 assert.equal(c.repeatWorkers.status,'Worker target reached')
 run(w,typesTime(h.q[0])+40)
 assert.deepEqual(units(w),{workers:10,queued:0})
 assert.equal(h.q.length,0);assert.equal(c.q.length,0)
 // A casualty opens exactly one new slot, not one per building.
 w.owned.find(o=>o.k==='worker'&&o.i===0).hp=0
 run(w,25)
 assert.equal(units(w).workers+units(w).queued,10)
}
function typesTime(q){return Math.ceil(q.left)}
{
 const {w,p,h,c}=arena()
 cmd(w,c,'train','worker')
 repeat(w,h,10);repeat(w,c,25)
 const paid=spend(p),serial=c.q[0].serial
 nextTick(w)
 assert.equal(h.q.length,0);assert.equal(c.q[0].serial,serial)
 assert.equal(spend(p),paid)
 const manualLeft=c.q[0].left
 repeat(w,c,0)
 assert.equal(c.q[0].left,manualLeft)
 assert.equal(spend(p),paid)
 repeat(w,c,25)
 cmd(w,c,'cancel','',serial)
 assert.equal(target(c),0)
 assert.equal(spend(p),0)
 run(w,30)
 // HQ still enabled independently; turning both off prevents repurchase.
 assert.equal(h.q.length,1);assert.equal(c.q.length,0)
 repeat(w,h,0)
 const waiting=h.q.slice()
 cmd(w,h,'cancel','',waiting[0].serial)
 run(w,20);assert.equal(h.q.length,0);assert.equal(c.q.length,0)
}
{
 const {w,p,h}=arena()
 repeat(w,h,25)
 w.pop=p.used;w.recount()
 nextTick(w);assert.equal(h.q.length,0);assert.equal(spend(p),0)
 assert.equal(h.repeatWorkers.status,'Population full')
 w.pop=2000;w.recount()
 p.stock[0]=0;nextTick(w)
 assert.equal(h.q.length,0);assert.equal(h.repeatWorkers.status,'Waiting for resources');assert.equal(spend(p),0)
 p.stock[0]=5000
 const release=seal(w,h)
 assert.equal(w.spawn(h,'worker',true),null)
 nextTick(w);assert.equal(h.q.length,0);assert.equal(spend(p),0)
 assert.equal(h.repeatWorkers.status,'Worker exit blocked')
 release()
 nextTick(w);assert.equal(h.q.length,1)
 const paid=spend(p),queued=h.q[0].serial,openAgain=seal(w,h)
 run(w,Math.ceil(h.q[0].left)+50)
 assert.equal(h.q.length,1);assert.equal(h.q[0].serial,queued);assert.equal(h.q[0].left,0)
 assert.equal(spend(p),paid)
 openAgain()
 // Rally to open ground; the actual normal spawn assigns the existing rally.
 w.command(0,{kind:'go',what:'line',ids:[h.id],x:Math.round((h.x+5)*100),y:Math.round((h.y+15)*100),target:0})
 const existing=new Set(w.owned.map(o=>o.id))
 run(w,2)
 const newWorker=w.owned.find(o=>o.k==='worker'&&o.i===0&&!existing.has(o.id))
 assert(newWorker&&newWorker.home===h.id&&newWorker.dest)
 assert.equal(spend(p),paid)
}
{
 const {w,p,h,c}=arena()
 repeat(w,h,25);repeat(w,c,25)
 w.godMode(p,true)
 nextTick(w);assert.equal(h.q.length+c.q.length,0);assert.equal(spend(p),0)
 assert.equal(h.repeatWorkers.status,'Paused in God mode')
 w.godMode(p,false);nextTick(w)
 assert.equal(h.q.length+c.q.length,2);assert(spend(p)>0)
 // Ownership changes clear the policy before it can spend for another seat.
 c.i=1;c.q=[];w.recount();nextTick(w)
 assert.equal(target(c),0);assert(!c.repeatWorkers)
 const paid=spend(p);h.hp=0
 run(w,20)
 assert(!w.ids[h.id]);assert.equal(spend(p),paid)
}
{
 const {w,h,c}=arena()
 repeat(w,h,25);repeat(w,c,25)
 nextTick(w)
 const copies=[clone(w),decode(encode(w))]
 const digest=f=>({tick:f.tick,total:units(f),players:f.players.map(p=>[p.stock,p.pending,p.record.spent]),sites:f.owned.filter(a=>a.b).map(a=>[a.id,a.q,a.repeatWorkers])})
 for(let j=0;j<160;j++)for(const f of [w,...copies])f.step()
 for(const f of copies)assert.deepEqual(digest(f),digest(w))
}
console.log('Pass: paid civilian-only repeat, concurrent global targets, ordinary queue, cap, stock, blocked exits, cancellation, rally, ownership, God mode and deterministic save/clone')

// Real desktop bridge proves the owner-only command and report wiring.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'repeat'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[]
let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function until(test){
 const end=Date.now()+20000
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
try{
 await until(p=>p.token==='repeat')
 const options={op:'solo',map:0,size:0,count:2,civ:0,name:'Repeat',seed:19,resources:3,level:0,reveal:2,era:0}
 socket.write(JSON.stringify(options)+'\n'+JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
 await until(p=>p.init)
 const first=await until(p=>p.units&&p.pause)
 const hq=first.units.find(u=>u[1]==='hq'&&u[2]===0),rival=first.units.find(u=>u[1]==='hq'&&u[2]===1)
 assert.equal(hq[34].repeat.target,0);assert(!rival[34]?.repeat)
 send({op:'command',data:{kind:'up',what:'repeatWorkers',ids:[hq[0]],x:0,y:0,target:10}})
 const changed=await until(p=>p.units?.find(u=>u[0]===hq[0])?.[34]?.repeat?.target===10)
 assert(changed.pause)
 send({op:'speed',speed:2,pause:false})
 const queued=await until(p=>p.units?.find(u=>u[0]===hq[0])?.[18]?.some(q=>q[0]==='worker'))
 const live=queued.units.find(u=>u[0]===hq[0])
 assert.equal(live[18].length,1);assert.equal(live[34].repeat.queued,1)
 send({op:'command',data:{kind:'up',what:'repeatWorkers',ids:[hq[0]],x:0,y:0,target:0}})
 const off=await until(p=>p.units?.find(u=>u[0]===hq[0])?.[34]?.repeat?.target===0)
 assert.equal(off.units.find(u=>u[0]===hq[0])[18].length,1)
 console.log('Pass: actual desktop bridge owner-only report, paid automatic queue and explicit Off preserves order')
}finally{socket.destroy();server.close();child.kill()}
