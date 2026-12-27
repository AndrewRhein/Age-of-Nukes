import assert from 'node:assert/strict'
import {World,cell,N,maps,types} from '../engine/sim.mjs'
import {ISLANDS,TEAM_ISLANDS,islandShore} from '../engine/islands.mjs'
import {regions} from '../engine/regions.mjs'
import {scout,objective} from '../engine/recon.mjs'
import {detected,request} from '../engine/naval.mjs'
import {ferry} from '../engine/landings.mjs'

const create=(map,options={})=>new World({map,seed:81,players:[0,1,2,3].map(civ=>({civ})),...options})
const tile=a=>cell(a.x,a.y)
function coast(w,p,k){
 for(let y=-32;y<=32;y++)for(let x=-32;x<=32;x++){
  const s=w.snap(k,p.hq.x+x,p.hq.y+y)
  if(w.site(k,s,p.id))return true
 }
 return false
}
assert.equal(maps[ISLANDS],'Islands')
assert.equal(maps[TEAM_ISLANDS],'Team Islands')
for(const map of [ISLANDS,TEAM_ISLANDS]){
 const team=map===TEAM_ISLANDS
 const w=create(map)
 assert.equal(w.teams,team)
 const pixels=islandShore(w.terrain,N)
 assert.deepEqual(pixels.map(v=>+(v>=128)),w.land)
 assert.deepEqual(w.terrain,create(map).terrain)
 // Ignore buildings and resource nodes for continent membership. Use
 // the actual occupied movement grid for the starting patrol boats.
 const ground=regions({owned:[],walkable:(_,j)=>w.land[j]},{i:0},N,false)
 const home=w.players.map(p=>ground.labels[tile(p.hq)])
 assert(!home.includes(0))
 assert.equal(new Set(home).size,team?2:4)
 assert.equal(home[0]===home[2],team)
 assert.equal(home[1]===home[3],team)
 const ocean=regions(w,{i:0,k:'boat'},N,true)
 assert.equal(ocean.edges.length,2,'only one navigable ocean')
 for(const p of w.players){
  assert(p.pad)
  const boat=w.owned.find(a=>a.i===p.id&&a.k==='boat')
  assert.equal(ocean.labels[tile(boat)],1)
  assert(w.terrain[tile(boat)]<=-1.75)
  for(const k of ['port','shipyard'])assert(coast(w,p,k),maps[map]+' '+p.id+' '+k)
 }
 const city=create(map,{city:true,seed:24129})
 for(const k of ['shipyard','sub','missileSub']){
  const unit=city.owned.find(a=>a.i===0&&a.k===k)
  assert(unit)
  if(!unit.b)assert(city.walkable(unit,tile(unit)))
 }
 const [a,b,c,d]=w.players
 scout(w,a)
 assert.equal(a.survey[tile(c.hq)],team?255:0)
 assert.equal(a.survey[tile(b.hq)],0)
 assert.equal(a.objectives.size,0)
 if(team)assert([b.origin,d.origin].includes(objective(w,a,a.origin)))
 const tank=w.owned.find(u=>u.i===0&&u.k==='tank')
 assert.equal(w.can(tank,c.hq),!team)
 assert(w.can(tank,b.hq))
 assert.deepEqual(w.selection(0,{ids:[c.hq.id]}),[])
 const sub=w.add(2,'sub',4,4)
 request(sub,true)
 assert.equal(detected(w,sub,0),team)
 assert(!detected(w,sub,1))
 b.forfeit='resigned';w.step()
 assert.equal(w.win,-1)
 d.forfeit='resigned';w.step()
 assert.equal(w.win,team?0:-1)
}
const match=create(TEAM_ISLANDS,{conquest:true,players:[0,1,2,3].map(civ=>({civ,bot:civ!==0}))})
// Workers build and gather at a quarter of the old pace (was 1100 ticks).
// Fleets fight each other, so count the most warships each computer had
// afloat at once rather than what is left at the end.
const fleet=new Map()
for(let j=0;j<4400;j++){
 match.step()
 if(j%50===0)for(const p of match.players.slice(1))fleet.set(p.id,Math.max(fleet.get(p.id)||0,match.owned.filter(a=>a.i===p.id&&types[a.k].sea&&types[a.k].damage).length))
}
for(const p of match.players.slice(1)){
 assert(match.owned.some(a=>a.i===p.id&&a.k==='port'&&!a.build))
 assert(fleet.get(p.id)>1,'no fleet')
 assert(match.owned.some(a=>a.i===p.id&&a.k==='landing')||p.mind.events.length,'no landing craft')
}
match.players[0].forfeit='resigned';match.players[2].forfeit='resigned';match.step()
assert.equal(match.win,1)
console.log('Pass: island coasts, ship routes, teams, sight, ownership, victory and naval AI')

