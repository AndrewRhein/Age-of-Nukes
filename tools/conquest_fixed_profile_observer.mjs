// QA-only actual game observer: exact frozen engine remains unchanged.
import assert from 'node:assert/strict'
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {deserialize} from 'node:v8'
import {createHash} from 'node:crypto'
const observerSource = "// Read-only actual game critical-path observer; observations are external to the World.\nimport {World,maps,types} from '../engine/sim.mjs'\nimport {Results} from '../engine/results.mjs'\nimport {encode} from '../engine/save.mjs'\nimport {price} from '../engine/roster.mjs'\nimport {CIVILIAN_SITES} from '../engine/civilian_continuity.mjs'\nimport {scores} from '../engine/investment.mjs'\nimport {createHash} from 'node:crypto'\nimport {writeFileSync} from 'node:fs'\nconst [map=0,seats=2,seed=41,size=3,ticks=3600]=process.argv.slice(2).map(Number)\nconst worldPath=process.argv[7]\nconst w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map,size,seed,hard:true,peace:false,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})\nw.results=new Results(w)\nconst civicQueue=k=>k==='worker'||k==='ind'||k==='avi'||k==='tools'||(types[k]?.program&&[0,1,2].includes(types[k].resource))\nconst civicSite=k=>CIVILIAN_SITES.has(k)||k==='hq'||k==='townCenter'\nconst rows=w.players.map(p=>({seat:p.id,pulses:0,develop:{},agenda:{},queue:{},activePlans:[],planPaid:[],queuePaid:[],episodes:[],samples:[],profilePulses:{},extras:{},market:{},freight:{returns:0,received:0},tax:0,profilePaid:[],freightPaid:[],merchantPaid:{}}))\nconst open=rows.map(()=>new Map),planMap=new Map,queueMap=new Map,building=new Map,extraNow=new Map,freightNow=new Map,merchantNow=new Map\nconst plus=(obj,k,n=1)=>obj[k]=(obj[k]||0)+n\nconst episode=(p,key,tick,data={})=>{\n const m=open[p.id],old=m.get(key)\n if(old&&tick-old.last<=20){if(tick>old.last)old.pulses++;old.last=tick;if(data.capPlans)old.capPlans=[...new Set([...(old.capPlans||[]),...data.capPlans])];return old}\n const e={key,first:tick,last:tick,pulses:1,...data};m.set(key,e);rows[p.id].episodes.push(e);return e\n}\nfunction planRecord(p,a,tick,source){\n if(!a||!a.id||!civicSite(a.k)||!a.build||a.ghost)return null\n const key=p.id+':'+a.id\n if(planMap.has(key))return planMap.get(key)\n const e={id:a.id,k:a.k,source,paidTick:source==='paid'?tick:null,firstSeen:tick,initialBuild:a.build,lastBuild:a.build,firstWork:null,completed:null,lost:null,sampledUnassigned:0,sampledAssigned:0,sampledNoProgress:0,sampledProgress:0,lastTick:null}\n planMap.set(key,e);rows[p.id].activePlans.push(e);return e\n}\nfunction observe(w,p,m,s){\n const row=rows[p.id],assigned=new Map\n for(const u of s.workers)if(u.job==='build'&&u.target)plusMap(assigned,u.target)\n for(const a of s.sites)if(civicSite(a.k)&&a.build&&a.id)planRecord(p,a,w.tick,'observed')\n for(const e of row.activePlans){\n  if(e.completed!==null||e.lost!==null)continue\n  const a=w.ids[e.id]\n  if(!a||a.hp<=0||a.i!==p.id){e.lost=w.tick;continue}\n  if(!a.build){e.completed=w.tick;continue}\n  if(a.build<e.initialBuild&&e.firstWork===null)e.firstWork=w.tick\n  if(e.lastTick!==null&&w.tick-e.lastTick===20){\n   if(assigned.has(a.id))e.sampledAssigned++;else e.sampledUnassigned++\n   if(a.build<e.lastBuild)e.sampledProgress++;else e.sampledNoProgress++\n  }\n  e.lastTick=w.tick;e.lastBuild=a.build\n }\n}\nfunction plusMap(map,id){map.set(id,(map.get(id)||0)+1)}\nglobalThis.__cpPulse=(w,p,m,s)=>{const row=rows[p.id];row.pulses++;plus(row.profilePulses,String(m.economy??0)+':'+String(m.conquestProfile??0));observe(w,p,m,s)}\nglobalThis.__cpDevelop=(w,p,m,s,label,jobs=null,most=null)=>{\n const row=rows[p.id];plus(row.develop,label)\n if(label==='slot-full'||label==='no-empty-hands'){\n  const dur=s.sites.filter(a=>a.id&&a.build&&civicSite(a.k)).map(a=>a.id).sort((a,b)=>a-b)\n  episode(p,label,w.tick,{workers:s.workers.length,hands:s.hands.length,jobs,most,plans:dur})\n }\n}\nglobalThis.__cpAgenda=(w,p,m,s,v,label)=>{\n if(!civicSite(v.k))return\n const row=rows[p.id];plus(row.agenda,label+':'+v.k)\n if(v.economyExtra)plus(row.extras,label+':'+v.k)\n if(label==='funded-attempt'){if(v.economyExtra)extraNow.set(p.id,{tick:w.tick,k:v.k});else extraNow.delete(p.id)}\n if(label==='no-lot'||label==='no-crew')extraNow.delete(p.id)\n if(label==='slot-break'||label==='urgent-skip'||label==='no-lot'||label==='no-crew'){\n  episode(p,'agenda:'+label+':'+v.k,w.tick,{kind:v.k,mandatory:!!v.must,workers:s.workers.length,room:p.cap-p.used-p.pending})\n }\n}\nglobalThis.__cpBuildBegin=(w,p,m,s,k,spot,crew)=>{\n if(!civicSite(k))return\n building.set(p.id,{k,stock:p.stock.slice(),owned:w.owned.length,tick:w.tick,crew:crew.map(u=>u.id),extra:extraNow.get(p.id)?.tick===w.tick&&extraNow.get(p.id)?.k===k,freight:freightNow.get(p.id)?.tick===w.tick&&k==='market'})\n}\nglobalThis.__cpBuildEnd=(w,p,m,s,k)=>{\n const b=building.get(p.id);if(!b||b.k!==k)return\n building.delete(p.id);extraNow.delete(p.id)\n const a=w.owned.slice(b.owned).find(o=>o.i===p.id&&o.k===k&&o.hp>0&&o.build),quote=price(p,k),actual=b.stock.map((x,i)=>x-p.stock[i])\n if(!a||!quote.every((v,i)=>Math.abs(v-(actual[i]||0))<1e-7))return\n const e=planRecord(p,a,w.tick,'paid');if(e){e.crew=b.crew;e.quote=quote.slice();rows[p.id].planPaid.push(e.id);if(b.extra)rows[p.id].profilePaid.push({id:e.id,k,tick:w.tick,quote:e.quote.slice()});if(b.freight)rows[p.id].freightPaid.push({id:e.id,k,tick:w.tick,quote:e.quote.slice(),workers:freightNow.get(p.id).workers,age:freightNow.get(p.id).age});}\n}\nglobalThis.__profileFreight=(w,p,m,s,on)=>{if(on)freightNow.set(p.id,{tick:w.tick,workers:s.workers.length,age:s.age});else freightNow.delete(p.id)}\nglobalThis.__profileMerchantChoice=(w,p,reason,what)=>merchantNow.set(p.id,{tick:w.tick,reason,what})\nglobalThis.__profileMarket=(w,p,what,before)=>{\n const marker=merchantNow.get(p.id);merchantNow.delete(p.id)\n const delta=p.stock.map((v,i)=>v-before[i]);if(!delta.some(v=>v!==0))return\n const x=rows[p.id].market[what]??={count:0,delta:[0,0,0,0,0]};x.count++;for(let i=0;i<delta.length;i++)x.delta[i]+=delta[i]\n if(marker?.tick===w.tick&&marker.what===what){const y=rows[p.id].merchantPaid[marker.reason+':'+what]??={count:0,delta:[0,0,0,0,0]};y.count++;for(let i=0;i<delta.length;i++)y.delta[i]+=delta[i]}\n}\nglobalThis.__profileFreightCredit=(w,id,amount)=>{const x=rows[id].freight;if(x&&amount>0){x.returns++;x.received+=amount}}\nglobalThis.__profileTax=(p,earned)=>{rows[p.id].tax+=earned}\nglobalThis.__cpQueue=(w,p,m,s,a,k,label)=>{\n if(!civicQueue(k))return\n const row=rows[p.id];plus(row.queue,k+':'+label)\n const facility=a?.id??null\n if(label==='cap'){\n  const capPlans=s.sites.filter(x=>x.id&&x.build&&!x.ghost&&(types[x.k]?.capacity||0)>0).map(x=>x.id).sort((a,b)=>a-b)\n  const room=p.cap-p.used-p.pending,reason=p.used+p.pending+(types[k].pop||1)>m.limit?'limit':'live-cap'\n  episode(p,'queue:'+k+':cap:'+reason+':'+facility,w.tick,{k,facility,room,reason,cap:p.cap,limit:m.limit,capPlans})\n }else if(label==='busy'||label==='site'){\n  const head=a?.q?.[0],pending=s.sites.filter(x=>x.id&&x.build&&!x.ghost&&(x.k==='hq'||x.k==='townCenter'||x.k===types[k]?.facility)).map(x=>x.id)\n  episode(p,'queue:'+k+':'+label+':'+facility,w.tick,{k,facility,headLeft:head?.left??null,headSerial:head?.serial??null,pending})\n }else if(label==='bank'){\n  episode(p,'queue:'+k+':bank:'+facility,w.tick,{k,facility})\n }\n}\nglobalThis.__cpQueuePaid=(w,p,a,k)=>{\n if(!civicQueue(k))return\n const q=a.q.at(-1);if(!q||q.k!==k||!Number.isInteger(q.serial)||!q.paid)return\n const e={k,facility:a.id,serial:q.serial,tick:w.tick,quote:q.paid.slice(),left:q.left,completed:null}\n queueMap.set(p.id+':'+a.id+':'+q.serial,e);rows[p.id].queuePaid.push(e)\n}\nglobalThis.__cpQueueComplete=(w,p,a,q)=>{\n const e=queueMap.get(p.id+':'+a.id+':'+q.serial);if(e&&e.facility===a.id)e.completed=w.tick\n}\nwhile(w.tick<ticks&&w.win===-1){\n w.step();w.results.record(w)\n if(w.tick%600===0)for(const p of w.players){\n const row=rows[p.id],own=w.owned.filter(o=>o.i===p.id&&o.hp>0),rr=w.results.rows[p.id],models=['hq','townCenter','farm','field','lumber','mine','market','port','oil','refinery','university']\n row.samples.push({tick:w.tick,dead:!!p.dead,liveScore:scores(w,p.id).reduce((a,b)=>a+b,0),rawInvestment:w.worth(p),exitScore:rr.total??null,exit:rr.end===undefined?null:{tick:rr.end,workers:rr.workers,pop:rr.pop,era:rr.era},workers:own.filter(o=>o.k==='worker').length,pop:p.used,pending:p.pending,cap:p.cap,era:p.era,studies:Object.values(p.tech).filter(Boolean).length,stock:p.stock.slice(),spend:p.record?.spent??null,income:rr.income.slice(),productive:models.map(k=>own.filter(o=>o.k===k&&!o.build&&!o.plan).length),active:!!(!p.dead?p.mind?.op:null),missions:new Set(!p.dead&&Array.isArray(p.mind?.missions)?p.mind.missions:[]).size})\n }\n}\nfor(const p of w.players)for(const e of rows[p.id].activePlans){\n if(e.completed!==null||e.lost!==null)continue\n const a=w.ids[e.id];if(!a||a.hp<=0||a.i!==p.id)e.lost=w.tick;else if(!a.build)e.completed=w.tick\n}\nfor(const p of w.players){\n const row=rows[p.id],summary={}\n for(const e of row.episodes){\n  const group=e.key.split(':').slice(0,e.key.startsWith('queue:')?3:e.key.startsWith('agenda:')?2:1).join(':')\n  const g=summary[group]??={episodes:0,pulses:0,longest:0};g.episodes++;g.pulses+=e.pulses;g.longest=Math.max(g.longest,e.last-e.first+20)\n  if(e.reason==='live-cap'){\n   e.planCompletion=(e.capPlans||[]).map(id=>{const plan=planMap.get(p.id+':'+id);return {id,k:plan?.k??null,paidTick:plan?.paidTick??null,completed:plan?.completed??null,lost:plan?.lost??null}})\n   e.nextPaid=row.queuePaid.find(q=>q.k===e.k&&q.tick>=e.last&&q.tick<=e.last+40)?.tick??null\n  }\n }\n row.episodeSummary=summary\n // Keep every otherwise-feasible population episode and bounded long\n // examples of all other categories; totals above retain all observations.\n const caps=row.episodes.filter(e=>e.reason==='live-cap'||e.reason==='limit')\n const other=row.episodes.filter(e=>!e.reason).sort((a,b)=>b.pulses-a.pulses||a.first-b.first).slice(0,24)\n row.episodes=[...caps,...other]\n}\nconst sha=b=>createHash('sha256').update(b).digest('hex'),first=encode(w),second=encode(w)\nif(worldPath)writeFileSync(worldPath,second)\nconsole.log(JSON.stringify({name:maps[map],seats,seed,size,ticks:w.tick,firstDigest:sha(first),digest:sha(second),rows}))\n"
const cases={
 coast:{map:0,seats:2,seed:41,size:3,ticks:3600},
 caribbean:{map:15,seats:8,seed:731,size:5,ticks:3600},
 gaul:{map:17,seats:12,seed:321,size:5,ticks:3600}
}
const [caseName,enginePath,policy]=process.argv.slice(2),spec=cases[caseName]
assert(caseName==='coast'&&['builder','merchant'].includes(policy))
assert(spec&&enginePath,'Expected fixed case and exact frozen engine directory')
assert.equal(process.version,'v22.17.0')
const root=mkdtempSync(join(tmpdir(),'aon-critical-path-'))
const expected={city:'de498866dfba58b0b1796680d7844ddeb9001c7b',commander:policy==='builder'?'21b6b38ffc26bffdb81aa580af66b6eb2e196fa9':'22a0864f1a3cbc961805d03eb79bb515f93a6f4b',sim:'0ce08f6e6fa5e7df451aa96b118f9693aa54b7f6',forces:'644e38bd92a7f2f4e3dd64902eb0968c0fedd0a0'}
function blob(bytes){return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}
function patch(path,replacements){
 let source=readFileSync(path,'utf8')
 for(const [before,after] of replacements){
  assert.equal(source.split(before).length,2,'Exact original observer insertion required: '+path+' '+before.slice(0,80))
  source=source.replace(before,after)
 }
 writeFileSync(path,source)
}
function prepare(mode){
 const dir=join(root,mode)
 mkdirSync(join(dir,'tools'),{recursive:true})
 cpSync(resolve(enginePath),join(dir,'engine'),{recursive:true})
 for(const [file,sha] of Object.entries(expected))assert.equal(blob(readFileSync(join(dir,'engine',file+'.mjs'))),sha)
 writeFileSync(join(dir,'tools','latent.mjs'),observerSource)
 if(mode==='observed'){
  patch(join(dir,'engine','commander.mjs'),[[" staging(w,p,m,s)\n runCity(w,p,m,s)"," staging(w,p,m,s)\n globalThis.__cpPulse?.(w,p,m,s)\n runCity(w,p,m,s)"]])
  patch(join(dir,'engine','city.mjs'),[[" if(!crew.length)return false\n const delayed="," if(!crew.length){globalThis.__cpAgenda?.(w,p,m,s,{k,must:critical},'no-crew');return false}\n globalThis.__cpBuildBegin?.(w,p,m,s,k,spot,crew)\n const delayed="],["  w.command(p.id,{kind:'build',ids:(immediate.length?immediate:delayed).map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100,queue:!immediate.length})\n  const site=","  w.command(p.id,{kind:'build',ids:(immediate.length?immediate:delayed).map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100,queue:!immediate.length})\n  globalThis.__cpBuildEnd?.(w,p,m,s,k)\n  const site="],["  w.command(p.id,{kind:'build',ids:crew.map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100})\n  if(!crew.some(u=>u.job==='build'))return false","  w.command(p.id,{kind:'build',ids:crew.map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100})\n  globalThis.__cpBuildEnd?.(w,p,m,s,k)\n  if(!crew.some(u=>u.job==='build'))return false"],["export function develop(w,p,m,s){\n if(!s.hands.length)return","export function develop(w,p,m,s){\n globalThis.__cpDevelop?.(w,p,m,s,'called')\n if(!s.hands.length){globalThis.__cpDevelop?.(w,p,m,s,'no-empty-hands');return}"],[" const urgent=jobs()>=most\n if(!urgent&&recoverHousing"," const initialJobs=jobs(),urgent=initialJobs>=most\n globalThis.__cpDevelop?.(w,p,m,s,urgent?'slot-full':'slot-available',initialJobs,most)\n if(!urgent&&recoverHousing"],["  if(raised>=(s.workers.length>30?3:2)||jobs()>=most+(urgent?2:0))break\n  if(urgent&&!v.must)continue","  if(raised>=(s.workers.length>30?3:2)||jobs()>=most+(urgent?2:0)){globalThis.__cpAgenda?.(w,p,m,s,v,'slot-break');break}\n  if(urgent&&!v.must){globalThis.__cpAgenda?.(w,p,m,s,v,'urgent-skip');continue}"],["  if(requirement(p,types[v.k],types)||types[v.k].age>p.era)continue","  if(requirement(p,types[v.k],types)||types[v.k].age>p.era){globalThis.__cpAgenda?.(w,p,m,s,v,'prerequisite');continue}"],["  if(!affordable(p,v.k,basic?null:purse)){","  if(!affordable(p,v.k,basic?null:purse)){\n   globalThis.__cpAgenda?.(w,p,m,s,v,'funding')"],["  let spot=v.exact||(v.crops?plot(w,p,m,s):lot(w,p,m,s,v.k,v.at,v.lo,v.hi,v))","  globalThis.__cpAgenda?.(w,p,m,s,v,'funded-attempt')\n  let spot=v.exact||(v.crops?plot(w,p,m,s):lot(w,p,m,s,v.k,v.at,v.lo,v.hi,v))"],["  if(!spot||!raise(w,p,m,s,v.k,spot,v.must)){","  if(!spot)globalThis.__cpAgenda?.(w,p,m,s,v,'no-lot')\n  if(!spot||!raise(w,p,m,s,v.k,spot,v.must)){"],["  raised++\n }\n}\n\n// Wells","  globalThis.__cpAgenda?.(w,p,m,s,v,'reported-accepted')\n  raised++\n }\n}\n\n// Wells"],[" const place=(at,lo,hi,options)=>{\n  const spot=lot(w,p,m,s,'market',at,lo,hi,options)\n  return spot&&raise(w,p,m,s,'market',spot)?w.owned.at(-1).id:0\n }"," const place=(at,lo,hi,options)=>{\n  const spot=lot(w,p,m,s,'market',at,lo,hi,options)\n  globalThis.__profileFreight?.(w,p,m,s,true)\n  const actual=spot&&raise(w,p,m,s,'market',spot)?w.owned.at(-1).id:0\n  globalThis.__profileFreight?.(w,p,m,s,false)\n  return actual\n }"],[" const trade=what=>{w.command(p.id,{kind:'up',ids:[market.id],what})}"," const trade=what=>{const before=p.stock.slice();w.command(p.id,{kind:'up',ids:[market.id],what});globalThis.__profileMarket?.(w,p,what,before)}"],["if(m.economy===MERCHANT&&p.stock[0]<80&&p.stock[TAX]-quote(w.market,0).buy>=cushion&&w.market.price[0]<BASE[0]*2.2){trade('buy0');continue}","if(m.economy===MERCHANT&&p.stock[0]<80&&p.stock[TAX]-quote(w.market,0).buy>=cushion&&w.market.price[0]<BASE[0]*2.2){globalThis.__profileMerchantChoice?.(w,p,'food-first','buy0');trade('buy0');continue}"],["  if(short){trade('buy'+short.r);continue}","  if(short){if(m.economy===MERCHANT&&p.stock[short.r]>=Math.max(m.hold?.[short.r]||0,short.r===3?p.era&&s.done.mill?180:0:m.want[short.r]*.3))globalThis.__profileMerchantChoice?.(w,p,'above-normal-shortage','buy'+short.r);trade('buy'+short.r);continue}"]])
  patch(join(dir,'engine','forces.mjs'),[["  if(!a||a.hp<=0||a.build||a.q.length>depth)return false","  if(!a||a.hp<=0||a.build){globalThis.__cpQueue?.(w,p,m,s,a,k,'site');return false}\n  if(a.q.length>depth){globalThis.__cpQueue?.(w,p,m,s,a,k,'busy');return false}"],["  if(!d||requirement(p,d,types)||!affordable(p,k,reserve))return false","  if(!d||requirement(p,d,types)){globalThis.__cpQueue?.(w,p,m,s,a,k,'prerequisite');return false}\n  if(!affordable(p,k,reserve)){globalThis.__cpQueue?.(w,p,m,s,a,k,'bank');return false}"],["  if(d.tech&&(p.tech[k]||queued.has(k)))return false","  if(d.tech&&(p.tech[k]||queued.has(k))){globalThis.__cpQueue?.(w,p,m,s,a,k,'already-paid');return false}"],["  if(!d.tech&&(p.used+p.pending+(d.pop||1)+held>p.cap||p.used+p.pending+(d.pop||1)+held>m.limit))return false","  if(!d.tech&&(p.used+p.pending+(d.pop||1)+held>p.cap||p.used+p.pending+(d.pop||1)+held>m.limit)){globalThis.__cpQueue?.(w,p,m,s,a,k,'cap');return false}"],["  if(a.q.length===before)return false\n  queued.add(k);","  if(a.q.length===before){globalThis.__cpQueue?.(w,p,m,s,a,k,'authority-denied');return false}\n  globalThis.__cpQueue?.(w,p,m,s,a,k,'paid')\n  globalThis.__cpQueuePaid?.(w,p,a,k)\n  queued.add(k);"]])
  patch(join(dir,'engine','sim.mjs'),[[" const receipt=u.q.shift()\n if(receipt.heroModel"," const receipt=u.q.shift()\n globalThis.__cpQueueComplete?.(this,p,u,receipt)\n if(receipt.heroModel"],["  p.stock[MONEY]+=earned;p.record.income+=earned","  p.stock[MONEY]+=earned;p.record.income+=earned\n  globalThis.__profileTax?.(p,earned)"]])
  patch(join(dir,'engine','trade.mjs'),[["   w.players[u.i].stock[2]+=t.load","   w.players[u.i].stock[2]+=t.load\n   globalThis.__profileFreightCredit?.(w,u.i,t.load)"]])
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
 return report.rows.map(r=>({seat:r.seat,samples:r.samples}))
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
 const frozen=run('pristine'),observed=run('observed')
 const objects=graphEqual(deserialize(frozen.bytes),deserialize(observed.bytes))
 assert.deepEqual(receipts(frozen.report),receipts(observed.report))
 assert(observed.report.rows.some(r=>r.pulses>0&&r.planPaid.length>0&&r.queuePaid.length>0),'Actual paid construction and queue required')
 assert(observed.report.rows.every(r=>r.profilePulses[(policy==='builder'?'1':'3')+':'+(policy==='builder'?'1':'3')]===r.pulses),'Fixed profile active on every ordinary pulse')
 assert(observed.report.rows.some(r=>policy==='builder'?r.profilePaid.length:r.profilePaid.length||r.freightPaid.some(f=>f.workers<24)||Object.keys(r.merchantPaid).length),'Actual profile-derived legal receipts required')
 console.log('AON_PROFILE_RESULT_START '+policy)
 console.log(JSON.stringify({caseName,policy,spec,state:{frozenFirst:frozen.report.firstDigest,frozenSecond:frozen.report.digest,observedFirst:observed.report.firstDigest,observedSecond:observed.report.digest,objects,...digestGraph(observed.bytes)},rows:observed.report.rows}))
 console.log('AON_PROFILE_RESULT_END '+policy)
}finally{rmSync(root,{recursive:true,force:true})}
