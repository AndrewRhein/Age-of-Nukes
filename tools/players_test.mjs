// Up to twelve seats on every map, teams, alliances and nuclear forest fires.
import assert from 'node:assert/strict'
import {World,types,maps,N,cell} from '../engine/sim.mjs'
import {sizes,startPoints,MAX_SEATS} from '../engine/maps.mjs'
import {islandMap} from '../engine/islands.mjs'
import {regions} from '../engine/regions.mjs'
import {observe} from '../engine/recon.mjs'
import {blastRadius} from '../engine/strategic.mjs'
const seats=(n,team=()=>0,bot=i=>i>0)=>Array.from({length:n},(_,i)=>({name:'P'+i,civ:i%4,bot:bot(i),team:team(i)}))
const run=(w,n)=>{while(n--)w.step()}
const tile=o=>cell(o.x,o.y)

// Resources each seat can call its own: nodes nearer that start than any
// other, within 30 tiles.
function shares(w){
 const out=w.players.map(()=>[0,0,0,0])
 const owner=(x,y)=>{
  let best=-1,d=30
  w.players.forEach((p,i)=>{const e=Math.hypot(x-p.hq.x,y-p.hq.y);if(e<d){d=e;best=i}})
  return best
 }
 for(const o of w.objs)if(o.i===-1){const b=owner(o.x,o.y);if(b>=0)out[b][o.r]++}
 for(const a of w.reserves.values()){const b=owner(a.x,a.y);if(b>=0)out[b][3]++}
 return out
}

// Twelve seats on every procedural map and size, standard and Conquest openings.
// The three fixed, geographically asymmetric maps have separate ordinary opening, supply and sea-access checks.
for(let map=0;map<15;map++)for(let size=0;size<sizes.length;size++)for(const conquest of [false,true]){
 const name=maps[map]+' / '+sizes[size]+(conquest?' / Conquest':'')
 const w=new World({players:seats(MAX_SEATS),map,seed:4100+map*13+size,size,conquest})
 assert.equal(w.players.length,MAX_SEATS,name)
 const hqs=w.players.map(p=>p.hq)
 for(const hq of hqs){
  assert(hq.hp>0&&hq.x>18&&hq.y>18&&hq.x<N-18&&hq.y<N-18,name+' start inside the map')
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)assert(w.land[cell(hq.x+dx,hq.y+dy)],name+' start on land')
 }
 let gap=Infinity
 for(let i=0;i<hqs.length;i++)for(let j=0;j<i;j++)gap=Math.min(gap,Math.hypot(hqs[i].x-hqs[j].x,hqs[i].y-hqs[j].y))
 assert(gap>=30,name+' starts too close: '+gap.toFixed(1))
 // Every seat opens with the same buildings and units.
 const opening=p=>w.owned.filter(o=>o.i===p.id&&o.k!=='boat').map(o=>o.k).sort().join()
 // Germany has no light tanks and opens with standard ones.
 const plain=p=>opening(p).replaceAll('lightTank','tank').split(',').sort().join()
 for(const p of w.players)assert.equal(plain(p),plain(w.players[0]),name+' opening')
 // Fair resources near every start.
 const c=shares(w)
 for(let r=0;r<4;r++){
  const v=c.map(x=>x[r]),most=Math.max(...v),least=Math.min(...v)
  // Island seats also fish, and on the larger island maps a shared food patch
  // can sit past the 30-tile count, so they need 7 food on land.
  assert(least>=[islandMap(map)?7:8,40,8,1][r],name+' too few '+['food','timber','steel','oil'][r]+' '+v)
  assert(most-least<=Math.max(r===3?2:3,Math.ceil(most*(islandMap(map)?.2:.12))),name+' unfair '+['food','timber','steel','oil'][r]+' '+v)
 }
 // Land maps: every start can walk to every other start.
 if(!islandMap(map)){
  const worker=w.owned.find(o=>o.k==='worker'&&o.i===0)
  const {labels}=regions(w,worker,N,false)
  const home=labels[cell(hqs[0].x+3,hqs[0].y+3)]
  for(const hq of hqs)assert.equal(labels[cell(hq.x+3,hq.y+3)],home,name+' starts connected')
 }
 run(w,10)
}
console.log('Pass: twelve valid, spaced and fairly supplied starts on every procedural map and size')

