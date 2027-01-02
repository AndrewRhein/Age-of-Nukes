// QA-only actual game observer: exact frozen engine remains unchanged.
import assert from 'node:assert/strict'
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {deserialize} from 'node:v8'
import {createHash} from 'node:crypto'
const observerSource = "// Read-only actual existing otherwise-legal queue and market observer.\nimport {World,maps,types} from '../engine/sim.mjs'\nimport {Results} from '../engine/results.mjs'\nimport {encode} from '../engine/save.mjs'\nimport {price,QUEUE_LIMIT} from '../engine/roster.mjs'\nimport {requirement} from '../engine/rules.mjs'\nimport {CIVILIAN_STUDIES} from '../engine/civilian_research.mjs'\nimport {createHash} from 'node:crypto'\nimport {writeFileSync} from 'node:fs'\nconst [map=0,seats=2,seed=41,size=3,ticks=3600]=process.argv.slice(2).map(Number)\nconst worldPath=process.argv[7]\nconst w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map,size,seed,hard:true,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1})\nw.results=new Results(w)\nconst zero=()=>[0,0,0,0,0]\nconst blank=()=>({attempts:0,ready:0,bank:0,reserve:0,paid:0,unpaidReady:0,bankGap:zero(),reserveGap:zero(),bankEpisodes:0,reserveEpisodes:0,bankEpisodePaid:0,reserveEpisodePaid:0,paidQuote:zero(),overlapOtherAfterBlocked:0,overlapQuote:zero()})\nconst cat=k=>k==='worker'?'worker':k==='ind'||k==='avi'?'era':CIVILIAN_STUDIES.includes(k)?'civilianStudy':null\nconst fresh=()=>({worker:blank(),era:blank(),civilianStudy:blank()})\nconst marketBlank=()=>({buy:[0,0,0,0],sell:[0,0,0,0],buyCash:0,sellCash:0,buyCount:[0,0,0,0],sellCount:[0,0,0,0]})\nconst rows=w.players.map(p=>({seat:p.id,total:fresh(),window:fresh(),market:marketBlank(),marketWindow:marketBlank(),samples:[],examples:[],episodes:new Map(),pulse:new Map(),tick:-1}))\nconst add=(to,v)=>{for(let i=0;i<to.length;i++)to[i]+=v[i]||0}\nfunction flush(r){\n if(r.tick<0)return\n for(const e of r.pulse.values())if(e.state==='ready'&&!e.paid){for(const b of [r.total[e.cat],r.window[e.cat]])b.unpaidReady++}\n r.pulse.clear()\n}\nfunction row(p){const r=rows[p.id];if(r.tick!==w.tick){flush(r);r.tick=w.tick}return r}\nfunction valid(w,p,s,a,k,d,depth){\n if(!a||!d||a.hp<=0||a.build||a.q.length>depth||a.q.length>=QUEUE_LIMIT||requirement(p,d,types)||!w.orders(a).includes(k))return false\n if(d.tech)return !p.tech[k]&&!s.own.some(o=>o.q.some(q=>q.k===k))\n return !w.limitReason(p,k)&&p.used+p.pending+(d.pop||1)<=Math.min(p.cap,p.mind.limit)\n}\nglobalThis.__latentTry=(w,p,m,s,a,k,reserve,depth,source)=>{\n const category=cat(k);if(!category)return\n const r=row(p),d=types[k]\n if(!valid(w,p,s,a,k,d,depth))return\n const id=a.id+':'+k\n if(r.pulse.has(id))return\n const quote=price(p,k),stock=p.stock.slice()\n const bank=stock.map((v,i)=>Math.max(0,(quote[i]||0)-v))\n const gap=stock.map((v,i)=>quote[i]?Math.max(0,(quote[i]||0)+(reserve?.[i]||0)-v):0)\n const state=bank.some(Boolean)?'bank':gap.some(Boolean)?'reserve':'ready'\n const e={tick:w.tick,id,cat:category,k,quote:quote.slice(),stock,reserve:reserve?.slice()||null,bank,gap,state,source,paid:false}\n r.pulse.set(id,e)\n for(const b of [r.total[category],r.window[category]]){b.attempts++;b[state]++;if(state==='bank')add(b.bankGap,bank);if(state==='reserve')add(b.reserveGap,gap)}\n const previous=r.episodes.get(id)\n if(state!=='ready'){\n  if(!previous||previous.state!==state||w.tick-previous.tick>20){\n   for(const b of [r.total[category],r.window[category]])b[state+'Episodes']++\n   if(r.examples.length<35)r.examples.push({tick:w.tick,category,k,facility:a.id,stock,quote:quote.slice(),state,bank,gap,want:m.want?.slice()})\n  }\n  r.episodes.set(id,{state,tick:w.tick,cat:category})\n }\n}\nglobalThis.__latentPaid=(w,p,m,s,a,k,q)=>{\n const r=row(p),category=cat(k),id=a.id+':'+k,e=r.pulse.get(id)\n if(category&&q){\n  for(const b of [r.total[category],r.window[category]]){b.paid++;add(b.paidQuote,q.paid)}\n  if(e)e.paid=true\n  const prior=r.episodes.get(id);if(prior&&w.tick-prior.tick<=20){for(const b of [r.total[category],r.window[category]])b[prior.state+'EpisodePaid']++;r.episodes.delete(id)}\n }else if(q){\n  for(const e of r.pulse.values())if(!e.paid&&e.state!=='ready'&&q.paid.some((v,i)=>v>0&&e.gap[i]>0)){\n   for(const b of [r.total[e.cat],r.window[e.cat]]){b.overlapOtherAfterBlocked++;add(b.overlapQuote,q.paid)}\n  }\n }\n}\nglobalThis.__latentMarket=(w,p,m,s,what,before,after)=>{\n const r=row(p),match=/^(buy|sell)([0-3])$/.exec(what);if(!match)return\n const kind=match[1],i=Number(match[2]),amount=kind==='buy'?after[i]-before[i]:before[i]-after[i],cash=kind==='buy'?before[4]-after[4]:after[4]-before[4]\n if(!(amount>0&&cash>0))return\n for(const b of [r.market,r.marketWindow]){b[kind][i]+=amount;b[kind+'Count'][i]++;b[kind+'Cash']+=cash}\n}\nwhile(w.tick<ticks&&w.win===-1){\n w.step();w.results.record(w)\n if(w.tick%600===0){\n  for(const p of w.players){const r=rows[p.id];flush(r);r.samples.push({tick:w.tick,stock:p.stock.slice(),raw:p.delivered?.slice()||zero().slice(0,3),want:p.mind?.want?.slice(),actualIncome:w.results.rows[p.id].income.slice(),score:w.worth(p),used:p.used,pending:p.pending,workers:w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0).length,window:r.window,market:r.marketWindow});r.window=fresh();r.marketWindow=marketBlank()}\n  console.error(w.tick)\n }\n}\nfor(const r of rows){flush(r);delete r.episodes;delete r.pulse}\nconst sha=b=>createHash('sha256').update(b).digest('hex'),first=encode(w),second=encode(w)\nif(worldPath)writeFileSync(worldPath,second)\nconsole.log(JSON.stringify({name:maps[map],seats,seed,size,ticks:w.tick,firstDigest:sha(first),digest:sha(second),rows}))\n"
const cases={
 coast:{map:0,seats:2,seed:41,size:3,ticks:7200,prior:'adcf5ed9bd84822bd9f92e1eb59d1865a83aba3f8f8c6faf700ccac692723247'},
 caribbean:{map:15,seats:8,seed:731,size:5,ticks:3600,prior:'c2bd6cbd9098672c41524f888b86c5abe9135b38835a82b9b30eef3643c3b249'},
 gaul:{map:17,seats:12,seed:321,size:5,ticks:3600,prior:'2c8abe3fcd1aa130d87a182c444cc03ec8475a3566198e84dc25a33359617231'}
}
const [caseName,enginePath]=process.argv.slice(2)
const spec=cases[caseName]
assert(spec&&enginePath,'Expected fixed case and exact frozen engine directory')
assert.equal(process.version,'v22.17.0')
const root=mkdtempSync(join(tmpdir(),'aon-latent-'))
const expected={forces:'644e38bd92a7f2f4e3dd64902eb0968c0fedd0a0',city:'de498866dfba58b0b1796680d7844ddeb9001c7b'}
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
 writeFileSync(join(dir,'tools','latent.mjs'),observerSource)
 if(mode==='observed'){
  patch(join(dir,'engine','forces.mjs'),[
   [" function train(a,k,reserve=hold,depth=0){\n  if(!a||"," function train(a,k,reserve=hold,depth=0){\n  globalThis.__latentTry?.(w,p,m,s,a,k,reserve,depth,'train')\n  if(!a||"],
   ["  if(a.q.length===before)return false\n","  if(a.q.length===before)return false\n  globalThis.__latentPaid?.(w,p,m,s,a,k,a.q.at(-1))\n"],
   [" for(const {a,k} of list.slice(0,4))if(spare(k)&&train(a,k,m.hold,1)){m.studyAt=w.tick+(m.keen?40:90);return}"," for(const {a,k} of list.slice(0,4)){\n  globalThis.__latentTry?.(w,p,m,s,a,k,[0,1,2,3,4].map(r=>(m.hold?.[r]||0)+(m.want[r]??250)*.2),1,'ordinary spare study')\n  if(spare(k)&&train(a,k,m.hold,1)){m.studyAt=w.tick+(m.keen?40:90);return}\n }"]
  ])
  patch(join(dir,'engine','city.mjs'),[
   [" const trade=what=>{w.command(p.id,{kind:'up',ids:[market.id],what})}"," const trade=what=>{const before=p.stock.slice();w.command(p.id,{kind:'up',ids:[market.id],what});globalThis.__latentMarket?.(w,p,m,s,what,before,p.stock)}"]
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
try{
 const pure=run('pure'),observed=run('observed')
 const count=graphEqual(deserialize(pure.bytes),deserialize(observed.bytes))
 assert.deepEqual(receipts(pure.report),receipts(observed.report),'Actual independent game state receipt samples differ')
 const actual=observed.report.rows
 assert(actual.some(r=>r.total.worker.attempts>0&&r.total.worker.paid>0),'Observer did not witness actual legal paid worker requests')
 const state={pureFirst:pure.report.firstDigest,pureSecond:pure.report.digest,observedFirst:observed.report.firstDigest,observedSecond:observed.report.digest,
  prior:spec.prior,priorPure:pure.report.digest===spec.prior,priorObserved:observed.report.digest===spec.prior,rawEqual:pure.bytes.equals(observed.bytes),graphEqual:true,graphObjects:count,actualSampleEqual:true}
 console.log('AON_LATENT_RESULT_START '+caseName)
 console.log(JSON.stringify({caseName,spec,state,rows:actual}))
 console.log('AON_LATENT_RESULT_END '+caseName)
}finally{rmSync(root,{recursive:true,force:true})}
