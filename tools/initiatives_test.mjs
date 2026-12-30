// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {advance,report,rate,CAP,POWERS,aidComputer} from '../engine/initiatives.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Results} from '../engine/results.mjs'

const setup={map:0,seed:72,players:[{name:'A',civ:3},{name:'B',civ:3}],peace:true}
const game=()=>new World(setup)
const command=(w,seat,key,unit)=>w.command(seat,{kind:'up',what:key,ids:[unit.id],x:0,y:0,target:0})
const workerCount=(w,i)=>w.owned.filter(u=>u.i===i&&u.k==='worker'&&u.hp>0).length
const fund=(p,n=CAP)=>p.civic={credits:n,carry:0,ready:{}}

// Tenant-backed offices and completed government sites determine the rate.
assert.equal(rate({sites:{hq:1,home:1,office:50}}),1)
assert.equal(rate({sites:{townCenter:1,flats:2,office:2}}),3)
assert.equal(rate({sites:{hq:1,flats:30,office:50}}),4)
assert.equal(rate({sites:{home:40}}),0)
{
 const w=game(),p=w.players[0]
 assert.equal(report(w,p).credits,0)
 command(w,0,'civicRelief',p.hq)
 assert.match(w.notes.at(-1).text,/Need 2/)
 for(let j=0;j<599;j++)w.step()
 assert.equal(report(w,p).credits,0)
 w.step()
 assert.equal(report(w,p).credits,1)
 for(let j=0;j<600;j++)advance(w,p)
 assert.equal(report(w,p).credits,2)
 p.civic.credits=CAP;p.civic.carry=599
 advance(w,p)
 assert.deepEqual(report(w,p).progress,0)
 p.civic.credits--
 p.hq.hp=0;w.recount()
 for(let j=0;j<600;j++)advance(w,p)
 assert.equal(report(w,p).credits,CAP-1)
 assert.equal(report(w,p).rate,0)
 const center=w.add(0,'townCenter',82.5,82.5,true);w.recount()
 assert.equal(rate(p),0)
 command(w,0,'civicRelief',center)
 assert.match(w.notes.at(-1).text,/completed/)
 center.build=0;center.plan=false;w.recount()
 for(let j=0;j<600;j++)advance(w,p)
 assert.equal(report(w,p).credits,CAP)
}

// Orders cannot invoke another player's HQ, a random unit, or duplicate a
// power during cooldown. Relief and recruitment use the same player balance.
{
 const w=game(),[p,q]=w.players
 w.results=new Results(w)
 fund(p)
 const stock=p.stock.slice(),income=p.record.income
 command(w,0,'civicRelief',q.hq)
 command(w,0,'civicRelief',w.army.find(u=>u.i===0&&u.k==='worker'))
 assert.deepEqual(p.stock,stock)
 command(w,0,'civicRelief',p.hq)
 assert.equal(p.civic.credits,CAP-2)
 assert.deepEqual(p.stock,stock.map((v,r)=>v+POWERS.civicRelief.supplies[r]))
 assert.equal(p.record.income,income+240)
 assert.deepEqual(w.results.rows[0].income,[140,100,0,0,0])
 const center=w.add(0,'townCenter',82.5,82.5);w.recount()
 command(w,0,'civicRelief',center)
 assert.equal(p.civic.credits,CAP-2)
 assert.match(w.notes.at(-1).text,/Ready in 90/)
 w.tick=900
 command(w,0,'civicRelief',center)
 assert.equal(p.civic.credits,CAP-4)
 assert.equal(report(w,q).credits,0)
}

// Exit and population checks account for ordinary queues. Recruits are
// actual workers and cannot spawn on top of one another.
{
 const w=game(),p=w.players[0],hq=p.hq
 fund(p)
 w.add(0,'home',77,82);w.recount()
 const rally={x:hq.x+9,y:hq.y+7}
 w.command(0,{kind:'go',ids:[hq.id],x:rally.x*100,y:rally.y*100})
 assert.deepEqual([hq.rally.x,hq.rally.y],[rally.x,rally.y])
 command(w,0,'civicSettlers',hq)
 assert.equal(p.civic.credits,CAP-3)
 assert.equal(workerCount(w,0),11)
 const recruits=w.owned.filter(u=>u.i===0&&u.k==='worker').slice(-3)
 assert(recruits.every(u=>u.home===hq.id&&w.land[cell(u.x,u.y)]&&!w.block[cell(u.x,u.y)]))
 assert.equal(new Set(recruits.map(u=>[u.x,u.y].join(','))).size,3)
 assert(recruits.every(u=>u.dest?.x===rally.x&&u.dest?.y===rally.y),'New arrivals inherit the headquarters rally')
 assert.equal(p.used+w.players[0].pending<=p.cap,true)
 command(w,0,'civicSettlers',hq)
 assert.equal(workerCount(w,0),11)
 assert.match(w.notes.at(-1).text,/Ready in 120/)
}
{
 const w=game(),p=w.players[0],hq=p.hq
 fund(p)
 while(p.cap-p.used>1){w.add(0,'worker',hq.x+4,hq.y+4);w.recount()}
 p.pending=1
 command(w,0,'civicSettlers',hq)
 assert.equal(p.civic.credits,CAP)
 assert.match(w.notes.at(-1).text,/Housing full/)
 p.pending=0
 const before=workerCount(w,0)
 const land=w.land.slice();w.land.fill(0)
 command(w,0,'civicSettlers',hq)
 assert.match(w.notes.at(-1).text,/exit is blocked/)
 assert.equal(p.civic.credits,CAP)
 assert.equal(p.civic.ready.civicSettlers,undefined)
 w.land.set(land)
 command(w,0,'civicSettlers',hq)
 assert.equal(workerCount(w,0),before+1)
 assert.equal(p.civic.credits,CAP-1)
 assert.equal(p.used,p.cap)
}

