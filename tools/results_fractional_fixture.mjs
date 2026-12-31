// Isolated test process: keep the former fractional order total as a
// controlled test fixture without mutating production data or its cached weights.
import assert from 'node:assert/strict'
const {types}=await import('../engine/roster.mjs')
types.rifle.cost=[315,0,0,0,25]
const {World}=await import('../engine/sim.mjs')
const {Results,scores}=await import('../engine/results.mjs')
const {clone}=await import('../engine/clone.mjs')
const {sample}=await import('../engine/dispatch.mjs')
function game(options={}){
 const players=Array.from({length:2},(_,i)=>({name:'Commander',civ:i%4}))
 const w=new World({map:0,seed:72,players,...options})
 w.results=new Results(w)
 return w
}
function advance(w){w.step();w.results.record(w)}
{
 const w=game(),p=w.players[0],before=w.worth(p),army=scores(w,0)[1]
 const initial=w.timeline[0][1][1],price=types.rifle.cost.reduce((a,b)=>a+b)
 assert.equal(price,340)
 const squad=Array.from({length:types.rifle.squad},()=>w.add(0,'rifle',80,80))
 sample(w)
 assert.equal(w.worth(p),before+price)
 assert.equal(w.timeline.at(-1)[1][1],initial+price)
 assert.equal(scores(w,0)[1],Math.floor((initial+price)/10))
 assert.equal(scores(w,0)[1]-army,34)
 const carrier=w.add(0,'apc',80,80)
 squad[0].inside=carrier.id
 assert.equal(w.worth(p),before+price+types.apc.cost.reduce((a,b)=>a+b))
 carrier.hp=0
 sample(w)
 const survivors=price*(squad.length-1)/squad.length
 assert(Math.abs(w.worth(p)-before-survivors)<1e-9)
 assert(Math.abs(w.timeline.at(-1)[1][1]-initial-survivors)<1e-9)
}
{
 const w=game({victory:'time',minutes:5})
 w.add(0,'medic',80,80)
 for(const k of ['scout','rifle','rifle'])w.add(1,k,90,90)
 w.recount()
 w.tick=w.deadlineTick-1
 const replay=clone(w)
 advance(w)
 assert.equal(w.win,1)
 const [a,b]=w.results.rows
 assert.equal(a.total,b.total)
 assert(Math.abs(b.timeValue-a.timeValue-1/3)<1e-9)
 advance(replay)
 assert.deepEqual(replay.results.rows,w.results.rows)
}
console.log('Pass: isolated fractional whole-order, surviving member shares, exact time-limit tiebreak and clone results')