// Every seat count from 2 to 12 opens without errors on every map.
for(let map=0;map<15;map++)for(let n=2;n<=MAX_SEATS;n++){
 const w=new World({players:seats(n),map,seed:n*31+map,size:1})
 assert.equal(new Set(w.players.map(p=>tile(p.hq))).size,n,maps[map]+' '+n+' seats')
}
// Two and four seats keep the original layouts.
for(const map of [0,3,6]){
 const four=startPoints({map,players:seats(4)})
 assert.deepEqual(four,map===6?[[48,48],[160,160],[160,48],[48,160]]:[[43,56],[165,152],[152,43],[56,165]])
}
console.log('Pass: two to twelve seats on every procedural map; two and four keep the original starts')

// Teammates start next to each other; free-for-all keeps everyone apart.
{
 const team=i=>Math.floor(i/2)+1
 const w=new World({players:seats(12,team),map:3,seed:12,size:2})
 for(const p of w.players){
  const mate=w.players.find(o=>o!==p&&w.allied(o.id,p.id))
  const d=Math.hypot(mate.hq.x-p.hq.x,mate.hq.y-p.hq.y)
  // Ring gaps vary by a few percent, so a teammate is a neighbour, not always the nearest.
  for(const o of w.players)if(!w.allied(o.id,p.id))assert(d<=Math.hypot(o.hq.x-p.hq.x,o.hq.y-p.hq.y)*1.05+1,'teammates adjacent')
 }
 assert(w.teams)
 assert.deepEqual(w.alliance,[101,101,102,102,103,103,104,104,105,105,106,106])
 const ffa=new World({players:seats(5),map:0,seed:3})
 assert(!ffa.teams)
 for(const a of ffa.players)for(const b of ffa.players)assert.equal(ffa.allied(a.id,b.id),a===b)
 assert(!ffa.allied(0,-1)&&!ffa.allied(-1,0),'resources belong to no side')
 // Team Islands is always north against south.
 const isles=new World({players:seats(6,()=>3),map:7,seed:9})
 for(const p of isles.players)assert.equal(isles.allied(p.id,0),p.id%2===0)
 for(const p of isles.players)assert.equal(p.hq.y<N/2,p.id%2===0,'north and south coasts')
}
console.log('Pass: teams sit together, free-for-all and Team Islands alliances')

// Allies never target or damage each other, share sight, and win together.
{
 const w=new World({players:seats(3,i=>i<2?1:0,()=>false),map:3,seed:5,size:2})
 const [a,b,c]=w.players
 const x=a.hq.x+14,y=a.hq.y+14
 for(const o of w.objs)if(o.i<0&&Math.abs(o.x-x)<12&&Math.abs(o.y-y)<12)o.hp=0
 w.step()
 const left=['tank','rifle','rocket','arty','mortar'].map((k,j)=>w.add(0,k,x+j*.9,y))
 const right=['tank','rifle','rocket','arty','mortar'].map((k,j)=>w.add(1,k,x+j*.9,y+2.2))
 w.recount()
 assert(!w.can(left[0],right[0]),'cannot target an ally')
 // A direct attack order on an ally is ignored.
 w.command(0,{kind:'go',ids:left.map(u=>u.id),target:right[0].id,x:right[0].x*100,y:right[0].y*100})
 // Bombarding a point among allied troops spares them.
 w.command(0,{kind:'go',ids:[left[3].id],what:'line bombard',x:right[2].x*100,y:right[2].y*100})
 run(w,200)
 for(const u of right)assert.equal(u.hp,u.max,'ally '+u.k+' took damage')
 // Allied sight is shared.
 const vis=new Uint8Array(N*N)
 observe(w,a,vis)
 assert(vis[tile(b.hq)],'ally base visible')
 assert(!vis[tile(c.hq)],'enemy base hidden')
 // An enemy in the same spot is attacked at once.
 const foe=w.add(2,'tank',x+2,y-2.5)
 w.recount()
 run(w,40)
 assert(foe.hp<foe.max,'enemy engaged')
 // Team victory: the last enemy falls and both allies win.
 c.forfeit='resigned'
 run(w,2)
 assert(c.dead)
 assert(w.win===0||w.win===1,'team victory '+w.win)
 assert(w.allied(w.win,0)&&w.allied(w.win,1))
 // Free for all: one loss leaves two rivals still fighting.
 const ffa=new World({players:seats(3,()=>0,()=>false),map:0,seed:8})
 ffa.players[2].forfeit='resigned'
 run(ffa,2)
 assert.equal(ffa.win,-1)
 ffa.players[1].forfeit='resigned'
 run(ffa,2)
 assert.equal(ffa.win,0)
}
console.log('Pass: allies hold fire, share sight and win together')

