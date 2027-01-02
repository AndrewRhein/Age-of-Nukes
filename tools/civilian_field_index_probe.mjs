import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=pathToFileURL(resolve(process.argv[2])+'/'),cur=new URL('../engine/',import.meta.url)
const load=async root=>({sim:await import(new URL('sim.mjs',root)),economy:await import(new URL('economy.mjs',root)),save:await import(new URL('save.mjs',root))})
const es=await Promise.all([load(base),load(cur)])
function fixture(e,seats,workers,plots){
 const w=new e.sim.World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),size:5,map:0,seed:301,peace:true})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 const crew=[],rows=[]
 for(const p of w.players){
  const X=14+(p.id%3)*145,Y=14+Math.floor(p.id/3)*105
  p.hq.x=X;p.hq.y=Y;w.footprint(p.hq,j=>w.block[j]=p.hq.id);p.stock.fill(50000)
  w.add(p.id,'farm',X+5,Y+5)
 }
 for(let j=0;j<plots;j++){
  const p=w.players[j%seats],k=Math.floor(j/seats),x=24+(p.id%3)*145+(k%20)*4.5,y=24+Math.floor(p.id/3)*105+Math.floor(k/20)*4.5
  const f=w.add(p.id,'field',x,y);rows.push(f)
  if(j%19===0)f.hp=0
  if(j%23===0)f.build=1
  if(j%29===0)f.stock=0
 }
 for(let j=0;j<workers;j++){
  const p=w.players[j%seats],k=Math.floor(j/seats),x=25+(p.id%3)*145+(k%20)*4.5,y=25+Math.floor(p.id/3)*105+Math.floor(k/20)%19*4.5
  const u=w.add(p.id,'worker',x,y);crew.push(u)
  const f=rows[j%rows.length]
  if(u.i===f.i&&j%5===0){u.task={field:f.id};f.farmer=u.id}
 }
 w.layoutChanged();w.recount()
 return {w,crew,rows}
}
const stat=xs=>{const s=[...xs].sort((a,b)=>a-b);return {p50:+s[Math.floor(s.length/2)].toFixed(3),p95:+s[Math.ceil(s.length*.95)-1].toFixed(3)}}
function scan(e,f){return f.crew.map((u,j)=>e.economy.openField(f.w,u,f.rows[j%f.rows.length])?.id??0)}
for(const [seats,n,plots] of [[4,200,80],[4,2000,400],[12,2000,360],[12,6000,900]]){
 const fs=es.map(e=>fixture(e,seats,n,plots)),times=[[],[]]
 // Region cache initialization and first allocation are part of warmup.
 const expected=scan(es[0],fs[0]),got=scan(es[1],fs[1]);assert.deepEqual(got,expected)
 assert(expected.some(x=>x>0),'actual available plot')
 for(let rep=0;rep<16;rep++){
  if(process.argv.includes('--cold'))for(const f of fs)f.w.tick++
  for(const k of rep%2?[1,0]:[0,1]){
   const t=process.cpuUsage();const result=scan(es[k],fs[k]);const d=process.cpuUsage(t)
   assert.deepEqual(result,expected);if(rep>=4)times[k].push((d.user+d.system)/1000)
  }
  if(rep%4===0){
   const plans=fs.map((f,k)=>[...es[k].economy.fieldPlan(f.w,f.crew.filter(u=>u.i===f.rows[1].i).slice(0,Math.min(n,200)),f.rows[1])].map(([id,o])=>[id,o.id]))
   assert(plans[0].length>0,'actual available group plots');assert.deepEqual(plans[0],plans[1])
  }
 }
 assert(Buffer.from(es[0].save.encode(fs[0].w)).equals(Buffer.from(es[1].save.encode(fs[1].w))),'complete graph parity')
 // Actual ordinary player field command, not a manufactured planning result.
 for(let j=0;j<8;j++)for(const f of fs){
  const plot=f.rows[1+j*seats],units=f.crew.filter(u=>u.i===plot.i).slice(j*12,j*12+12)
  f.w.command(plot.i,{ids:units.map(u=>u.id),kind:'go',what:'line',target:plot.id,queue:false,x:plot.x*100,y:plot.y*100})
 }
 assert(Buffer.from(es[0].save.encode(fs[0].w)).equals(Buffer.from(es[1].save.encode(fs[1].w))),'actual field command batch graph parity')
 assert(fs[1].crew.some(u=>u.task?.field),'actual issued plot orders')
 // Mutate only legitimate live eligibility and append a field during this
 // unchanged snapshot. The row index must not save eligibility or geometry.
 for(const f of fs){
  const q=f.rows[1];q.stock=0
  const r=f.rows[1+seats];r.hp=0
  const fresh=f.w.add(q.i,'field',q.x+2.5,q.y+3.5)
  f.rows.push(fresh)
 }
 assert.deepEqual(scan(es[0],fs[0]),scan(es[1],fs[1]),'live mutations and append')
 for(const f of fs)f.w.owned=f.w.owned.filter(o=>o.hp>0)
 assert.deepEqual(scan(es[0],fs[0]),scan(es[1],fs[1]),'replacement array')
 for(const f of fs){f.w.tick++;f.w.layoutChanged()}
 assert.deepEqual(scan(es[0],fs[0]),scan(es[1],fs[1]),'tick/layout invalidation')
 assert(Buffer.from(es[0].save.encode(fs[0].w)).equals(Buffer.from(es[1].save.encode(fs[1].w))),'complete graph after mutation')

 console.log(JSON.stringify({workers:n,seats,plots,exact:true,cpuMsPerFullSearchWave:times.map(stat),samples:times[0].length}))
}