// Play through production, loading, crossing, unloading and the return
// order. Record real commands so a missing leg cannot pass just because
// the port exists or an unrelated aircraft reached the enemy base.
for(const map of [ISLANDS,TEAM_ISLANDS]){
 const seats=map===ISLANDS?[0,1]:[0,1,2,3]
 const w=create(map,{conquest:true,players:seats.map(civ=>({civ,bot:civ===1}))})
 const ground=regions({owned:[],walkable:(_,j)=>w.land[j]},{i:0},N,false)
 const home=ground.labels[tile(w.players[1].hq)]
 const targets=w.players.filter(p=>!w.allied(1,p.id)).map(p=>ground.labels[tile(p.hq)])
 const order=w.command.bind(w),embarked=new Set()
 let trained=false,landed=false
 w.command=(i,c)=>{
  const a=w.ids[c.ids[0]],target=w.ids[c.target]
  const passengers=a?.k==='landing'?a.passengers.slice():[]
  order(i,c)
  if(i!==1)return
  if(c.kind==='train'&&c.what==='landing'&&a.q.some(q=>q.k==='landing')){
   assert.equal(a.k,'port')
   trained=true
  }
  if(c.kind==='go'&&target?.k==='landing'){
   assert.equal(w.land[tile(target)],0)
   for(const id of c.ids){
    const u=w.ids[id]
    assert.equal(u.i,i)
    assert.equal(ground.labels[tile(u)],home)
    assert.equal(u.job,'board')
    embarked.add(id)
   }
  }
  if(c.what==='unload'&&a?.k==='landing'){
   assert(passengers.length>0&&passengers.length<=12)
   for(const id of passengers){
    assert(embarked.has(id))
    if(w.ids[id].inside)continue
    assert(targets.includes(ground.labels[tile(w.ids[id])]))
    landed=true
   }
  }
 }
 for(let j=0;j<4600&&!landed;j++)w.step()
 assert(trained&&landed,maps[map]+' needs a working beach landing')
 assert([...embarked].some(id=>w.ids[id]?.job==='advance'&&targets.includes(ground.labels[tile(w.ids[id])])))
 assert(w.owned.some(a=>a.i===1&&a.k==='landing'&&a.job==='move'&&!a.passengers.length))
}
console.log('Pass: island commanders transport infantry to enemy shores and send the craft back')

{
 // The first trip must choose the same shore with or without unseen
 // walls. Only on arrival can the transport discover its exits are shut.
 const w=create(ISLANDS),[p,enemy]=w.players
 const boat=w.add(0,'landing',70.5,62.5)
 const passenger=w.add(0,'rifle',boat.x,boat.y)
 passenger.inside=boat.id
 boat.passengers=[passenger.id]
 boat.destination=enemy.origin
 w.recount()
 scout(w,p)
 ferry(w,p,boat,[boat])
 const first=boat.berth,j=tile(first)
 assert.equal(p.survey[j],0)
 for(const k of [j-1,j+1,j-N,j+N])if(w.land[k]){
  assert.equal(p.survey[k],0)
  if(!w.block[k])w.add(1,'reinforced',k%N+.5,Math.floor(k/N)+.5)
 }
 w.idle(boat)
 boat.berth=null
 ferry(w,p,boat,[boat])
 assert.deepEqual(boat.berth,first)
 w.idle(boat)
 Object.assign(boat,first)
 scout(w,p)
 ferry(w,p,boat,[boat])
 assert.equal(passenger.inside,boat.id)
 assert.deepEqual(boat.passengers,[passenger.id])
 assert.equal(boat.job,'move')
 assert(Math.hypot(boat.berth.x-first.x,boat.berth.y-first.y)>=5)
 // Coastal producers may straddle the waterline with a wet center.
 w.idle(boat)
 boat.berth=null
 boat.destination=first
 ferry(w,p,boat,[boat])
 assert.equal(boat.job,'move')
 assert.notEqual(tile(boat.berth),j)
}
console.log('Pass: fogged coast, blocked beach and coastal targets')
