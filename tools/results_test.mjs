import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {FREIGHT_STUDIES} from '../engine/freight_research.mjs'
import {MUNICIPAL} from '../engine/municipal.mjs'
import {World,types,T,nations} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {brief,sample} from '../engine/dispatch.mjs'
import {modeRules} from '../engine/lobby.mjs'
import {Results,scores} from '../engine/results.mjs'

function game(count=2,options={}){
 const players=Array.from({length:count},(_,i)=>({name:'Commander',civ:i%4}))
 const w=new World({map:0,seed:72,players,...options})
 w.results=new Results(w)
 return w
}
function advance(w,n=1){
 while(n--){w.step();w.results.record(w)}
}
const resign=(w,i)=>w.command(i,{kind:'giveup',ids:[]})

// Death Match and later starts can set internal tier flags even on lines
// a nation cannot field. Results must count the same upgrades as F5.
{
 const players=nations.map(([name],civ)=>({name,civ}))
 const w=game(players.length,{players,...modeRules(6)})
 const german=players.findIndex(p=>p.name==='Germany')
 const all=Object.values(types).filter(d=>d.tech&&!d.municipal&&!d.freightResearch).length
 assert(w.players[german].tech.mortarTier2)
 assert.equal(w.results.rows[german].granted,all-6)
 for(const p of w.players)if(p.id!==0)resign(w,p.id)
 advance(w)
 for(const [i,r] of w.results.rows.entries()){
  const possible=i===german?all-6:all
  assert.equal(r.known,possible,players[i].name)
  assert.equal(r.possible,possible)
  assert.equal(r.granted,possible)
  assert.equal(r.researched,0)
 }
 const partial=game(2,{players:[players[german],players[0]],era:2})
 const row=partial.results.rows[0]
 const commander=partial.players[0]
 const start=Object.keys(commander.tech).length-5
 const armory=partial.add(0,'armory',80,80)
 armory.q.push({k:'guns',left:1})
 partial.recount()
 resign(partial,1)
 advance(partial)
 assert.equal(row.granted,start)
 assert.equal(row.known,start+1)
 assert.equal(row.researched,1)
 assert.equal(row.possible,all-6+MUNICIPAL.length+FREIGHT_STUDIES.length)
}
// The values at elimination survive the sweep, even with twelve seats.
{
 const w=game(12,{era:3}),p=w.players[0],{rows}=w.results
 const army=w.owned.filter(a=>!a.b&&a.i===0&&types[a.k].category!=='Civil')
 const [economy,force]=scores(w,0),used=p.used
 resign(w,0)
 advance(w)
 assert.equal(w.win,-1)
 assert.equal(rows[0].end,1)
 assert.equal(rows[0].pop,used)
 assert.equal(rows[0].land+rows[0].air+rows[0].navy,army.length)
 assert.equal(rows[0].lost,0)
 assert.equal(rows[0].modern,0)
 assert.equal(rows[0].researched,0)
 assert(rows[0].known>0)
 assert.equal(rows[0].total,economy+force)
 assert.deepEqual(scores(w,0),[0,0])
 const snapshot=structuredClone(rows[0])
 for(let i=1;i<11;i++)resign(w,i)
 advance(w)
 assert.equal(w.win,11)
 assert.deepEqual(rows[0],snapshot)
 assert(rows.every(r=>r.total>0))
 assert.equal(rows[11].reason,'')
}
// Count actual casualties on the last step, even when one side is purged.
// Do not count starting tech as research.
{
 const w=game(2,{conquest:true}),p=w.players[0],rows=w.results.rows
 const stocks=p.stock.slice()
 advance(w,60*T)
 assert.equal(rows[0].income[4],p.stock[4]-stocks[4])
 assert(rows[0].income[4]>0)
 assert.equal(rows[0].income[3],p.stock[3]-stocks[3])
 assert(rows[0].income[3]>0)
 assert.equal(rows[0].industrial,0)
 p.hq.q.push({k:'avi',left:1})
 for(const i of [0,1])w.owned.find(a=>a.i===i&&a.k==='tank').hp=0
 resign(w,1)
 advance(w)
 assert.deepEqual(rows.map(r=>r.lost),[1,1])
 assert.equal(rows[0].researched,1)
 assert.equal(rows[0].modern,w.tick)
 assert.equal(rows[0].total,scores(w,0).reduce((a,b)=>a+b))
 assert.equal(w.results.history.at(-1)[0],w.tick)
}
// Deliveries earn credit only when unloaded. Recording leaves an otherwise
// identical battle untouched, including hidden resources and stockpiles.
{
 const w=game(),other=game()
 delete other.results
 const start=w.players[0].stock[0]
 for(const world of [w,other]){
  const hq=world.players[0].hq
  const bush=world.objs.find(o=>o.r===0&&Math.hypot(o.x-hq.x,o.y-hq.y)<10)
  const ids=world.army.filter(a=>a.i===0&&a.k==='worker').map(a=>a.id)
  world.command(0,{kind:'go',ids,target:bush.id,x:bush.x*100,y:bush.y*100})
 }
 advance(w,2000)
 while(other.tick<w.tick)other.step()
 assert(w.results.rows[0].income[0]>0)
 assert.equal(w.results.rows[0].income[0],w.players[0].stock[0]-start)
 const state=v=>[v.players.map(p=>p.stock),v.objs.map(a=>[a.id,a.x,a.y,a.hp,a.stock,a.cargo])]
 assert.deepEqual(state(w),state(other))
}
// A passenger in a destroyed vehicle on the elimination tick is a loss, not a survivor.
{
 const w=game()
 const soldier=w.army.find(a=>a.i===0&&a.k==='rifle')
 const carrier=w.add(0,'apc',soldier.x,soldier.y)
 soldier.inside=carrier.id
 w.recount()
 const before=scores(w,0)
 carrier.hp=0
 resign(w,0)
 advance(w)
 const row=w.results.rows[0]
 // The soldier and the armored carrier (the unarmed truck it replaced was
 // not counted as a fighting unit).
 assert.equal(row.lost,2)
 assert(row.army<before[1])
}
// Every funded attempt costs the full price, even if it later falls.
// Keep the furthest stage of a single project across retries and rewinds.
for(const mode of [8,9]){
 const w=game(2,{...modeRules(mode),era:3})
 const p=w.players[0],start=site=>w.command(0,{kind:'up',what:'wonder',ids:[site.id]})
 const a=w.add(0,'university',80,80),b=w.add(0,'university',90,80)
 w.recount()
 p.stock=[0,1600,1200,0,2000]
 start(a)
 start(b)
 assert.equal(p.record.spent,2400)
 assert.equal(brief(w,1).report,undefined)
 const saved=clone(w)
 const deadline=w.wonder.duration+w.wonder.hold
 w.tick=deadline-2
 advance(w)
 a.hp=0
 advance(w)
 assert.equal(w.win,-1)
 start(b)
 resign(w,1)
 advance(w)
 assert.equal(brief(w,1).report[0].spent,4800)
 assert.equal(w.results.rows[0].wonderTicks,deadline-1)
 assert.equal(w.results.rows[1].wonderTicks,undefined)
 // Replaying without the destruction must be independent of the retry.
 saved.tick=deadline-1
 advance(saved)
 assert.equal(saved.win,0)
 assert.equal(saved.results.rows[0].wonderTicks,deadline)
 assert.equal(brief(saved,0).report[0].spent,2400)
}
// A free project and a rejected order must not inflate reported spending.
{
 const w=game(2,modeRules(8)),p=w.players[0],lab=w.add(0,'university',80,80)
 w.recount()
 const order={kind:'up',what:'wonder',ids:[lab.id]}
 w.command(0,order)
 assert.equal(w.wonder.sites.length,0)
 w.godMode(p,true)
 w.command(0,order)
 assert.equal(w.wonder.sites.length,1)
 assert.equal(p.record.spent,0)
}
// Losing a command tank and losing the last producer have distinct causes.
{
 const w=game(3,modeRules(5))
 w.ids[w.players[0].commandTank].hp=0
 for(const u of w.owned)if(u.i===1&&types[u.k].producer)u.hp=0
 advance(w)
 assert.equal(w.win,2)
 assert.deepEqual(w.results.rows.map(r=>r.reason),['lost the command tank','lost the last unit producer',''])
}
// A contested hill pauses. Recaptures start fresh, and even an eliminated
// ally shares the final side's best hold, independent of population samples.
{
 const players=[1,1,2].map((team,civ)=>({team,civ,name:'P'+civ}))
 const w=game(3,{players,...modeRules(7)})
 const {x,y}=w.hill
 const a=w.add(0,'rifle',x,y)
 w.recount()
 advance(w,12)
 const enemy=w.add(2,'rifle',x+2,y)
 w.recount()
 advance(w,4)
 assert.equal(w.hill.held,12)
 resign(w,0)
 advance(w,5)
 assert(!w.ids[a.id])
 enemy.hp=0
 w.add(1,'rifle',x,y)
 w.recount()
 advance(w,8)
 const saved=clone(w)
 resign(w,2)
 advance(w)
 assert.deepEqual(w.results.rows.map(r=>r.hillBest),[12,12,5])
 saved.hill.held=saved.hill.goal-1
 advance(saved)
 assert.equal(saved.win,1)
 assert.deepEqual(saved.results.rows.map(r=>r.hillBest),[1800,1800,5])
}
console.log('Pass: Wonder spending, retries, hill teams, contested holds and rewound objectives')

