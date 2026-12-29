// Small, reproducible mature-town probes. No fighting, targeting or military
// metrics: these are actual seeded peaceful matches and ordinary AI pulses.
import {FREIGHT_STUDIES} from '../engine/freight_research.mjs'
import {MUNICIPAL} from '../engine/municipal.mjs'
import {World,types,cell,N} from '../engine/sim.mjs'
import {access} from '../engine/economy.mjs'
export const techs=['agricultureII','agricultureIII','forestryII','forestryIII','miningII','miningIII','tools',...MUNICIPAL,...FREIGHT_STUDIES]
const techSet=new Set(techs)
export function mature(seats,seed,hard=false,watch=true,poor=false){
 const players=Array.from({length:seats},(_,id)=>({name:'Seat '+id,civ:id%4,color:id,bot:watch||id!==0}))
 const w=new World({players,map:0,size:0,seed,mode:0,era:1,resources:1,peace:true,hard,watch,pop:100})
 // Prepare an identical civilian midgame for both versions, using real
 // generated nodes, legal snapped building sites and ordinary worker exits.
 for(const p of w.players){
  const at=p.hq
  const place=k=>{
   for(let radius=5;radius<21;radius++)for(let dy=-radius;dy<=radius;dy++)for(const dx of [-radius,radius,...(Math.abs(dy)===radius?Array.from({length:radius*2-1},(_,i)=>i-radius+1):[])]){
    const site=w.snap(k,at.x+dx,at.y+dy)
    if(w.site(k,site,p.id))return w.add(p.id,k,site.x,site.y)
   }
   throw Error('No legal mature '+k+' site')
  }
  place('home');place('flats');place('flats');place('lumber');place('mine');w.recount()
  const crew=w.owned.filter(u=>u.i===p.id&&u.k==='worker')
  while(crew.length<36){const u=w.spawn(at,'worker',false,true);if(!u)throw Error('No legal worker exit');crew.push(u)}
  const nodes=[0,1,2].map(r=>w.objs.filter(o=>o.i<0&&o.r===r&&o.hp>0&&Math.hypot(o.x-at.x,o.y-at.y)<18).sort((a,b)=>Math.hypot(a.x-at.x,a.y-at.y)-Math.hypot(b.x-at.x,b.y-at.y)))
  const count=[0,0,0]
  for(let j=0;j<crew.length;j++){
   const u=crew[j],r=j<6?0:j<20?1:2,reachable=nodes[r].filter(o=>access(w,u,o)),a=reachable[count[r]++%reachable.length]
   if(!a)throw Error('No reachable resource');w.order(u,a.x,a.y,a)
  }
  p.stock=poor?[125,100,30,20,30]:[160,180,50,20,50]
 }
 w.recount();return w
}
export function measure(w,ticks=440){
 const orders=[],goals=[],original=w.command,prev=new Map()
 w.command=function(i,c){
  // Keep only actual accepted civilian tech purchases, using paid queue size.
  if(c.kind==='train'&&techSet.has(c.what)){
   const a=this.ids[c.ids[0]],length=a?.q.length||0
   const result=original.call(this,i,c)
   if(a?.q.length>length)orders.push([this.tick,i,c.what,a.q.at(-1).paid])
   return result
  }
  return original.call(this,i,c)
 }
 const reserve={activeDecisions:0,changes:0,invalidDecisions:0,repeatPurchases:0,maxStreakTicks:0}
 try{
  for(let t=0;t<ticks;t++){
   w.step()
   for(const p of w.players){
    if(!p.bot||(w.tick+(p.id+19)*7)%20!==0)continue
    const m=p.mind,goal=m?.studyGoal||'',last=prev.get(p.id)||{key:'',since:w.tick}
    if(goal!==last.key){reserve.changes++;goals.push([w.tick,p.id,goal]);prev.set(p.id,{key:goal,since:w.tick})}
    if(goal){reserve.activeDecisions++;reserve.maxStreakTicks=Math.max(reserve.maxStreakTicks,w.tick-(prev.get(p.id)||last).since+1)
     const d=types[goal],ready=w.owned.some(a=>a.i===p.id&&a.k===d?.facility&&a.hp>0&&!a.build&&!a.q.length)
     if(!ready)reserve.invalidDecisions++
    }
   }
  }
 }finally{delete w.command}
 const botRows=w.players.filter(p=>p.bot).map(p=>({id:p.id,research:techs.filter(k=>p.tech[k]),stock:p.stock.map(x=>Math.round(x)),workers:w.owned.filter(u=>u.i===p.id&&u.k==='worker'&&u.hp>0).length,queued:w.owned.filter(u=>u.i===p.id).flatMap(u=>u.q.filter(q=>techSet.has(q.k)).map(q=>q.k))}))
 const seen=new Set();for(const [,i,k] of orders){const key=i+':'+k;if(seen.has(key))reserve.repeatPurchases++;seen.add(key)}
 return {seed:w.room.seed,seats:w.players.length,hard:w.room.hard,tick:w.tick,orders:orders.map(([t,i,k])=>[t,i,k]),completed:botRows.reduce((n,p)=>n+p.research.length,0),purchases:orders.length,reserve,botRows,goals}
}
if(process.argv[1]?.endsWith('civilian_research_benchmark.mjs')){
 const arg=process.argv.find(a=>a.startsWith("--ticks=")),ticks=arg?Number(arg.split("=")[1]):1200
 if(!Number.isSafeInteger(ticks)||ticks<1||ticks>12000)throw Error("Use --ticks=1 through 12000")
 for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,198,false]]){
  const w=mature(seats,seed,hard,true,process.argv.includes("--poor")),result=measure(w,ticks)
  console.log(JSON.stringify(result))
 }
}