// Renewal repairs the four most damaged completed civilian sites. It
// respects ownership and cooldown, and does not spend credits on a full town.
{
 const w=game(),p=w.players[0]
 fund(p)
 command(w,0,'civicRenewal',p.hq)
 assert.match(w.notes.at(-1).text,/No damaged completed civilian services/)
 assert.equal(p.civic.credits,CAP)
 const targets=['home','flats','office','farm','market'].map((k,j)=>w.add(0,k,50+8*j,50))
 for(let j=0;j<targets.length;j++)targets[j].hp=targets[j].max*(.1+.15*j)
 const enemy=w.add(1,'home',80,65),unfinished=w.add(0,'home',80,75,true),hq=p.hq
 enemy.hp=enemy.max/2;unfinished.hp=1;hq.hp=hq.max/2
 const hpBefore=[...targets,enemy,unfinished,hq].map(u=>u.hp)
 w.recount()
 command(w,1,'civicRenewal',p.hq)
 assert.equal(p.civic.credits,CAP)
 const saved=decode(encode(w)),copied=clone(w)
 for(const world of [w,saved,copied]){
  const player=world.players[0]
  command(world,0,'civicRenewal',player.hq)
  const after=[...targets,enemy,unfinished,hq].map(u=>world.ids[u.id].hp)
  assert.deepEqual(after,hpBefore.map((hp,j)=>j<4?Math.min(targets[j].max,hp+Math.ceil(targets[j].max*.25)):hp))
  assert.equal(player.civic.credits,CAP-3)
  assert.equal(report(world,player).powers.civicRenewal.remaining,1500)
  command(world,0,'civicRenewal',player.hq)
  assert.match(world.notes.at(-1).text,/Ready in 150/)
  assert.deepEqual([...targets,enemy,unfinished,hq].map(u=>world.ids[u.id].hp),after)
 }
}
// Computer players hold credits during an ordinary opening, then use the
// same player-wide ability to rebuild a lost civilian workforce.
{
 const w=game(),p=w.players[0]
 fund(p);p.bot=true;w.tick=200
 aidComputer(w,p)
 assert.equal(p.civic.credits,CAP)
 const crew=w.owned.filter(u=>u.i===0&&u.k==='worker')
 for(const u of crew.slice(4))u.hp=0
 w.recount()
 aidComputer(w,p)
 assert.equal(workerCount(w,0),7)
 assert.equal(p.civic.credits,CAP-3)
}
// Save, clone and replay preserve credit carry, cooldown and the shared
// player-wide balance, rather than granting more aid on reconnect.
{
 const original=game(),p=original.players[0]
 fund(p,7);p.civic.carry=123
 command(original,0,'civicRelief',p.hq)
 const restored=decode(encode(original)),copied=clone(original)
 for(const w of [original,restored,copied]){
  for(let j=0;j<9;j++)w.step()
  command(w,0,'civicRelief',w.players[0].hq)
  command(w,0,'civicSettlers',w.players[0].hq)
 }
 for(const w of [restored,copied]){
  assert.deepEqual(report(w,w.players[0]),report(original,original.players[0]))
  assert.deepEqual(w.players[0].stock,p.stock)
  assert.equal(workerCount(w,0),workerCount(original,0))
 }
}
console.log('Pass: civic growth, government loss, ownership, shared cooldowns, relief accounting, safe worker recruitment, queue protection, save and replay')

// A desktop-client request goes through the actual bridge. Verify the
// report is visible only for the local side and a locked order gets the
// same server rejection shown by the tooltip. No network services involved.
const {createServer}=await import('node:net')
const {spawn}=await import('node:child_process')
const {once}=await import('node:events')
const {createInterface}=await import('node:readline')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'civic'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('Civic bridge test timed out')},20000)
try{
 const [socket]=await once(server,'connection')
 const input=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{
  for(;;){
   const next=await input.next()
   if(next.done)throw Error('Civic bridge closed')
   const p=JSON.parse(next.value)
   if(p.error)throw Error(p.error)
   if(check(p))return p
  }
 }
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 await read(p=>p.token==='civic')
 send({op:'solo',name:'Civic test',civ:3,level:0,map:0,size:0,count:2})
 await read(p=>p.init)
 const s=await read(p=>p.civic&&p.units)
 const hq=s.units.find(u=>u[2]===0&&u[1]==='hq')
 assert(hq)
 assert.equal(s.civic.credits,0)
 assert.equal(s.civic.rate,1)
 assert.equal(s.civic.powers.civicRelief.blocked,'Need 2 civic credits.')
 assert.equal(s.civic.powers.civicRenewal.blocked,'Need 3 civic credits.')
 send({op:'command',data:{kind:'up',what:'civicRelief',ids:[hq[0]],x:0,y:0,target:0}})
 const rejected=await read(p=>p.note==='Need 2 civic credits.')
 assert.equal(rejected.civic.credits,0)
 socket.destroy()
 console.log('Pass: real desktop bridge reports civic state and rejects unavailable powers')
}finally{
 clearTimeout(timer)
 child.kill()
 server.close()
}
