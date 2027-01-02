// Actual paid sequential civilian bridge sections on the widened ordinary map.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {World,nations,cell} from '../engine/sim.mjs'
const meta=JSON.parse(readFileSync(new URL('../data/gaul-geography.json',import.meta.url)))
const N=448
const room={map:17,size:5,mode:0,seed:731,players:Array.from({length:4},(_,i)=>({name:'P'+i,civ:i%nations.length,color:i,team:0,bot:false})),pop:500,resources:3,level:0,peace:true,era:0,victory:'conquest',minutes:30,reveal:0,speed:1}
for(const name of ['Loire','Seine','Rhine']){
 const w=new World(room),p=w.players[0],worker=w.spawn(p.hq,'worker')
 const mask=new Uint8Array(N*N)
 for(const [x,y,len] of meta.rivers.names.find(r=>r.name===name).waterRuns)mask.fill(1,x+y*N,x+y*N+len)
 let pick
 const tested=new Set()
 for(let j=0;j<mask.length&&!pick;j++)if(mask[j]){
  const spot=w.snap('bridge',j%N+.5,Math.floor(j/N)+.5)
  for(const [dx,dy] of [[2,0],[0,2],[-2,0],[0,-2]]){
   const b=w.snap('bridge',spot.x+dx,spot.y+dy);const key=[spot.x,spot.y,dx,dy].join(',')
   if(tested.has(key))continue;tested.add(key)
   if(!w.site('bridge',spot,0)||!w.site('bridge',b,0))continue
   const coverage=[];for(const s of [spot,b])w.footprint(s,k=>coverage.push(k))
   if(coverage.filter(k=>mask[k]).length<5)continue
   for(const side of [-.5,.5]){
    const a={x:spot.x-dx*.75+(dy?side:0),y:spot.y-dy*.75+(dx?side:0)}
    const z={x:b.x+dx*.75+(dy?side:0),y:b.y+dy*.75+(dx?side:0)}
    const ai=cell(a.x,a.y),zi=cell(z.x,z.y)
    if(!w.land[ai]||!w.land[zi]||!w.walkable(worker,ai)||!w.walkable(worker,zi))continue
    worker.x=a.x;worker.y=a.y;worker.path=null;worker.fallback=undefined
    const before=w.route(worker,z,.1,false)
    if(before.length&&before[0]===zi&&before.length<18)continue
    pick={a,z,spots:[spot,b],coverage,before:before[0]===zi?before.length:null};break
   }
   if(pick)break
  }
 }
 assert(pick,name+' has no clear two-section crossing')
 worker.x=pick.a.x;worker.y=pick.a.y;worker.path=null
 let totalTicks=0;const paid=[]
 for(const s of pick.spots){
  const stock=p.stock.slice()
  w.command(0,{kind:'build',what:'bridge',ids:[worker.id],x:Math.round(s.x*100),y:Math.round(s.y*100),queue:false,target:0})
  const o=w.objs.find(o=>o.i===0&&o.k==='bridge'&&o.x===s.x&&o.y===s.y)
  assert(o&&o.build>0,name+' legal paid bridge section rejected')
  paid.push(stock.map((v,i)=>v-p.stock[i]))
  assert(paid.at(-1).some(v=>v>0))
  let t=0;while(o.build&&t<2000){w.step();t++}
  assert.equal(o.build,0,name+' normal builder did not complete section')
  totalTicks+=t
 }
 worker.x=pick.a.x;worker.y=pick.a.y;worker.path=null;worker.fallback=undefined
 const after=w.route(worker,pick.z,.1,true)
 assert(after.length<=8&&after[0]===cell(pick.z.x,pick.z.y)&&after.filter(j=>mask[j]).length>=3,name+' completed sections did not connect the actual widened channel')
 console.log('Pass actual paid widened bridge:',name,JSON.stringify({before:pick.before,after:after.length,wetPath:after.filter(j=>mask[j]).length,paid,ticks:totalTicks}))
}
