// Read-only full-step peaceful civilian fixture, not rendered frame time.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const baseline=process.argv[2];assert(baseline)
const load=async p=>{let u=pathToFileURL(resolve(p)+'/');return {sim:await import(new URL('sim.mjs',u)),save:await import(new URL('save.mjs',u)),gather:await import(new URL('gathering.mjs',u))}}
const current=fileURLToPath(new URL('../engine/',import.meta.url))
const stat=a=>{let s=[...a].sort((x,y)=>x-y);return {p50:+s[Math.floor(s.length/2)].toFixed(4),p95:+s[Math.ceil(s.length*.95)-1].toFixed(4)}}
function fixture(e,seats,workers){
 const w=new e.sim.World({players:Array.from({length:seats},(_,i)=>({name:'Seat '+i,civ:i%4,bot:false,team:i%2+1})),size:5,map:0,seed:301,peace:true,pop:10000,mode:0})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.carcasses=[];w.cliffs=[]
 const bySeat=Array.from({length:seats},(_,i)=>Math.floor((workers+seats-1-i)/seats));let crew=[]
 for(const p of w.players){
  const X=18+(p.id%3)*145,Y=18+Math.floor(p.id/3)*105
  p.hq.x=X;p.hq.y=Y;w.footprint(p.hq,j=>w.block[j]=p.hq.id);p.stock=[1000,1000,1000,1000,1000]
  const districts=seats===4?20:9, sites=[],nodes=[]
  for(let j=0;j<districts;j++){
   const x=X+10+(j%5)*9,y=Y+10+(j/5|0)*9,r=j%3,k=['farm','camp','mine'][r]
   sites.push(w.add(p.id,k,x,y));const node=w.node(x+4,y+2,r);node.stock=node.initialStock=5000;nodes.push(node)
  }
  for(let j=0;j<bySeat[p.id];j++){
   const d=j%districts,site=sites[d],n=nodes[d],a=(j/districts|0)%4,b=((j/districts|0)/4|0)-3,r=2.0+(j%3)*.12
   const u=w.add(p.id,'worker',site.x+([0,2].includes(a)?r*(1-a):b*.22),site.y+([1,3].includes(a)?r*(2-a):b*.22))
   w.order(u,n.x,n.y,n)
   if(j%2===0){u.cargo=e.gather.capacity(p,n.r);u.carry=n.r}
   crew.push(u)
  }
 }
 w.layoutChanged();w.recount();assert.equal(crew.length,workers);return {w,crew}
}
function run(e,seats,workers,ticks){const f=fixture(e,seats,workers),w=f.w;const init=Buffer.from(e.save.encode(w)),before=w.players.map(p=>p.stock.slice());const chunks=[],wall=[];let all=0;for(let i=0;i<ticks;i+=10){const t=performance.now(),c=process.cpuUsage();for(let k=0;k<10;k++)w.step();const v=process.cpuUsage(c);chunks.push((v.user+v.system)/10000);wall.push((performance.now()-t)/10);all+=10}const bytes=Buffer.from(e.save.encode(w)),after=w.players.map(p=>p.stock.slice());return {chunks,wall,bytes,init,before,after,digest:createHash('sha256').update(bytes).digest('hex').slice(0,12),ticks:all,rows:w.owned.length}}
if(process.argv[3]==='--phase'){
 const [, ,source, ,seats,workers,ticks,file]=process.argv;const r=run(await load(source),+seats,+workers,+ticks)
 writeFileSync(file+'.init',r.init);writeFileSync(file+'.final',r.bytes);delete r.init;delete r.bytes;writeFileSync(file+'.json',JSON.stringify(r));process.exit(0)
}
const temp=mkdtempSync(join(tmpdir(),'aon-civilian-tick-probe-'));process.on('exit',()=>rmSync(temp,{recursive:true,force:true}));const self=fileURLToPath(import.meta.url)
const repeated=process.argv.includes('--repeat12')
for(const [seats,workers,ticks] of repeated?[[12,2000,100]]:[[4,200,100],[4,2000,100],[12,2000,100]]){
 let samples=[[],[]],walls=[[],[]],last
 for(let rep=0;rep<(repeated?7:4);rep++){
  const a=[]
  for(const k of rep%2?[1,0]:[0,1]){const f=join(temp,`${seats}-${workers}-${rep}-${k}`);const child=spawnSync(process.execPath,[self,k===0?baseline:current,'--phase',seats,workers,ticks,f],{stdio:'inherit',timeout:180000});assert.equal(child.status,0);a[k]=JSON.parse(readFileSync(f+'.json','utf8'));a[k].init=readFileSync(f+'.init');a[k].bytes=readFileSync(f+'.final')}
  assert(a[0].init.equals(a[1].init),'initial complete serialized worlds differ')
  assert(isDeepStrictEqual(deserialize(Buffer.from(a[0].bytes)),deserialize(Buffer.from(a[1].bytes))),'actual final graph diverged');assert(a[0].bytes.equals(a[1].bytes),'actual final serialized bytes diverged')
  assert.deepEqual(a[0].after,a[1].after);last=a[1]
  if(rep>0)for(let k=0;k<2;k++){if(repeated){samples[k].push(a[k].chunks.reduce((sum,v)=>sum+v,0)/a[k].chunks.length);walls[k].push(a[k].wall.reduce((sum,v)=>sum+v,0)/a[k].wall.length)}else{samples[k].push(...a[k].chunks);walls[k].push(...a[k].wall)}}
 }
 const delivered=last.after.reduce((n,p,i)=>n+p.slice(0,3).reduce((s,v,j)=>s+v-last.before[i][j],0),0)
 assert(delivered>0,'actual staged loaded workers must deliver')
 console.log(JSON.stringify({seats,workers,ticks,exact:true,digest:last.digest,resourceReceipts:delivered,cpuMsPerTick:samples.map(stat),wallMsPerTick:walls.map(stat),samples:samples[0].length,aggregation:repeated?'independent full-run means':'10-tick slices, correlated within each run',fixture:'staged peaceful ordinary civilians, half start with normal carried load; actual 100 World.step calls, no render or networking'}))
}
