// Read-only opportunity observer for ordinary peaceful local World.
// A possible returner is not a claim the planner would definitely queue:
// existing priorities, crowd, terrain and runtime checks still govern.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases} from './ai_worker_continuity_benchmark.mjs'
import {mixRoom} from './civilian_mix_fixture.mjs'
const engine=new URL('../engine/',import.meta.url)
export async function observe(c,base=engine){
 const {World}=await import(new URL('sim.mjs',base))
 const {dropFor,access,sourceFor}=await import(new URL('economy.mjs',base))
 const w=new World(mixRoom(c))
 const rows=w.players.map(p=>({seat:p.id,turns:0,strongDeficit:0,stockShort:0,availableCadence:0,noImmediate:0,reachableRawReturner:0,healthyRawReturner:0}))
 const ai=w.ai
 w.ai=function(p){
  const result=ai.call(this,p),m=p.mind,row=rows[p.id]
  row.turns++
  if(!m?.jobs)return result
  const own=this.owned.filter(u=>u.i===p.id&&u.hp>0),crew=own.filter(u=>u.k==='worker'),count=[0,0,0],assigned=new Map()
  for(const u of crew)if(['gather','return'].includes(u.job)&&[0,1,2].includes(u.resource)){
   count[u.resource]++;assigned.set(u.source,(assigned.get(u.source)||0)+1)
  }
  const short=r=>m.jobs[r]-count[r]
  const to=[0,1,2].filter(r=>short(r)>=2),from=[0,1,2].filter(r=>short(r)<=-2&&count[r]>=2)
  if(!to.length||!from.length)return result
  row.strongDeficit++
  const scarce=to.filter(r=>p.stock[r]<Math.max(50,(m.want?.[r]||0)*.6))
  if(!scarce.length)return result
  row.stockShort++
  if(this.tick-(m.moved||0)<40)return result
  row.availableCadence++
  if(crew.some(u=>from.includes(u.resource)&&u.job==='gather'&&!u.busy&&!u.cargo&&!u.route.length&&!u.defending&&!(u.fled>this.tick)))return result
  row.noImmediate++
  const returning=crew.filter(u=>from.includes(u.resource)&&u.job==='return'&&u.cargo>0&&u.carry===u.resource&&!u.route.length&&!u.defending&&!(u.fled>this.tick)&&dropFor(u,this.ids[u.target]))
  const viable=returning.filter(u=>scarce.some(r=>own.some(o=>dropFor({i:p.id,carry:r},o)&&access(this,u,o))&&(m.sources[r]||[]).some(({a:o})=>o.k==='supply'&&sourceFor(u,o,r)&&(assigned.get(o.id)||0)<(r===2?6:r===0?3:1)&&access(this,u,o))))
  if(viable.length)row.reachableRawReturner++
  if(viable.some(u=>p.stock[u.resource]>=Math.max(100,(m.want?.[u.resource]||0)*.5)))row.healthyRawReturner++
  return result
 }
 try{for(let t=0;t<c.ticks;t++)w.step()}finally{delete w.ai}
 const totals=Object.fromEntries(Object.keys(rows[0]).filter(k=>k!=='seat').map(k=>[k,rows.reduce((n,v)=>n+v[k],0)]))
 return {case:c,totals,rows}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 let base=engine,chosen=cases,ticks,mature=false
 for(let i=2;i<process.argv.length;i++){
  const key=process.argv[i],v=process.argv[++i]
  if(key==='--engine'&&v)base=pathToFileURL(resolve(v)+'/')
  else if(key==='--seats'&&[2,4,12].includes(Number(v)))chosen=cases.filter(c=>c.seats===Number(v))
  else if(key==='--ticks'&&Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=36000)ticks=Number(v)
  else if(key==='--mature'&&v==='true')mature=true
  else throw Error('Usage: node tools/ai_civilian_mix_opportunities.mjs [--engine unchanged-engine-directory] [--seats 2|4|12] [--ticks N] [--mature true]')
 }
 for(const c of chosen)console.log(JSON.stringify(await observe({...c,ticks:ticks??(mature?(c.seats===12?4000:6000):c.ticks)},base)))
}
