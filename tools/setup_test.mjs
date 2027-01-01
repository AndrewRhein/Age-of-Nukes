import assert from 'node:assert/strict'
import {World,types,maps,N,POP,cell} from '../engine/sim.mjs'
import {desert,sizes,edges,plenty} from '../engine/maps.mjs'
import {modeRules,decode,encode} from '../engine/lobby.mjs'
import {regions} from '../engine/regions.mjs'
// Setup screen options and the desert maps.
const seats=n=>Array.from({length:n},(_,i)=>({name:'P'+i,civ:i%4,bot:i>0}))
const run=(w,n)=>{while(n--)w.step()}

// Defaults keep the original rules and the original 208-tile map shapes.
// (The Large option itself is now a quarter larger, 264 tiles.)
for(const map of [0,1,2]){
 const a=new World({players:seats(2),map,seed:77})
 const b=new World({players:seats(2),map,seed:77,resources:1,era:0,pop:POP})
 assert.equal(a.n,208)
 assert.deepEqual(Array.from(a.terrain),Array.from(b.terrain),'map '+map)
 assert.deepEqual(a.players[0].stock,b.players[0].stock)
}
assert.deepEqual(maps.slice(3),['Great Desert','Desert Oasis','Dune Sea','Islands','Team Islands','Four Lakes','Ring Basin','Crossroads','Heartland','River Valley','Alpine Pass','Willow Marsh','Florida & Caribbean','West Asia & Middle East','Ancient Gaul & Armorica'])
// The size option sets the edge of the battlefield itself, on every map, and
// the land keeps its share of it.
// Fixed geographic maps have their own exact Colossal and playability test.
for(let map=0;map<15;map++){
 const share=[]
 for(let size=0;size<sizes.length;size++){
  const w=new World({players:seats(2),map,seed:5,size})
  assert.equal(N,edges[size],maps[map]+' '+sizes[size])
  assert.equal(w.terrain.length,edges[size]**2)
  share.push(w.land.reduce((a,b)=>a+b,0)/N**2)
  run(w,5)
 }
 // Home islands stop shrinking once an opening city would no longer fit.
 assert(Math.max(...share)-Math.min(...share)<(map>5?.15:.08),maps[map]+' land share '+share.map(v=>v.toFixed(2)))
}
// Heartland offers genuinely more room for cities while retaining paired
// water reservoirs, a dry central plaza and symmetric routes.
{
 const room={players:seats(4),map:maps.indexOf('Heartland'),seed:19,size:2}
 const heart=new World(room),n=heart.n,mid=n/2
 const coast=new World({...room,map:0})
 const share=w=>w.land.reduce((a,b)=>a+b,0)/w.land.length
 assert(share(heart)>.82&&share(heart)>share(coast)+.15,'Heartland should be spacious')
 assert.equal(heart.cliffs.length,0,'Heartland is open building country')
 for(let dy=-12;dy<=12;dy++)for(let dx=-12;dx<=12;dx++)assert(heart.land[(mid+dy)*n+mid+dx],'Heartland central plaza')
 const pond=Math.round(47*n/208)
 for(const [dx,dy] of [[pond,0],[-pond,0],[0,pond],[0,-pond]])assert(!heart.land[(mid+dy)*n+mid+dx],'Four reservoirs')
 const home=new World({...room})
 assert.deepEqual(home.terrain,heart.terrain,'Heartland seed reproducibility')
}
// Worlds of different sizes can be stepped in turn.
{
 const a=new World({players:seats(2),map:0,seed:5,size:0}),b=new World({players:seats(2),map:0,seed:5,size:3})
 run(a,3);assert.equal(N,edges[0]);run(b,3);assert.equal(N,edges[3]);run(a,3);assert.equal(N,edges[0])
}

