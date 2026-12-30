// Actual peaceful generated maps with existing legal government halls,
// ordinary worker exits, actual counted workforce and normal AI pulses.
// Terrain/roster are prepared once, never a simulated payment or spawn.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {price,types} from '../engine/roster.mjs'
import {raiseForces} from '../engine/forces.mjs'
import {encode} from '../engine/save.mjs'
export const current={World,price,types,raiseForces,encode}
export const graph=(w,e=current)=>deserialize(e.encode(w))
export const workers=w=>w.owned.filter(o=>o.i===0&&o.k==='worker'&&o.hp>0)
export const queues=w=>w.owned.filter(o=>o.i===0&&o.hp>0&&['hq','townCenter'].includes(o.k)).flatMap(hall=>hall.q.filter(q=>q.k==='worker').map(q=>({hall,q})))
export function moat(w,h,blocked=true){
 const hx=Math.floor(h.x),hy=Math.floor(h.y)
 for(let y=hy-13;y<=hy+13;y++)for(let x=hx-13;x<=hx+13;x++)if(x>=0&&y>=0&&x<w.n&&y<w.n){
  const j=x+y*w.n;w.land[j]=blocked?0:1;w.terrain[j]=blocked?-3:1
 }
 w.footprint(h,j=>{w.land[j]=1;w.terrain[j]=1})
 w.layoutChanged()
}
export function fixture(n=2,{count=17,blockHQ=true,blockHall=false,flags={}}={},e=current){
 const w=new e.World({players:Array.from({length:n},(_,i)=>({civ:i%9})),seed:41,map:0,size:n===12?5:n===4?2:0,mode:0,peace:true,era:0,localPlaytestRulesVersion:1,civilianPlanner:1,aiTargets:[50],...flags},true)
 // Keep the genuine opening hero records so an empty hall cannot
 // trigger unrelated replacement production in this civilian fixture.
 const heroes=w.owned.filter(a=>a.k==='president')
 w.objs=[...w.players.map(q=>q.hq),...heroes];w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.army=[]
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 const p=w.players[0],h=p.hq,d=h.x<w.n/2?1:-1
 const loc=w.snap('townCenter',h.x+d*28,h.y)
 assert(w.site('townCenter',loc,p.id),'actual legal completed civilian hall fixture')
 const hall=w.add(p.id,'townCenter',loc.x,loc.y),home=w.snap('home',hall.x,hall.y+7)
 assert(w.site('home',home,p.id));w.add(p.id,'home',home.x,home.y)
 const hero=heroes.find(a=>a.i===p.id)
 if(hero){hero.x=hall.x+3;hero.y=hall.y+11}
 for(let j=0;j<count;j++)assert(w.spawn(hall,'worker'))
 if(blockHQ)moat(w,h)
 if(blockHall)moat(w,hall)
 w.layoutChanged();w.recount();p.stock=[1000,1000,1000,0,1000]
 assert.equal(workers(w).length,count);assert(p.cap>=count)
 return {w,p,h,hall,d}
}
export function pulse(w,bot=true){
 const p=w.players[0],had=Object.hasOwn(p,'bot'),old=p.bot
 p.bot=bot
 try{do{w.step()}while((w.tick+19*7)%20!==0)}
 finally{if(had)p.bot=old;else delete p.bot}
 return w.tick
}
export function wait(w,done,max=1000){
 for(let t=0;t<=max;t++){if(done())return t;w.step()}
 assert.fail('ordinary paid worker exit did not complete')
}
export function snapshot(w){
 const own=w.owned.filter(a=>a.i===0&&a.hp>0),count={},done={}
 for(const a of own){
  count[a.k]=(count[a.k]||0)+1
  if(a.b&&!a.build)done[a.k]=(done[a.k]||0)+1
  for(const q of a.q)count[q.k]=(count[q.k]||0)+1
 }
 return {own,sites:own.filter(a=>a.b),workers:workers(w),count,done,army:[],age:0,hired:new Set()}
}
