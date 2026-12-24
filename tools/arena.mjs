// Full matches between computer players, without a renderer. Measures how
// they play: city growth, income, trade, army mix, attack sizes and speed.
//   node tools/arena.mjs                      a short standard series
//   node tools/arena.mjs '{"n":4,"map":2,"seed":7,"minutes":30}'   one match
// "rival" names another commander module and "rivals" the seats that use it,
// so two revisions can play each other. Matches run in parallel processes.
import {fork} from 'node:child_process'
import {availableParallelism} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const flat=new Set(['pipe','road','bridge','wall','reinforced','gate','field'])
export async function play(m){
 const {World,types,cell}=await import('../engine/sim.mjs')
 const rival=m.rival?await import(pathToFileURL(resolve(m.rival))):null
 const n=m.n||2,rivals=new Set(m.rivals||[])
 const out={...m,samples:[],attacks:[],lost:{},errors:0}
 let ai=0,seat=-1
 class Arena extends World{
  ai(p){
   const t=performance.now()
   seat=p.id
   if(rivals.has(p.id))rival.commandBase(this,p)
   else super.ai(p)
   seat=-1
   ai+=performance.now()-t
  }
  command(i,c){
   // One record per attack order that leaves home.
   if(c.kind==='go'&&(c.attack||c.target)&&!c.queue){
    const p=this.players[i],units=this.selection(i,c).filter(u=>!u.b&&types[u.k].damage&&u.k!=='worker')
    const base=p.hq.hp>0?p.hq:p.origin,x=c.x/100,y=c.y/100
    if(units.length&&Math.hypot(x-base.x,y-base.y)>34&&units.some(u=>Math.hypot(u.x-x,u.y-y)>10)&&units[0].k!=='operator')
     out.attacks.push([i,this.tick,units.length])
   }
   super.command(i,c)
  }
 }
 const players=Array.from({length:n},(_,i)=>({name:'P'+i,civ:(i+(m.civ||0))%4,bot:true,team:m.teams?.[i]||0}))
 const w=new Arena({players,seed:m.seed||1,map:m.map||0,size:m.size??2,conquest:!!m.conquest,hard:!!m.hard,peace:!!m.peace,era:m.era||0,resources:m.resources??1})
 const ticks=[],freight=players.map(()=>0),loads=new Map()
 const spent=players.map(()=>({}))
 const died=players.map(()=>({}))
 const end=(m.minutes||30)*600
 while(w.tick<end&&w.win===-1){
  const t=performance.now()
  w.step()
  ticks.push(performance.now()-t)
  for(const f of w.fx)if(f.boom&&f.t===w.tick&&f.seat>=0&&!flat.has(f.k))died[f.seat][f.k]=(died[f.seat][f.k]||0)+1
  if(w.tick%5===0)for(const u of w.army)if(u.trade){
   const had=loads.get(u.id)||0
   if(had&&!u.trade.load)freight[u.i]+=had
   loads.set(u.id,u.trade.load)
  }
  if(w.tick%600===0||w.win!==-1)out.samples.push(w.players.map(p=>{
   if(p.dead)return {dead:true}
   const own=w.owned.filter(o=>o.i===p.id&&o.hp>0),city=own.filter(o=>o.b&&!o.build&&!flat.has(o.k))
   const mix={}
   for(const u of own)if(!u.b&&u.k!=='worker'&&!types[u.k].transient)mix[u.k]=(mix[u.k]||0)+1
   const kinds={}
   for(const o of city)kinds[o.k]=(kinds[o.k]||0)+1
   const reach=city.map(o=>Math.hypot(o.x-p.origin.x,o.y-p.origin.y)).sort((a,b)=>a-b)
   return {city:city.length,reach:+(reach[Math.floor(reach.length*.9)]||0).toFixed(1),pop:p.used,cap:p.cap,era:p.era,
    workers:own.filter(u=>u.k==='worker').length,idle:own.filter(u=>u.k==='worker'&&['idle','blocked'].includes(u.job)).length,
    stock:p.stock.map(Math.floor),gather:p.delivered?.slice()||[0,0,0],flow:p.flow||0,
    taxes:(p.sites.home||0)*30+(p.sites.flats||0)*90+Math.min((p.sites.home||0)+3*(p.sites.flats||0),3*(p.sites.office||0))*40,
    freight:freight[p.id],trucks:(mix.trade||0)+(mix.cargo||0),mix,kinds,jam:own.filter(o=>o.b&&o.q[0]?.left===0).length}
  }))
 }
 const sorted=ticks.slice().sort((a,b)=>a-b),at=q=>+sorted[Math.floor(q*(sorted.length-1))].toFixed(1)
 Object.assign(out,{win:w.win,tick:w.tick,died,worth:w.players.map(p=>p.dead?0:w.worth(p)),events:w.players.map(p=>p.mind?.events),alive:w.players.filter(p=>!p.dead).map(p=>p.id),
  market:{bought:w.market.bought,sold:w.market.sold},notes:undefined,
  ms:{mean:+(ticks.reduce((a,b)=>a+b,0)/ticks.length).toFixed(2),p95:at(.95),p99:at(.99),worst:at(1),over:ticks.filter(t=>t>100).length,ai:+(ai/ticks.length).toFixed(2)}})
 return out
}
export function series(list,jobs=availableParallelism(),done=()=>{}){
 return new Promise(ok=>{
  const results=[]
  let next=0,busy=0
  const run=()=>{
   while(busy<jobs&&next<list.length){
    const j=next++,child=fork(fileURLToPath(import.meta.url),['--child'],{stdio:['ignore','inherit','inherit','ipc']})
    busy++
    child.on('message',r=>{results[j]=r;done(r,j);child.kill()})
    child.on('exit',()=>{results[j]??={...list[j],failed:true};busy--;run()})
    child.send(list[j])
   }
   if(!busy)ok(results)
  }
  run()
 })
}
const median=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:0
export function report(r){
 if(r.failed)return 'FAILED '+JSON.stringify(r)
 const lines=['map '+(r.map||0)+' seats '+(r.n||2)+' seed '+(r.seed||1)+(r.conquest?' conquest':'')+' win '+r.win+' at '+(r.tick/600).toFixed(1)+' min, alive '+r.alive+' ms '+JSON.stringify(r.ms)]
 for(let i=0;i<(r.n||2);i++){
  const sizes=r.attacks.filter(a=>a[0]===i).map(a=>a[2])
  lines.push(' seat '+i+((r.rivals||[]).includes(i)?' (rival)':'')+' attacks '+sizes.length+' median '+median(sizes)+' max '+Math.max(0,...sizes)+' lost '+JSON.stringify(r.died[i]))
  if(r.events?.[i])lines.push('  plans '+r.events[i].map(([t,k,n,x])=>(t/600).toFixed(1)+' '+k+' '+n+(x!==undefined?' ('+x+')':'')).join(', '))
  for(const at of [5,10,15,20,30,40]){
   const s=r.samples[at-1]?.[i]
   if(s&&!s.dead)lines.push('  '+String(at).padStart(2)+'m era '+s.era+' city '+s.city+' reach '+s.reach+' pop '+s.pop+'/'+s.cap+' wk '+s.workers+' idle '+s.idle+' jam '+s.jam+' gather '+s.gather+' oil '+s.flow+' tax '+s.taxes+' freight '+s.freight+' tr '+s.trucks+' stock '+s.stock+' '+JSON.stringify(s.mix)+' '+JSON.stringify(s.kinds))
  }
 }
 return lines.join('\n')
}
if(process.argv[2]==='--child'){
 process.on('message',async m=>process.send(await play(m)))
}else if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const list=process.argv.length>2?process.argv.slice(2).flatMap(a=>JSON.parse(a)):
  [{n:2,map:0},{n:4,map:2,conquest:true},{n:8,map:3},{n:12,map:1,conquest:true}].map(m=>({...m,seed:11,minutes:25}))
 await series(list,undefined,r=>console.log(report(r)))
}