// Fixed-step samples stay bounded without losing the opening or a draw.
{
 const w=game()
 for(let t=10*T;t<=8*3600*T;t+=10*T){w.tick=t;w.results.record(w)}
 resign(w,0);resign(w,1)
 advance(w)
 const {history,rows}=w.results
 assert.equal(w.win,-2)
 assert(rows.every(r=>r.end===w.tick))
 assert(history.length<=360&&history[0][0]===0)
 assert(history.every(([t],i)=>!i||t>history[i-1][0]))
 assert.equal(history.at(-1)[0],w.tick)
}
console.log('Pass: frozen standings, military losses, income, technology, draws and long histories')

// Two equal displayed scores can differ at full precision. Team Islands
// pools active allies, even when the room has no explicit team settings.
{
 const players=Array.from({length:6},(_,i)=>({name:'P'+i,civ:0}))
 const w=game(6,{players,map:7,...modeRules(6),victory:'time',minutes:5})
 resign(w,4)
 advance(w)
 w.tick=w.deadlineTick-1
 resign(w,5)
 w.players[0].stock.fill(999999)
 const tie=clone(w)
 for(const [i,k] of ['rocket','medic'].entries()){
  const {x,y}=w.players[i].hq
  w.add(i,k,x+4,y)
 }
 w.recount()
 const base=w.players.map(p=>w.worth(p))
 assert.deepEqual(scores(w,0),scores(w,1))
 // A small gap only: the Dec 27 infantry prices made it 2 points.
 assert(base[1]-base[0]>0&&base[1]-base[0]<=2)
 const replay=clone(w)
 advance(w)
 const {rows}=w.results
 assert.equal(w.win,1)
 assert.equal(rows[0].total,rows[1].total)
 assert.equal(rows[0].reason,'was outscored at the time limit')
 assert.deepEqual(rows.map(r=>r.investment),[...base.slice(0,4),undefined,undefined])
 const a=base[0]+base[2],b=base[1]+base[3]
 assert.deepEqual(rows.map(r=>r.timeValue),[a,b,a,b,undefined,undefined])
 assert(replay.results.rows.every(r=>!('timeValue' in r)))
 advance(replay)
 assert.deepEqual(replay.results.rows,rows)
 advance(tie)
 assert.equal(tie.win,0)
 assert.equal(tie.results.rows[1].reason,'lost the time-limit tiebreak')
 assert.deepEqual(tie.results.rows.slice(0,4).map(r=>r.timeValue),Array(4).fill(base[2]+base[3]))
}
// A full squad adds exactly one current order's price on every surface.
// The isolated legacy fractional fixture below also checks fractional shares.
{
 const w=game(),p=w.players[0],before=w.worth(p),army=scores(w,0)[1]
 const initial=w.timeline[0][1][1],price=types.rifle.cost.reduce((a,b)=>a+b)
 const squad=Array.from({length:types.rifle.squad},()=>w.add(0,'rifle',80,80))
 sample(w)
 assert.equal(w.worth(p),before+price)
 assert.equal(w.timeline.at(-1)[1][1],initial+price)
 assert.equal(scores(w,0)[1],Math.floor((initial+price)/10))
 assert.equal(price,285,'Current standard squad order fixture')
 assert.equal(scores(w,0)[1]-army,29,'Current full-order score delta')
 const carrier=w.add(0,'apc',80,80)
 squad[0].inside=carrier.id
 assert.equal(w.worth(p),before+price+types.apc.cost.reduce((a,b)=>a+b))
 carrier.hp=0
 sample(w)
 const survivors=price*(squad.length-1)/squad.length
 assert(Math.abs(w.worth(p)-before-survivors)<1e-9)
 assert(Math.abs(w.timeline.at(-1)[1][1]-initial-survivors)<1e-9)
}
// At current prices four standard squad members are worth 76, a medic 75.
// Their rounded score ties; exact standing investment decides the winner.
{
 const w=game(2,{victory:'time',minutes:5})
 w.add(0,'medic',80,80)
 for(let i=0;i<4;i++)w.add(1,'rifle',90,90)
 w.recount()
 w.tick=w.deadlineTick-1
 const replay=clone(w)
 advance(w)
 assert.equal(w.win,1)
 const [a,b]=w.results.rows
 assert.equal(a.total,b.total)
 assert.equal(b.timeValue-a.timeValue,1)
 advance(replay)
 assert.deepEqual(replay.results.rows,w.results.rows)
}
// Preserve fractional rounding coverage with an isolated synthetic old-price
// roster initialized before importing the real World and Results modules.
{
 const child=spawnSync(process.execPath,[fileURLToPath(new URL('./results_fractional_fixture.mjs',import.meta.url))],{stdio:'inherit',timeout:30000})
 assert.equal(child.status,0,'Isolated fractional investment fixture failed: '+(child.error||child.signal||''))
}
// Team Islands: one side splits the same three soldiers between allies.
{
 const w=game(4,{map:7,victory:'time',minutes:5})
 for(const i of [0,2,2,1,1,1])w.add(i,'rifle',80,80)
 w.recount()
 w.tick=w.deadlineTick-1
 advance(w)
 assert.equal(w.win,0)
 assert.equal(new Set(w.results.rows.map(r=>r.timeValue)).size,1)
 assert.equal(w.results.rows[1].reason,'lost the time-limit tiebreak')
}
// A passenger cannot win after the carrier goes down at full time.
{
 const w=game(2,{victory:'time',minutes:5})
 const carrier=w.add(1,'apc',80,80)
 w.add(1,'rifle',80,80).inside=carrier.id
 w.recount()
 carrier.hp=0
 w.tick=w.deadlineTick-1
 advance(w)
 assert.equal(w.win,0)
 assert.equal(w.results.rows[1].reason,'lost the time-limit tiebreak')
}
// Infantry can ride an APC inside an airlifter. The hangar falls just
// before scoring. Passenger order must not decide the tiebreak or losses.
for(const passengersFirst of [true,false]){
 const w=game(2,{victory:'time',minutes:5})
 const before=w.worth(w.players[1])
 let field,plane,apc,soldier
 function passengers(){
  soldier=w.add(1,'rifle',85,90)
  apc=w.add(1,'apc',85,90)
 }
 if(passengersFirst)passengers()
 field=w.add(1,'airport',85.5,90.5)
 plane=w.spawn(field,'airlift')
 if(!passengersFirst)passengers()
 soldier.inside=apc.id
 apc.passengers.push(soldier.id)
 apc.inside=plane.id
 plane.passengers.push(apc.id)
 w.recount()
 assert(w.worth(w.players[1])>before)
 field.hp=0
 assert.equal(w.worth(w.players[1]),before)
 assert.deepEqual(scores(w,1),scores(w,0))
 w.tick=w.deadlineTick-1
 advance(w)
 assert.equal(w.win,0)
 assert.equal(w.results.rows[1].reason,'lost the time-limit tiebreak')
 assert.equal(w.results.rows[1].lost,3)
 assert.equal(w.results.rows[1].land,w.results.rows[0].land)
 assert.equal(w.results.rows[1].pop,w.results.rows[0].pop)
}
// The side with the more expensive army loses its last producer on the
// deadline. It cannot eliminate the surviving opponent on points.
{
 const w=game(2,{victory:'time',minutes:5})
 w.add(0,'superTank',80,80)
 w.recount()
 for(const u of w.owned)if(u.i===0&&types[u.k].producer)u.hp=0
 assert(w.worth(w.players[0])>w.worth(w.players[1]))
 w.tick=w.deadlineTick-1
 advance(w)
 assert.equal(w.win,1)
 assert.equal(w.results.rows[0].reason,'lost the last unit producer')
 assert(w.results.rows.every(r=>!('timeValue' in r)))
}
// A concession on the last tick leaves no opposing side to score.
{
 const w=game(2,{victory:'time',minutes:5})
 w.tick=w.deadlineTick-1
 resign(w,0)
 advance(w)
 assert.equal(w.win,1)
 assert(w.results.rows.every(r=>!('timeValue' in r)))
}
console.log('Pass: exact time-limit investments, pooled ties, concessions and replay')

