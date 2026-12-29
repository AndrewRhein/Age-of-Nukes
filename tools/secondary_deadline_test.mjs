import assert from 'node:assert/strict'
import {World,T,secondaryDeadlineMinutes} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {income} from '../engine/rules.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {Timeline} from '../engine/timeline.mjs'
import {modeRules,encode as roomCode} from '../engine/lobby.mjs'

const players=n=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:3}))
const options={players:players(2),seed:177,map:0,size:0,mode:0}
function arena(victory='conquest',extra={}){
 const w=new World({...options,victory,secondaryDeadline:15,minutes:90,...extra},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const a of w.owned)w.footprint(a,j=>w.block[j]=a.id)
 w.layoutChanged();w.recount();w.results=new Results(w)
 return w
}
function addHome(w,i,n=1){
 for(let j=0;j<n;j++)w.add(i,'home',30+Math.floor(i/2)*30+j*5,30+(i%2)*40)
 w.recount()
}
const advance=w=>{w.step();w.results.record(w)}
const scoreRows=w=>w.results.rows.map(r=>r.timeValue)
const noScore=w=>assert(w.results.rows.every(r=>!('timeValue' in r)))

for(const minutes of [15,30,45,60,90]){
 const w=new World({...options,secondaryDeadline:minutes})
 assert.equal(w.secondaryDeadlineTick,minutes*60*T)
 assert(!w.deadlineTick)
}
for(const invalid of [undefined,null,0,-1,14,15.5,'15',120,true]){
 const w=new World({...options,secondaryDeadline:invalid})
 assert(!w.secondaryDeadlineTick)
}
for(const unsupported of [{code:'online'},{mode:2},{mode:3},{mode:4},{mode:5},{mode:6},{mode:7},{mode:8},{mode:9},
 {city:true},{front:true},{stress:true},{deathMatch:true},{...modeRules(5)},{...modeRules(6)}, {...modeRules(7)},
 {...modeRules(8)},{...modeRules(9)},{victory:'time'},{victory:'unknown'}]){
 assert.equal(secondaryDeadlineMinutes({...options,secondaryDeadline:15,...unsupported}),0)
}
const oldTime=new World({...options,victory:'time',minutes:30,secondaryDeadline:90})
assert.equal(oldTime.deadlineTick,30*60*T)
assert(!oldTime.secondaryDeadlineTick)
const old=new World({...options})
assert(!old.secondaryDeadlineTick&&!old.deadlineTick)
const codeOptions={map:0,size:0,mode:0,level:1,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:0,speed:1,seats:[{civ:0,color:0},{civ:1,color:1}]}
assert.equal(roomCode(codeOptions),roomCode({...codeOptions,secondaryDeadline:15}),'online room encoding changed')

for(const victory of ['conquest','hq','prosperity']){
 const w=arena(victory)
 addHome(w,1,3)
 // Starting/unspent resources and the race leader do not change the
 // existing time-limit standings when the secondary clock resolves.
 w.players[0].stock.fill(999999)
 if(w.prosperity)w.prosperity.earned[0]=Math.floor(w.prosperity.goal*1000*.9)
 w.tick=w.secondaryDeadlineTick-2
 advance(w);assert.equal(w.win,-1);noScore(w)
 const copied=clone(w),saved=decode(encode(w))
 assert.equal(saved.secondaryDeadlineTick,w.secondaryDeadlineTick)
 for(const x of [w,copied,saved]){
  advance(x)
  assert.equal(x.tick,15*60*T)
  assert.equal(x.win,1)
  assert.equal(x.results.rows[0].reason,'was outscored at the time limit')
  assert(scoreRows(x)[1]>scoreRows(x)[0])
  if(x.prosperity)assert(!x.prosperity.decided)
  const tick=x.tick;x.step();assert.equal(x.tick,tick)
 }
 assert.deepEqual(copied.results.rows,w.results.rows)
 assert.deepEqual(saved.results.rows,w.results.rows)
 assert.deepEqual(deserialize(encode(copied)),deserialize(encode(w)))
 // Loaded games sanitize legacy market policy. Compare the complete
 // deterministic result and player resources; copied world matches all state.
 assert.deepEqual(saved.players.map(p=>p.stock),w.players.map(p=>p.stock))
}
for(const victory of ['conquest','hq','prosperity']){
 for(const sameTick of [false,true]){
  const w=arena(victory);addHome(w,0,10)
  if(sameTick)w.tick=w.secondaryDeadlineTick-1
  // Even the highest investment cannot win after actual primary elimination.
  w.players[0].hq.hp=0
  assert(w.worth(w.players[0])>w.worth(w.players[1]))
  advance(w);assert.equal(w.win,1);noScore(w)
 }
}
// Genuine tax income reaches the primary Prosperity goal on exactly the
// secondary clock tick; the richer standing city must not steal its win.
for(const sameTick of [false,true]){
 const w=arena('prosperity')
 addHome(w,0);addHome(w,1,6)
 w.prosperity.earned[0]=w.prosperity.goal*1000-1000
 w.players[0].taxCarry=60*T-income(w.players[0])
 if(sameTick)w.tick=w.secondaryDeadlineTick-1
 advance(w)
 assert.equal(w.prosperity.earned[0],w.prosperity.goal*1000)
 assert.equal(w.win,0);assert(w.prosperity.decided&&!w.players[1].dead)
 noScore(w)
}
// Equal pooled assets use the lowest live seat. Previously eliminated
// commanders do not add value or receive a deadline score.
{
 const list=players(4).map((p,i)=>({...p,team:i%2+1}))
 const w=arena('conquest',{players:list})
 addHome(w,0,2);addHome(w,2,1);addHome(w,1,3)
 w.tick=w.secondaryDeadlineTick-1;advance(w)
 assert.equal(w.win,0)
 assert.equal(new Set(scoreRows(w)).size,1)
 assert.equal(w.results.rows[1].reason,'lost the time-limit tiebreak')
 const v=arena('hq',{players:list})
 v.command(0,{kind:'giveup',ids:[]});advance(v)
 addHome(v,2,10)
 v.tick=v.secondaryDeadlineTick-1;advance(v)
 assert.equal(v.win,2)
 assert.equal(v.results.rows[0].timeValue,undefined)
 assert.equal(v.results.rows[0].reason,'resigned')
}
// Replaying a late primary concession before the same score tick must
// replace the previous timeout result, not retain an old winner or scores.
{
 const w=arena('conquest');addHome(w,0,3)
 w.tick=w.secondaryDeadlineTick-1
 const checkpoint=clone(w)
 advance(w);assert.equal(w.win,0);assert(scoreRows(w)[0]>scoreRows(w)[1])
 const timeline=new Timeline(0,100),order={kind:'giveup',ids:[]}
 timeline.add({seat:0,nonce:'late',seq:1,stamp:(checkpoint.tick-3)*100},order)
 for(const replay of [clone(checkpoint),decode(encode(checkpoint))]){
  timeline.rewind(checkpoint.tick)
  for(const o of timeline.due(replay.tick))replay.command(o.seat,o.c)
  advance(replay)
  assert.equal(replay.win,1);noScore(replay)
 }
 const draw=clone(checkpoint)
 for(const p of draw.players)draw.command(p.id,order)
 advance(draw);assert.equal(draw.win,-2);noScore(draw)
}
console.log('Pass: local secondary clock, primary same-tick precedence, genuine Prosperity income, existing pooled score/ties, legacy/online guard, saved and cloned continuation')
