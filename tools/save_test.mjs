// A match written to bytes and read back must play on exactly like the
// original, so a player whose game closed can rejoin from the last save.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'

const room={code:'save',map:3,size:3,seed:417,start:0,players:Array.from({length:8},(_,i)=>({name:'P'+i,civ:i%7,color:i,team:0,bot:i>0}))}
const fingerprint=w=>{
 let h=2166136261>>>0
 const mix=s=>{for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0}
 for(const u of [...w.objs].sort((a,b)=>a.id-b.id))mix(u.id+u.k+u.i+u.x.toFixed(5)+u.y.toFixed(5)+u.hp.toFixed(3)+(u.job||'')+(u.target||''))
 for(const p of w.players)mix(p.stock.map(n=>n.toFixed(4)).join()+p.dead+p.used+(p.mind?.missions?.length||0))
 mix(JSON.stringify(w.results.summary?.()??''))
 return h.toString(16)+'/'+w.tick+'/'+w.objs.length
}
const orders=w=>{
 if(w.tick%40)return
 const ids=w.army.filter(u=>u.i===0&&u.k!=='worker').slice(0,12).map(u=>u.id)
 const hq=w.players[0].hq
 if(ids.length)w.command(0,{kind:'go',ids,target:0,x:Math.round((hq.x+((w.tick/40)%5)*3-6)*100),y:Math.round((hq.y+8)*100),what:'line'})
}
const play=(w,until,each)=>{while(w.tick<until){orders(w);w.step();w.results.record(w);each?.(w)}}
const a=new World(room)
a.results=new Results(a)
play(a,1500)
let t0=performance.now()
// The game saves a copy it took earlier, computer players and all.
const bytes=encode(clone(a))
const wrote=performance.now()-t0
t0=performance.now()
const b=decode(bytes)
const read=performance.now()-t0
assert(b instanceof World&&b.results instanceof Results,'classes come back')
assert.equal(typeof b.random,'function')
assert.equal(fingerprint(b),fingerprint(a))
const marks=[]
play(a,3300,w=>{if(w.tick%300===0)marks.push(fingerprint(w))})
let k=0
play(b,3300,w=>{if(w.tick%300===0)assert.equal(fingerprint(w),marks[k++],'The saved match drifted at tick '+w.tick)})
// A save of a match that was itself read back, later on.
const c=decode(encode(b))
play(b,3600);play(c,3600)
assert.equal(fingerprint(c),fingerprint(b))
// Something that cannot be written stops the save instead of being lost.
const d=decode(encode(a));d.players[0].oops=()=>1
assert.throws(()=>encode(d),/Cannot save/)
console.log(`Pass: a saved match plays on identically through tick 3600 (${(bytes.length/1e6).toFixed(1)} MB, write ${wrote.toFixed(0)} ms, read ${read.toFixed(0)} ms)`)
