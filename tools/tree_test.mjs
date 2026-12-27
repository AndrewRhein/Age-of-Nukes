import assert from 'node:assert/strict'
import {World,types,nations,price} from '../engine/sim.mjs'
import {starts,lines,setEpoch,requirement,tier,tierKey} from '../engine/rules.mjs'
const w=new World({players:nations.map(([name],civ)=>({name,civ})),map:0,seed:81})
const p=w.players[0],run=n=>{while(n--)w.step()}
const train=(a,k)=>w.command(0,{ids:[a.id],kind:'train',what:k,x:0,y:0})
const add=k=>{const a=w.add(0,k,73+w.owned.length%12,80);w.recount();return a}
// Dec 27: the infantry fighting vehicle line is gone (was 27).
assert.equal(lines.length,26)
for(const d of Object.values(types)){
 if(d.requires)assert(types[d.requires]?.b&&types[d.requires].age<=d.age,d.k)
 if(d.study)assert(types[d.study]?.tech&&types[d.study].age<=d.age,d.k)
 if(d.facility)assert(types[d.facility]?.age<=d.age,d.k)
 if(d.b)for(let n=0;n<3;n++){
  setEpoch(p,n)
  const menu=w.orders({i:0,k:d.k,b:true})
  assert(menu.length+Number(menu.some(k=>!types[k].tech))<=15,d.k)
 }
}
for(const nation of w.players){
 nation.tech={}
 for(let i=0;i<3;i++){
  setEpoch(nation,i)
  for(const k of lines){
   if(i<starts[k])continue
   assert.equal(tier(nation,k),Math.min(i,nation.limits[k]??2))
   if(i>starts[k]&&i<=(nation.limits[k]??2))assert(nation.tech[tierKey(k,i)])
  }
 }
}
p.tech={};p.era=2;p.stock.fill(50000)
const works=add('works'),research=add('armory')
train(works,'sam')
assert.equal(works.q.length,0)
assert.match(requirement(p,types.sam,types),/Optics/)
train(research,'sensors');run(170)
train(works,'sam')
assert.equal(works.q.length,1)
research.hp=0;run(1)
train(works,'sam')
assert.equal(works.q.length,1)
const mill=add('mill')
p.limits.heavyTank=0
add('armory')
train(mill,'heavyTank')
assert.equal(mill.q.length,0)
p.limits.heavyTank=2
train(mill,'heavyTankTier3')
run(180)
assert.equal(tier(p,'heavyTank'),2)
p.stock[3]=0
add('flats');add('flats') // room for a rifle squad's 10 population
const camp=w.owned.find(u=>!u.i&&u.k==='camp')
for(const k of ['rifle','rocket','mg','mortar','manpad']){
 assert(!price(p,k)[3])
 train(camp,k)
}
assert.equal(camp.q.length,5)
const drone=add('drone')
run(370)
assert.equal(drone.job,'idle')
assert(!drone.landed)
console.log('Pass: 27 equipment lines, every epoch and nation, menu fit, prerequisites, research loss, zero-oil infantry and drone endurance')