// Every desert map and size: valid starts, open sand, and the same nearby
// resources for every seat.
for(const map of [3,4,5])for(let size=0;size<sizes.length;size++){
 assert(desert(map))
 const w=new World({players:seats(4),map,seed:9000+map*7+size,size})
 const name=maps[map]+' / '+sizes[size]
 let land=0
 for(let j=0;j<N*N;j++)land+=w.land[j]
 if(size===2)assert(land>N*N*.75,name+' should be mostly open land, got '+land)
 const counts=[]
 for(const p of w.players){
  const hq=p.hq
  assert(hq&&hq.hp>0,name)
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)assert(w.land[cell(hq.x+dx,hq.y+dy)],name+' start on land')
  const near=[0,0,0]
  for(const o of w.objs)if(o.i===-1&&Math.hypot(o.x-hq.x,o.y-hq.y)<34)near[o.r]++
  let oil=0
  for(const a of w.reserves.values())if(Math.hypot(a.x-hq.x,a.y-hq.y)<40)oil++
  assert(near[0]>=4&&near[1]>=30&&near[2]>=4,name+' resources '+near)
  assert(oil>=2,name+' oil '+oil)
  counts.push(near)
 }
 // Quarter-turn symmetry: the same features, minus the odd blocked cell.
 for(let r=0;r<3;r++){
  const v=counts.map(c=>c[r])
  assert(Math.max(...v)-Math.min(...v)<=Math.max(3,Math.max(...v)*.15),name+' unfair '+r+' '+v)
 }
 // Every start can walk to every other start.
 const worker=w.owned.find(o=>o.k==='worker'&&o.i===0)
 const {labels}=regions(w,worker,N,false)
 const home=labels[cell(w.players[0].hq.x+3,w.players[0].hq.y+3)]
 for(const p of w.players)assert.equal(labels[cell(p.hq.x+3,p.hq.y+3)],home,name+' starts connected')
 // Palms in the desert.
 assert(w.objs.some(o=>o.i===-1&&o.r===1&&o.sprite>=11&&o.sprite<=13),name+' palms')
 run(w,20)
}

// Smaller maps move the starts in.
const small=new World({players:seats(2),map:0,seed:5,size:0}),large=new World({players:seats(2),map:0,seed:5,size:2})
const gap=w=>Math.hypot(w.players[0].hq.x-w.players[1].hq.x,w.players[0].hq.y-w.players[1].hq.y)
assert(gap(small)<gap(large)*.8)

// Resources, starting era, population limit and god mode.
const rich=new World({players:seats(2),map:3,seed:4,resources:3,era:2,pop:120},true)
assert.deepEqual(rich.players[0].stock,[435,555,360,205,300].map(v=>v*plenty[3]))
assert.equal(rich.players[0].era,2)
assert(rich.players[0].tech.ind&&rich.players[0].tech.avi)
for(const k of ['home','home','home','home','home','home','home','home','home','home','home','home','home','home','home','home'])rich.add(0,k,60+rich.owned.length%20,90+(rich.owned.length/20|0)*3)
rich.recount()
assert.equal(rich.players[0].cap,120)

const god=new World({players:seats(2),map:0,seed:4,god:true,pop:300},true)
const p=god.players[0]
assert(p.god)
assert.equal(p.cap,300)
const before=god.owned.filter(o=>o.i===0&&o.k==='worker').length
god.command(0,{ids:[p.hq.id],kind:'train',what:'worker',x:0,y:0})
run(god,2)
assert.equal(god.owned.filter(o=>o.i===0&&o.k==='worker').length,before+1,'god mode trains instantly')
const builder=god.owned.find(o=>o.i===0&&o.k==='worker')
god.command(0,{ids:[builder.id],kind:'build',what:'guard',x:Math.round(builder.x+4)*100,y:Math.round(builder.y)*100})
const site=god.owned.find(o=>o.k==='guard')
assert(site&&site.build>0)
for(let n=0;n<200&&site.build;n++)god.step()
assert.equal(site.build,0,'god mode builds on the first labor step')
assert.equal(site.hp,site.max)
// God mode is solo only.
assert(!new World({players:seats(2),map:0,seed:4,god:true},false).players[0].god)

