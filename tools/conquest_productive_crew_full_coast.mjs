// QA-only actual game observer: exact frozen engine remains unchanged.
import assert from 'node:assert/strict'
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {deserialize} from 'node:v8'
import {createHash} from 'node:crypto'
const observerSource = "// QA-only ordinary civilian productive capacity and real access observer.\n// Existing command/crew/access calls only; no extra path/lot query or orders.\nimport {World,maps,types} from '../engine/sim.mjs'\nimport {Results} from '../engine/results.mjs'\nimport {encode} from '../engine/save.mjs'\nimport {price} from '../engine/roster.mjs'\nimport {rawProgress,CIVILIAN_SITES} from '../engine/civilian_continuity.mjs'\nimport {workTicks,capacity} from '../engine/gathering.mjs'\nimport {dropFor} from '../engine/economy.mjs'\nimport {scores} from '../engine/investment.mjs'\nimport {createHash} from 'node:crypto'\nimport {writeFileSync} from 'node:fs'\nconst [map=0,seats=2,seed=41,size=3,ticks=3600]=process.argv.slice(2).map(Number)\nconst worldPath=process.argv[7]\nconst w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map,size,seed,hard:true,peace:false,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})\nw.results=new Results(w)\nconst z=()=>[0,0,0],five=()=>[0,0,0,0,0]\nconst jobs=['gather','return','build','idle','blocked','other']\nconst elective=new Set(['home','flats','office','market','university','townCenter'])\nconst loss=()=>({resets:0,ticks:0,loadEquivalent:0,cargoEquivalent:z(),nearComplete:0,alternativeCases:0,alternativeTicks:0,alternativeRankDelta:0})\nconst lossGroups=['paidCivilianElective','paidCivilianOther','paidOther','unpaidPlan','upkeepCivilian','upkeepOther','cityUnclassified','outsideUnclassified']\nconst work=()=>({requests:0,noDrop:0,noSource:0,chosen:0,dropTests:0,dropDenied:0,sourceTests:0,sourceDenied:0,closeSourceDenied:0,failedWithNominalClose:0,failedWithObservedCloseDenied:0,outpostCloseSufficient:0,outpostSufficientAndRequestFailed:0})\nconst rows=w.players.map(p=>({seat:p.id,loss:Object.fromEntries(lossGroups.map(k=>[k,loss()])),workerTicks:Object.fromEntries(jobs.map(k=>[k,0])),lastJobs:null,lastPulse:null,\n planPaid:0,planCivilian:0,planPaidQuote:five(),planCompleted:0,planLost:0,planPending:0,crewChoiceChanged:0,crewChoiceRankDelta:0,crewChoicePotentialRawSaved:0,plans:[],upkeep:0,examples:[],\n work:[work(),work(),work()],workExamples:[],credit:z(),creditCount:z(),fullCount:z(),validCycles:z(),cycleOverhead:[[],[],[]],partialOrBonus:0,changedCycle:0,invalidCycle:0,interruptedCycle:0,samples:[]}))\nconst stage=new Map,quoteMap=new Map,context=new Map,plans=new Map,requests=new Map,closePulse=new Map,lastCredit=new Map\nconst add=(to,v)=>{for(let i=0;i<to.length;i++)to[i]+=v[i]||0}\nconst key=(p,k,spot)=>p+':'+k+':'+spot.x+':'+spot.y\nfunction actualProgress(w,u){\n const frac=rawProgress(w,u)\n return frac>0?{id:u.id,r:u.resource,ticks:Math.min(u.busy,workTicks(w.players[u.i],u.resource)),fraction:frac,cap:capacity(w.players[u.i])}:null\n}\nfunction accumulate(row,group,events){\n const z=row.loss[group]\n for(const e of events){\n  z.resets++;z.ticks+=e.ticks;z.loadEquivalent+=e.fraction;z.cargoEquivalent[e.r]+=e.cap*e.fraction\n  if(e.fraction>=.75)z.nearComplete++\n  if(e.alternative){z.alternativeCases++;z.alternativeTicks+=e.alternative.potentialTicks;z.alternativeRankDelta+=e.alternative.rankDelta}\n  if(row.examples.length<36&&(e.fraction>=.5||e.alternative))row.examples.push({tick:e.tick,group,r:e.r,ticks:e.ticks,fraction:e.fraction,kind:e.kind||null,critical:!!e.critical,room:e.room??null,alternative:e.alternative||null})\n }\n}\nglobalThis.__capStage=(w,p,label)=>stage.set(p.id,label)\nglobalThis.__capIdle=(w,u)=>{\n if(u.k!=='worker')return\n const p=w.players[u.i],row=rows[u.i]\n if(!p?.bot||!row)return\n const e=actualProgress(w,u);if(!e)return\n e.tick=w.tick\n const c=context.get(p.id)\n if(c&&c.crew.includes(u.id)){e.kind=c.civilian?c.k:'other';e.critical=c.critical;e.room=c.room;c.events.push(e)}\n else accumulate(row,stage.get(p.id)==='city'?'cityUnclassified':'outsideUnclassified',[e])\n}\nglobalThis.__capBuilderQuote=(w,s,spot,k,most,ranked)=>{\n if(!ranked.length)return\n const p=ranked[0][1].i\n // Existing ranked array already passed exactly the ordinary access\n // enumeration. Never make an extra access/path/lot quote.\n const items=ranked.map(([rank,u])=>({id:u.id,rank,progress:actualProgress(w,u)}))\n quoteMap.set(key(p,k,spot),{tick:w.tick,most,items})\n}\nfunction begin(w,p,m,k,spot,crew,critical,mode){\n const q=quoteMap.get(key(p.id,k,spot))\n const c={tick:w.tick,k,civilian:CIVILIAN_SITES.has(k),critical:!!critical,room:p.cap-p.used-p.pending,crew:crew.map(u=>u.id),\n quote:q?.tick===w.tick?q:null,events:[],stock:p.stock.slice(),owned:w.owned.length,mode,pressure:m.threats.length>2}\n context.set(p.id,c)\n}\nfunction alternatives(c){\n if(!c.quote)return\n const used=new Set(c.crew)\n // Distinct already-legal alternatives; no reuse or assumed actual\n // alternate travel completion, only recorded ordinal/rank tradeoff.\n for(const e of c.events.slice().sort((a,b)=>b.ticks-a.ticks||a.id-b.id)){\n  const selected=c.quote.items.find(x=>x.id===e.id);if(!selected)continue\n  const candidates=c.quote.items.filter(x=>!used.has(x.id)&&(x.progress?.ticks||0)<e.ticks)\n  candidates.sort((a,b)=>(a.progress?.ticks||0)-(b.progress?.ticks||0)||a.rank-b.rank||a.id-b.id)\n  const alt=candidates[0];if(!alt)continue\n  used.add(alt.id)\n  e.alternative={potentialTicks:e.ticks-(alt.progress?.ticks||0),rankDelta:alt.rank-selected.rank,alternativeProgress:alt.progress?.fraction||0}\n }\n}\nglobalThis.__capPlanBegin=(w,p,m,s,k,spot,crew,critical)=>begin(w,p,m,k,spot,crew,critical,'paid')\nglobalThis.__capPlanEnd=(w,p,m,s,k)=>{\n const c=context.get(p.id);if(!c||c.mode!=='paid'||c.k!==k)return\n context.delete(p.id)\n const row=rows[p.id],site=w.owned.slice(c.owned).find(o=>o.i===p.id&&o.k===k&&o.hp>0&&o.build)\n const q=price(p,k),actual=c.stock.map((v,i)=>v-p.stock[i]),paid=site&&q.every((v,i)=>Math.abs(v-(actual[i]||0))<1e-7)\n alternatives(c)\n if(!paid){accumulate(row,'unpaidPlan',c.events);return}\n row.planPaid++\n if(c.civilian){\n  row.planCivilian++;add(row.planPaidQuote,q)\n  let changed=false,rankDelta=0,rawSaved=0\n  if(c.quote){const original=c.quote.items.slice(0,c.quote.most),chosen=c.crew.map(id=>c.quote.items.find(x=>x.id===id))\n   if(chosen.length===original.length&&chosen.every(Boolean)&&chosen.some((x,i)=>x.id!==original[i].id)){\n    changed=true;rankDelta=chosen.reduce((n,x)=>n+x.rank,0)-original.reduce((n,x)=>n+x.rank,0)\n    rawSaved=original.reduce((n,x)=>n+(x.progress?.ticks||0),0)-chosen.reduce((n,x)=>n+(x.progress?.ticks||0),0)\n    row.crewChoiceChanged++;row.crewChoiceRankDelta+=rankDelta;row.crewChoicePotentialRawSaved+=rawSaved\n   }\n  }\n  const e={id:site.id,k,tick:w.tick,critical:c.critical,room:c.room,pressure:c.pressure,paid:q.slice(),crewCount:c.crew.length,losses:c.events.length,changed,rankDelta,rawSaved,initialBuild:site.build,firstWorkTick:null,\n   lossTicks:c.events.reduce((n,x)=>n+x.ticks,0),alternativeTicks:c.events.reduce((n,x)=>n+(x.alternative?.potentialTicks||0),0),completeTick:null,lostTick:null,credit:z(),firstCredit:null}\n  row.plans.push(e);plans.set(p.id+':'+site.id,e)\n }\n const group=c.civilian?(elective.has(k)&&!c.critical&&(!['home','flats'].includes(k)||c.room>=8)?'paidCivilianElective':'paidCivilianOther'):'paidOther'\n accumulate(row,group,c.events)\n}\nglobalThis.__capUpkeepBegin=(w,p,m,s,a,u)=>begin(w,p,m,a.k,a,[u],!!a.build,'upkeep')\nglobalThis.__capUpkeepEnd=(w,p,m,s,a,u)=>{\n const c=context.get(p.id);if(!c||c.mode!=='upkeep')return\n context.delete(p.id);const row=rows[p.id]\n if(u.job==='build'&&u.target===a.id){row.upkeep++;alternatives(c);accumulate(row,c.civilian?'upkeepCivilian':'upkeepOther',c.events)}\n else accumulate(row,'cityUnclassified',c.events)\n}\nfunction observePlans(w,p,row){\n for(const e of row.plans){\n  if(e.completeTick!==null||e.lostTick!==null)continue\n  const a=w.ids[e.id]\n  if(!a||a.i!==p.id||a.hp<=0){e.lostTick=w.tick;row.planLost++}\n  else{if(e.firstWorkTick===null&&a.build<e.initialBuild)e.firstWorkTick=w.tick\n   if(!a.build){e.completeTick=w.tick;row.planCompleted++}}\n }\n}\nglobalThis.__capPulse=(w,p,m,s)=>{\n const row=rows[p.id],counts=Object.fromEntries(jobs.map(k=>[k,0]))\n for(const u of s.workers)counts[jobs.includes(u.job)?u.job:'other']++\n if(row.lastPulse!==null&&w.tick-row.lastPulse===20)for(const k of jobs)row.workerTicks[k]+=row.lastJobs[k]*20\n row.lastPulse=w.tick;row.lastJobs=counts\n observePlans(w,p,row)\n}\nconst reqKey=(u,r)=>u.id+':'+r\nglobalThis.__capWorkStart=(w,p,m,s,u,r,drops)=>{\n const close=m.sources[r].filter(v=>v.haul<(r===1?6:5)).length\n const q={tick:w.tick,seat:p.id,r,close,nominal:m.sources[r].length,drops:drops.length,dropTests:0,dropDenied:0,sourceTests:0,sourceDenied:0,closeDenied:0}\n requests.set(reqKey(u,r),q)\n}\nglobalThis.__capDrop=(w,u,r,ok)=>{\n const q=requests.get(reqKey(u,r));if(q){q.dropTests++;if(!ok)q.dropDenied++}\n}\nglobalThis.__capSource=(w,u,r,haul,ok)=>{\n const q=requests.get(reqKey(u,r));if(q){q.sourceTests++;if(!ok){q.sourceDenied++;if(haul<(r===1?6:5))q.closeDenied++}}\n}\nglobalThis.__capWorkEnd=(w,u,r,result,dropOk)=>{\n const id=reqKey(u,r),q=requests.get(id);if(!q)return\n requests.delete(id);const row=rows[q.seat],b=row.work[r]\n b.requests++;b.dropTests+=q.dropTests;b.dropDenied+=q.dropDenied;b.sourceTests+=q.sourceTests;b.sourceDenied+=q.sourceDenied;b.closeSourceDenied+=q.closeDenied\n if(!dropOk)b.noDrop++\n else if(!result)b.noSource++\n else b.chosen++\n if(!result&&q.close>0)b.failedWithNominalClose++\n if(!result&&q.closeDenied>0)b.failedWithObservedCloseDenied++\n if(!result&&closePulse.get(q.seat+':'+r)===w.tick)b.outpostSufficientAndRequestFailed++\n if(!result&&q.close>0&&row.workExamples.length<25)row.workExamples.push(q)\n}\nglobalThis.__capOutpost=(w,p,r,crew,close,threshold)=>{\n if(close>=threshold){rows[p.id].work[r].outpostCloseSufficient++;closePulse.set(p.id+':'+r,w.tick)}\n}\nglobalThis.__capCredit=(p,u,tick)=>{\n const r=u.carry,row=rows[p.id]\n if(!row||u.k!=='worker'||!Number.isInteger(r)||r<0||r>2)return\n row.credit[r]+=u.cargo;row.creditCount[r]++\n const site=plans.get(p.id+':'+u.target)\n if(site){site.credit[r]+=u.cargo;site.firstCredit??=tick}\n const cap=capacity(p),work=workTicks(p,r),source=u.source,drop=u.target,old=lastCredit.get(u.id)\n if(Math.abs(u.cargo-cap)>1e-7||!Number.isInteger(source)||source<=0||!Number.isInteger(drop)||drop<=0||u.resource!==r){row.partialOrBonus++;lastCredit.delete(u.id);return}\n row.fullCount[r]++\n lastCredit.set(u.id,{seat:p.id,r,source,drop,cap,work,tick})\n if(!old)return\n if(old.r!==r||old.source!==source||old.drop!==drop||old.cap!==cap||old.work!==work){row.changedCycle++;return}\n const dt=tick-old.tick;if(dt<work||dt>1200){row.invalidCycle++;return}\n row.validCycles[r]++;row.cycleOverhead[r].push(dt-work)\n}\nfunction continuity(w){\n for(const [id,c] of lastCredit){\n  const u=w.ids[id],p=w.players[c.seat]\n  if(!u||u.hp<=0||u.inside||u.i!==c.seat||!['gather','return'].includes(u.job)||u.resource!==c.r||u.source!==c.source||u.defending||u.fled>w.tick||capacity(p)!==c.cap||workTicks(p,c.r)!==c.work){\n   rows[c.seat].interruptedCycle++;lastCredit.delete(id)\n  }\n }\n}\nfunction quant(a){const b=a.slice().sort((x,y)=>x-y);return b.length?{n:b.length,median:b[Math.floor((b.length-1)*.5)],p90:b[Math.floor((b.length-1)*.9)],max:b.at(-1)}:{n:0,median:null,p90:null,max:null}}\nwhile(w.tick<ticks&&w.win===-1){\n w.step();w.results.record(w);continuity(w)\n if(w.tick%600===0){\n  for(const p of w.players){const row=rows[p.id];observePlans(w,p,row)\n   const own=w.owned.filter(o=>o.i===p.id&&o.hp>0),rr=w.results.rows[p.id],models=['hq','townCenter','farm','field','lumber','mine','market','port','oil','refinery','university']\n   const official={tick:w.tick,dead:!!p.dead,liveScore:scores(w,p.id).reduce((a,b)=>a+b,0),rawInvestment:w.worth(p),exitScore:rr.total??null,exit:rr.end===undefined?null:{tick:rr.end,workers:rr.workers,pop:rr.pop,era:rr.era},workers:own.filter(o=>o.k==='worker').length,pop:p.used,pending:p.pending,cap:p.cap,era:p.era,studies:Object.values(p.tech).filter(Boolean).length,stock:p.stock.slice(),spend:p.record?.spent??null,income:rr.income.slice(),productive:models.map(k=>own.filter(o=>o.k===k&&!o.build&&!o.plan).length),active:!!(!p.dead?p.mind?.op:null),missions:new Set(!p.dead&&Array.isArray(p.mind?.missions)?p.mind.missions:[]).size}\n   row.samples.push({tick:w.tick,stock:p.stock.slice(),raw:p.delivered?.slice()||z(),actualIncome:w.results.rows[p.id].income.slice(),score:w.worth(p),used:p.used,pending:p.pending,workers:w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0).length,\n    completedDepots:[0,1,2].map(r=>w.owned.filter(o=>o.i===p.id&&o.hp>0&&!o.build&&dropFor({i:p.id,carry:r},o)).length),official})\n  }\n  console.error(w.tick)\n }\n}\nfor(const p of w.players){const row=rows[p.id];observePlans(w,p,row);row.planPending=row.plans.filter(e=>e.completeTick===null&&e.lostTick===null).length;row.cycleOverhead=row.cycleOverhead.map(quant)}\nconst sha=b=>createHash('sha256').update(b).digest('hex'),first=encode(w),second=encode(w)\nif(worldPath)writeFileSync(worldPath,second)\nconsole.log(JSON.stringify({name:maps[map],seats,seed,size,ticks:w.tick,firstDigest:sha(first),digest:sha(second),rows}))\n"
const cases={
 'coast-smoke':{map:0,seats:2,seed:41,size:3,ticks:3600,prior:null},
 coast:{map:0,seats:2,seed:41,size:3,ticks:7200,prior:'adcf5ed9bd84822bd9f92e1eb59d1865a83aba3f8f8c6faf700ccac692723247'},
 caribbean:{map:15,seats:8,seed:731,size:5,ticks:3600,prior:'c2bd6cbd9098672c41524f888b86c5abe9135b38835a82b9b30eef3643c3b249'},
 gaul:{map:17,seats:12,seed:321,size:5,ticks:3600,prior:'2c8abe3fcd1aa130d87a182c444cc03ec8475a3566198e84dc25a33359617231'}
}
const [caseName,enginePath,policy='candidate']=process.argv.slice(2)
assert(caseName==='coast'&&policy==='candidate','One approved full Coast candidate observation only')
const spec=cases[caseName]
assert(spec&&enginePath,'Expected fixed case and exact frozen engine directory')
assert.equal(process.version,'v22.17.0')
const root=mkdtempSync(join(tmpdir(),'aon-capacity-'))
const expected={city:policy==='candidate'?'871cc627ec22aec2c513f2ae09e8e557bbd7db8d':'de498866dfba58b0b1796680d7844ddeb9001c7b',commander:'2d99d6473817d773abca0c3567b1b992797e9912',sim:'0ce08f6e6fa5e7df451aa96b118f9693aa54b7f6',economy:'090092ee2c4c128821db12069f60ea4ff53e4a00'}
function blob(bytes){return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}
function patch(path,replacements){
 let source=readFileSync(path,'utf8')
 for(const [before,after] of replacements){
  assert.equal(source.split(before).length,2,'Exact original observer insertion required: '+path)
  source=source.replace(before,after)
 }
 writeFileSync(path,source)
}
function prepare(mode){
 const dir=join(root,mode)
 mkdirSync(join(dir,'tools'),{recursive:true})
 cpSync(resolve(enginePath),join(dir,'engine'),{recursive:true})
 for(const [file,sha] of Object.entries(expected))assert.equal(blob(readFileSync(join(dir,'engine',file+'.mjs'))),sha)
 if(policy==='candidate')assert.equal(blob(readFileSync(join(dir,'engine','civilian_productive_crew.mjs'))),'9382828d0af716a81350488a3d9a2a8fe214e71e')
 writeFileSync(join(dir,'tools','latent.mjs'),observerSource)
 if(mode==='observed'){
  patch(join(dir,'engine','commander.mjs'),[
   [" staging(w,p,m,s)\n runCity(w,p,m,s)\n raiseForces(w,p,m,s)"," staging(w,p,m,s)\n globalThis.__capPulse?.(w,p,m,s)\n globalThis.__capStage?.(w,p,'city')\n runCity(w,p,m,s)\n globalThis.__capStage?.(w,p,'outside')\n raiseForces(w,p,m,s)"]
  ])
  patch(join(dir,'engine','sim.mjs'),[
   [" idle(u){\n abilityOrders.clear(u)"," idle(u){\n globalThis.__capIdle?.(this,u)\n abilityOrders.clear(u)"]
  ])
  patch(join(dir,'engine','economy.mjs'),[
   [" p.loads[tick%(60*T)*3+r]+=u.cargo"," globalThis.__capCredit?.(p,u,tick)\n p.loads[tick%(60*T)*3+r]+=u.cargo"]
  ])
  patch(join(dir,'engine','city.mjs'),[
   policy==='frozen'?[" const reach=u=>buildDistance(site,u.x,u.y)\n return s.hands.filter(u=>!s.hired.has(u.id)&&(!localContinuity(w,w.players[u.i])||!u.route.length)&&access(w,u,site,buildDistance))\n  .map(u=>[reach(u)+(u.job==='idle'?-4:0)+laborPenalty(w,u,kind),u])\n  .sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id).slice(0,most).map(a=>a[1])"," const reach=u=>buildDistance(site,u.x,u.y)\n const ranked=s.hands.filter(u=>!s.hired.has(u.id)&&(!localContinuity(w,w.players[u.i])||!u.route.length)&&access(w,u,site,buildDistance))\n  .map(u=>[reach(u)+(u.job==='idle'?-4:0)+laborPenalty(w,u,kind),u])\n  .sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id)\n globalThis.__capBuilderQuote?.(w,s,site,kind,most,ranked)\n return ranked.slice(0,most).map(a=>a[1])"]:["  .sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id)\n return productive?productiveCrew(w,productive,ranked,most,T):ranked.slice(0,most).map(a=>a[1])","  .sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id)\n globalThis.__capBuilderQuote?.(w,s,site,kind,most,ranked)\n return productive?productiveCrew(w,productive,ranked,most,T):ranked.slice(0,most).map(a=>a[1])"],
   [" if(!crew.length)return false\n const delayed="," if(!crew.length)return false\n globalThis.__capPlanBegin?.(w,p,m,s,k,spot,crew,critical)\n const delayed="],
   ["  w.command(p.id,{kind:'build',ids:(immediate.length?immediate:delayed).map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100,queue:!immediate.length})\n  const site=","  w.command(p.id,{kind:'build',ids:(immediate.length?immediate:delayed).map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100,queue:!immediate.length})\n  globalThis.__capPlanEnd?.(w,p,m,s,k)\n  const site="],
   ["  w.command(p.id,{kind:'build',ids:crew.map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100})\n  if(!crew.some(u=>u.job==='build'))return false","  w.command(p.id,{kind:'build',ids:crew.map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100})\n  globalThis.__capPlanEnd?.(w,p,m,s,k)\n  if(!crew.some(u=>u.job==='build'))return false"],
   ["  w.order(u,a.x,a.y,a);s.hired.add(u.id);jobs++;covered.add(a.id)","  globalThis.__capUpkeepBegin?.(w,p,m,s,a,u)\n  w.order(u,a.x,a.y,a)\n  globalThis.__capUpkeepEnd?.(w,p,m,s,a,u)\n  s.hired.add(u.id);jobs++;covered.add(a.id)"],
   [" function workSite(u,r,rawOnly=false){\n  if(!drops[r].some(d=>access(w,u,d)))return null"," function workSite(u,r,rawOnly=false){\n  globalThis.__capWorkStart?.(w,p,m,s,u,r,drops[r])\n  const dropOk=drops[r].some(d=>{const ok=access(w,u,d);globalThis.__capDrop?.(w,u,r,ok);return ok})\n  if(!dropOk){globalThis.__capWorkEnd?.(w,u,r,false,false);return null}"],
   ["   if(rank<score&&(renewing||sourceFor(u,a,r))&&!risky(m,a)&&access(w,u,a)){best=a;score=rank}","   if(rank<score&&(renewing||sourceFor(u,a,r))&&!risky(m,a)){const ok=access(w,u,a);globalThis.__capSource?.(w,u,r,haul,ok);if(ok){best=a;score=rank}}"],
   ["  return best?{a:best,rank:score}:null","  globalThis.__capWorkEnd?.(w,u,r,!!best,true)\n  return best?{a:best,rank:score}:null"],
   [" if(close>=(r===1?crew*1.5:Math.ceil(crew/5)))return"," globalThis.__capOutpost?.(w,p,r,crew,close,r===1?crew*1.5:Math.ceil(crew/5))\n if(close>=(r===1?crew*1.5:Math.ceil(crew/5)))return"]
  ])
 }
 return dir
}
function run(mode){
 const dir=prepare(mode),world=join(dir,'final.world')
 const out=spawnSync(process.execPath,[join(dir,'tools','latent.mjs'),spec.map,spec.seats,spec.seed,spec.size,spec.ticks,world],{
  env:{...process.env,CIVS:'none'},encoding:'utf8',timeout:1200000,maxBuffer:64*1024*1024})
 if(out.stderr)process.stderr.write(mode+' '+out.stderr)
 if(out.error)throw out.error
 assert.equal(out.status,0)
 const report=JSON.parse(out.stdout.trim().split('\n').at(-1))
 assert.equal(report.ticks,spec.ticks)
 return {report,bytes:readFileSync(world)}
}
function graphEqual(x,y){
 const seenX=new Map(),seenY=new Map(),stack=[[x,y]]
 while(stack.length){
  const [a,b]=stack.pop()
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object'){assert(Object.is(a,b),'Primitive graph mismatch');continue}
  if(seenX.has(a)||seenY.has(b)){assert(seenX.get(a)===b&&seenY.get(b)===a,'Graph reference mismatch');continue}
  seenX.set(a,b);seenY.set(b,a)
  assert.equal(Object.prototype.toString.call(a),Object.prototype.toString.call(b))
  if(ArrayBuffer.isView(a)){
   assert(ArrayBuffer.isView(b));assert.equal(a.constructor.name,b.constructor.name);assert.equal(a.byteLength,b.byteLength)
   assert(Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength)),'Typed bytes mismatch');continue
  }
  if(a instanceof ArrayBuffer){assert(Buffer.from(a).equals(Buffer.from(b)));continue}
  if(a instanceof Date){assert(Object.is(a.getTime(),b.getTime()));continue}
  if(a instanceof Map){assert.equal(a.size,b.size);const aa=[...a],bb=[...b];for(let i=aa.length-1;i>=0;i--){stack.push([aa[i][1],bb[i][1]],[aa[i][0],bb[i][0]])}continue}
  if(a instanceof Set){assert.equal(a.size,b.size);const aa=[...a],bb=[...b];for(let i=aa.length-1;i>=0;i--)stack.push([aa[i],bb[i]]);continue}
  const ka=Object.keys(a),kb=Object.keys(b);assert.deepEqual(ka,kb,'Ordered own keys mismatch')
  if(Array.isArray(a))assert.equal(a.length,b.length)
  for(let i=ka.length-1;i>=0;i--)stack.push([a[ka[i]],b[kb[i]]])
 }
 return seenX.size
}
function receipts(report){
 return report.rows.map(r=>({seat:r.seat,samples:r.samples.map(({window,market,...game})=>game)}))
}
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

try{
 const observed=run('observed'),actual=observed.report.rows
 assert(actual.some(r=>r.planCivilian>0&&r.creditCount.some(n=>n>0)),'Actual paid sites and cargo required')
 console.log('AON_CREW_FULL_RESULT_START coast')
 console.log(JSON.stringify({caseName,policy,spec,state:{observedFirst:observed.report.firstDigest,observedSecond:observed.report.digest,...digestGraph(observed.bytes)},rows:actual}))
 console.log('AON_CREW_FULL_RESULT_END coast')
}finally{rmSync(root,{recursive:true,force:true})}
