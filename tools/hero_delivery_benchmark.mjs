import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mentorDelivery} from '../engine/hero_leadership.mjs'
import {encode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
// Optional unchanged engine directory for a paired comparison. All
// real-work outcomes must match exactly, including fractional resources.
const path=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const OldWorld=path?(await import(new URL('sim.mjs',path))).World:World
const oldEncode=path?(await import(new URL('save.mjs',path))).encode:encode
const oldMentorDelivery=path?(await import(new URL('hero_leadership.mjs',path))).mentorDelivery:mentorDelivery
const options={players:[{civ:0},{civ:1},{civ:2},{civ:3}],map:0,seed:301,size:5}
// Synthetic simultaneous delivery batch: workers are placed next to their
// own headquarters, not walking a full harvest cycle. Work measures only
// the normal cargo-unload branch plus its usual idle/next-task handling.
// The replacement case moves the leaders to the end of the active list.
function setup(W, replacement){
 const w=new W(options,true),crew=[],leaders=[]
 for(let i=0;i<4;i++){
  const p=w.players[i],a=p.hq
  for(let j=0;j<500;j++){
   const u=w.add(i,'worker',a.x+a.size/2+.5,a.y+(j%3-1)*.5)
   crew.push(u)
  }
  let hero=w.owned.find(u=>u.i===i&&u.k==='president')
  if(replacement)hero.hp=0
  else leaders.push(hero)
 }
 if(replacement)for(const p of w.players)leaders.push(w.add(p.id,'president',p.hq.x,p.hq.y))
 leaders.forEach((h,i)=>{const a=w.players[i].hq;h.x=a.x+a.size/2+.5;h.y=a.y+2;h.job='idle'})
 w.recount()
 assert.equal(crew.length,2000)
 return {w,crew,leaders}
}
function wave(f,actual,version,wave,includeRecount){
 for(let j=0;j<f.crew.length;j++){
  const u=f.crew[j],p=f.w.players[u.i]
  u.job='return';u.cargo=17.5;u.carry=j%3;u.target=p.hq.id;u.task=null;u.source=0
 }
 // Vary live eligibility by seat each wave.
 for(const [i,hero] of f.leaders.entries())hero.job=(wave+i)%5===1?'move':'idle'
 const before=process.cpuUsage()
 f.w.recount()
 if(actual==='recount'){const t=process.cpuUsage(before);return {total:(t.user+t.system)/1000,digest:f.w.active.map(u=>u.id)}}
 const start=includeRecount?before:process.cpuUsage()
 const bonuses=[]
 if(actual){for(const u of f.crew)f.w.work(u)}
 else for(const u of f.crew)bonuses.push(version(f.w,u))
 const t=process.cpuUsage(start)
 const total=(t.user+t.system)/1000
 const digest=actual?{xp:f.w.players.map(p=>p.heroXp),stock:f.w.players.map(p=>p.stock),delivered:f.w.players.map(p=>p.delivered),cargo:f.crew.map(u=>u.cargo)}:{xp:f.w.players.map(p=>p.heroXp),bonuses}
 return {total,digest}
}
for(const replacement of [false,true])for(const mode of ['helper','work','work+recount','recount']){
 const actual=mode==='recount'?'recount':mode!=='helper'
 const old=setup(OldWorld,replacement),next=setup(World,replacement)
 const times=[[],[]]
 for(let i=0;i<24;i++){
  const f=[old,next],versions=[oldMentorDelivery,mentorDelivery],results=[]
  for(const j of i%2===0?[0,1]:[1,0]){const r=wave(f[j],actual,versions[j],i,mode==='work+recount');results[j]=r;if(i>=4)times[j].push(r.total)}
  assert.deepEqual(results[0].digest,results[1].digest)
  if(mode.startsWith('work'))assert(results[0].digest.cargo.every(x=>x===0),'worker failed genuine delivery')
 }
 // V8 can serialize an equivalent plain graph differently (e.g. object
 // storage representation after JIT warmup). Compare the decoded graph.
 assert(isDeepStrictEqual(deserialize(oldEncode(old.w)),deserialize(encode(next.w))),
  'Serialized game-state graphs differ after the same ordered deliveries')
 const med=a=>a.toSorted((a,b)=>a-b)[a.length>>1]
 console.log({replacement,mode,medianCPU:times.map(med),pairedRatio:med(times[1].map((v,i)=>v/times[0][i]))})
}
