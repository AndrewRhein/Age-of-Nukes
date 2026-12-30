// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {earn,report,goalFor,GOALS} from '../engine/prosperity.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import * as lobby from '../engine/lobby.mjs'

const start=(players=[{civ:3},{civ:3}],extra={})=>new World({map:0,size:1,seed:194,victory:'prosperity',minutes:15,players,peace:true,...extra},true)
const tick=w=>{w.step();w.results?.record(w)}
const run=(w,n)=>{for(let i=0;i<n;i++)tick(w)}
const cmd=(w,i,k,what,u,target=0)=>w.command(i,{kind:k,what,ids:u?[u.id]:[],target,x:0,y:0})
const income=(w,i)=>w.results.rows[i].income.reduce((a,b)=>a+b,0)
const earned=(w,i)=>report(w).earned[i]
const team=[{civ:3,team:1},{civ:3,team:1},{civ:3,team:2}]
assert.deepEqual(lobby.MINUTES.map(goalFor),GOALS)
assert.equal(goalFor(undefined),10000);assert.equal(goalFor(-1),10000)
{
 const w=start(team,{god:true,resources:3,minutes:90})
 assert.equal(w.prosperity.goal,80000);assert.deepEqual(report(w).earned,[0,0,0]);assert(!w.allowGod&&!w.players[0].god)
 w.godMode(w.players[0],true);assert(!w.players[0].god)
 cmd(w,0,'chat','/god');assert.match(w.notes.at(-1).text,/disabled/)
 const p=w.players[0],q=w.players[1],market=w.add(0,'market',80.5,80.5)
 w.recount();w.results=new Results(w)
 const from=p.stock[0],to=q.stock[0]
 cmd(w,0,'chat','/give 1 0 100')
 assert.equal(p.stock[0],from-100);assert.equal(q.stock[0],to+100)
 cmd(w,0,'up','sell0',market);cmd(w,0,'up','buy0',market)
 cmd(w,0,'train','worker',p.hq)
 assert(p.hq.q.length)
 w.command(0,{kind:'cancel',what:'worker',ids:[p.hq.id],target:p.hq.q[0].serial,x:0,y:0})
 assert.equal(p.hq.q.length,0)
 p.civic={credits:8,carry:0,ready:{}}
 cmd(w,0,'up','civicRelief',p.hq)
 assert.equal(income(w,0),240)
 assert.deepEqual(report(w).earned,[0,0,0],'Starting stock, gift, trades, refund or relief counted')
 // Real delivery plus exact tax payments.
 const worker=w.owned.find(u=>u.i===0&&u.k==='worker')
 const hero=w.owned.find(u=>u.i===0&&u.k==='president')
 p.heroXp=450;hero.x=p.hq.x+4.5;hero.y=p.hq.y-1.5
 worker.x=p.hq.x+3.5;worker.y=p.hq.y+.5;worker.job='return';worker.target=p.hq.id;worker.cargo=17.5;worker.carry=0
 w.recount()
 for(let t=0;t<80&&worker.cargo;t++)tick(w)
 assert.equal(worker.cargo,0)
 assert.equal(w.results.rows[0].income[0]-140,20.125)
 assert.equal(earned(w,0),income(w,0)-240)
 run(w,100)
 assert(w.results.rows[0].income[4]>0)
 assert.equal(earned(w,0),income(w,0)-240)
}
function arena(){
 const w=start(undefined,{minutes:90})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000)
 w.recount();w.results=new Results(w)
 return w
}
{
 const w=arena(),p=w.players[0]
 const a=w.add(0,'market',78,87),b=w.add(0,'market',114,87)
 for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87)
 w.recount()
 const truck=w.spawn(a,'trade');w.recount()
 w.command(0,{ids:[truck.id],kind:'go',target:b.id,x:b.x*100,y:b.y*100})
 const before=p.stock[2]
 for(let j=0;j<1200&&p.stock[2]===before;j++)tick(w)
 assert(p.stock[2]>before,'Real freight did not complete')
 assert.equal(w.results.rows[0].income[2],p.stock[2]-before)
 assert.equal(earned(w,0),income(w,0))
 const fish=w.add(0,'fishing',95,101)
 w.land[cell(95,101)]=0;w.recount();cmd(w,0,'up','fish',fish)
 run(w,30)
 assert(w.results.rows[0].income[0]>=6)
 assert.equal(earned(w,0),income(w,0))
}
{
 const w=start(undefined,{conquest:true,minutes:90});w.results=new Results(w)
 run(w,30)
 assert(w.results.rows[0].income[3]>0,'Connected starting pump failed')
 assert.equal(earned(w,0),income(w,0))
 const center=w.add(0,'townCenter',80.5,80.5),worker=w.add(0,'worker',84,81)
 center.district={kind:'districtExchange',left:0,carry:0,earned:0}
 worker.job='return';worker.target=center.id;worker.cargo=23;worker.carry=0
 w.recount()
 for(let t=0;t<120&&worker.cargo;t++)tick(w)
 assert.equal(worker.cargo,0);assert(center.district.earned>=2)
 assert.equal(earned(w,0),income(w,0))
}
console.log('Pass: genuine worker delivery, local commission, tax, real freight, fishing and oil; no transfers, swaps, relief, refunds or God mode')

