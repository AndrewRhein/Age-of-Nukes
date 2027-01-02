// Read-only fictional RTS decision cadence telemetry. Normal Watch Worlds;
// no changes to stock, visibility, object placement or game commands.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {World,T,maps} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
const arg=process.argv.slice(2)
const val=(k,d)=>Number(arg.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d)
const c={map:val('map',0),size:val('size',0),seats:val('seats',2),seed:val('seed',41),level:val('level',2),ticks:val('ticks',3600),pop:val('pop',500),reloadAt:val('reload',0)}
assert(Number.isInteger(c.seats)&&c.seats>=2&&c.seats<=12&&c.level>=0&&c.level<=2&&c.ticks>=1)
const source=arg.find(a=>a.startsWith('--baseline-engine='))?.slice('--baseline-engine='.length)
function room(){return {mode:1,conquest:true,watch:true,players:Array.from({length:c.seats},(_,i)=>({name:'Seat '+(i+1),civ:i%9,color:i,bot:true,team:0})),map:c.map,size:c.size,seed:c.seed,peace:c.level===0,hard:c.level===2,resources:1,era:0,pop:c.pop,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}}
const sum=a=>a.reduce((n,v)=>n+v,0),vec=n=>Array(n).fill(0),fixed=n=>Math.round(n*100)/100
function measure(api){
 let w=new api.World(room())
 const rows=w.players.map(p=>({seat:p.id,liveTicks:0,committedTicks:0,returningTicks:0,idleTicks:0,firstCommit:null,starts:0,reached:0,resolved:0,abandoned:0,reasons:{},resourceShortTicks:vec(5),delivered:vec(3),peakGameUnits:0,units:0,workers:0,sites:0,stock:vec(5),dead:false,lastEventTick:-1,eventsAtSameTick:0}))
 while(w.tick<c.ticks&&w.win===-1){
  const alive=w.players.map(p=>!p.dead)
  w.step()
  for(const p of w.players){
   const r=rows[p.id],m=p.mind
   if(alive[p.id]&&p.loads){const off=w.tick%(60*T)*3;for(let i=0;i<3;i++)r.delivered[i]+=p.loads[off+i]||0}
   if(p.dead)continue
   r.liveTicks++
   p.stock.forEach((v,i)=>{if(v<50)r.resourceShortTicks[i]++})
   if(m?.op&&m.op.stage==='withdraw')r.returningTicks++
   else if(m?.op)r.committedTicks++
   else r.idleTicks++
   if(m?.op&&r.firstCommit===null)r.firstCommit=w.tick
   let ordinal=0,time=-1
   for(const e of m?.events||[]){
    if(e[0]!==time){time=e[0];ordinal=0}ordinal++
    if(time<r.lastEventTick||time===r.lastEventTick&&ordinal<=r.eventsAtSameTick)continue
    if(e[1]==='offensive')r.starts++
    if(e[1]==='assault')r.reached++
    if(e[1]==='withdraw'){r.reasons[e[3]]=(r.reasons[e[3]]||0)+1;if(e[3]==='won'||e[3]==='done')r.resolved++;else r.abandoned++}
    r.lastEventTick=time;r.eventsAtSameTick=ordinal
   }
   if(w.tick%100===0)r.peakGameUnits=Math.max(r.peakGameUnits,p.used)
  }
  if(c.reloadAt&&w.tick===c.reloadAt)w=api.decode(api.encode(w))
 }
 const bySeat=w.players.map(()=>[])
 for(const o of w.owned)if(o.hp>0)bySeat[o.i]?.push(o)
 for(const p of w.players){const r=rows[p.id],owned=bySeat[p.id];r.stock=p.stock.map(fixed);r.dead=!!p.dead;r.units=p.used;r.workers=owned.filter(o=>o.k==='worker').length;r.sites=owned.filter(o=>o.b&&!o.plan&&!o.build).length;r.delivered=r.delivered.map(fixed);delete r.lastEventTick;delete r.eventsAtSameTick}
 const total={remaining:w.players.filter(p=>!p.dead).length,starts:sum(rows.map(a=>a.starts)),reached:sum(rows.map(a=>a.reached)),resolved:sum(rows.map(a=>a.resolved)),abandoned:sum(rows.map(a=>a.abandoned)),committedTicks:sum(rows.map(a=>a.committedTicks)),returningTicks:sum(rows.map(a=>a.returningTicks)),liveTicks:sum(rows.map(a=>a.liveTicks)),workers:sum(rows.map(a=>a.workers)),sites:sum(rows.map(a=>a.sites)),gamePopulation:sum(rows.map(a=>a.units)),delivered:vec(3).map((_,i)=>fixed(sum(rows.map(a=>a.delivered[i])))),shortageTicks:vec(5).map((_,i)=>sum(rows.map(a=>a.resourceShortTicks[i])))}
 const bytes=Buffer.from(api.encode(w))
 return {config:c,map:maps[c.map],tick:w.tick,winner:w.win,total,rows,checksum:createHash('sha256').update(bytes).digest('hex')}
}
const api={World,encode,decode},current=measure(api)
if(source){const url=pathToFileURL(resolve(source)+'/'),prior={World:(await import(new URL('sim.mjs',url))).World,encode:(await import(new URL('save.mjs',url))).encode,decode:(await import(new URL('save.mjs',url))).decode},old=measure(prior);console.log(JSON.stringify({baseline:old,current}));if(c.level!==2)assert.deepEqual(old,current,'non-hard comparison differs')}
else console.log(JSON.stringify(current))
