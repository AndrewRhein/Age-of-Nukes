import assert from 'node:assert/strict'
import {World,types,T} from '../engine/sim.mjs'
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
