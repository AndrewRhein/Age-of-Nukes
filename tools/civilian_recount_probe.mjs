import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=pathToFileURL(resolve(process.argv[2])+'/'),cur=new URL('../engine/',import.meta.url)
const load=async r=>({sim:await import(new URL('sim.mjs',r)),save:await import(new URL('save.mjs',r))})
const es=await Promise.all([load(base),load(cur)])
function fixture(e,seats,n,unusual=false){
 const w=new e.sim.World({players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%4,bot:false,team:i%2+1})),size:5,map:0,seed:301,peace:true,pop:10000})
 const crew=[]
 for(let i=0;i<n;i++){
  const seat=i%seats,x=16+(seat%3)*140+(Math.floor(i/seats)%20)*2,y=16+Math.floor(seat/3)*100+Math.floor(i/seats/20)%30*2
  const u=w.add(seat,'worker',x,y);crew.push(u)
  if(unusual){
   if(i%151===0)u.hp=0
   if(i%157===0)u.support=true
   if(i%163===0)u.inside=w.players[seat].hq.id
  }
 }
 w.recount()
 return {w,crew}
}
const stat=xs=>{const s=[...xs].sort((a,b)=>a-b);return {p50:+s[Math.floor(s.length/2)].toFixed(4),p95:+s[Math.ceil(s.length*.95)-1].toFixed(4)}}
for(const [seats,n] of [[4,200],[4,2000],[12,2000],[12,6000]]){
 const fs=es.map(e=>fixture(e,seats,n,true)),times=[[],[]]
 const bytes=()=>fs.map((f,k)=>Buffer.from(es[k].save.encode(f.w)))
 assert(bytes()[0].equals(bytes()[1]),'initial complete World')
 const reps=n>1000?100:250
 for(let rep=0;rep<24;rep++){
  for(const k of rep%2?[1,0]:[0,1]){
   const w=fs[k].w,t=process.cpuUsage()
   for(let j=0;j<reps;j++)w.recount()
   const d=process.cpuUsage(t);if(rep>=6)times[k].push((d.user+d.system)/reps/1000)
  }
  assert(bytes()[0].equals(bytes()[1]),'exact live counters and ordered active/army arrays, serialized graph')
 }
 console.log(JSON.stringify({seats,workers:n,exact:true,cpuMsPerRecount:times.map(stat),samples:times[0].length}))
}
