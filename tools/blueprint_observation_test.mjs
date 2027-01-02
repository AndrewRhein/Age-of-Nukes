import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {begin} from '../engine/construction.mjs'
import {price} from '../engine/roster.mjs'
import {encode,decode} from '../engine/save.mjs'
const setup={players:[{civ:3,team:1},{civ:3,team:1},{civ:3,team:2}],map:0,size:0,seed:194,resources:1}
const w=new World({...setup,victory:'conquest',minutes:90,code:'blueprint-observation'},true)
w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.layoutChanged()
const p=w.players[0];p.stock.fill(5000)
const worker=w.add(0,'worker',75.5,75.5)
w.recount()
const old=w.last,stock=p.stock.slice(),cost=price(p,'market')
w.command(0,{kind:'build',what:'market',ids:[worker.id],x:10000,y:10000,target:0,queue:false})
const site=w.ids[w.last];assert(w.last>old&&site.plan&&site.k==='market')
assert.deepEqual(p.stock,stock.map((v,i)=>v-(cost[i]||0)))
const full=site.build
worker.x=site.x-site.size/2-.24;worker.y=site.y+.25
assert(begin(w,worker,site));assert(!site.plan&&site.build===full)
const restored=decode(encode(w));assert.equal(restored.ids[site.id].build,full);assert.equal(restored.ids[site.id].plan,false)
assert.deepEqual(restored.players[0].stock,p.stock)
console.log('Actual paid civilian plan begun without work',site.id,site.build,site.hp,site.max,'save exact')
const {unworkedBuilding,observeOil}=await import('../engine/recon.mjs')
const {T,N,cell}=await import('../engine/sim.mjs')
assert(unworkedBuilding(w,site,T));assert(unworkedBuilding(restored,restored.ids[site.id],T))
site.build-=1;assert(!unworkedBuilding(w,site,T));site.build=full
// Controlled reserve/pump observation, no deposit or construction state edit
// by the actual observation helper.
const oil=w.add(0,'oil',110.5,110.5,true);oil.plan=false
const tile=cell(oil.x,oil.y);w.reserves.set(tile,{x:oil.x,y:oil.y,stock:100,initialStock:200})
const vis=new Uint8Array(N*N).fill(255)
const seen=seat=>observeOil(w,seat,vis,o=>!w.allied(o.i,seat)&&unworkedBuilding(w,o,T))
assert(seen(2).some(row=>row[0]===oil.x&&row[1]===oil.y),'Zero-work foreign pump hid its bare reserve')
assert(!seen(0).some(row=>row[0]===oil.x&&row[1]===oil.y),'Owner pump reserve semantics changed')
assert(!seen(1).some(row=>row[0]===oil.x&&row[1]===oil.y),'Ally begun-pump semantics changed')
oil.build-=1
assert(!seen(2).some(row=>row[0]===oil.x&&row[1]===oil.y),'Positive pump must hide bare reserve')
console.log('Pass: exact generic zero-work and positive oil reserve observation, owner/ally unchanged')
