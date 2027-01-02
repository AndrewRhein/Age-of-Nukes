// Exact passive civilian pipeline refresh parity. Old ordered flood and
// current graph agree, including dirty transitions and actual oil draws.
import assert from 'node:assert/strict'
import {World,cell,N} from '../engine/sim.mjs'
import {refresh,pump,draw,reserve} from '../engine/oil.mjs'
import {trait} from '../engine/doctrine.mjs'
import {encode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
const steps=()=>[1,N,-1,-N]
const at=(w,j)=>w.ids[w.fields[j]||w.block[j]]
const network=o=>o&&['pipe','oil','refinery'].includes(o.k)
function legacyRefresh(w){
 if(!w.oilDirty)return
 w.oilDirty=false
 const q=[],dirs=steps()
 for(const o of w.owned)if(network(o)){
  o.linked=false;o.mask=0
  if(o.k==='pipe'){
   const j=cell(o.x,o.y)
   dirs.forEach((d,n)=>{const v=at(w,j+d);if(network(v)&&v.i===o.i)o.mask|=1<<n})
  }
 }
 const visit=(j,i,pipe)=>{
  const o=at(w,j)
  if(!o||o.i!==i||o.build||o.linked||o.hp<=0)return
  if(o.k==='pipe'){o.linked=true;q.push(j)}
  if(pipe&&o.k==='oil'){o.linked=true;w.footprint(o,t=>q.push(t))}
 }
 for(const r of w.owned)if(r.k==='refinery'&&!r.build&&r.hp>0)
  w.footprint(r,j=>{for(const d of dirs)visit(j+d,r.i,false)})
 for(let h=0;h<q.length;h++)for(const d of dirs)visit(q[h]+d,at(w,q[h]).i,true)
 for(const p of w.players){p.flow=0;p.fresh=false}
 for(const o of w.owned)if(o.k==='oil'&&o.linked){
  const p=w.players[o.i],pad=w.reserves.get(cell(o.x,o.y))
  p.flow=Math.round((p.flow+draw(p,pad)*(trait(p,'oil')||1))*10)/10
  if(pad?.stock)p.fresh=true
 }
}

const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
function fixture(n,workers){
 const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false},{civ:2,bot:false},{civ:3,bot:false}],size:5,map:0,seed:301,peace:true})
 w.owned=[];w.objs=[];w.ids={};w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const p of w.players){
  const x=40+p.id*95,y=80,r=w.add(p.id,'refinery',x,y)
  let maxX=0;w.footprint(r,j=>maxX=Math.max(maxX,j%w.n))
  const width=Math.max(5,Math.ceil(n/20)),start=maxX+1,padX=start+width+1
  assert(reserve(w,padX,y,5))
  w.add(p.id,'oil',padX+.5,y+.5)
  for(let j=0;j<n;j++){
   const xx=start+j%width,yy=y-10+(j/width|0)
   if(!w.oilLand[cell(xx,yy)])w.add(p.id,'pipe',xx+.5,yy+.5)
  }
  for(let xx=start;xx<padX-1;xx++)if(!w.fields[cell(xx,y)])w.add(p.id,'pipe',xx+.5,y+.5)
  for(let j=0;j<workers;j++)w.add(p.id,'worker',x-10+j%12,y+20+(j/12|0))
 }
 w.recount();w.oilDirty=true
 return w
}
function graph(w){return deserialize(encode(w))}
function networkRows(w){return [w.owned.filter(network).map(o=>[o.id,o.mask,o.linked]),w.players.map(p=>[p.flow,p.fresh])]}
function paired(a,b,label){
 legacyRefresh(a);refresh(b)
 assert.deepEqual(graph(a),graph(b),label+' complete saved graph')
 assert.deepEqual(networkRows(a),networkRows(b),label+' ordered masks/link/flow')
}
{
 const a=fixture(100,100),b=fixture(100,100)
 paired(a,b,'initial')
 assert(a.players.every(p=>p.flow>0))
 const stock=a.players.map(p=>p.stock[3])
 function earn(){
  legacyRefresh(a);pump(a);pump(b)
  assert.deepEqual(graph(a),graph(b),'actual oil output, carry, pad wear, receipts, results and graph')
 }
 earn()
 assert(a.players.every((p,i)=>p.stock[3]>stock[i]))
 const near=a.owned.find(o=>o.i===0&&o.k==='pipe')
 for(const w of [a,b]){
  const o=w.ids[near.id]
  o.hp=0;w.fields[cell(o.x,o.y)]=0;w.owned=w.owned.filter(x=>x!==o);w.objs=w.objs.filter(x=>x!==o);delete w.ids[o.id]
  w.players[o.i].cuts.add(cell(o.x,o.y));w.oilDirty=true
 }
 paired(a,b,'demolished pipe')
 for(const w of [a,b])w.add(0,'pipe',near.x,near.y,true)
 paired(a,b,'unfinished replacement')
 for(const w of [a,b]){w.owned.at(-1).build=0;w.owned.at(-1).plan=false;w.oilDirty=true}
 paired(a,b,'completed replacement')
 for(const w of [a,b]){
  const r=w.owned.find(o=>o.i===0&&o.k==='refinery')
  r.hp=0;w.oilDirty=true
  const oil=w.owned.find(o=>o.i===1&&o.k==='oil')
  w.reserves.get(cell(oil.x,oil.y)).stock=2
 }
 paired(a,b,'refinery lost and near-empty reserve')
 assert.equal(a.players[0].flow,0)
 for(let j=0;j<6;j++)earn()
 for(const w of [a,b]){
  const oil=w.owned.find(o=>o.i===2&&o.k==='oil')
  oil.i=3;w.oilDirty=true
 }
 paired(a,b,'live changed ownership')
 earn()
 // A clean network refresh must remain a true no-op.
 b.oilDirty=false;const saved=graph(b);refresh(b);assert.deepEqual(graph(b),saved)
 console.log('Pass: actual four-seat connected network masks, flow and full graph across demolition, unfinished/completed replacement, refinery loss, depletion, ownership change, and ordinary oil output')
}
if(process.argv.includes('--bench')){
 for(const [n,workers] of [[12,20],[100,200],[500,500],[1000,500]]){
  const w=fixture(n,workers),samples=[[],[]]
  for(let run=0;run<40;run++){
   const results=[]
   for(const k of run%2?[1,0]:[0,1]){
    const start=process.cpuUsage()
    for(let j=0;j<25;j++){w.oilDirty=true;[legacyRefresh,refresh][k](w)}
    const t=process.cpuUsage(start);if(run>=10)samples[k].push((t.user+t.system)/25000)
    results[k]=networkRows(w)
   }
   assert.deepEqual(results[0],results[1])
  }
  console.log(JSON.stringify({pipes:w.owned.filter(o=>o.k==='pipe').length,workers:workers*4,medianCpuMsPerRefresh:samples.map(med),ratio:med(samples[1].map((v,i)=>v/samples[0][i])),exactBatches:40}))
 }
}
