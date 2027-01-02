import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
const current=fileURLToPath(new URL('../engine/',import.meta.url)),self=fileURLToPath(import.meta.url)
if(process.argv[2]==='--phase'){
 const [, , ,source,seatsText,nText,ticksText,dir]=process.argv,seats=+seatsText,n=+nText,ticks=+ticksText,root=pathToFileURL(resolve(source)+'/')
 const {World}=await import(new URL('sim.mjs',root)),{encode}=await import(new URL('save.mjs',root))
 const w=new World({players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%4,bot:false,team:i%2+1})),size:5,map:0,seed:301,peace:true,pop:10000})
 const crew=[]
 for(let i=0;i<n;i++){
  const seat=i%seats,x=16+(seat%3)*140+(Math.floor(i/seats)%20)*2,y=16+Math.floor(seat/3)*100+Math.floor(i/seats/20)%30*2
  crew.push(w.add(seat,'worker',x,y))
 }
 w.recount()
 for(const p of w.players){
  p.stock.fill(50000)
  let needed=Math.max(0,Math.ceil((p.used+p.pending+10-p.cap)/8))
  for(let y=Math.floor(p.hq.y)-35;y<=p.hq.y+35&&needed;y+=3)for(let x=Math.floor(p.hq.x)-35;x<=p.hq.x+35&&needed;x+=3){
   if(x<2||y<2||x>=w.n-2||y>=w.n-2)continue
   const spot=w.snap('home',x+.5,y+.5)
   if(!w.site('home',spot,p.id))continue
   w.add(p.id,'home',spot.x,spot.y,false,spot);needed--
  }
  assert.equal(needed,0,'legal fixture housing')
 }
 w.recount()
 for(const p of w.players){
  const before=p.stock.slice()
  w.command(p.id,{ids:[p.hq.id],kind:'train',what:'worker',queue:false,x:0,y:0,target:0})
  assert(p.hq.q.some(q=>q.k==='worker'),'actual ordinary worker paid order')
  assert(p.stock.some((v,i)=>v<before[i]),'actual stock payment')
 }
 for(let i=0;i<crew.length;i+=7){const u=crew[i];w.order(u,u.x+2,u.y+1,null)}
 for(let t=0;t<=ticks;t++){
  if(t%4===0||t===ticks)writeFileSync(dir+'/'+t+'.bin',encode(w))
  if(t<ticks)w.step()
 }
 process.exit(0)
}
const baseline=resolve(process.argv[2]);assert(process.argv[2])
for(const [seats,n,ticks] of [[2,100,80],[4,1000,40]]){
 const dirs=[mkdtempSync(tmpdir()+'/aon-recount-a-'),mkdtempSync(tmpdir()+'/aon-recount-b-')]
 try{
  for(const [i,source] of [baseline,current].entries()){
   const r=spawnSync(process.execPath,[self,'--phase',source,seats,n,ticks,dirs[i]],{stdio:'inherit',env:process.env,timeout:180000});assert.equal(r.status,0,'independent World phase')
  }
  for(let t=0;t<=ticks;t+=4){
   const a=readFileSync(dirs[0]+'/'+t+'.bin'),b=readFileSync(dirs[1]+'/'+t+'.bin')
   assert(isDeepStrictEqual(deserialize(a),deserialize(b)),seats+' seats actual paid order graph tick '+t)
   assert(a.equals(b),seats+' seats actual paid order byte equality tick '+t)
  }
  console.log('Pass: independent actual paid worker orders and complete save state',seats,n,ticks)
 }finally{dirs.forEach(d=>rmSync(d,{recursive:true,force:true}))}
}
