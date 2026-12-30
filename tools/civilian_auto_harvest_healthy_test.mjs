// Ordinary paid civilian construction must not select an owned damaged
// field as an automatic *harvest* job: the ordinary explicit order would
// instead repair that building, then idle. Keep all explicit rules intact.
import assert from 'node:assert/strict'
import {deserialize,serialize} from 'node:v8'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
const script=fileURLToPath(import.meta.url),src=fileURLToPath(new URL('../engine/',import.meta.url))
const trial={mode:0,localPlaytestRulesVersion:1,civilianPlanner:1}
async function api(source){const root=pathToFileURL(resolve(source)+'/');return Object.assign({},...await Promise.all(['sim.mjs','save.mjs','clone.mjs','roster.mjs','gathering.mjs'].map(f=>import(new URL(f,root)))))}
const issue=(w,u,kind,what='',target=0,queue=false,x=0,y=0)=>w.command(u.i,{ids:[u.id],kind,what,target,queue,x:x*100,y:y*100})
const go=(w,u,o,queue=false)=>issue(w,u,'go','line',o.id,queue,o.x,o.y)
const until=(w,done,max=2500)=>{let i=0;while(!done()&&i++<max)w.step();assert(done(),'civilian work did not complete at tick '+w.tick)}
const graph=(a,w)=>deserialize(a.encode(w))
function fixture(a,seats,flags=trial,variant='healthy'){
 const w=new a.World({players:Array.from({length:seats},()=>({civ:3})),map:0,size:0,seed:194,resources:1},true)
 Object.assign(w.room,flags);for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(5000)}
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.wild=[];w.carcasses=[]
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const u=w.add(0,'worker',96.5,100.5),d=w.add(0,'field',104.5,100.5);d.hp=50
 const healthy=['healthy','queue','retained','active','pending'].includes(variant)?w.add(0,'field',100.5,107.5).id:0
 const berry=variant==='berry'?w.node(99,106,0).id:0
 if(berry)w.ids[berry].hp=1 // legitimate live raw stock; not a building repair target
 const timber=['queue','retained'].includes(variant)?w.node(95,105,1).id:0
 let other=0
 if(variant==='retained')w.add(0,'lumber',94,100)
 if(variant==='active')other=w.add(0,'worker',100.5,106.5).id
 if(variant==='pending')other=w.add(0,'worker',15.5,90.5).id
 w.recount()
 if(variant==='active')go(w,w.ids[other],w.ids[healthy])
 if(variant==='pending'){const b=w.ids[other];go(w,b,{x:95.5,y:90.5});go(w,b,w.ids[healthy],true);assert.equal(b.route[0].patch.field,healthy)}
 if(variant==='retained')go(w,u,w.ids[timber])
 const p=w.players[0],cost=a.price(p,'farm'),stock=p.stock.slice(),last=w.last
 issue(w,u,'build','farm',0,variant==='retained',100,100)
 const farm=w.ids[w.last]
 assert(w.last>last&&farm.k==='farm'&&farm.plan);assert.deepEqual(farm.planPaid,cost)
 assert.deepEqual(p.stock,stock.map((v,i)=>v-(cost[i]||0)))
 if(variant==='queue'){go(w,u,w.ids[timber],true);assert.equal(u.route[0].patch.r,1)}
 if(variant==='retained'){assert.equal(u.task?.r,1);assert(u.route[0].sites.includes(farm.id))}
 return {w,ids:{u:u.id,d:d.id,healthy,berry,timber,other,farm:farm.id},paid:p.record.spent,paidStock:p.stock.slice()}
}
function complete(w,ids){const farm=w.ids[ids.farm];until(w,()=>farm.build===0,2200);assert.equal(farm.hp,farm.max);assert.equal(farm.plan,false);return w.ids[ids.u]}
function previousBehavior(w,ids){const u=complete(w,ids),d=w.ids[ids.d];assert.equal(u.job,'build');assert.equal(u.target,d.id);assert.equal(u.task,null);assert.equal(u.project,null);until(w,()=>u.job==='idle',1000);assert.equal(d.hp,d.max);assert.equal(w.ids[ids.healthy].crop,0);assert.equal(w.players[0].stock[0],5000);assert.equal(u.task,null);return w.tick}
const checkpoints=[252,390,550,800,1269,2200,3000,4000]
const file=(dir,key)=>join(dir,key+'.bin')
const write=(dir,key,v)=>writeFileSync(file(dir,key),serialize(v))
const read=(dir,key)=>deserialize(readFileSync(file(dir,key)))
const opts=process.argv.slice(2)
if(opts[0]==='--phase'){
 const [,phase,source,seatsText,finiteText,dir]=opts,seats=Number(seatsText),finite=finiteText==='true',a=await api(source)
 if(phase==='prepare'){
  const ready=fixture(a,seats,{...trial,...finite?{finiteFarmRules:1}:{}},'healthy')
  const {w,ids,paid,paidStock}=ready;while(w.tick<200)w.step();assert(w.ids[ids.farm].build>0)
  writeFileSync(file(dir,'initial'),a.encode(w));write(dir,'ids',{ids,paid,paidStock})
 }else{
  const {ids,paid,paidStock}=read(dir,'ids');let w=a.decode(readFileSync(file(dir,'initial')));a.useSize(w.n);if(phase==='clone')w=a.clone(w)
  const food=[]
  for(const tick of checkpoints){
   while(w.tick<tick)w.step();const p=w.players[0],u=w.ids[ids.u],d=w.ids[ids.d],h=w.ids[ids.healthy],farm=w.ids[ids.farm]
   assert.equal(u.hp,u.max);assert.equal(d.hp,50);assert.equal(farm.build,0);assert.equal(farm.plan,false);assert.equal(h.farmer,u.id);assert.equal(u.task?.field,h.id);assert.equal(p.record.spent,paid);assert.equal(u.route.length,0)
   food.push(p.stock[0]);const state=graph(a,w)
   if(phase==='save')write(dir,'save-'+tick,state)
   else{try{assert.deepEqual(state,read(dir,'save-'+tick))}catch(e){throw Error(`${seats} seats finite=${finite} complete graph differs tick${tick}: ${e.message.slice(0,1800)}`)}}
  }
  assert.equal(food[0],paidStock[0]);assert(food.at(-1)>=paidStock[0]+3*a.capacity(w.players[0]));assert.equal(food[4],paidStock[0]+a.capacity(w.players[0]))
  if(phase==='clone')console.log(`Pass: ${seats} seats finite=${finite} independent complete save/clone graphs including nav at eight checkpoints through4000; Food ${food.join(',')}`)
 }
}else{
 const a=await api(src),prior=opts[0]?await api(opts[0]):a
 for(const seats of [2,4,12]){
  for(const variant of ['healthy','berry','none','manual','queue','retained','active','pending']){
   const {w,ids,paid,paidStock}=fixture(a,seats,trial,variant),u=complete(w,ids),d=w.ids[ids.d]
   assert.equal(w.players[0].record.spent,paid);assert.equal(d.hp,50)
   if(variant==='healthy'||variant==='berry'){
    const target=variant==='healthy'?ids.healthy:ids.berry;assert.equal(u.job,'gather');assert.equal(u.target,target)
    until(w,()=>w.players[0].stock[0]>=paidStock[0]+a.capacity(w.players[0]),1800)
    assert.equal(w.players[0].stock[0],paidStock[0]+a.capacity(w.players[0]));assert.equal(d.hp,50)
    if(variant==='healthy')assert(w.ids[target].crop>0)
    else assert.equal(u.task.field,0)
   }else if(['none','manual','active','pending'].includes(variant)){
    assert.equal(u.job,'idle');assert.equal(u.task,null)
    if(variant==='manual'){go(w,u,d);assert.equal(u.job,'build');assert.equal(u.target,d.id);until(w,()=>u.job==='idle',1000);assert.equal(d.hp,d.max);assert.equal(u.task,null)}
    if(variant==='active')assert.equal(w.ids[ids.healthy].farmer,ids.other)
    if(variant==='pending'){const b=w.ids[ids.other];assert.equal(b.route[0].patch.field,ids.healthy);until(w,()=>b.task?.field===ids.healthy,1000);assert.equal(w.ids[ids.healthy].farmer,b.id)}
   }else{
    until(w,()=>u.job==='gather'&&u.target===ids.timber,60);assert.equal(u.task?.r,1);assert.equal(u.task.field,0);assert.equal(d.hp,50)
    if(variant==='retained')assert(w.players[0].stock[1]>paidStock[1])
   }
   assert.equal(w.players[0].record.spent,paid)
  }
  console.log(`Pass: ${seats} seats actual paid Farm healthy field and low-hp live berry Food, only damaged idle, manual repair, later Shift route, retained prior Timber task, current farmer and pending explicit field untouched`)
 }
 const flags=[{mode:0},{mode:0,civilianPlanner:1},{...trial,localPlaytestRulesVersion:0},{...trial,localPlaytestRulesVersion:'1'},{...trial,civilianPlanner:true},{...trial,mode:1},{...trial,code:'shared-room'},{mode:0,sharedPlaytestRulesVersion:1,civilianPlanner:1},{...trial,watch:true},{...trial,scenario:{}},{...trial,city:true},{...trial,conquest:true},{...trial,front:true},{...trial,stress:true}]
 for(const seats of [2,4,12]){
  for(const guard of flags){const prepared=fixture(a,seats,guard),snapshot=a.encode(prepared.w),w=a.decode(snapshot),old=prior.decode(snapshot);a.useSize(w.n);prior.useSize(old.n);assert.equal(previousBehavior(w,prepared.ids),517);assert.equal(previousBehavior(old,prepared.ids),517);assert.deepEqual(graph(a,w),graph(prior,old),'legacy full graph '+JSON.stringify(guard))}
  console.log(`Pass: ${seats} seats ${flags.length} disabled/raw/nonlocal legacy complete graph comparisons ${opts[0]?'against exact previous engine':'same-source standalone guard'}`)
 }
 for(const seats of [2,4,12])for(const finite of [false,true]){
  const dir=mkdtempSync(join(tmpdir(),'aon-auto-healthy-field-'))
  try{for(const phase of ['prepare','save','clone']){const r=spawnSync(process.execPath,['--max-old-space-size=1024',script,'--phase',phase,src,String(seats),String(finite),dir],{stdio:'inherit',env:process.env,timeout:90000});if(r.error)throw r.error;assert.equal(r.status,0,`${phase} subprocess ${seats} seats finite=${finite}`)}}finally{rmSync(dir,{recursive:true,force:true})}
 }
}