// Computer players in a 2v2 never fire on their own side.
{
 const w=new World({players:seats(4,i=>i%2+1,()=>true),map:0,seed:21,size:0,conquest:true,hard:true})
 const owner=new Map(),hits=[]
 let fights=0
 for(let t=0;t<2400;t++){
  for(const o of w.objs)owner.set(o.id,o.i)
  w.step()
  for(const v of w.objs)if(v.hit===w.tick&&v.i>=0&&owner.has(v.attacker)){
   const by=owner.get(v.attacker)
   if(by!==v.i&&w.allied(by,v.i))hits.push([v.k,v.i,by])
   else if(by!==v.i)fights++
  }
 }
 assert.deepEqual(hits,[],'allied fire')
 assert(fights>0,'the two sides fought')
}
console.log('Pass: computer allies never damage each other')

// A nuclear detonation burns trees and bushes; steel and oil survive.
{
 const w=new World({players:seats(2,()=>0,()=>false),map:0,seed:77})
 const nodes=w.objs.filter(o=>o.i===-1)
 const target=nodes.filter(o=>o.r===1).find(o=>w.players.every(p=>Math.hypot(p.hq.x-o.x,p.hq.y-o.y)>40)&&
  nodes.filter(v=>v.r===1&&Math.hypot(v.x-o.x,v.y-o.y)<blastRadius).length>10)
 assert(target,'a forest to strike')
 const inside=nodes.filter(o=>Math.hypot(o.x-target.x,o.y-target.y)<blastRadius)
 const outside=nodes.filter(o=>Math.hypot(o.x-target.x,o.y-target.y)>=blastRadius)
 const silo=w.add(0,'silo',w.players[0].hq.x+12,w.players[0].hq.y+12)
 // Buildings at the burst, 9 tiles out and 14 tiles out take three times
 // the old 4,200 at full strength, fading from 6 tiles to the edge at 16.
 const hit=[[0,'townCenter'],[9,'townCenter'],[14,'home']].map(([r,k])=>{const b=w.add(1,k,target.x+r,target.y);b.build=0;return [r,b,b.hp]})
 w.recount()
 w.strikes.push({i:0,from:silo.id,x:target.x,y:target.y,radius:blastRadius,lift:w.tick,end:w.tick+2})
 run(w,3)
 for(const [r,b,hp] of hit){
  const r0=w.gap({x:target.x,y:target.y},b),dealt=Math.min(1,(blastRadius-r0)/10)*12600
  assert(Math.abs(Math.max(0,hp-dealt)-Math.max(0,b.hp))<1,'a nuke deals '+Math.round(dealt)+' at '+r0.toFixed(1)+' tiles')
 }
 assert(hit[0][1].hp<=0,'a town center at the burst is destroyed')
 assert(hit[1][1].hp<=0===(Math.min(1,(blastRadius-w.gap({x:target.x,y:target.y},hit[1][1]))/10)*12600>=hit[1][2]))
 for(const o of inside){
  if(o.r===2)assert(w.ids[o.id],'steel survives')
  else assert(!w.ids[o.id]&&!w.block[tile(o)],'burnt '+o.r+' cleared')
 }
 for(const o of outside)assert(w.ids[o.id],'outside the blast')
 assert(inside.some(o=>o.r===1))
}
console.log('Pass: a nuclear strike deals triple damage and clears the forest in its blast radius')
