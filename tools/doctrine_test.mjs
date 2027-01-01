// What each nation does differently (engine/doctrine.mjs).
import assert from 'node:assert/strict'
import {raiseForces,styles} from '../engine/forces.mjs'
import {World,types,nations,builtIn,price,sight,N,cell} from '../engine/sim.mjs'
import {copiedPrices} from '../engine/dispatch.mjs'
import {spec,doctrine,offered,banned,structures} from '../engine/doctrine.mjs'
import {requirement,setEpoch,income,revenue,tier,unavailable} from '../engine/rules.mjs'
import * as air from '../engine/airfields.mjs'
import * as mines from '../engine/mines.mjs'
import {warhead} from '../engine/strategic.mjs'
import {pump} from '../engine/oil.mjs'
import {factories} from '../engine/doctrine.mjs'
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

// The UK's new service discounts are limited to four civilian sites; shared entries remain untouched.
const ukServices=new Set(['farm','lumber','mine','university'])
for(const k in types)if(k!=='fort'){
 if(ukServices.has(k))assert.deepEqual(spec({civ:UK},k).cost,types[k].cost.map(v=>Math.round(v*.9)))
 else assert.equal(spec({civ:UK},k),types[k])
}
assert.equal(types.tank.hp,370)
for(const k of ['heavyBomber','superTank','superArty','shahed','kamikaze','seaMine','legion','shield','samurai','exo','warDog','tyulpan','walker','char2c','hind','dongfeng'])assert(!offered(UK,k)&&requirement({civ:UK,limits:{},era:2,tech:{},sites:{}},types[k],types))

