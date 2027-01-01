// The special units made for the custom civs: who can train them, and that the
// charge, the knockdown blow and the healing blow work and are deterministic.
import assert from 'node:assert/strict'
import {World,types,nations,builtIn} from '../engine/sim.mjs'
import {offered,label} from '../engine/doctrine.mjs'
import {civs,specials} from '../engine/civs.mjs'
import {encode,decode} from '../engine/save.mjs'
const own={'wild-west':['lancer','warDog'],'silverback-empire':['brute','shield'],'north-pole':['krampus','walker']}
for(const [key,list] of Object.entries(own)){
 const civ=builtIn+civs.findIndex(c=>c.key===key)
 assert(civ>=builtIn,key+' is missing')
 for(const k of list){assert(specials.includes(k)&&offered(civ,k),key+' cannot train '+k);assert.notEqual(label(civ,k),types[k].name===label(civ,k)&&k!=='krampus'?types[k].name:'',k+' has no name of its own')}
 for(const k of ['raider','breacher'])assert(civs[civ-builtIn].names[k],key+' has no name for '+k)
 for(const k of ['lancer','brute','krampus'])assert.equal(offered(civ,k),list.includes(k))
}
for(let c=0;c<builtIn;c++)for(const k of ['lancer','brute','krampus'])assert(!offered(c,k),nations[c][0]+' got '+k)
function duel(k,foe,n=1){
 const w=new World({players:[{civ:0},{civ:3}],seed:7,map:5})
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]));w.reserves.clear();w.layoutChanged()
 const a=w.add(0,k,80.5,80.5),all=Array.from({length:n},(_,i)=>w.add(1,foe,81.1,80.5+i*.5))
 w.recount();w.step()
 return {w,a,all}
}
const blow=(w,a,t)=>{const was=t.hp;a.cd=0;a.x=t.x-a.radius-t.radius;a.y=t.y;w.fire(a,t);return was-t.hp}
{
 const {w,a,all:[t]}=duel('lancer','brute');a.fired=w.tick-100
 const first=blow(w,a,t),second=blow(w,a,t)
 assert(first>0&&Math.abs(first/second-types.lancer.charge)<.02,'charge '+first+' then '+second)
}
{
 const {w,a,all}=duel('brute','rifle',3);for(const t of all){t.max=t.hp=900}
 blow(w,a,all[0])
 assert(all[1].hp<900,'the blow is for everyone around');assert(all[0].surgeReaction,'the blow knocks down')
}
{
 const {w,a,all:[t]}=duel('krampus','brute');a.hp=100
 const hit=blow(w,a,t);assert(Math.abs(a.hp-100-hit*types.krampus.leech)<1e-6,'heals from the blow')
 const copy=decode(encode(w));for(let i=0;i<60;i++){w.step();copy.step()}
 assert.equal(JSON.stringify(copy.objs.map(u=>[u.k,u.x,u.y,u.hp])),JSON.stringify(w.objs.map(u=>[u.k,u.x,u.y,u.hp])))
}
console.log('Pass: civ special units')
