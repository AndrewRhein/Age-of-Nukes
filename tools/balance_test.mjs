// Equal-spending fights for the attack helicopter: anti-aircraft guns and
// anti-air infantry must beat it, and it must not wipe out riflemen for free.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'

// Per soldier: one rifle order trains a squad of 15.
const cost=k=>types[k].cost.reduce((a,b)=>a+b,0)/(types[k].squad||1)
function arena(civ){
 const w=new World({players:[{civ},{civ}],seed:347,map:0})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.hq.x=p.hq.id%2?20:180
 w.recount()
 return w
}
// What each side has left, as a share of what it spent.
function duel(a,b,civ,budget=6000){
 const w=arena(civ),A=[],B=[]
 for(let i=0;i<Math.round(budget/cost(a));i++)A.push(w.add(0,a,96+(i%6)*1.2,90+Math.floor(i/6)*1.2))
 for(let i=0;i<Math.round(budget/cost(b));i++)B.push(w.add(1,b,96+(i%6)*1.2,112+Math.floor(i/6)*1.2))
 w.recount()
 w.command(0,{ids:A.map(u=>u.id),kind:'go',what:'attack',target:0,x:9900,y:11500,queue:false,attack:true})
 w.command(1,{ids:B.map(u=>u.id),kind:'go',what:'attack',target:0,x:9900,y:9100,queue:false,attack:true})
 for(let t=0;t<1800&&A.some(u=>u.hp>0)&&B.some(u=>u.hp>0);t++)w.step()
 const left=(l,k)=>l.filter(u=>u.hp>0).length*cost(k)/budget
 return [left(A,a),left(B,b)]
}
const civs=[0,1,4]
const mean=(a,b)=>civs.map(c=>duel(a,b,c)).reduce((s,[x,y])=>[s[0]+x/civs.length,s[1]+y/civs.length],[0,0])
const vs={aa:mean('apache','aa'),manpad:mean('apache','manpad'),rifle:mean('apache','rifle')}
const pct=([x,y])=>`${Math.round(x*100)}% / ${Math.round(y*100)}%`
assert(vs.aa[0]===0&&vs.aa[1]>.4,'Anti-aircraft guns should beat helicopters: '+pct(vs.aa))
assert(vs.manpad[0]===0&&vs.manpad[1]>.2,'Anti-air infantry should beat helicopters: '+pct(vs.manpad))
assert(vs.rifle[0]<.55,'Helicopters lose too little to riflemen: '+pct(vs.rifle))
console.log(`Pass: helicopters left after equal spending, helicopters / other side: AA guns ${pct(vs.aa)}, anti-air infantry ${pct(vs.manpad)}, riflemen ${pct(vs.rifle)}`)
