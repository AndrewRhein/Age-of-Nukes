import assert from 'node:assert/strict'
import {World,cell,N,maps} from '../engine/sim.mjs'
import {ISLANDS,TEAM_ISLANDS,islandShore} from '../engine/islands.mjs'
import {regions} from '../engine/regions.mjs'
import {scout,objective} from '../engine/recon.mjs'
import {detected,request} from '../engine/naval.mjs'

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
  for(const k of ['dock','port','shipyard'])assert(coast(w,p,k),maps[map]+' '+p.id+' '+k)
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
for(let j=0;j<650;j++)match.step()
for(const p of match.players.slice(1)){
 assert(match.owned.some(a=>a.i===p.id&&a.k==='port'&&!a.build))
 assert(match.owned.some(a=>a.i===p.id&&a.k==='frigate'))
 assert(p.next>match.tick,'commander launched an island attack')
}
match.players[0].forfeit='resigned';match.players[2].forfeit='resigned';match.step()
assert.equal(match.win,1)
console.log('Pass: island coasts, ship routes, teams, sight, ownership, victory and naval AI')
