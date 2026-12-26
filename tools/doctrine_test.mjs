// What each nation does differently (engine/doctrine.mjs).
import assert from 'node:assert/strict'
import {World,types,nations,price,sight,N,cell} from '../engine/sim.mjs'
import {spec,doctrine,offered,banned,structures} from '../engine/doctrine.mjs'
import {requirement,setEpoch,income,revenue,tier} from '../engine/rules.mjs'
import * as air from '../engine/airfields.mjs'
import * as mines from '../engine/mines.mjs'
import {warhead} from '../engine/strategic.mjs'
import {pump} from '../engine/oil.mjs'
const at=name=>{const i=nations.findIndex(n=>n[0]===name);assert(i>=0,name+' is missing');return i}
const [FR,US,DE,UK,RU,IL,IR,CN,JP]=['France','United States','Germany','United Kingdom','Russia','Israel','Iran','China','Japan'].map(at)
const s=(civ,k)=>spec({civ},k),near=(a,b,e=.02)=>assert(Math.abs(a-b)<=e*Math.abs(b)+1e-9,a+' is not '+b)
const match=(a,b=UK,extra={})=>{
 const w=new World({players:[{name:'A',civ:a},{name:'B',civ:b}],map:0,seed:7,pop:500,...extra})
 for(const p of w.players){p.stock=[1e6,1e6,1e6,1e6,1e6]}
 return w
}
const place=(w,i,k,x,y)=>{const u=w.add(i,k,x,y);w.recount();return u}
const run=(w,n)=>{for(let j=0;j<n;j++)w.step()}
const flat=w=>{ // An empty plain, or open sea with level<0.
 for(const o of w.objs)if(o.i<0)o.hp=0
 w.objs=w.objs.filter(o=>o.i>=0);w.block.fill(0);w.fields.fill(0);w.reserves.clear();w.oilLand.fill(0)
 for(const u of w.owned)if(!['hq'].includes(u.k)){u.hp=0;delete w.ids[u.id]}
 w.owned=w.owned.filter(u=>u.hp>0);w.objs=w.owned.slice()
 w.land.fill(1);w.terrain.fill(8)
 for(const u of w.owned){u.x=u.i?N-8.5:8.5;u.y=u.i?N-8.5:8.5;w.footprint(u,j=>w.block[j]=u.id)}
 w.layoutChanged();w.recount();return w
}
const sea=w=>{flat(w);for(let j=0;j<N*N;j++){const x=j%N,y=j/N|0;if(x>30&&x<N-30&&y>30&&y<N-30){w.land[j]=0;w.terrain[j]=-9}}w.layoutChanged();return w}

// Nobody without an entry changes, and shared entries are never edited.
for(const k in types)assert.equal(spec({civ:UK},k),types[k])
assert.equal(types.tank.hp,370)
for(const k of ['heavyBomber','superTank','superArty','shahed','kamikaze','seaMine'])assert(!offered(UK,k)&&requirement({civ:UK,limits:{},era:2,tech:{},sites:{}},types[k],types))

