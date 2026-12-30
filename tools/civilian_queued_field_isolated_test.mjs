// Separate-process replay for the actual paid human Farm/Shift-field case.
// Multiple Worlds sharing a Node process can pollute independent replay
// comparisons. Each phase here loads the same saved bytes in a fresh
// process, restores the map size and only steps that one World. Compare the
// complete saved graph, including navigation scratch; no exclusions.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {serialize,deserialize} from 'node:v8'
import {spawnSync} from 'node:child_process'
const script=fileURLToPath(import.meta.url),current=fileURLToPath(new URL('../engine/',import.meta.url))
const checkpoints=[252,390,550,800,1420,2200,3000,4000]
const path=(dir,name)=>join(dir,name+'.bin')
const store=(dir,name,value)=>writeFileSync(path(dir,name),serialize(value))
const load=(dir,name)=>deserialize(readFileSync(path(dir,name)))
const opts=process.argv.slice(2)
if(opts[0]==='--phase'){
 const [,phase,source,seatsText,finiteText,control,expectedText,dir]=opts
 const seats=Number(seatsText),finite=finiteText==='true',preserve=expectedText==='true'
 const root=pathToFileURL(resolve(source)+'/')
 const [sim,save,copy,roster]=await Promise.all(['sim.mjs','save.mjs','clone.mjs','roster.mjs'].map(f=>import(new URL(f,root))))
 const {World,useSize}=sim,{encode,decode}=save,{clone}=copy
 if(phase==='prepare'){
  const w=new World({players:Array.from({length:seats},()=>({civ:3})),map:0,size:0,seed:194,resources:1},true)
  Object.assign(w.room,{mode:0,localPlaytestRulesVersion:1,civilianPlanner:1,...finite?{finiteFarmRules:1}:{}})
  // Peaceful, unobstructed civilian lane; no unrelated opening objects.
  for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(5000)}
  w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
  w.wild=[];w.carcasses=[];w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
  const a=w.add(0,'worker',96.5,100.5),b=w.add(0,'worker',15.5,90.5),f=w.add(0,'field',104.5,100.5)
  w.recount()
  const issue=(u,kind,what='',target=0,queue=false,x=0,y=0)=>w.command(0,{ids:[u.id],kind,what,target,queue,x:x*100,y:y*100})
  issue(b,'go','line',0,false,95.5,90.5);issue(b,'go','line',f.id,true,f.x,f.y)
  assert.equal(b.job,'move');assert.equal(b.route.length,1);assert.equal(b.route[0].id,f.id);assert.equal(b.route[0].patch.field,f.id)
  const cost=roster.price(w.players[0],'farm'),stock=w.players[0].stock.slice(),last=w.last
  issue(a,'build','farm',0,false,100,100)
  const farm=w.ids[w.last],initialStock=f.stock
  assert(w.last>last&&farm.k==='farm'&&farm.plan);assert.deepEqual(farm.planPaid,cost)
  assert.deepEqual(w.players[0].stock,stock.map((v,i)=>v-(cost[i]||0)))
  assert.equal(initialStock,finite?300:Infinity)
  // Control only: an already-unavailable field lets prior code reach
  // the same idle-builder state without changing any product source.
  // Restore its exact stock at the farm completion, before the route
  // dispatches. Normal actual cases never change field stock manually.
  if(control==='no-source')f.stock=0
  while(w.tick<200)w.step()
  assert(farm.build>0&&b.route[0].patch.field===f.id)
  writeFileSync(path(dir,'initial'),encode(w))
  store(dir,'ids',{a:a.id,b:b.id,f:f.id,farm:farm.id,initialStock,spent:w.players[0].record.spent})
 }else{
  assert(['save','clone'].includes(phase))
  const ids=load(dir,'ids'),bytes=readFileSync(path(dir,'initial'))
  let w=decode(bytes);useSize(w.n)
  if(phase==='clone')w=clone(w)
  const food=[]
  for(const tick of checkpoints){
   while(w.tick<tick)w.step()
   const p=w.players[0],a=w.ids[ids.a],b=w.ids[ids.b],f=w.ids[ids.f],farm=w.ids[ids.farm]
   if(tick===252&&control==='no-source')f.stock=ids.initialStock
   assert.equal(a.hp,a.max);assert.equal(b.hp,b.max);assert.equal(farm.build,0);assert.equal(farm.plan,false);assert.equal(p.record.spent,ids.spent)
   if(tick===252){assert.equal(b.route[0].id,f.id);assert.equal(b.route[0].patch.field,f.id)}
   if(preserve){
    assert.equal(a.job,'idle');assert.equal(a.task,null)
    if(tick>=390){assert.equal(b.task?.field,f.id);assert.equal(f.farmer,b.id);assert.equal(b.route.length,0)}
   }else{
    assert.equal(a.task?.field,f.id);assert.equal(f.farmer,a.id)
    if(tick>=390){assert.equal(b.job,'idle');assert.equal(b.task,null);assert.equal(b.route.length,0)}
   }
   food.push(p.stock[0])
   const graph=deserialize(encode(w))
   if(phase==='save')store(dir,'save-'+tick,graph)
   else{
    try{assert.deepEqual(graph,load(dir,'save-'+tick))}
    catch(e){throw Error(`${seats} seats finite=${finite} ${control} full graph differs at tick ${tick}: ${e.message.slice(0,2000)}`)}
   }
  }
  assert(food.at(-1)>=5000+3*17.5);assert.equal(food[0],5000)
  if(phase==='clone')console.log(`Pass: ${seats} seats finite=${finite} ${control} ${preserve?'queued farmer':'old automatic farmer'} eight independent full graph checkpoints ${checkpoints.join(',')}; actual Food ${food.join(',')}`)
 }
}else{
 const prior=opts[0]?resolve(opts[0]):null
 const cases=[]
 for(const seats of [2,4,12])for(const finite of [false,true])cases.push([current,seats,finite,'actual',true])
 if(prior)cases.push([current,4,true,'no-source',true],[prior,4,true,'actual',false],[prior,4,true,'no-source',true])
 for(const [source,seats,finite,control,preserve] of cases){
  const dir=mkdtempSync(join(tmpdir(),'aon-civilian-field-replay-'))
  try{
   for(const phase of ['prepare','save','clone']){
    const result=spawnSync(process.execPath,['--max-old-space-size=1024',script,'--phase',phase,source,String(seats),String(finite),control,String(preserve),dir],{stdio:'inherit',env:process.env,timeout:90000})
    if(result.error)throw result.error
    assert.equal(result.status,0,`${phase} subprocess failed (${seats} seats finite=${finite}, ${control})`)
   }
  }finally{rmSync(dir,{force:true,recursive:true})}
 }
}
