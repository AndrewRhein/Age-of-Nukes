// QA ONLY: offline same-state civilian macro-profile counterfactual pilot.
// Synthetic ordinary fixtures; no game source edits or runtime rollouts.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {deserialize} from 'node:v8'
import {performance} from 'node:perf_hooks'
import {gzipSync} from 'node:zlib'
const BASE='a3b656a22af24c2e9fc5152cef9566632b75f9f0'
const fixtures={coast:{map:0,size:3,seats:2,seed:41,chosen:[0,1]},caribbean:{map:15,size:5,seats:8,seed:731,chosen:[0,4]},gaul:{map:17,size:5,seats:12,seed:321,chosen:[0,6]}}
const reference={"coast":{"0":{"graph":"281b4a2b389f916b8a6085f0461798d01f909becc4d53a48facbbeee49369b08","objects":26933},"1200":{"graph":"db778cdb711d940be3b525a8c320dac999089709baaedf00ed98ca81b0da1f94","objects":30555},"2400":{"graph":"525c761eb69785537edac740a85a66850726acc8cada3cb4b2aa449121f58f04","objects":35558},"3600":{"graph":"cf1fa21b29ee94bc7978ba38df5c196ba9f26603712622e97b96207b0e5349ae","objects":38963},"4800":{"graph":"0f242b7006c21d6996c4fc516238fff1d1414c9a00e26e99f45c459d098acc51","objects":40097},"6000":{"graph":"62a0205f2f57ed707b61d978de9a099d00816690c4ec5ef073e6edc8c101c4af","objects":42703}},"caribbean":{"0":{"graph":"77a8a253152847e2558c48b81a9649ff2b2cd1484f38cabfe40e214c2724dc81","objects":11515},"1200":{"graph":"b2acecb651e762c30ac1d955d6888bbdfcd88f5b5d7a99f3c5eb68a3073c0a90","objects":23218},"2400":{"graph":"0a77830f96d76a313dad421adb216cdbcbc1f5b9d3c752112af44a1c2c4ca2b9","objects":28512},"3600":{"graph":"0b1e06ebff92b652f1b414cb626f4de14753dec2570ae533839b6d6bb57f7b23","objects":33784},"4800":{"graph":"15c9dd463a66ecd8030051af338053d1aaf9acc50bc2b2e277ddfb671c689885","objects":37479},"6000":{"graph":"0e861da66088426b2a05653221074d733126d13c677eaa6c853bfe06973bdb91","objects":37954}},"gaul":{"0":{"graph":"567a5f85e3a8a7da2a5cfb2ca742fba0db2f9a9c7b8672041bc939e51abca20f","objects":13492},"1200":{"graph":"a5d861ae96c90286a030af6398a1bb5e11c088b49be982b69df9c54ab6fe912c","objects":28896},"2400":{"graph":"284a9aa7d0e9a5a1f4ad6a84b1a421af4c51c2cf71d7ce806657c91f4eb31564","objects":40717},"3600":{"graph":"083ae629fc7386d0d7edccdd9d2bc67b7374dc7047930d2db8e4fa4532c50753","objects":44113},"4800":{"graph":"be602a3395b45b82a0251d529917713752eb62258d7372ffc95c5599b9714afc","objects":47987},"6000":{"graph":"45952712895569e08fe894e2d70c3db7560e016ab06025c094f7c212438d854b","objects":51379}}}
const [name,suite,enginePath,role='parent',workPath,checkpointArg,armArg,seatArg]=process.argv.slice(2)
assert.equal(process.version,'v22.17.0');assert.equal(process.env.CIVS,'none')
assert(fixtures[name]&&['smoke','pilot'].includes(suite)&&enginePath)
if(suite==='smoke')assert.equal(name,'coast')
const spec=fixtures[name],chosen=suite==='smoke'?[0]:spec.chosen.slice(),checkpoints=suite==='smoke'?[1200]:[1200,2400],horizons=suite==='smoke'?[1200]:[1200,3600]
const endTick=Math.max(...checkpoints)+Math.max(...horizons),engine=resolve(enginePath)
const sha=(buf,alg='sha256')=>createHash(alg).update(buf).digest('hex')
const blob=buf=>sha(Buffer.concat([Buffer.from('blob '+buf.length+'\0'),buf]),'sha1')
function scanTree(root){
 const parts=[]
 for(const ent of fs.readdirSync(root,{withFileTypes:true}).sort((a,b)=>Buffer.from(a.name).compare(Buffer.from(b.name)))){
  assert(ent.isFile(),'flat regular engine files only');const path=resolve(root,ent.name),buf=fs.readFileSync(path),mode=(fs.statSync(path).mode&0o111)?'100755':'100644'
  parts.push(Buffer.from(mode+' '+ent.name+'\0'),Buffer.from(blob(buf),'hex'))
 }
 const tree=Buffer.concat(parts);return sha(Buffer.concat([Buffer.from('tree '+tree.length+'\0'),tree]),'sha1')
}
assert.equal(scanTree(engine),BASE,'Exact frozen engine required')
function digestGraph(b) {
 const h=createHash('sha256'),seen=new WeakMap();let next=0
 const put=(tag,value='')=>{const x=Buffer.isBuffer(value)?value:Buffer.from(String(value));h.update(tag+':'+x.length+':');h.update(x)}
 function walk(v) {
  if(v===null){put('null');return}
  const t=typeof v
  if(t==='undefined'){put('undef');return}
  if(t==='number'){const x=Buffer.allocUnsafe(8);x.writeDoubleLE(v);put('num',x);return}
  if(t==='boolean'||t==='string'||t==='bigint'){put(t,String(v));return}
  assert.equal(t,'object')
  if(seen.has(v)){put('ref',seen.get(v));return}
  seen.set(v,next);put('obj',next++)
  if(ArrayBuffer.isView(v)){put('view',v.constructor.name);put('bytes',Buffer.from(v.buffer,v.byteOffset,v.byteLength));return}
  if(v instanceof ArrayBuffer){put('buf',Buffer.from(v));return}
  if(v instanceof Map){put('map',v.size);for(const [k,x] of v){walk(k);walk(x)}return}
  if(v instanceof Set){put('set',v.size);for(const x of v)walk(x);return}
  if(v instanceof Date){put('date',v.getTime());return}
  put(Array.isArray(v)?'array':'proto',Array.isArray(v)?v.length:(Object.getPrototypeOf(v)===null?'null':v.constructor?.name||'Object'))
  const keys=Object.keys(v);put('keys',keys.length);for(const k of keys){put('key',k);walk(v[k])}
 }
 walk(deserialize(b));return {graph:h.digest('hex'),objects:next}
}
// Synchronous bounded stdout writes: process exit must not truncate proof.
function syncLine(value){const b=Buffer.from(String(value)+'\n');for(let n=0;n<b.length;){const count=fs.writeSync(1,b,n,b.length-n);assert(count>0,'stdout write did not progress');n+=count}}
const self=fileURLToPath(import.meta.url)
if(role==='parent'){
 const tmp=fs.mkdtempSync(join(tmpdir(),'aon-counterfactual-')),start=performance.now()
 function run(args){
  const out=spawnSync(process.execPath,[self,name,suite,engine,...args],{encoding:'utf8',env:{...process.env,CIVS:'none'},timeout:900000,maxBuffer:64*1024*1024})
  if(out.stderr)process.stderr.write(out.stderr);if(out.error)throw out.error
  assert.equal(out.status,0,'child '+args.join(' '));return JSON.parse(out.stdout.trim().split('\n').at(-1))
 }
 function comparable(x){return {tick:x.tick,win:x.win,graph:x.graph,objects:x.objects,rows:x.rows}}
 function receiptWindow(events,t0,t1){return events.filter(e=>e.tick>t0&&e.tick<=t1).slice().sort((a,b)=>a.tick-b.tick||a.seat-b.seat||a.kind.localeCompare(b.kind)||((a.site??a.facility??0)-(b.site??b.facility??0))||((a.serial??0)-(b.serial??0))||a.k.localeCompare(b.k))}
 try{
  const original=run(['fixture',tmp]),reports=[],repeats=[]
  for(const t0 of checkpoints){
   const base=run(['branch',tmp,t0,'auto','-1'])
   assert.equal(base.opening.graph,original.states[t0].graph);assert.equal(base.opening.objects,original.states[t0].objects)
   assert.equal(base.opening.rng,original.states[t0].rng)
   assert.deepEqual(base.features,original.features[t0])
   for(const h of horizons){
    const at=t0+h
    assert.deepEqual(comparable(base.states[h]),comparable(original.states[at]),'AUTO full continuation mismatch '+at)
    assert.deepEqual(base.metrics[h],original.windows[t0][h],'AUTO observed own pressure/receipt metrics mismatch')
    assert.deepEqual(receiptWindow(base.events,t0,at),receiptWindow(original.events,t0,at),'AUTO actual accepted/completed economic receipt mismatch')
   }
   const items={checkpoint:t0,auto:base,alternatives:[]}
   for(const seat of chosen)for(const arm of ['builder','merchant']){
    const result=run(['branch',tmp,t0,arm,seat])
    assert.equal(result.opening.graph,base.opening.graph);assert.equal(result.opening.objects,base.opening.objects)
    assert.equal(result.opening.rng,base.opening.rng);assert.deepEqual(result.features,base.features)
    // Repeat predetermined alternatives, not chosen on results.
    const repeat=arm==='builder'&&seat===chosen[0]&&t0===checkpoints[0]||suite==='pilot'&&arm==='merchant'&&seat===chosen.at(-1)&&t0===checkpoints.at(-1)
    if(repeat){
     const again=run(['branch',tmp,t0,arm,seat])
     assert.deepEqual(again.features,result.features)
     for(const h of horizons)assert.deepEqual(comparable(again.states[h]),comparable(result.states[h]))
     assert.deepEqual(again.events,result.events);assert.deepEqual(again.metrics,result.metrics)
     repeats.push({t0,seat,arm,graphs:horizons.map(h=>result.states[h].graph)})
    }
    items.alternatives.push(result)
   }
   reports.push(items)
  }
  const result={version:1,baseline:BASE,name,suite,spec,chosen,checkpoints,horizons,reference:original.states,reports,repeats,wallMs:Math.round(performance.now()-start)}
  const raw=Buffer.from(JSON.stringify(result)),compressed=gzipSync(raw),encoded=compressed.toString('base64'),parts=encoded.match(/.{1,10000}/g)||[]
  const header={name,suite,baseline:BASE,chosen,checkpoints,horizons,branches:reports.reduce((n,r)=>n+1+r.alternatives.length,0),repeats,wallMs:result.wallMs,rawBytes:raw.length,rawSha:sha(raw),gzipBytes:compressed.length,gzipSha:sha(compressed),parts:parts.length,
   reference:Object.fromEntries(Object.entries(original.states).map(([k,v])=>[k,{tick:v.tick,graph:v.graph,objects:v.objects,rng:v.rng}]))}
  syncLine('AON_CF_SUMMARY_START '+JSON.stringify(header))
  for(const r of reports)for(const b of [r.auto,...r.alternatives]){
   const events={}
   for(const h of horizons)events[h]=chosen.map(id=>b.events.filter(e=>e.seat===id&&e.tick>b.t0&&e.tick<=b.t0+h).reduce((out,e)=>(out[e.kind]=(out[e.kind]||0)+1,out),{}))
   // Unclassified exact measurements; no labels or post-outcome threshold.
   syncLine('AON_CF_BRANCH '+JSON.stringify({checkpoint:r.checkpoint,arm:b.arm,seat:b.seat,opening:{tick:b.opening.tick,graph:b.opening.graph,objects:b.opening.objects,rng:b.opening.rng,rows:b.opening.rows},features:b.features,states:b.states,metrics:b.metrics,eventCounts:events,eventSha:sha(Buffer.from(JSON.stringify(b.events))),terminal:b.terminal,actualEnd:b.actualEnd}))
  }
  syncLine('AON_CF_SUMMARY_END '+name+' '+header.branches)
  syncLine('AON_CF_FULL_START '+JSON.stringify({name,parts:parts.length,rawSha:header.rawSha,gzipSha:header.gzipSha}))
  for(let i=0;i<parts.length;i++)syncLine('AON_CF_FULL_PART '+i+' '+parts[i])
  syncLine('AON_CF_FULL_END '+name+' '+parts.length)
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
 process.exit(0)
}
const url=k=>pathToFileURL(join(engine,k)).href
const {World,useSize,types}=await import(url('sim.mjs'))
const {Results}=await import(url('results.mjs'))
const {encode,decode}=await import(url('save.mjs'))
const {scores}=await import(url('investment.mjs'))
const {capacity}=await import(url('gathering.mjs'))
const {CIVILIAN_SITES}=await import(url('civilian_continuity.mjs'))
const {price}=await import(url('roster.mjs'))
const {AUTO,BUILDER,MERCHANT}=await import(url('economic_personality.mjs'))
// Single-price discrete owned civilian/economic structures only; road/pipe
// bundles are included only in existing aggregate spend, not direct site receipts.
const civilianSite=k=>(CIVILIAN_SITES.has(k)&&!['road','pipe'].includes(k))||k==='port'
const civilianUnit=new Set(['worker','trade','cargo','fishing'])
const civilianQueue=k=>civilianUnit.has(k)||k==='ind'||k==='avi'||k==='tools'||(types[k]?.program&&[0,1,2].includes(types[k].resource))
const own=(w,p)=>w.owned.filter(o=>o.i===p.id&&o.hp>0)
const complete=o=>o.b&&!o.build&&!o.plan&&!o.ghost
const vector=(x,n=5)=>Array.from({length:n},(_,i)=>Number.isFinite(x?.[i])?x[i]:0)
const nullable=x=>Number.isFinite(x)?x:null
const pscore=(w,p)=>scores(w,p.id).reduce((a,b)=>a+b,0)
const expectedProfile=armArg==='builder'?BUILDER:armArg==='merchant'?MERCHANT:AUTO
const allowed=(w,p)=>p?.bot&&!p.dead&&!p.forfeit&&!p.god&&w.win===-1&&w.room.mode===1&&w.room.conquest===true&&w.room.hard===true&&!w.room.peace&&!w.room.scenario&&!w.room.authored&&!w.room.front&&!w.room.city&&!w.room.stress&&!w.room.regicide&&!w.room.deathMatch
const stateFeatures=(w,p)=>{
 const list=own(w,p),m=p.mind,workers=list.filter(o=>o.k==='worker'),sites=list.filter(o=>o.b),keys=['hq','townCenter','home','flats','office','farm','field','lumber','mine','market','port','refinery','university']
 // Strictly own, current, deterministic fields. No Results/UI, enemy
 // state, fixture label, seat/civ identifier, map, seed or future result.
 return {workers:workers.length,working:[0,1,2].map(r=>workers.filter(u=>u.resource===r&&['gather','return'].includes(u.job)).length),
  idle:workers.filter(u=>u.job==='idle').length,building:workers.filter(u=>u.job==='build').length,
  currentPop:p.used,pendingPop:p.pending,liveCap:p.cap,limit:nullable(m?.limit),
  workerTarget:nullable(m?.crew),stock:p.stock.slice(),hold:Array.isArray(m?.hold)?m.hold.slice():null,want:Array.isArray(m?.want)?m.want.slice():null,
  creditedRaw:Array.isArray(p.delivered)?p.delivered.slice():null,era:p.era,studies:Object.values(p.tech).filter(Boolean).length,
  complete:keys.map(k=>sites.filter(o=>o.k===k&&complete(o)).length),pending:keys.map(k=>sites.filter(o=>o.k===k&&o.build&&!o.ghost).length),
  remaining:keys.map(k=>sites.filter(o=>o.k===k&&o.build&&!o.ghost).reduce((n,o)=>n+(Number.isFinite(o.build)?o.build:0),0)),
  workerQueue:sites.reduce((n,o)=>n+(o.q||[]).filter(q=>q.k==='worker').length,0),
  workerWork:sites.reduce((n,o)=>n+(o.q||[]).filter(q=>q.k==='worker').reduce((v,q)=>v+Math.max(0,q.left||0),0),0),
  actualOwnSpent:nullable(p.record?.spent),actualOwnIncome:nullable(p.record?.income),
  completedTradeEndpoints:[m?.trade?.a,m?.trade?.b].filter(id=>list.some(o=>o.id===id&&o.k==='market'&&complete(o))).length}
}
const features=w=>chosen.map(i=>stateFeatures(w,w.players[i]))
const economicRow=(w,p)=>{
 const list=own(w,p),rr=w.results.rows[p.id],m=p.mind
 return {dead:!!p.dead,score:p.dead?(rr.total??pscore(w,p)):pscore(w,p),liveScore:pscore(w,p),rawInvestment:w.worth(p),workers:list.filter(o=>o.k==='worker').length,
  pop:p.used,pending:p.pending,cap:p.cap,carry:capacity(p),era:p.era,studies:Object.values(p.tech).filter(Boolean).length,
  stock:p.stock.slice(),spent:nullable(p.record?.spent),income:rr.income.slice(),raw:Array.isArray(p.delivered)?p.delivered.slice():null,
  freight:rr.freightDelivered?structuredClone(rr.freightDelivered):null,market:rr.marketExchange?structuredClone(rr.marketExchange):null,completed:['hq','townCenter','home','flats','office','farm','field','lumber','mine','market','port','oil','refinery','university'].map(k=>list.filter(o=>o.k===k&&complete(o)).length),
  activeObjective:!!(!p.dead&&m?.op),activeOtherObjectives:!p.dead&&Array.isArray(m?.missions)?m.missions.length:0,exitTick:rr.end??null}
}
function state(w){
 const a=Buffer.from(encode(w)),b=Buffer.from(encode(w)),g=digestGraph(a),h=digestGraph(b)
 assert.deepEqual(g,h,'Repeat encoding decoded graph')
 return {tick:w.tick,win:w.win,rng:w.random.state,raw:sha(a),repeatRaw:sha(b),...g,rows:chosen.map(i=>economicRow(w,w.players[i]))}
}
function meter(w,prior=null){
 const events=[],tracked=new Map(prior?.tracked||[]),queues=new Map(prior?.queues||[]),seenPaid=new Set(prior?.seenPaid||[]),seenSpawn=new Set(prior?.seenSpawn||[])
 const fields=chosen.map(()=>({live:0,shortage:[0,0,0],cashLow:0,housingOnly:0,ceilingOnly:0}))
 const relevant=id=>chosen.includes(id),snap=()=>structuredClone(fields)
 const queueKey=(id,a,q)=>id+':'+a.id+':'+q.serial
 const siteKey=(id,a)=>id+':'+a.id
 function addQueue(id,a,q){if(!civilianQueue(q.k)||!Number.isInteger(q.serial))return;const key=queueKey(id,a,q);if(!queues.has(key))queues.set(key,{id,facility:a.id,k:q.k,serial:q.serial})}
 function addSite(id,a){if(!civilianSite(a.k)||!a.b||!a.build||a.ghost)return;const key=siteKey(id,a);if(!tracked.has(key))tracked.set(key,{id,site:a.id,k:a.k})}
 if(!prior)for(const id of chosen)for(const a of own(w,w.players[id])){addSite(id,a);for(const q of a.q||[])addQueue(id,a,q)}
 // Test-only prototype wrappers, outside persisted World state. Exactly one
 // original invocation; observe only existing own accepted ordinary orders.
 const originalCommand=World.prototype.command,originalSpawn=World.prototype.spawn
 World.prototype.command=function(id,c){
  if(this!==w||!relevant(id)||!c||!['train','build'].includes(c.kind))return originalCommand.call(this,id,c)
  const p=w.players[id],before=p.stock.slice(),len=w.owned.length,a=c.kind==='train'&&c.ids?.length===1?w.ids[c.ids[0]]:null
  const prior=a?new Set((a.q||[]).map(q=>q.serial)):null
  const result=originalCommand.call(this,id,c)
  if(a&&civilianQueue(c.what))for(const q of a.q||[]){
   if(q.k!==c.what||prior.has(q.serial)||!Array.isArray(q.paid))continue
   const key=queueKey(id,a,q);if(seenPaid.has('q'+key))continue
   const actual=before.map((v,i)=>v-p.stock[i]),paid=vector(q.paid)
   assert(paid.every((v,i)=>Math.abs(v-actual[i])<1e-7),'Accepted civilian queue actual debit mismatch')
   seenPaid.add('q'+key);addQueue(id,a,q);events.push({tick:w.tick,seat:id,kind:'queuePaid',facility:a.id,k:q.k,serial:q.serial,paid})
  }
  if(c.kind==='build'&&civilianSite(c.what)){
   const site=w.owned.slice(len).find(o=>o.i===id&&o.k===c.what&&o.hp>0&&o.build&&!o.ghost)
   if(site){
    const key=siteKey(id,site),paid=vector(price(p,c.what)),actual=before.map((v,i)=>v-p.stock[i])
    if(!seenPaid.has('s'+key)&&paid.every((v,i)=>Math.abs(v-actual[i])<1e-7)){seenPaid.add('s'+key);addSite(id,site);events.push({tick:w.tick,seat:id,kind:'sitePaid',site:site.id,k:site.k,paid})}
   }
  }
  return result
 }
 World.prototype.spawn=function(a,k,probe=false,opening=false){
  const q=!probe&&!opening&&civilianUnit.has(k)&&relevant(a?.i)?a.q?.[0]:null
  const result=originalSpawn.call(this,a,k,probe,opening)
  if(this===w&&q?.k===k&&Number.isInteger(q.serial)&&result){const key=queueKey(a.i,a,q);if(!seenSpawn.has(key)){seenSpawn.add(key);events.push({tick:w.tick,seat:a.i,kind:k==='worker'?'workerComplete':'civilianUnitComplete',facility:a.id,k,serial:q.serial});queues.delete(key)}}
  return result
 }
 function pulse(){
  for(let j=0;j<chosen.length;j++){
   const id=chosen[j],p=w.players[id],f=fields[j],m=p.mind
   if(!p.dead){f.live++;for(let i=0;i<3;i++)if(p.stock[i]<50)f.shortage[i]++;if(p.stock[4]<600)f.cashLow++
    const reserved=p.used+p.pending,roof=reserved>=p.cap,limit=reserved>=(m?.limit??w.room.pop)
    if(roof&&!limit)f.housingOnly++;if(limit&&!roof)f.ceilingOnly++
   }
   // Same pulse cadence as ordinary commander; no repeated expensive per-tick own enumeration.
   if((w.tick+(id+19)*7)%20!==0)continue
   for(const a of own(w,p)){addSite(id,a);for(const q of a.q||[])addQueue(id,a,q)}
   for(const [key,e] of tracked)if(e.id===id){const a=w.ids[e.site]
    if(!a||a.i!==id||a.hp<=0){events.push({tick:w.tick,seat:id,kind:'siteObservedLost',site:e.site,k:e.k});tracked.delete(key)}
    else if(complete(a)){events.push({tick:w.tick,seat:id,kind:'siteObservedComplete',site:e.site,k:e.k});tracked.delete(key)}
   }
   for(const [key,e] of queues)if(e.id===id){const a=w.ids[e.facility],q=a?.q?.find(z=>z.serial===e.serial)
    if(!q){if(!civilianUnit.has(e.k)&&p.tech[e.k])events.push({tick:w.tick,seat:id,kind:'studyObservedComplete',facility:e.facility,k:e.k,serial:e.serial});else if(!seenSpawn.has(key))events.push({tick:w.tick,seat:id,kind:'queueRemovedUnknown',facility:e.facility,k:e.k,serial:e.serial});queues.delete(key)}
   }
  }
 }
 const sidecar=()=>({tracked:[...tracked],queues:[...queues],seenPaid:[...seenPaid],seenSpawn:[...seenSpawn]})
 return {events,snap,pulse,sidecar,close:()=>{World.prototype.command=originalCommand;World.prototype.spawn=originalSpawn}}
}
const subtract=(end,begin)=>end.map((e,i)=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,Array.isArray(v)?v.map((x,j)=>x-begin[i][k][j]):v-begin[i][k]])))
if(role==='fixture'){
 const room={mode:1,conquest:true,watch:true,players:Array.from({length:spec.seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map:spec.map,size:spec.size,seed:spec.seed,hard:true,peace:false,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}
 const w=new World(room);w.results=new Results(w)
 const m=meter(w),states={},f={},cumulative={},windows={}
 for(;;){
  if(w.tick%1200===0){
   const st=state(w),r=reference[name][w.tick];assert(r,'Unexpected fixture tick');assert.equal(st.graph,r.graph,'Fixture differs from independent frozen official game');assert.equal(st.objects,r.objects)
   states[w.tick]=st;cumulative[w.tick]=m.snap()
  }
  if(checkpoints.includes(w.tick)){
   assert(chosen.every(i=>allowed(w,w.players[i])&&w.players[i].mind&&w.players[i].mind.economy===undefined),'Predeclared selected seats not live AUTO')
   f[w.tick]=features(w);fs.writeFileSync(join(workPath,'state-'+w.tick),encode(w));fs.writeFileSync(join(workPath,'observer-'+w.tick),JSON.stringify(m.sidecar()))
  }
  if(w.tick===endTick)break
  assert.equal(w.win,-1,'Predeclared frozen fixture unexpectedly terminal');w.step();w.results.record(w);m.pulse()
 }
 for(const t0 of checkpoints){windows[t0]={};for(const h of horizons)windows[t0][h]=subtract(cumulative[t0+h],cumulative[t0])}
 m.close();syncLine(JSON.stringify({states,features:f,windows,events:m.events}));process.exit(0)
}
assert.equal(role,'branch')
const t0=Number(checkpointArg),seat=Number(seatArg);assert(checkpoints.includes(t0)&&['auto','builder','merchant'].includes(armArg))
assert(armArg==='auto'?seat===-1:chosen.includes(seat))
const bytes=fs.readFileSync(join(workPath,'state-'+t0)),w=decode(bytes)
if(typeof useSize==='function')useSize(w.n)
assert.equal(w.tick,t0);assert(chosen.every(i=>allowed(w,w.players[i])&&w.players[i].mind?.economy===undefined))
assert.deepEqual(digestGraph(encode(w)),digestGraph(bytes),'Decode/migration changed exact current baseline state')
const opening=state(w),initialFeatures=features(w),observerSidecar=JSON.parse(fs.readFileSync(join(workPath,'observer-'+t0),'utf8')),m=meter(w,observerSidecar)
assert.deepEqual(m.sidecar(),observerSidecar,'Exact external observer sidecar restored')
if(armArg!=='auto')w.players[seat].mind.economy=expectedProfile // only one own profile changed; first read at normal commander pulse
const states={},metrics={},initial=m.snap()
while(w.tick<t0+Math.max(...horizons)&&w.win===-1){
 w.step();w.results.record(w);m.pulse()
 for(const id of w.players.keys())if(id!==seat)assert(w.players[id].mind?.economy===undefined,'Nonselected AUTO persona changed')
 if(horizons.includes(w.tick-t0)){states[w.tick-t0]=state(w);metrics[w.tick-t0]=subtract(m.snap(),initial)}
}
for(const h of horizons)if(!states[h]){assert(w.win!==-1,'Missing nonterminal branch endpoint');states[h]=state(w);metrics[h]=subtract(m.snap(),initial)}
m.close()
syncLine(JSON.stringify({arm:armArg,seat,t0,opening,features:initialFeatures,states,metrics,events:m.events,terminal:w.win!==-1,actualEnd:w.tick}))