// Timeline inspection uses the public objective at the population sample.
// No coordinates, unit IDs, live references or per-tick history.
{
 const w=game(2,modeRules(7))
 const {x,y}=w.hill
 const interval=w.results.interval
 const unit=w.add(0,'rifle',x,y)
 w.recount()
 advance(w,interval)
 const captured=w.results.history.at(-1)
 assert.deepEqual(captured[3],{side:0,held:interval,contested:false})
 w.tick=2*interval-1
 w.add(1,'rifle',x+2,y)
 w.recount()
 advance(w)
 assert.deepEqual(w.results.history.at(-1)[3],{side:0,held:interval,contested:true})
 assert.equal(captured[3].contested,false)
 unit.hp=0
 advance(w,interval)
 assert.equal(w.results.history.at(-1)[3].side,1)
 // Repeated compression keeps the public clock attached to its tick.
 for(let n=4;n<=800;n++){
  w.tick=n*interval
  w.hill.held=n
  w.results.record(w)
 }
 assert(w.results.history.length<=360)
 for(const [tick,,,hill] of w.results.history)if(tick>=4*interval)assert.equal(hill.held,tick/interval)
}
for(const mode of [8,9]){
 const w=game(2,{...modeRules(mode),era:3})
 const labs=w.players.map(p=>w.add(p.id,'university',80+10*p.id,80))
 w.recount()
 assert.deepEqual(w.results.history[0][3],{leader:-1})
 for(const p of w.players){
  p.stock.fill(5000)
  w.command(p.id,{kind:'up',what:'wonder',ids:[labs[p.id].id]})
 }
 advance(w,w.results.interval)
 const tied={leader:0,ready:1800,end:1800+w.wonder.hold,tied:true}
 assert.deepEqual(w.results.history.at(-1)[3],tied)
 const replay=clone(w)
 labs[0].hp=0
 advance(w,w.results.interval)
 assert.deepEqual(w.results.history.at(-1)[3],{...tied,leader:1,tied:false})
 assert.deepEqual(w.results.history[1][3],tied)
 replay.tick=tied.end-1
 advance(replay)
 assert.equal(replay.win,-2)
 assert.deepEqual(replay.results.history.at(-1)[3],tied)
}
console.log('Pass: timeline samples keep public hill and Wonder clocks through ties, destruction, rewinds and compression')
