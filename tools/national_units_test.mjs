// Every national special: trained by its own nation and nobody else, moves,
// kills a fitting target, carries if it can, and survives a save.
import assert from 'node:assert/strict'
import {World,nations,types} from '../engine/sim.mjs'
import {cls} from '../engine/roster.mjs'
import {doctrine,spec} from '../engine/doctrine.mjs'
import {encode,decode} from '../engine/save.mjs'
import {indirect} from '../engine/ballistics.mjs'

const names=nations.map(n=>n[0])
// nation (null for everyone), then what it is asked to kill
const SPECIALS={
 raider:[null,'mg'],breacher:[null,'guard'],gurkha:['United Kingdom','mg'],sas:['United Kingdom','mg'],
 legion:['France','mg'],char2c:['France','lav'],tyulpan:['Russia','home'],hind:['Russia','lav'],
 shield:['China','mg'],dongfeng:['China','home'],samurai:['Japan','mg'],walker:['Japan','lav'],
 exo:['United States','mg'],warDog:['Israel','mg']
}
function field(civ,other){
 const w=new World({players:[{name:'A',civ},{name:'B',civ:other}],map:0,seed:301})
 w.objs=w.players.map(a=>a.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.wild=[];w.cliffs=[];w.land.fill(1);w.terrain.fill(3);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const a of w.players){a.era=2;a.stock=[90000,90000,90000,90000,90000];a.tech={ind:true,avi:true,sensors:true}}
 for(const o of w.objs){o.x=o.i?190.5:12.5;o.y=o.i?190.5:12.5;w.footprint(o,j=>w.block[j]=o.id)}
 w.layoutChanged();w.recount()
 return w
}
const run=(w,n,until=()=>false)=>{w.recount();let j=0;for(;j<n&&!until();j++)w.step();w.recount();return j}
const go=(w,list,x,y,target=0)=>w.command(0,{ids:list.map(u=>u.id),kind:'go',what:'line',x:Math.round(x*100),y:Math.round(y*100),target})

for(const [k,[nation,prey]] of Object.entries(SPECIALS)){
 const d=types[k],home=names.indexOf(nation||'Germany')
 assert(d,k);assert(home>=0,nation)
 for(let civ=0;civ<9;civ++){
  const w=field(civ,civ?0:1),site=w.add(0,d.facility,60.5,60.5);w.recount()
  const may=!nation||names[civ]===nation
  assert.equal(w.orders(site).includes(k),may,k+' offered to '+names[civ])
  assert.equal(!nation||!!doctrine(civ).units?.includes(k),may,k)
  if(civ!==home){
   w.command(0,{ids:[site.id],kind:'train',what:k})
   if(!may)assert.equal(site.q.length,0,names[civ]+' queued '+k)
   continue
  }
  for(let j=0;j<20;j++)w.add(0,'flats',20.5+j%5*6,90.5+Math.floor(j/5)*6)
  for(const r of ['armory','camp','port'])if(r!==d.facility)w.add(0,r,90.5,90.5+['armory','camp','port'].indexOf(r)*9)
  w.recount()
  w.command(0,{ids:[site.id],kind:'train',what:k})
  assert.equal(site.q[0]?.k,k,k+' not queued: '+w.notes.at(-1)?.text)
  const mine=()=>w.owned.filter(u=>u.i===0&&u.k===k)
  run(w,3000,()=>mine().length)
  assert.equal(mine().length,d.squad||1,k+' squad size')
 }
 // moves
 const w=field(home,home?0:1),n=d.squad||1
 const team=Array.from({length:n},(_,j)=>w.add(0,k,100.5+j%4,100.5+Math.floor(j/4)))
 w.recount();go(w,team,112.5,100.5)
 run(w,400,()=>team.every(u=>Math.hypot(u.x-112.5,u.y-100.5)<5))
 assert(team.every(u=>u.x>107),k+' did not arrive')
 // attacks and kills
 const far=indirect(k)?spec(w.players[0],k).range*.8:5
 const foe=w.add(1,prey,112.5+far,100.5);foe.stance='passive'
 foe.hp=Math.min(foe.hp,types[prey].b?600:foe.hp)
 w.recount();const shells=new Set()
 go(w,team,foe.x,foe.y,foe.id)
 let landed=0
 run(w,2500,()=>{for(const s of w.shells)shells.add(s);landed+=w.fx.filter(f=>f.k===k&&f.impact&&f.t===w.tick).length;return foe.hp<=0})
 assert(foe.hp<=0,k+' could not kill '+prey+' ('+foe.hp+' left)')
 if(indirect(k))assert(shells.size&&landed,k+' shells never landed')
 // carries
 if(d.carry){
  const t=w.add(0,k,60.5,60.5),men=Array.from({length:8},(_,j)=>w.add(0,'special',64.5+j%4,60.5+Math.floor(j/4)))
  w.recount();go(w,men,t.x,t.y,t.id)
  run(w,600,()=>men.every(u=>u.inside))
  assert(men.every(u=>u.inside===t.id),k+' did not load eight')
  w.command(0,{ids:[t.id],kind:'up',what:'unload'})
  run(w,300,()=>men.every(u=>!u.inside))
  assert(men.every(u=>!u.inside&&u.hp>0),k+' did not unload')
 }
 // saves
 const back=decode(encode(w)),print=w=>JSON.stringify(w.owned.map(u=>[u.id,u.k,u.x,u.y,u.hp,u.job]))
 assert.equal(print(back),print(w))
 run(w,60);run(back,60);assert.equal(print(back),print(w),k+' drifted after loading')
}
assert.equal(cls('dongfeng'),'mlrs');assert.equal(cls('rifle'),'rifle')
console.log('Pass: '+Object.keys(SPECIALS).length+' new units train only for their nation, move, kill, carry, shell and survive a save')