// Delete removes one selected unit per command; an unstarted plan is refunded.
const d=new World({players:seats(2),map:0,seed:3})
const mine=d.owned.filter(o=>o.i===0&&o.k==='rifle').map(o=>o.id)
d.command(0,{ids:mine,kind:'delete',x:0,y:0})
run(d,1)
assert.equal(d.owned.filter(o=>o.i===0&&o.k==='rifle').length,mine.length-1)
const enemy=d.owned.find(o=>o.i===1&&o.k==='rifle')
d.command(0,{ids:[enemy.id],kind:'delete',x:0,y:0})
run(d,1)
assert(d.ids[enemy.id],'cannot delete enemy units')
const stock=d.players[0].stock.slice()
const w0=d.owned.find(o=>o.i===0&&o.k==='worker')
d.command(0,{ids:[w0.id],kind:'build',what:'home',x:Math.round(w0.x+8)*100,y:Math.round(w0.y+8)*100})
const plan=d.owned.find(o=>o.i===0&&o.k==='home'&&o.plan)
assert(plan)
d.command(0,{ids:[plan.id],kind:'delete',x:0,y:0})
run(d,1)
assert(!d.ids[plan.id])
assert.deepEqual(d.players[0].stock.slice(0,3),stock.slice(0,3),'plan refunded')