// ---- United States
near(s(US,'jet').speed,types.jet.speed*1.1);near(s(US,'bomber').damage,types.bomber.damage*1.1);near(s(US,'bomber').splash,2.2)
near(s(US,'sub').range,types.sub.range*1.15);assert.equal(s(US,'apache'),types.apache)
assert(offered(US,'heavyBomber')&&offered(IL,'heavyBomber')&&!offered(FR,'heavyBomber'))
assert(price({civ:IL},'heavyBomber')[4]>=price({civ:US},'heavyBomber')[4]+3000)
{
 const sites={hq:1,home:2,farm:1,wall:30,road:12,pipe:4,field:3}
 assert.equal(structures(sites),4);assert.equal(income({civ:US,sites}),revenue(sites)+20);assert.equal(income({civ:UK,sites}),revenue(sites))
 assert.equal(income({civ:IL,sites}),Math.round(revenue(sites)*1.2))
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
near(s(RU,'arty').range,types.arty.range*1.15);near(s(RU,'mlrs').splash,types.mlrs.splash*1.1);near(s(RU,'tank').hp,types.tank.hp*1.15);near(s(RU,'tank').tiers[2].hp,types.tank.tiers[2].hp*1.15)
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
// China's rifle squads cost 20% less food and train 20% faster.
assert.equal(price({civ:CN},'rifle')[0],Math.round(types.rifle.cost[0]*.8));near(s(CN,'rifle').time,14.4);assert.equal(s(CN,'home').capacity,10);assert.equal(s(CN,'flats').capacity,30)
{
 const w=match(CN),u=match(UK);assert(w.players[0].cap>=u.players[0].cap+6)
 const p=w.players[0],q=w.players[1],full=price(p,'guns')
 const lab=w.add(1,'armory',150.5,60.5);w.recount();setEpoch(q,2);setEpoch(p,2)
 lab.q.push({k:'guns',left:1,serial:1});run(w,3)
 assert(q.tech.guns&&p.known.has('guns'));assert.deepEqual(price(p,'guns'),full.map(v=>Math.ceil(v*.7)));assert.deepEqual(price(q,'guns'),types.guns.cost)
 // Money back is what was paid, even if the price has changed since.
 const own=w.add(0,'armory',90.5,60.5);w.recount();const had=p.stock.slice()
 p.known.delete('guns');w.command(0,{kind:'train',ids:[own.id],what:'guns'});p.known.add('guns')
 assert.equal(own.q.length,1);w.command(0,{kind:'cancel',ids:[own.id]});assert.deepEqual(p.stock,had)
}
// The local HUD gets exactly what the selected nation's next order costs.
// Include custom nations when installed. Prices must follow changes to
// knowledge, even if a spectator switches players on the same tick.
for(const [civ,[name]] of nations.entries()){
 const factor=doctrine(civ).copies
 if(!factor||factor>=1)continue
 const w=match(civ),[p,q]=w.players
 setEpoch(p,1)
 const lab=place(w,0,'armory',90.5,60.5)
 assert.deepEqual(copiedPrices(p),{})
 for(const k of ['ind','avi','guns','sensors'])p.known.add(k)
 q.known.add('guns')
 assert.deepEqual(copiedPrices(q),{},'no copying perk')
 const offers=copiedPrices(p)
 assert.deepEqual(Object.keys(offers),['guns','sensors'])
 for(const k in offers){
  assert.deepEqual(offers[k],types[k].cost.map(n=>Math.ceil(n*factor)),name)
  assert.deepEqual(offers[k],price(p,k),name)
 }
 if(!banned(civ,'guns')&&!banned(civ,'armory')){
  const before=p.stock.slice()
  w.command(0,{kind:'train',ids:[lab.id],what:'guns'})
  assert.deepEqual(lab.q[0].paid,offers.guns,name)
  w.command(0,{kind:'cancel',ids:[lab.id]})
  assert.deepEqual(p.stock,before)
 }
 p.tech.guns=true
 assert.deepEqual(copiedPrices(p),{sensors:offers.sensors})
 p.known.clear()
 assert.deepEqual(copiedPrices(p),{})
}
console.log('Pass: copied research quotes, national rounding, payment and refunds')
// ---- Factories
for(const [civ,rate] of [[JP,1.25],[DE,1.2],[UK,1]]){
 const w=match(civ);setEpoch(w.players[0],2)
 const a=w.add(0,'mill',60.5,60.5);w.recount();w.command(0,{kind:'train',ids:[a.id],what:'tank'})
 const left=a.q[0].left;run(w,20);near(left-a.q[0].left,20*rate)
 w.add(0,'flats',66.5,60.5);w.recount() // room for a rifle squad's 10 population
 const c=w.owned.find(o=>o.i===0&&o.k==='camp');w.command(0,{kind:'train',ids:[c.id],what:'rifle'});const l=c.q[0].left;run(w,5);assert.equal(l-c.q[0].left,5)
}
// Commercial networks and high-efficiency costs: actual World paid market sale
// and construction receipts; no changed ordinary unit prices.
{
 const w=match(UK),p=w.players[0],m=place(w,0,'market',60.5,60.5)
 const cash=p.stock[4],food=p.stock[0]
 w.command(0,{kind:'up',ids:[m.id],what:'sell0'})
 assert.equal(p.stock[4]-cash,93);assert.equal(food-p.stock[0],100)
}
for(const [civ,k] of [[UK,'farm'],[UK,'lumber'],[UK,'mine'],[UK,'university'],...Array.from(factories,k=>[JP,k])]){
 const w=match(civ),p=w.players[0],base=types[k].cost.map(n=>Math.round(n*.9)),stock=p.stock.slice()
 assert.deepEqual(price(p,k),base);assert(w.pay(p,k));assert.deepEqual(p.stock,stock.map((n,i)=>n-(base[i]||0)))
}

// ---- Germany
near(s(DE,'rifle').speed,types.rifle.speed*1.1);near(s(DE,'tank').speed,types.tank.speed*1.15);near(s(DE,'arty').delay,types.arty.delay*.7,.03)
near(s(DE,'arty').range,types.arty.range*1.1);near(s(DE,'arty').cost[2],types.arty.cost[2]*1.15);near(s(DE,'aa').damage,types.aa.damage*1.25);near(s(DE,'fighter').hp,types.fighter.hp*.85)
{
 const w=match(DE),p=w.players[0];setEpoch(p,2);assert.equal(tier(p,'bomber'),1);assert.equal(tier(p,'tank'),2)
 const mill=w.add(0,'mill',60.5,60.5),works=w.add(0,'works',70.5,60.5);w.add(0,'armory',80.5,60.5);w.recount()
 const fort=w.add(0,'fort',90.5,60.5);w.recount()
 assert(!w.orders(mill).includes('superTank')&&!w.orders(works).includes('superArty'))
 assert(w.orders(fort).includes('superTank')&&w.orders(fort).includes('superArty'))
 w.command(0,{kind:'train',ids:[mill.id],what:'lightTank'});assert.equal(mill.q.length,0)
 w.command(0,{kind:'train',ids:[fort.id],what:'superTank'});assert.equal(fort.q.length,1)
 for(const k of ['lightTank','lav','mortar'])assert(banned(DE,k)&&requirement(p,types[k],types))
 const field=w.add(0,'airport',60.5,90.5);w.recount();p.cap=500
 for(let n=0;n<6;n++)w.command(0,{kind:'train',ids:[field.id],what:'bomber'})
 assert.equal(field.q.length,6)
 for(const extra of [{conquest:true}]){const c=match(DE,UK,extra);assert(!c.owned.some(u=>u.i===0&&u.k==='lightTank'))}
}
// ---- France
const frenchWheels=['humvee','lav','apc','lightTank','destroyer','arty','radar','trade']
for(const d of Object.values(types).filter(d=>!d.tech&&d.speed!==undefined&&d.category!=='Infantry')){
 near(s(FR,d.k).speed,d.speed*(frenchWheels.includes(d.k)?1.2:1))
}
assert(doctrine(FR).text.some(t=>t.includes('trade trucks move 20% faster')))
assert(unavailable({civ:DE,limits:{},tech:{},era:2},types.silo))
assert(doctrine(DE).text.some(t=>t.includes('mortar or silo')))
near(s(FR,'rifle').hp,Math.round(types.rifle.hp*1.1));near(s(FR,'rifle').range,4.73);near(s(FR,'humvee').speed,types.humvee.speed*1.2);assert.equal(s(FR,'tank'),types.tank)
near(sight({k:'rifle'},{civ:FR,tech:{}}),11)
{ // Idle units answer a neighbor's fight beyond their own sight.
 for(const [civ,joins] of [[FR,true],[UK,false]]){
  const w=flat(match(civ,UK)),a=place(w,0,'tank',60,60),far=place(w,0,'tank',52,60)
  const t=place(w,1,'fort',71.5,60);t.hp=t.max;run(w,30)
  assert.equal(far.x>52.5||!!far.foe,joins,nations[civ][0]+' '+far.x)
 }
}
{ // A French rifleman takes shellfire like anyone else: nothing dodges by itself.
 const hurt=civ=>{
  const w=flat(match(civ,UK));let lost=0
  const gun=place(w,1,'arty',80,60);gun.stance='passive'
  const men=Array.from({length:6},(_,i)=>{const u=place(w,0,'rifle',70+i%3*.9,59.5+(i/3|0)*.9);u.stance='passive';u.max=u.hp=900;return u})
  w.command(1,{kind:'go',ids:[gun.id],what:'line bombard',x:7090,y:6000});run(w,120)
  for(const u of men)lost+=900-u.hp
  return lost
 }
 const fr=hurt(FR),uk=hurt(UK);assert(uk>0&&fr===uk,'French '+fr+' against '+uk)
}
// ---- Israel
near(s(IL,'sam').range,types.sam.range*1.2);near(s(IL,'samSite').damage,types.samSite.damage*1.2);near(s(IL,'samSite').cost[2],144);assert.equal(s(IL,'sam').rush,1.2);assert.equal(s(IL,'aa'),types.aa)
// ---- Iran
near(s(IR,'strikeDrone').cost[2],28);near(s(IR,'tank').hp,types.tank.hp*.8);near(s(IR,'tank').damage,types.tank.damage*.8);assert.equal(s(IR,'rifle'),types.rifle)
assert.equal(s(IR,'silo').cost[4],18000);assert.equal(s(IR,'silo').time,types.silo.time*3);assert.deepEqual(warhead({civ:IR}),{cost:[0,0,3600,2600,8000],wait:1800});assert.equal(warhead({civ:UK}).wait,600)
for(const k of ['sub','missileSub'])assert(banned(IR,k))
for(const [civ,due] of [[IR,false],[RU,true]]){
 const w=match(civ),p=w.players[0];setEpoch(p,2);const a=w.add(0,'silo',100.5,100.5);w.recount();w.ids[a.id].build=0
 w.command(0,{kind:'go',ids:[a.id],what:'line designate',x:15000,y:15000});w.command(0,{kind:'up',ids:[a.id],what:'confirmStrike',x:15000,y:15000})
 assert.equal(w.strikes.length,1);assert.equal(!!w.deadline,due,nations[civ][0])
}
{ // One flight, one blast.
 for(const k of ['shahed','kamikaze']){
  const w=flat(match(IR)),t=place(w,1,'camp',80,60),u=place(w,0,k,60,60)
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
 const far=place(w,1,'tender',115,100);assert(!mines.visibility(w,1)(laid[0]));assert(mines.visibility(w,0)(laid[0]))
 w.command(1,{kind:'go',ids:[far.id],what:'line',x:9000,y:10000});run(w,130)
 assert(far.hp<=0||far.hp<=far.max-150,'the mine did '+(far.max-far.hp))
 // An armed ship that stops to look clears them from a distance.
 const g=place(w,1,'frigate',100,110),other=w.owned.find(u=>u.k==='seaMine'&&u.hp>0)
 if(other){w.command(1,{kind:'go',ids:[g.id],what:'line',attack:true,x:10000,y:10800});run(w,120);assert(!w.ids[other.id]);assert.equal(g.hp,g.max)}
 // Nobody else can lay them.
 const v=sea(match(UK)),b=place(v,0,'boat',90,100);v.command(0,{kind:'go',ids:[b.id],what:'line mine',x:10000,y:10000});run(v,150);assert(!v.owned.some(u=>u.k==='seaMine'))
}
// The destination is a placement order, even when navigation could
// find a legal fallback near shore. Nothing is bought until arrival.
{
 const w=sea(match(IR)),boat=place(w,0,'boat',90.5,100.5),p=w.players[0]
 const go=(x,y,mode='',queue=false)=>w.command(0,{kind:'go',ids:[boat.id],
  what:'line '+mode,x:x*100,y:y*100,queue})
 const laid=()=>w.owned.filter(u=>u.k==='seaMine')
 const steel=p.stock[2]
 for(let y=0;y<N;y++)w.land[cell(100,y)]=1
 w.layoutChanged()
 go(112.5,100.5,'mine') // Enclosed water on the other side.
 go(20.5,100.5,'mine') // Land.
 run(w,100)
 assert.equal(laid().length,0)
 assert.equal(p.stock[2],steel)
 // The same queue contains ordinary movements and placement.
 go(94.5,104.5)
 go(93.5,108.5,'mine',true)
 go(90.5,112.5,'',true)
 assert.equal(boat.job,'move')
 assert.deepEqual(boat.route.map(o=>o.mode),['mine',''])
 run(w,180)
 assert.equal(laid().length,1)
 assert(Math.hypot(laid()[0].x-93.5,laid()[0].y-108.5)<=.8)
 assert(Math.hypot(boat.x-90.5,boat.y-112.5)<.8)
 assert.equal(p.stock[2],steel-price(p,'seaMine')[2])
 // A new blockage during the approach cancels just that placement.
 go(97.5,112.5,'mine')
 go(91.5,116.5,'',true)
 run(w,7)
 w.land[cell(97,112)]=1;w.layoutChanged()
 run(w,140)
 assert.equal(laid().length,1)
 assert(Math.hypot(boat.x-91.5,boat.y-116.5)<.8)
 go(93.5,121.5,'mine')
 go(97.5,124.5,'mine',true)
 w.command(0,{kind:'stop',ids:[boat.id]})
 run(w,120)
 assert.equal(laid().length,1)
 assert.equal(boat.route.length,0)
}
console.log('Pass: mine orders reject land and disconnected water, share the movement queue, and cancel on new blockages or Stop')
// The snapshot survey must agree with exact ranges on either side of
// bucket boundaries, share allied lookouts and ignore dead ships or subs.
{
 const w=sea(match(IR,UK,{players:[{civ:IR,team:1},{civ:UK,team:2},{civ:UK,team:2}]}))
 const at=w.add(0,'seaMine',104,96)
 const eye=w.add(1,'boat',100,96)
 const sonar=w.add(2,'frigate',104,103.5)
 w.add(1,'sub',104,96)
 const wasted=w.add(2,'frigate',104,96);wasted.hp=0
 for(let k=0;k<192;k++)w.add(k%3,'rifle',37+k%18,60+(k/18|0))
 w.recount()
 const clear=()=>mines.visibility(w,1)(at)
 assert(clear(),'ordinary lookout sees four tiles exactly')
 eye.x-=.001
 assert(clear(),'allied sonar sees seven and a half tiles exactly')
 sonar.y+=.001
 assert(!clear(),'submarines and destroyed ships do not reveal mines')
 const visible=mines.visibility(w,1)
 for(let i=0;i<1107;i++){
  const mark={i:0,x:87+(i%27)*.83,y:85+(i/27|0)*.74}
  const byScan=w.active.some(u=>w.allied(u.i,1)&&u.hp>0&&mines.spotted(u,mark))
  assert.equal(visible(mark),byScan)
 }
 assert(mines.visibility(w,0)(at),'owner can see the mine')
}
console.log('Pass: mine visibility matches exact lookout and sonar ranges, including allies and bucket boundaries')
for(const [i,n] of nations.entries())assert(doctrine(i).text.length&&doctrine(i).title,n[0]+' has no description')
console.log('National doctrines verified: '+nations.length+' nations')
// Nothing dodges by itself: units hold their course under fire.
for(const [i,n] of nations.entries()){
 assert(!doctrine(i).dodge,n[0]+' still dodges automatically')
 assert(!doctrine(i).text.some(t=>/dodge/i.test(t)),n[0]+' still describes dodging')
}
console.log('Pass: no nation dodges automatically')

// A Fortress can keep production alive without the usual factory, but
// grants neither free research nor access to another nation's equipment.
for(const [civ,...products] of [
 [FR,'char2c','mg','lav'],[US,'tank','special'],[DE,'superTank','superArty'],
 [UK,'sniper','destroyer'],[RU,'arty','heavyTank'],[IL,'rocket','sam'],
 [IR,'mortar','operator'],[CN,'rifle','rocket'],[JP,'aa','tank']
]){
 const w=flat(match(civ)),p=w.players[0]
 setEpoch(p,2)
 place(w,0,'armory',60.5,68.5)
 place(w,0,'flats',70.5,68.5)
 const fort=place(w,0,'fort',90.5,90.5)
 const train=what=>w.command(0,{kind:'train',ids:[fort.id],what})
 assert.deepEqual(w.orders(fort),products,nations[civ][0])
 train(civ===DE?'tank':'superTank')
 train('guns')
 if(civ===IL)train('sam')
 if(civ===US)train('special')
 assert.equal(fort.q.length,0)
 p.tech.guns=p.tech.sensors=true
 for(const k of products)train(k)
 assert.deepEqual(fort.q.map(q=>q.k),products)
 assert.deepEqual(fort.q.map(q=>q.paid),products.map(k=>price(p,k)))
 p.hq.hp=0
 for(const q of fort.q)q.left=1
 run(w,3)
 assert(!p.dead&&p.producers===1)
 for(const k of products)assert.equal(w.owned.filter(u=>u.i===0&&u.k===k).length,types[k].squad||1,k)
}
assert.deepEqual(types.fort.train,['superTank','superArty','char2c'])
for(let civ=builtIn;civ<nations.length;civ++){
 const w=match(civ),fort=place(w,0,'fort',90.5,90.5)
 assert.deepEqual(w.orders(fort),types.fort.train.filter(k=>offered(civ,k)),nations[civ][0])
}
{
 // No primary factory to put either unit into the AI's plan.
 const w=flat(match(FR)),p=w.players[0]
 setEpoch(p,2)
 const fort=place(w,0,'fort',90.5,90.5)
 const mind={threats:[],limit:200,known:new Map(),strength:0,want:[],style:styles[0]}
 raiseForces(w,p,mind,{own:[fort],sites:[fort],count:{},workers:[],army:[],age:5})
 assert.equal(fort.q.length,1)
 assert(w.orders(fort).includes(fort.q[0].k))
}
console.log('Pass: national Fortress queues, research, prices, last producer and AI')
