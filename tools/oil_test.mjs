import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {quote,plan,reserve,maintain} from '../engine/oil.mjs'
import {observeOil} from '../engine/recon.mjs'
const start=(conquest=true,map=0)=>new World({players:[{civ:0},{civ:1}],map,seed:77,conquest})
const run=(w,n)=>{while(n--)w.step()}
const at=(w,k)=>w.owned.filter(o=>o.i===0&&o.k===k)
const link=(w,start,end)=>w.command(0,{ids:[at(w,'worker')[0].id],kind:'build',what:'pipe',target:start,x:end.x*100,y:end.y*100})
const key=o=>cell(o.x,o.y)
{
 const w=start(false),pad=w.players[0].pad,j=key(pad),vis=new Uint8Array(w.land.length)
 const visible=[[pad.x,pad.y,4800,4800]]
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
 assert.deepEqual(observeOil(w,0,vis),[[pad.x,pad.y,0,4800]])
 assert(!w.site('oil',pad),'Dry fields remain unbuildable')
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
 assert.equal(pad.stock,4796)
 const line=at(w,'pipe'),cut=line[1]
 assert.equal(cut.mask,5)
 cut.hp=0
 run(w,10)
 assert.equal(p.flow,0)
 assert.equal(pad.stock,4796)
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
 run(w,160)
 assert.equal(p.flow,4)
 // Parallel branch. Two working paths, still just one pump.
 const a={x:line[0].x,y:line[0].y+1}
 link(w,key(a),{x:line.at(-1).x,y:a.y})
 run(w,120)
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
 run(w,50)
 assert.equal(p.stock[3],before+6)
 assert.equal(p.flow,0)
 assert.equal(p.pad.stock,0)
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
 run(w,200)
 assert.equal(p.flow,4)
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
 p.stock=[500,2000,2000,0,500]
 assert(reserve(w,62,58))
 const worker=w.add(0,'worker',58.5,58.5)
 const site=w.add(0,'oil',62.5,58.5)
 const old=w.add(0,'refinery',145,145)
 w.recount()
 assert(maintain(w,p,at(w,'oil').concat(old),worker))
 const next=at(w,'refinery').find(a=>a!==old)
 assert(next?.build&&Math.hypot(site.x-next.x,site.y-next.y)<15)
 assert(p.stock[1]<2000&&p.stock[2]<2000)
 run(w,300)
 assert.equal(next.build,0)
 assert(maintain(w,p,[site,old,next],worker))
 run(w,300)
 assert.equal(p.flow,4)
 assert(p.stock[3]>0)
}
console.log('Pass: replacement refinery and finite oil from a distant field')
