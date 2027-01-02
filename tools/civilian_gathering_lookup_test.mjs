// Exact ordinary civilian labor timing and research lookup parity.
// The frozen original scalar behavior is the oracle, not a new balance.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {gathering,level,workTicks,capacity,oilRate,seepRate,gatheringPace} from '../engine/gathering.mjs'
import {encode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const oldLevel=(p,r)=>{
 const key=gathering[r]?.[0]
 return key&&p.tech[key+'III']?2:key&&p.tech[key+'II']?1:0
}
function oldWorkTicks(p,r){
 const normal=[480,384,308][oldLevel(p,r)]
 if(p.gatherPace==null||p.gatherPace===100||!(r===0||r===1||r===2))return normal
 const pace=gatheringPace(p.gatherPace)
 return pace===100?normal:Math.ceil(normal*100/pace)
}
const resources=[0,1,2,3,'0','1','2','3',-1,4,null,undefined,NaN,'unknown',Symbol('other')]
const paces=[undefined,null,50,100,150,200,0,49,149,201,150.5,'200',true,{},Infinity,NaN]
for(let mask=0;mask<256;mask++){
 const tech={}
 for(const [i,key] of gathering.map(a=>a[0]).entries()){
  tech[key+'II']=!!(mask&(1<<(2*i)))
  tech[key+'III']=!!(mask&(1<<(2*i+1)))
 }
 tech.tools=!!(mask&1)
 for(const gatherPace of paces){
  const p={tech,gatherPace}
  for(const r of resources){
   assert.equal(level(p,r),oldLevel(p,r))
   assert.equal(workTicks(p,r),oldWorkTicks(p,r))
  }
  assert.equal(capacity(p),p.tech.tools?25:17.5)
  assert.equal(oilRate(p),4+oldLevel(p,3))
  assert.equal(seepRate(p),Math.ceil(oilRate(p)/4))
 }
}
// A modified/extended research key must retain the literal original
// dynamic lookup, including missing or unusual resource indices.
const original=gathering[0][0]
try{
 gathering[0][0]='orchard';gathering.push(['orchard'])
 const p={tech:Object.assign(Object.create(null),{orchardIII:true}),gatherPace:150}
 for(const r of [0,4,'0','4',5]){assert.equal(level(p,r),oldLevel(p,r));assert.equal(workTicks(p,r),oldWorkTicks(p,r))}
}finally{gathering[0][0]=original;gathering.pop()}
console.log('Pass: all 256 two-level research bitsets, 16 pace values, legacy/missing/custom research keys, unchanged cargo/oil/seep rates')
const baseArg=process.argv.find(v=>v.startsWith('--baseline-engine='))
const oldBase=baseArg?pathToFileURL(resolve(baseArg.slice(18))+'/'):null
const OldWorld=oldBase?(await import(new URL('sim.mjs',oldBase))).World:World
const oldEncode=oldBase?(await import(new URL('save.mjs',oldBase))).encode:encode
function fixture(W,pace){
 const w=new W({players:[{civ:0,bot:false},{civ:2,bot:false}],seed:301,map:0,size:0,peace:true,gatherPace:pace})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const p of w.players)w.footprint(p.hq,j=>w.block[j]=p.hq.id)
 const p=w.players[0],h=p.hq
 p.tech.agricultureII=true;p.tech.forestryIII=true;p.tech.miningIII=true;p.tech.tools=true
 for(const [r,[dx,dy]] of [[0,[6,4]],[1,[7,0]],[2,[6,-4]]]){
  const o=w.node(Math.floor(h.x+dx),Math.floor(h.y+dy),r)
  const u=w.add(0,'worker',o.x-1,o.y)
  w.order(u,o.x,o.y,o)
 }
 w.layoutChanged();w.recount();return w
}
for(const pace of [50,100,150,200]){
 const a=fixture(OldWorld,pace),b=fixture(World,pace)
 const start=b.players[0].stock.slice()
 for(let t=1;t<=1100;t++){a.step();b.step();if(t%100===0)assert.deepEqual(deserialize(oldEncode(a)),deserialize(encode(b)),'exact complete saved resource World graph '+pace+'/'+t)}
 assert(b.players[0].stock.slice(0,3).every((v,r)=>v>start[r]),'actual all three materials delivered')
}
console.log('Pass: actual paid-output ordinary Food/Timber/Steel work, all four local paces and research levels, complete saved graphs at 100-tick checkpoints through 1,100')
if(process.argv.includes('--bench')){
 const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
 for(const n of [200,1000,2000]){
  const w=new World({players:[{civ:0},{civ:1},{civ:2},{civ:3}],size:5,map:0,seed:301,peace:true})
  for(const p of w.players){
   p.gatherPace=[100,50,150,200][p.id]
   p.tech.agricultureII=p.id%2===0;p.tech.forestryIII=p.id%2===1;p.tech.miningIII=p.id%3===0;p.tech.extractionII=p.id%3===1
  }
  const rows=[]
  for(let j=0;j<n;j++){const p=w.players[j%4],u=w.add(p.id,'worker',p.origin.x+j%12,p.origin.y+j%13);u.resource=j%3;rows.push(u)}
  const timings=[[],[]]
  for(let run=0;run<40;run++){
   const sums=[]
   for(const k of run%2?[1,0]:[0,1]){
    const fn=[oldWorkTicks,workTicks][k],start=process.cpuUsage();let total=0
    for(let j=0;j<100;j++)for(const u of rows)total+=fn(w.players[u.i],u.resource)
    const d=process.cpuUsage(start);if(run>=10)timings[k].push((d.user+d.system)/1000)
    sums[k]=total
   }
   assert.equal(sums[0],sums[1])
  }
  console.log(JSON.stringify({workers:n,callsPerBatch:n*100,medianCpuMs:timings.map(med),pairedRatio:med(timings[1].map((v,i)=>v/timings[0][i])),exactBatches:40}))
 }
}
