// Real fights for the hand-to-hand squads, on an open arena.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
export const arena=(seed=3,civs=[1,1])=>{
 const w=new World({players:civs.map(civ=>({civ,bot:false})),seed,map:0},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.recount()
 return w
}
export const squad=(w,i,k,x,y,stance='defensive')=>{
 const sq=w.newSquad(),count=types[k].squad
 return Array.from({length:count},(_,j)=>Object.assign(w.add(i,k,x+Math.floor(j/5)*.65*(i?1:-1),y+(j%5)*.65),{sq,squadCapacity:count,stance}))
}
const order=(w,men,x,y,target=0,attack=false)=>w.command(men[0].i,{kind:'go',what:'unit',ids:[...new Set(men.map(u=>-u.sq))],x:Math.round(x*100),y:Math.round(y*100),target,attack,queue:false})
const hp=m=>Math.round(m.reduce((n,u)=>n+Math.max(0,u.hp),0)),live=m=>m.filter(u=>u.hp>0).length
const cost=k=>types[k].cost.reduce((a,b)=>a+b,0)
const ALL=['raider','breacher','gurkha','legion','shield','samurai','warDog']
for(const k of ALL)console.log(k,'squad',types[k].squad,'pop',types[k].pop,'cost',cost(k),JSON.stringify(types[k].cost));console.log('rifle',types.rifle.squad,types.rifle.pop,cost('rifle'),types.rifle.hp,types.rifle.damage,types.rifle.delay,types.rifle.range)
for(const k of ALL)for(const gap of [1,8,14]){
 const w=arena(),n=Math.max(1,Math.round(cost('rifle')/cost(k))),a=[],b=squad(w,1,'rifle',90+gap,90)
 for(let j=0;j<n;j++)a.push(...squad(w,0,k,90,90+j*(types[k].squad>4?3.4:2.6)-(n-1)*1.3))
 w.recount();order(w,a,90+gap,91.3,0,true)
 let t=0,down=0;for(;t<600&&live(a)&&live(b);t++){w.step();down+=w.owned.filter(u=>u.surgeReaction?.start===w.tick).length}
 console.log(k,'x'+n,'vs rifle from',gap,'ticks',t,'left',live(a)+'/'+a.length,hp(a),'rifles',live(b)+'/'+b.length,hp(b),'down',down)
}
