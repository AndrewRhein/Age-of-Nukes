// QA only: pure neutral civilian split-town resource replacement, no simulation ticks or noncivilian orders.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
function compare(a,b,forward=new WeakMap(),reverse=new WeakMap(),path='root'){
 if(a===null||typeof a!=='object'){assert(Object.is(a,b),path);return}
 assert(b!==null&&typeof b==='object',path)
 if(forward.has(a)||reverse.has(b)){assert(forward.get(a)===b&&reverse.get(b)===a,'alias '+path);return}
 forward.set(a,b);reverse.set(b,a)
 assert.equal(a.constructor,b.constructor,path)
 if(ArrayBuffer.isView(a)){assert.deepEqual(a,b,path);return}
 const walk=(x,y,key)=>compare(x,y,forward,reverse,path+'.'+key)
 if(a instanceof Map){
  assert.equal(a.size,b.size,path)
  const x=[...a],y=[...b];for(let i=0;i<x.length;i++){walk(x[i][0],y[i][0],i+'key');walk(x[i][1],y[i][1],i+'val')}return
 }
 if(a instanceof Set){assert.equal(a.size,b.size,path);const x=[...a],y=[...b];for(let i=0;i<x.length;i++)walk(x[i],y[i],i);return}
 assert.deepEqual(Object.keys(a),Object.keys(b),path)
 for(const key of Object.keys(a))walk(a[key],b[key],key)
}

const base=process.argv[2];assert(base)
async function api(p){const [s,E,save]=await Promise.all(['sim','economy','save'].map(x=>import(new URL(x+'.mjs',p))));return {s,E,save}}
const engines=await Promise.all([api(pathToFileURL(resolve(base)+'/')),api(new URL('../engine/',import.meta.url))])
const options={players:Array.from({length:4},(_,i)=>({name:'Civilian '+i,civ:i%4,color:i,bot:false})),seed:301,map:0,size:5,peace:true}
function fixture(e,workers,districts){
 const w=new e.s.World(structuredClone(options))
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const groups=[]
 for(let j=0;j<districts;j++){
  const x=20+(j%10)*40,y=20+Math.floor(j/10)*40,owner=j%4
  const a=w.node(x,y,1),b=w.node(x-5,y,1),c=w.node(x+5,y,1),d=w.node(x,y+5,1)
  const crew=[]
  for(let n=0;n<workers/districts;n++){const u=w.add(owner,'worker',x-1.2+(n%5)*.6,y-4.8+Math.floor(n/5)*.25);w.order(u,a.x,a.y,a);assert(e.E.access(w,u,b)&&e.E.access(w,u,c)&&e.E.access(w,u,d),'reachable staging district '+j+' worker '+n+' pos '+u.x+','+u.y);crew.push(u)}
  a.stock=0;groups.push({a,crew})
 }
 w.recount();return {w,groups}
}
function wave(e,f){
 const c=process.cpuUsage(),start=performance.now()
 for(const {a,crew} of f.groups)for(const u of crew)e.E.resumeGather(f.w,u,a)
 const cpu=process.cpuUsage(c),ms=(cpu.user+cpu.system)/1000,wall=performance.now()-start
 const result=f.groups.flatMap(g=>g.crew.map(u=>[u.id,u.job,u.source,u.target,u.task,u.dest,u.path,u.route]))
 const reassigned=result.filter(r=>r[1]==='gather').length
 assert.equal(reassigned,result.length,'all independently reachable staged crews reassign')
 return {result,reassigned,ms,wall}
}
const stat=v=>{let a=[...v].sort((x,y)=>x-y);return {p50:+((a[(a.length-1)>>1]+a[a.length>>1])/2).toFixed(3),p95:+a[Math.ceil(a.length*.95)-1].toFixed(3)}}
for(const [n,d] of [[32,2],[200,8],[1000,40],[2000,80]]){
 const times=[[],[]],wall=[[],[]],digests=new Set()
 for(let k=0;k<26;k++){
  const f=[],r=[]
  for(const j of k%2?[1,0]:[0,1]){f[j]=fixture(engines[j],n,d);r[j]=wave(engines[j],f[j])}
  assert.deepEqual(r[0].result,r[1].result)
  compare(deserialize(engines[0].save.encode(f[0].w)),deserialize(engines[1].save.encode(f[1].w)))
  digests.add(createHash('sha256').update(JSON.stringify(r[0].result)).digest('hex'))
  if(k>=6)for(let j=0;j<2;j++){times[j].push(r[j].ms);wall[j].push(r[j].wall)}
 }
 assert.equal(digests.size,1)
 console.log(JSON.stringify({benchmark:'spread-reachable',workers:n,districts:d,actualReassigned:n,warmup:6,samples:20,cpuMs:times.map(stat),wallMs:wall.map(stat),ratio:stat(times[1].map((x,i)=>x/Math.max(.001,times[0][i]))),orderedDigest:[...digests][0]}))
}
console.log('Pass: spread reachable civilian reassignment with strict ordered graph and alias parity')
