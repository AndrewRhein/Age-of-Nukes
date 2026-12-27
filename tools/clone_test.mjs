// A copied match must play on exactly like the original, so an online
// client can rewind to a recent copy instead of replaying from the start.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'

const room={code:'clone',map:3,size:3,seed:991,start:0,players:Array.from({length:8},(_,i)=>({name:'P'+i,civ:i%4,color:i,team:0,bot:i>0}))}
const fingerprint=w=>{
 let h=2166136261>>>0
 const mix=s=>{for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0}
 for(const u of [...w.objs].sort((a,b)=>a.id-b.id))mix(u.id+u.k+u.i+u.x.toFixed(5)+u.y.toFixed(5)+u.hp.toFixed(3)+(u.job||''))
 for(const p of w.players)mix(p.stock.map(n=>n.toFixed(4)).join()+p.dead)
 return h.toString(16)+'/'+w.tick+'/'+w.objs.length
}
// Seat 0 keeps sending its army about, like a player would.
const orders=w=>{
 if(w.tick%40)return
 const ids=w.army.filter(u=>u.i===0&&u.k!=='worker').slice(0,12).map(u=>u.id)
 const hq=w.players[0].hq
 if(ids.length)w.command(0,{kind:'go',ids,target:0,x:Math.round((hq.x+((w.tick/40)%5)*3-6)*100),y:Math.round((hq.y+8)*100),what:'line'})
}
const play=(w,until,each)=>{while(w.tick<until){orders(w);w.step();each?.(w)}}
const a=new World(room)
play(a,600)
const t0=performance.now()
const b=clone(a)
const took=performance.now()-t0
assert.equal(fingerprint(b),fingerprint(a))
const marks=[]
play(a,2400,w=>{if(w.tick%300===0)marks.push(fingerprint(w))})
let k=0
play(b,2400,w=>{if(w.tick%300===0)assert.equal(fingerprint(w),marks[k++],'The copy drifted at tick '+w.tick)})
// A copy of a copy, from later on, too.
const c=clone(b)
play(b,2700);play(c,2700)
assert.equal(fingerprint(c),fingerprint(b))
console.log(`Pass: a copied match plays on identically through tick 2700 (${a.objs.length} objects, copy ${took.toFixed(1)} ms)`)
