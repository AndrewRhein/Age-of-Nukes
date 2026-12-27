import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {quote,plan,reserve,maintain,breaks,refresh,point,OIL_STOCK} from '../engine/oil.mjs'
import {PlacementView} from '../engine/placement.mjs'
import {observeOil} from '../engine/recon.mjs'
const start=(conquest=true,map=0)=>new World({players:[{civ:0},{civ:1}],map,seed:77,conquest})
const run=(w,n)=>{while(n--)w.step()}
const at=(w,k)=>w.owned.filter(o=>o.i===0&&o.k===k)
const link=(w,start,end)=>w.command(0,{ids:[at(w,'worker')[0].id],kind:'build',what:'pipe',target:start,x:end.x*100,y:end.y*100})
const key=o=>cell(o.x,o.y)
{
 // A red repair marker must not disappear because a rival occupied an
 // unseen gap. The authoritative group still checks the real obstacles.
 const w=start(),p=w.players[0],view=new PlacementView(w,0,[])
 const cut=at(w,'pipe')[1],j=key(cut)
 cut.hp=0
 run(w,1)
 const wall=w.add(1,'reinforced',cut.x,cut.y)
 const vis=new Uint8Array(w.land.length)
 const gaps=contacts=>{
  view.update(w,contacts,vis,[])
  view.prepare()
  return breaks(w,p,view)
 }
 assert.deepEqual(breaks(w,p),[])
 assert.deepEqual(gaps([]),[[j]],'Unseen construction removed a repair marker')
 vis[j]=255
 assert.deepEqual(gaps([[wall.id,wall.k,wall.i]]),[])
 vis[j]=108
 wall.hp=0
 run(w,1)
 assert.deepEqual(gaps([]),[],'Unseen demolition revealed a repair')
 vis[j]=255
 assert.deepEqual(gaps([]),[[j]])
}
console.log('Pass: repair markers follow observed occupation and clearance')
{
 // Two pumps share a trunk on seat 1. Forecast the final missing piece,
 // including queued work, a nearly dry reserve and an upgraded pump.
 const w=start(false),seat=1,p=w.players[seat]
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.owned=[];w.objs=[];w.ids={}
 const view=new PlacementView(w,seat,[])
 const vis=new Uint8Array(w.land.length).fill(255)
 const line=(x,y)=>w.add(seat,'pipe',x+.5,y+.5)
 p.tech.extractionIII=true
 p.stock.fill(0)
 for(const y of [80,86]){
  assert(reserve(w,80,y,5))
  w.add(seat,'oil',80.5,y+.5)
 }
 const pad=w.reserves.get(cell(80,80))
 pad.stock=2
 for(let y=80;y<=86;y++)line(82,y)
 line(83,83);line(85,83)
 const pending=w.add(seat,'pipe',86.5,83.5,true)
 const refinery=w.add(seat,'refinery',89,83,true)
 const gap=cell(84,83)
 const forecast=(j=gap)=>{
  view.update(w,w.owned.map(o=>[o.id,o.k,o.i]),vis,[])
  return view.check({k:'pipe',...point(j),start:j})
 }
 const before=JSON.stringify([p.stock,w.owned,pad.stock,w.oilDirty])
 const estimate=forecast()
 assert(!estimate.valid,'Unfunded work is still unaffordable')
 assert.deepEqual(estimate.pipeline,{linked:true,pumps:2,gain:8})
 assert.equal(JSON.stringify([p.stock,w.owned,pad.stock,w.oilDirty]),before)
 p.stock.fill(5000)
 vis[gap]=108
 const blind=forecast()
 assert(blind.valid&&blind.uncertain)
 assert.deepEqual(blind.pipeline,estimate.pipeline)
 vis[gap]=255
 pad.stock=0
 w.reserves.get(cell(80,86)).stock=0
 assert.deepEqual(forecast().pipeline,{linked:true,pumps:2,gain:4},'Spent fields still give a quarter each')
 pad.stock=2
 w.reserves.get(cell(80,86)).stock=OIL_STOCK
 assert.deepEqual(forecast(cell(83,81)).pipeline,{linked:false,pumps:0,gain:0})
 refinery.i=0
 assert.deepEqual(forecast().pipeline,{linked:false,pumps:0,gain:0})
 refinery.i=seat
 for(const o of [pending,refinery]){o.build=0;o.plan=false}
 line(84,83)
 refresh(w)
 assert.equal(p.flow,estimate.pipeline.gain)
 assert.deepEqual(forecast(cell(84,84)).pipeline,{linked:true,pumps:0,gain:0})
}
console.log('Pass: future connections, shared lines, upgrades, finite reserves, bypass and ownership')
{
 const w=start(false),pad=w.players[0].pad,j=key(pad),vis=new Uint8Array(w.land.length)
 const visible=[[pad.x,pad.y,OIL_STOCK,OIL_STOCK]]
 vis[j]=255
 assert.deepEqual(observeOil(w,0,vis),visible)
 const pump=w.add(1,'oil',pad.x,pad.y,true)
 assert.deepEqual(observeOil(w,1,vis),[],'Own reservation should hide the marker')
 assert.deepEqual(observeOil(w,0,vis),visible,'Private pump order leaked')
 pump.plan=false
 assert.deepEqual(observeOil(w,0,vis),[],'Construction covers the marker')
 pump.hp=0
 run(w,1)
 pad.stock=0
 assert.deepEqual(observeOil(w,0,vis),[[pad.x,pad.y,0,OIL_STOCK]])
 assert(w.site('oil',pad),'A spent field can still take a pump')
 for(const light of [108,0]){
  vis[j]=light
  assert.deepEqual(observeOil(w,0,vis),[])
 }
 console.log('Pass: oil survey hides private orders, occupied pads and out-of-sight stock')
}
for(let map=0;map<3;map++){
 const w=start(true,map),p=w.players[0],pad=p.pad
 assert(w.reserves.size>6)
 assert(!w.objs.some(a=>a.r===3))
 const initial=p.stock[3]
 assert.equal(p.flow,4)
 run(w,10)
 assert.equal(p.stock[3],initial+4)
 assert.equal(pad.stock,OIL_STOCK-4)
 const line=at(w,'pipe'),cut=line[1]
 assert.equal(cut.mask,5)
 cut.hp=0
 run(w,10)
 assert.equal(p.flow,0)
 assert.equal(pad.stock,OIL_STOCK-4)
 assert(p.cuts.has(key(cut)))
 const refinery=at(w,'refinery')[0]
 const q=quote(w,0,key(pad),key(refinery))
 assert.deepEqual(q.route,[key(cut)])
 assert.deepEqual(plan(w,1,key(pad),key(refinery)),[])
 assert.deepEqual(plan(w,0,-1,key(refinery)),[])
 assert.deepEqual(plan(w,0,key(pad),key(p.hq)),[])
 const steel=p.stock[2]
 p.stock[2]=1
 const cash=p.stock.slice()
 link(w,key(pad),refinery)
 assert.deepEqual(p.stock,cash)
 assert(!w.fields[key(cut)])
 p.stock[2]=steel
 link(w,key(pad),refinery)
 assert.equal(p.stock[2],steel-4)
 assert.equal(p.cuts.size,0)
 assert.equal(p.flow,0)
 run(w,640)
 assert.equal(p.flow,4)
 // Parallel branch. Two working paths, still just one pump.
 const a={x:line[0].x,y:line[0].y+1}
 link(w,key(a),{x:line.at(-1).x,y:a.y})
 run(w,480)
 assert.equal(at(w,'pipe').length,line.length*2)
 assert(at(w,'pipe').every(o=>o.linked))
 assert.equal(p.flow,4)
 w.ids[w.fields[key(cut)]].hp=0
 run(w,10)
 assert.equal(p.flow,4)
 refinery.hp=0
 run(w,10)
 assert.equal(p.flow,0)
 const remaining=pad.stock
 at(w,'oil')[0].hp=0
 run(w,10)
 assert.equal(pad.stock,remaining)
 assert(w.site('oil',pad))
}
{
 const w=start(),p=w.players[0],before=p.stock[3]
 p.pad.stock=6
 // 4, then the last 2, then a quarter of 4 for as long as the pump stands.
 run(w,50)
 assert.equal(p.stock[3],before+6+3)
 assert.equal(p.flow,1)
 assert.equal(p.fresh,false)
 assert.equal(p.pad.stock,0)
 p.tech.extractionII=true;w.oilDirty=true
 run(w,10)
 assert.equal(p.flow,2,'a quarter of 5, rounded up')
}
// Pumps pass the line on. A string of them needs one pipe to the refinery.
{
 const w=start(false),p=w.players[0]
 w.objs=w.players.map(a=>a.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 w.layoutChanged()
 for(const x of [80,86,92]){assert(reserve(w,x,80,5));w.add(0,'oil',x+.5,80.5)}
 const line=(a,b)=>{for(let x=a;x<=b;x++)w.add(0,'pipe',x+.5,80.5)}
 line(82,84);line(88,90)
 w.recount();w.oilDirty=true;refresh(w)
 assert.equal(p.flow,0,'no refinery yet')
 w.add(0,'refinery',97,80)
 line(94,94)
 w.recount();w.oilDirty=true;refresh(w)
 assert(at(w,'oil').every(o=>o.linked)&&at(w,'pipe').every(o=>o.linked))
 assert.equal(p.flow,12)
 // Losing the middle pump cuts off everything behind it.
 at(w,'oil')[1].hp=0;run(w,1);refresh(w)
 assert.equal(p.flow,4)
}
{
 const w=start(false),p=w.players[0]
 assert(!w.site('home',w.snap('home',p.pad.x,p.pad.y)))
 assert(!w.site('oil',w.snap('oil',p.pad.x+1,p.pad.y)))
 assert(w.site('oil',p.pad))
 assert(!w.site('pipe',w.snap('pipe',p.pad.x,p.pad.y)))
 assert.equal(p.flow,0)
}
{
 const w=start(),p=w.players[0]
 p.bot=true
 at(w,'pipe')[1].hp=0
 run(w,800)
 // Reconnected; by now the computer may also have researched better pumps.
 assert(p.flow>=4,'computer did not reconnect the pipeline')
}
console.log('Pass: finite fields, routing, paid construction, no cross-faction links, cuts, repairs, bypass, refinery loss, exhaustion and AI reconnection')
// The original refinery can be too far from the new field. Build a paid
// local refinery, then connect it normally instead of abandoning the field.
{
 const w=start(false),p=w.players[0]
 w.objs=w.players.map(a=>a.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 w.layoutChanged()
 p.stock=[500,2000,2000,0,6000]
 assert(reserve(w,62,58))
 const worker=w.add(0,'worker',58.5,58.5)
 const site=w.add(0,'oil',62.5,58.5)
 const old=w.add(0,'refinery',145,145)
 w.recount()
 assert(maintain(w,p,at(w,'oil').concat(old),worker))
 const next=at(w,'refinery').find(a=>a!==old)
 assert(next?.build&&Math.hypot(site.x-next.x,site.y-next.y)<15)
 assert(p.stock[1]<2000&&p.stock[2]<2000)
 run(w,1200)
 assert.equal(next.build,0)
 assert(maintain(w,p,[site,old,next],worker))
 run(w,1200)
 assert.equal(p.flow,4)
 assert(p.stock[3]>0)
}
console.log('Pass: replacement refinery and finite oil from a distant field')