// Seed near the threshold, then the actual final tick earns taxes and
// resolves all opposing successes and losses before scoring.
function near(w,id,points){earn(w,id,points);w.players[id].taxCarry=599}
{
 const w=start();w.results=new Results(w)
 near(w,0,4999);near(w,1,4999)
 const saved=decode(encode(w)),copied=clone(w)
 for(const game of [w,saved,copied]){
  tick(game);assert.equal(game.win,0)
  assert(game.prosperity.decided&&game.prosperity.tied)
  assert.equal(game.results.rows[0].prosperityPercent,report(game).sides[0].percent)
  assert(game.results.history.at(-1).at(-1).percent>=100)
 }
 assert.deepEqual(report(w),report(saved));assert.deepEqual(report(w),report(copied))
}
{
 const w=start(team)
 near(w,0,5001);near(w,1,5000);near(w,2,5002)
 tick(w);assert.equal(w.win,2,'Higher average wins, not greater raw team total');assert(!w.prosperity.tied)
}
{
 const w=start(team);w.results=new Results(w)
 near(w,0,6000);earn(w,1,3999)
 cmd(w,0,'giveup','');w.players[1].taxCarry=599
 tick(w);assert(w.players[0].dead);assert.equal(w.win,1)
 assert.equal(report(w).sides[0].goal,10000)
 assert.equal(w.results.rows[0].prosperityEarned,report(w).earned[0])
}
{
 const w=start([{civ:3},{civ:3},{civ:3}])
 near(w,0,10000);cmd(w,0,'giveup','')
 tick(w);assert(w.players[0].dead);assert.equal(w.win,-1)
 cmd(w,1,'giveup','');tick(w);assert.equal(w.win,2);assert(!w.prosperity.decided)
}
{
 const w=start();near(w,0,5000);cmd(w,0,'giveup','');cmd(w,1,'giveup','')
 tick(w);assert.equal(w.win,-2);assert(!w.prosperity.decided)
}
for(const victory of ['conquest','hq','time','hill','wonder','defend','regicide']){
 const w=start(undefined,{victory})
 assert(!w.prosperity);assert.equal(!!w.deadlineTick,victory==='time')
 for(const old of [clone(w),decode(encode(w))])assert(!old.prosperity)
}
for(let count=2;count<=12;count++)for(const minutes of lobby.MINUTES){
 const seats=Array.from({length:count},(_,i)=>({civ:i%9,color:i,team:i%3+1,bot:i!==0}))
 const code=lobby.encode({map:12,size:5,mode:0,level:2,resources:3,era:3,pop:2000,victory:'prosperity',minutes,reveal:2,speed:2,cheats:true,seats})
 const parsed=lobby.parse(code),decoded=lobby.decode(code)
 assert.equal(code.length,12+lobby.roomCodeInfo.seatWidths[count]);assert.equal(code[0],'9')
 assert.equal(parsed.minutes,minutes);assert.equal(parsed.victory,'prosperity')
 assert.deepEqual(parsed.seats,seats);assert.equal(decoded.cheats,false)
 assert.equal(lobby.decode('4'+code.slice(1)),null)
}
for(const mode of [5,7,8,9])assert.notEqual(lobby.decode(lobby.encode({mode,victory:'prosperity',seats:[{},{}]})).victory,'prosperity')
console.log('Pass: race targets, unequal teams, same-tick resolution, elimination, save/clone, legacy defaults and all room seat counts')

// The actual desktop bridge reports public progress, rejects the God-mode
// request, and includes final race contributions when normal elimination ends.
import {createServer} from 'node:net'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'prosperity'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('Prosperity bridge timeout')},20000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=data=>socket.write(JSON.stringify(data)+'\n')
 const read=async match=>{for(;;){const v=await it.next();if(v.done)throw Error('Unexpected socket close');const p=JSON.parse(v.value);if(match(p))return p}}
 await read(p=>p.token==='prosperity')
 send({op:'solo',name:'City race',civ:3,level:0,map:0,size:0,count:2,god:true,victory:'prosperity',minutes:45})
 const init=await read(p=>p.init)
 assert.equal(init.victory,'prosperity');assert.equal(init.limit,0)
 send({op:'speed',speed:2,pause:true})
 const initial=await read(p=>p.prosperity&&p.pause)
 assert.equal(initial.prosperity.goal,20000);assert(!initial.god)
 assert.equal(initial.prosperity.sides.length,2)
 send({op:'command',data:{kind:'chat',what:'/god',ids:[]}})
 const rejected=await read(p=>p.note?.includes('disabled for the Prosperity race'))
 assert(!rejected.god)
 send({op:'speed',speed:2,pause:false})
 const later=await read(p=>p.prosperity?.earned[0]>initial.prosperity.earned[0])
 assert(later.prosperity.earned[0]>0)
 send({op:'command',data:{kind:'giveup',ids:[]}})
 const final=await read(p=>p.win!==-1&&p.results)
 assert.equal(final.win,1);assert(!final.prosperity.decided)
 assert.equal(final.results.rows[0].prosperityEarned,final.prosperity.earned[0])
 socket.destroy()
 console.log('Pass: real desktop bridge initial race goal, public earned progress, disabled God mode and final result')
}finally{
 clearTimeout(timer);child.kill();server.close()
}