// Regicide uses the original tank, including in a replayed hosted game.
{
 const options={mode:5,victory:'time',minutes:15,seats:seats(4)}
 const setup=decode(encode(options))
 const room={...setup,players:seats(4),map:7,seed:71,code:'teams'}
 const w=new World(room),copy=new World(room)
 assert(!w.deadlineTick)
 for(const p of w.players){
  const tank=w.ids[p.commandTank]
  assert.equal(p.commandTank,copy.players[p.id].commandTank)
  assert.equal(tank.k,'tank')
  assert.equal(tank.stance,'stand')
  w.command(p.id,{kind:'delete',ids:[tank.id],x:0,y:0})
  assert(tank.hp>0)
 }
 run(w,50)
 assert(w.players.every(p=>w.ids[p.commandTank].job==='idle'))
 const spare=w.add(1,'tank',99,99)
 spare.hp=0
 w.step()
 assert(!w.players[1].dead)
 w.ids[w.players[1].commandTank].hp=0
 w.step()
 assert(w.players[1].dead&&!w.players[3].dead&&w.win===-1)
 w.ids[w.players[3].commandTank].hp=0
 w.step()
 assert(w.allied(w.win,0))
}
{
 const w=new World({players:seats(2),map:0,seed:42,...modeRules(5)})
 const tank=w.ids[w.players[1].commandTank],ship=w.add(1,'landing',100,100)
 tank.inside=ship.id
 ship.passengers.push(tank.id)
 w.recount()
 w.step()
 assert.equal(w.win,-1)
 ship.hp=w.ids[w.players[0].commandTank].hp=0
 w.step()
 assert.equal(w.win,-2,'simultaneous command losses, including cargo')
}
// Match the host's setup with a solo game, even with stale profile values.
{
 const setup=decode(encode({mode:6,era:0,resources:0,seats:seats(2)}))
 const match={players:seats(2),map:0,seed:91}
 const solo=new World({...match,...modeRules(6)})
 const hosted=new World({...setup,...match,code:'stock'})
 for(const w of [solo,hosted])for(const p of w.players){
  assert.deepEqual(p.stock,Array(5).fill(50000))
  assert.equal(p.era,2)
  assert(p.tech.avi&&p.tech.ind&&!p.god)
  assert(w.owned.some(u=>u.i===p.id&&u.k==='mill'))
 }
 for(const p of hosted.players)assert.deepEqual(p.tech,solo.players[p.id].tech)
 const p=hosted.players[0]
 hosted.command(0,{kind:'train',ids:[p.hq.id],what:'worker',x:0,y:0})
 assert(p.stock.some(n=>n<50000),'Death Match reserves must be finite')
}
// Control is shared, never accelerated by numbers. Contests freeze the
// clock only while the incumbent is still present. Dead seats cannot win.
{
 const room=decode(encode({mode:7,victory:'time',map:7,seats:seats(4)}))
 const w=new World({...room,players:seats(4).map(p=>({...p,bot:false})),seed:42,code:'hill'})
 const h=w.hill
 assert(!w.deadlineTick)
 const put=(i,k,dx=0)=>w.add(i,k,h.x+dx,h.y)
 const carried=put(1,'tank')
 const boat=put(1,'landing')
 carried.inside=boat.id
 boat.passengers.push(carried.id)
 for(const k of ['guard','worker','apache','frigate','radar'])put(1,k)
 w.recount()
 w.scoreHill(w.players)
 assert.equal(h.side,-1)
 const a=put(0,'rifle',h.radius),b=put(2,'tank',-1),c=put(3,'mg',h.radius+.01)
 w.recount()
 w.scoreHill(w.players)
 assert.deepEqual([h.side,h.held,h.contested],[101,1,false])
 c.x=h.x+3
 w.scoreHill(w.players)
 assert.deepEqual([h.side,h.held,h.contested],[101,1,true])
 a.x=b.x=h.x+12
 w.scoreHill(w.players)
 assert.deepEqual([h.side,h.held,h.contested],[102,1,false])
 c.x=h.x+13
 w.scoreHill(w.players)
 assert.deepEqual([h.side,h.held,h.contested],[-1,0,false])
 b.x=c.x=h.x
 w.scoreHill(w.players)
 assert.deepEqual([h.side,h.held,h.contested],[-1,0,true])
}
{
 const players=seats(4).map((p,i)=>({...p,bot:false,team:1+i%2}))
 const w=new World({players,map:0,seed:12,...modeRules(7)})
 const h=w.hill
 w.add(0,'tank',h.x,h.y)
 w.add(2,'rifle',h.x+2,h.y)
 w.recount()
 run(w,h.goal-1)
 assert.equal(w.win,-1)
 assert.equal(h.held,1799)
 w.command(0,{kind:'giveup'})
 w.step()
 assert.equal(w.win,2,'surviving ally finishes the shared countdown')
}
{
 const w=new World({players:seats(2).map(p=>({...p,bot:false})),map:0,seed:74,...modeRules(7)})
 const h=w.hill
 w.add(0,'rifle',h.x,h.y)
 w.recount()
 w.step()
 h.held=h.goal-1
 for(const u of w.owned)if(u.i===0&&types[u.k].producer)u.hp=0
 w.step()
 assert.equal(w.win,1,'producer defeat precedes a final capture tick')
}
// No human orders or revealed map. The bot must reach the bank of the
// central lake using normal orders and stay there until the clock expires.
{
 const w=new World({players:seats(2).map((p,i)=>({...p,bot:i===0})),size:0,map:2,seed:42,...modeRules(7)})
 run(w,2600)
 assert.equal(w.win,0)
 assert.equal(w.hill.held,w.hill.goal)
 assert(!w.players[1].dead)
}
// The Wonder is tied to one finished University. Shared project prices
// and deadlines are independent of the nation's ordinary technology tree.
const project=(w,i,site)=>w.command(i,{kind:'up',what:'wonder',ids:[site.id],x:0,y:0})
function contest(mode,teams=[0,0]){
 const players=seats(teams.length).map((p,i)=>({...p,team:teams[i],bot:false}))
 const setup=decode(encode({mode,seats:players,victory:'time',minutes:15,era:3}))
 const w=new World({...setup,players,seed:224,code:'wonder'},true)
 const labs=players.map((p,i)=>w.add(i,'university',80+10*i,80))
 w.recount()
 for(const p of w.players)p.stock=[0,1600,1200,0,2000]
 return {w,labs}
}
{
 const {w,labs}=contest(0)
 project(w,0,labs[0])
 assert(!w.wonder)
 assert.equal(w.players[0].stock[1],1600)
}
{
 const {w,labs}=contest(8)
 assert(!w.deadlineTick)
 const p=w.players[0],plan=w.wonder
 assert(!p.god)
 const extra=w.add(0,'university',100,80,true)
 project(w,0,extra)
 project(w,0,labs[1])
 project(w,0,p.hq)
 assert(!plan.sites.length)
 assert.deepEqual(p.stock,[0,1600,1200,0,2000])
 p.stock[2]=599
 project(w,0,labs[0])
 assert(!plan.sites.length)
 assert.deepEqual(p.stock,[0,1600,599,0,2000])
 p.stock[2]=1200
 project(w,0,labs[0])
 extra.plan=false;extra.build=0
 project(w,0,extra)
 project(w,0,labs[0])
 assert.deepEqual(p.stock,plan.cost)
 assert.deepEqual(plan.sites,[{i:0,x:80,y:80,ready:1800,end:1800}])
 run(w,1799)
 assert.equal(w.win,-1)
 labs[0].hp=0
 w.step()
 assert.equal(w.win,-1,'last-tick destruction beats completion')
 assert(!plan.sites.length&&!p.wonderId)
 // The home earned taxes while the first project was underway.
 const before=p.stock.slice()
 project(w,0,extra)
 assert.deepEqual(p.stock,before.map((v,i)=>v-plan.cost[i]))
 assert.equal(plan.sites[0].ready,3600)
 run(w,1800)
 assert.equal(w.win,0)
 assert(plan.decided)
}
// Winning by elimination on the very last tick must not mark an
// unrelated Wonder as the deciding objective in the final report.
for(const mode of [8,9]){
 const {w,labs}=contest(mode)
 project(w,0,labs[0])
 w.tick=w.wonder.sites[0].end-1
 w.command(1,{kind:'giveup'})
 w.step()
 assert.equal(w.win,0)
 assert(!w.wonder.decided)
}
for(const mode of [8,9])for(const allied of [false,true]){
 const {w,labs}=contest(mode,allied?[2,2,1]:[0,0,0])
 project(w,1,labs[1])
 project(w,0,labs[0])
 assert.equal(w.wonder.sites[0].i,0)
 w.tick=w.wonder.sites[0].end-1
 w.step()
 assert.equal(w.win,allied?0:-2,'ties resolve by side and not order')
}
{
 const {w,labs}=contest(9)
 project(w,0,labs[0])
 run(w,1800)
 assert.equal(w.win,-1,'completion begins defense')
 assert.equal(w.wonder.sites[0].end,4800)
 project(w,1,labs[1])
 w.tick=4799
 w.command(0,{kind:'giveup'})
 w.step()
 assert.equal(w.win,1,'resignation cancels the defending bid')
 assert(!w.wonder.decided)
 assert.deepEqual(w.wonder.sites.map(s=>s.i),[1],'eliminated projects leave the final map')
}
{
 const {w,labs}=contest(9)
 project(w,0,labs[0])
 w.step()
 project(w,1,labs[1])
 w.tick=4799
 labs[0].hp=0
 w.step()
 assert.equal(w.win,-1)
 assert.equal(w.wonder.sites[0].end,4801,'surviving projects keep their own clock')
 w.step()
 assert.equal(w.win,1)
 assert(w.wonder.decided)
}
// No hand-placed buildings or resources. The computer has to advance,
// fund a University and commission the project through a normal command.
{
 // In peace the computer cannot simply overrun the idle player first:
 // with workers at a quarter of the old pace, conquest now comes sooner.
 const w=new World({players:seats(2).map((p,i)=>({...p,bot:i===0})),size:0,map:0,seed:42,...modeRules(8),peace:true})
 for(let t=0;t<30000&&w.win===-1;t+=500)run(w,500)
 assert.equal(w.win,0)
 assert(w.wonder.decided)
 assert.equal(w.ids[w.players[0].wonderId].k,'university')
}
console.log('Pass: Wonder projects, prices, recovery, team ties, timed defense and computer race')
console.log('Pass: hill control, mixed forces, handover, team victory and lake approach')
console.log('Pass: Regicide teams, leader loss and Death Match starts')

// Victory conditions.
const hq=new World({players:seats(2),map:0,seed:2,victory:'hq'})
hq.players[1].hq.hp=0
run(hq,1)
assert.equal(hq.win,0)
const timed=new World({players:seats(2),map:0,seed:2,victory:'time',minutes:5})
timed.add(1,'tank',100,100)
timed.recount()
run(timed,5*60*10)
assert.equal(timed.win,1)
// On Team Islands allies pool their score and survive the time limit together.
const pair=new World({players:seats(4).map(p=>({...p,bot:false})),map:7,seed:2,victory:'time',minutes:5})
const from=pair.players[2].hq
for(let i=0;i<4;i++)pair.add(2,'tank',from.x+4+i,from.y+4)
pair.recount()
run(pair,5*60*10)
assert(!pair.players[0].dead&&!pair.players[2].dead&&pair.players[1].dead&&pair.players[3].dead)
assert(pair.allied(pair.win,2))
console.log('Setup options, desert maps, god mode, delete and victory conditions verified')