// ---- United States
near(s(US,'jet').speed,types.jet.speed*1.1);near(s(US,'bomber').damage,types.bomber.damage*1.1);near(s(US,'bomber').splash,2.2)
near(s(US,'sub').range,types.sub.range*1.15);assert.equal(s(US,'apache'),types.apache)
assert(offered(US,'heavyBomber')&&offered(IL,'heavyBomber')&&!offered(FR,'heavyBomber'))
assert(price({civ:IL},'heavyBomber')[4]>=price({civ:US},'heavyBomber')[4]+3000)
{
 const sites={hq:1,home:2,farm:1,wall:30,road:12,pipe:4,field:3}
 assert.equal(structures(sites),4);assert.equal(income({civ:US,sites}),revenue(sites)+40);assert.equal(income({civ:UK,sites}),revenue(sites))
 assert.equal(income({civ:IL,sites}),Math.round(revenue(sites)*1.3))
}
{ // Two concentrated runs, and one of them kills a heavy tank.
 assert.equal(air.LOAD.heavyBomber,2)
 const w=flat(match(US)),p=w.players[0];setEpoch(p,2)
 const field=w.add(0,'airport',40.5,40.5);w.recount()
 const t=place(w,1,'heavyTank',80,60);t.stance='passive'
 const b=place(w,0,'heavyBomber',60,60);b.home=field.id;(field.berths??=new Set()).add(b.id);b.angle=0
 assert.equal(b.bombs,2)
 w.command(0,{kind:'go',ids:[b.id],what:'line',target:t.id,x:t.x*100,y:t.y*100})
 let n=0;while(t.hp>0&&n++<300)w.step()
 assert(t.hp<=0,'the heavy bomber left '+t.hp);assert(b.bombs>=0&&b.bombs<=1)
}
{ // Nuclear submarines stay under.
 for(const [civ,down] of [[US,true],[UK,false]]){
  const w=sea(match(civ)),u=place(w,0,'sub',100,100)
  w.command(0,{kind:'up',ids:[u.id],what:'dive'});run(w,420)
  assert.equal(u.depth==='submerged',down,nations[civ][0])
  if(down){w.command(0,{kind:'up',ids:[u.id],what:'surface'});assert.equal(u.depth,'surface')}
 }
}
// ---- Russia
near(s(RU,'arty').range,11.5);near(s(RU,'mlrs').splash,2.75);near(s(RU,'tank').hp,types.tank.hp*1.15);near(s(RU,'tank').tiers[2].hp,types.tank.tiers[2].hp*1.15)
assert.equal(s(RU,'refinery').cost[4],3500);assert.equal(s(RU,'humvee'),types.humvee)
{
 const flow={}
 for(const civ of [RU,UK,IR]){
  const w=match(civ),p=w.players[0],{x,y}=p.pad
  w.add(0,'oil',x,y);const pipe=w.add(0,'pipe',x+2,y)
  let r;for(let d=4;d<9&&!r;d++){const v=w.snap('refinery',x+d,y);if(w.site('refinery',v))r=v}
  if(!r){continue}
  w.add(0,'refinery',r.x,r.y);for(let X=x+3;X<r.x-2;X++)w.add(0,'pipe',X,y)
  w.oilDirty=true;w.recount();const before=p.stock[3],field=p.pad.stock
  for(let n=0;n<100;n++)pump(w)
  flow[civ]=[p.stock[3]-before,field-p.pad.stock]
  assert(Number.isInteger(p.stock[3])&&Number.isInteger(p.pad.stock))
 }
 if(flow[UK]?.[0]){near(flow[RU][0],flow[UK][0]*1.1);near(flow[IR][0],flow[UK][0]);near(flow[IR][1],flow[UK][1]*.8);assert.equal(flow[RU][1],flow[UK][1])}
 else assert.fail('No opening for the oil check')
}
// ---- China
assert.equal(price({civ:CN},'rifle')[0],40);near(s(CN,'rifle').time,2.4);assert.equal(s(CN,'home').capacity,10);assert.equal(s(CN,'flats').capacity,30)
{
 const w=match(CN),u=match(UK);assert(w.players[0].cap>=u.players[0].cap+6)
 const p=w.players[0],q=w.players[1],full=price(p,'guns')
 const lab=w.add(1,'armory',150.5,60.5);w.recount();setEpoch(q,2);setEpoch(p,2)
 lab.q.push({k:'guns',left:1,serial:1});run(w,3)
 assert(q.tech.guns&&p.known.has('guns'));assert.deepEqual(price(p,'guns'),full.map(v=>Math.ceil(v/2)));assert.deepEqual(price(q,'guns'),types.guns.cost)
 // Money back is what was paid, even if the price has changed since.
 const own=w.add(0,'armory',90.5,60.5);w.recount();const had=p.stock.slice()
 p.known.delete('guns');w.command(0,{kind:'train',ids:[own.id],what:'guns'});p.known.add('guns')
 assert.equal(own.q.length,1);w.command(0,{kind:'cancel',ids:[own.id]});assert.deepEqual(p.stock,had)
}
// ---- Factories
for(const [civ,rate] of [[JP,1.25],[DE,1.2],[UK,1]]){
 const w=match(civ);setEpoch(w.players[0],2)
 const a=w.add(0,'mill',60.5,60.5);w.recount();w.command(0,{kind:'train',ids:[a.id],what:'tank'})
 const left=a.q[0].left;run(w,20);near(left-a.q[0].left,20*rate)
 const c=w.owned.find(o=>o.i===0&&o.k==='camp');w.command(0,{kind:'train',ids:[c.id],what:'rifle'});const l=c.q[0].left;run(w,5);assert.equal(l-c.q[0].left,5)
}
// ---- Germany
near(s(DE,'rifle').speed,types.rifle.speed*1.1);near(s(DE,'tank').speed,types.tank.speed*1.15);near(s(DE,'arty').delay,types.arty.delay*.7,.03)
near(s(DE,'arty').range,11);near(s(DE,'arty').cost[2],150*1.15);near(s(DE,'aa').damage,types.aa.damage*1.25);near(s(DE,'fighter').hp,types.fighter.hp*.85)
{
 const w=match(DE),p=w.players[0];setEpoch(p,2);assert.equal(tier(p,'bomber'),1);assert.equal(tier(p,'tank'),2)
 const mill=w.add(0,'mill',60.5,60.5),works=w.add(0,'works',70.5,60.5);w.add(0,'armory',80.5,60.5);w.recount()
 assert(w.orders(mill).includes('superTank')&&w.orders(works).includes('superArty'))
 w.command(0,{kind:'train',ids:[mill.id],what:'lightTank'});assert.equal(mill.q.length,0)
 w.command(0,{kind:'train',ids:[mill.id],what:'superTank'});assert.equal(mill.q.length,1)
 for(const k of ['lightTank','lav','mortar'])assert(banned(DE,k)&&requirement(p,types[k],types))
 const field=w.add(0,'airport',60.5,90.5);w.recount();p.cap=500
 for(let n=0;n<6;n++)w.command(0,{kind:'train',ids:[field.id],what:'bomber'})
 assert.equal(field.q.length,4)
 for(const extra of [{conquest:true}]){const c=match(DE,UK,extra);assert(!c.owned.some(u=>u.i===0&&u.k==='lightTank'))}
}
// ---- France
near(s(FR,'rifle').hp,95);near(s(FR,'rifle').range,4.73);near(s(FR,'truck').speed,types.truck.speed*1.2);assert.equal(s(FR,'tank'),types.tank)
near(sight({k:'rifle'},{civ:FR,tech:{}}),11)
{ // Idle units answer a neighbor's fight beyond their own sight.
 for(const [civ,joins] of [[FR,true],[UK,false]]){
  const w=flat(match(civ,UK)),a=place(w,0,'tank',60,60),far=place(w,0,'tank',52,60)
  const t=place(w,1,'fort',71.5,60);t.hp=t.max;run(w,30)
  assert.equal(far.x>52.5||!!far.foe,joins,nations[civ][0]+' '+far.x)
 }
}
{ // Fewer shells find a French rifleman.
 const hurt=civ=>{
  const w=flat(match(civ,UK));let lost=0
  const gun=place(w,1,'arty',80,60);gun.stance='passive'
  const men=Array.from({length:6},(_,i)=>{const u=place(w,0,'rifle',70+i%3*.9,59.5+(i/3|0)*.9);u.stance='passive';u.max=u.hp=900;return u})
  w.command(1,{kind:'go',ids:[gun.id],what:'line bombard',x:7090,y:6000});run(w,120)
  for(const u of men)lost+=900-u.hp
  return lost
 }
 const fr=hurt(FR),uk=hurt(UK);assert(uk>0&&fr<uk*.7,'French '+fr+' against '+uk)
}
// ---- Israel
near(s(IL,'sam').range,types.sam.range*1.2);near(s(IL,'samSite').damage,types.samSite.damage*1.2);near(s(IL,'samSite').cost[2],144);assert.equal(s(IL,'sam').rush,1.2);assert.equal(s(IL,'aa'),types.aa)
// ---- Iran
near(s(IR,'strikeDrone').cost[2],28);near(s(IR,'tank').hp,types.tank.hp*.8);near(s(IR,'tank').damage,types.tank.damage*.8);assert.equal(s(IR,'rifle'),types.rifle)
assert.equal(s(IR,'silo').cost[4],18000);assert.equal(s(IR,'silo').time,360);assert.deepEqual(warhead({civ:IR}),{cost:[0,0,3600,2600,8000],wait:1800});assert.equal(warhead({civ:UK}).wait,600)
for(const k of ['sub','missileSub'])assert(banned(IR,k))
for(const [civ,due] of [[IR,false],[RU,true]]){
 const w=match(civ),p=w.players[0];setEpoch(p,2);const a=w.add(0,'silo',100.5,100.5);w.recount();w.ids[a.id].build=0
 w.command(0,{kind:'go',ids:[a.id],what:'line designate',x:15000,y:15000});w.command(0,{kind:'up',ids:[a.id],what:'confirmStrike',x:15000,y:15000})
 assert.equal(w.strikes.length,1);assert.equal(!!w.deadline,due,nations[civ][0])
}
{ // One flight, one blast.
 for(const k of ['shahed','kamikaze']){
  const w=flat(match(IR)),t=place(w,1,'guard',80,60),u=place(w,0,k,60,60)
  run(w,20);assert(u.hp>0&&t.hp===t.max,k+' waits for an order')
  w.command(0,{kind:'go',ids:[u.id],what:'line',target:t.id,x:8000,y:6000});run(w,60)
  assert(!w.ids[u.id],k+' is spent');assert(t.hp<t.max-400,k+' did '+(t.max-t.hp))
 }
}
{ // Mines: laid by a boat, hidden until close, deadly to touch.
 const w=sea(match(IR)),p=w.players[0],boat=place(w,0,'boat',90,100)
 const steel=p.stock[2];w.command(0,{kind:'go',ids:[boat.id],what:'line mine',x:10000,y:10000});w.command(0,{kind:'go',ids:[boat.id],what:'line mine',x:10000,y:10400,queue:true});run(w,170)
 const laid=w.owned.filter(u=>u.k==='seaMine');assert.equal(laid.length,2);assert(p.stock[2]<=steel-70);assert.equal(p.used,types.boat.pop)
 boat.hp=0;run(w,40)
 const far=place(w,1,'tender',115,100);assert(!mines.known(w,laid[0],1));assert(mines.known(w,laid[0],0))
 w.command(1,{kind:'go',ids:[far.id],what:'line',x:9000,y:10000});run(w,130)
 assert(far.hp<=0||far.hp<=far.max-150,'the mine did '+(far.max-far.hp))
 // An armed ship that stops to look clears them from a distance.
 const g=place(w,1,'frigate',100,110),other=w.owned.find(u=>u.k==='seaMine'&&u.hp>0)
 if(other){w.command(1,{kind:'go',ids:[g.id],what:'line',attack:true,x:10000,y:10800});run(w,120);assert(!w.ids[other.id]);assert.equal(g.hp,g.max)}
 // Nobody else can lay them.
 const v=sea(match(UK)),b=place(v,0,'boat',90,100);v.command(0,{kind:'go',ids:[b.id],what:'line mine',x:10000,y:10000});run(v,150);assert(!v.owned.some(u=>u.k==='seaMine'))
}
for(const [i,n] of nations.entries())if(n[0]!=='United Kingdom')assert(doctrine(i).text.length&&doctrine(i).title,n[0]+' has no description')
console.log('National doctrines verified: '+nations.length+' nations')
