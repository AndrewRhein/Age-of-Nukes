// Pinned Node22.17, exact engine directories, no writes.
// BASE=.../engine CAND=.../engine SEATS=12 MAP=11 SIZE=5 SEED=77 TICKS=1800 CIVS=none node site_replay.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
const path=(d,name)=>resolve(d,name),url=(d,name)=>pathToFileURL(path(d,name)).href
const BASE=process.env.BASE,CAND=process.env.CAND
assert(BASE&&CAND,'BASE and CAND engine directories required')
const old=fs.readFileSync(path(BASE,'sim.mjs'),'utf8'),next=fs.readFileSync(path(CAND,'sim.mjs'),'utf8')
const method=s=>{const start=s.indexOf('\n site(k,o,owner=-1){')+1,end=s.indexOf('\n // Build limits',start);assert(start>0&&end>start);return s.slice(start,end)}
const before=method(old),after=method(next)
assert.equal(old.replace(before,after),next,'candidate differs only in World.site')
const tagged=(s,name)=>s.replace(' site(k,',' '+name+'(k,')
const replacement=` site(k,o,owner=-1){
 const result=this.__qaOriginalSite(k,o,owner),p=globalThis.__siteReplay
 if(p.current){globalThis.assertSite(result,this.__qaCandidateSite(k,o,owner));p.current.push({k,o:{...o},owner,result});p.actual++}
 return result
 }
 ${tagged(before,'__qaOriginalSite')}
 ${tagged(after,'__qaCandidateSite')}`
const warm=Number(process.env.WARM||600),reps=Number(process.env.REPS||5)
const P=globalThis.__siteReplay={current:null,actual:0,replayed:0,lots:0,minArmy:Infinity,maxArmy:0,warm,groups:Object.fromEntries(['mixed','valid','invalid','smallMixed','smallValid','smallInvalid'].map(k=>[k,{old:[],candidate:[],oldMs:0,candidateMs:0,ops:0,calls:0}]))}
globalThis.assertSite=(a,b)=>assert.equal(a,b,'actual site verdict')
function replay(w,rows){
 if(!rows.length)return
 P.lots++;P.minArmy=Math.min(P.minArmy,w.army.length);P.maxArmy=Math.max(P.maxArmy,w.army.length)
 for(const r of rows){assert.equal(w.__qaOriginalSite(r.k,r.o,r.owner),r.result);assert.equal(w.__qaCandidateSite(r.k,r.o,r.owner),r.result);P.replayed++}
 const lists=[['mixed',rows],['valid',rows.filter(r=>r.result)],['invalid',rows.filter(r=>!r.result)]]
 if(w.army.length<128)lists.push(['smallMixed',rows],['smallValid',rows.filter(r=>r.result)],['smallInvalid',rows.filter(r=>!r.result)])
 for(const [key,list] of lists){
  if(!list.length)continue
  const g=P.groups[key],ops=list.length*reps
  const run=(fn,count)=>{let truth=0;for(let j=0;j<count;j++)for(const r of list)truth+=w[fn](r.k,r.o,r.owner)?1:0;return truth}
  assert.equal(run('__qaOriginalSite',1),run('__qaCandidateSite',1))
  const order=P.lots%2?['__qaOriginalSite','__qaCandidateSite','__qaCandidateSite','__qaOriginalSite']:['__qaCandidateSite','__qaOriginalSite','__qaOriginalSite','__qaCandidateSite']
  let truth
  for(const fn of order){const t=performance.now(),v=run(fn,reps),ms=performance.now()-t;if(truth===undefined)truth=v;else assert.equal(v,truth);if(fn==='__qaOriginalSite'){g.old.push(ms*1000/ops);g.oldMs+=ms}else{g.candidate.push(ms*1000/ops);g.candidateMs+=ms}}
  g.calls+=list.length;g.ops+=ops*2
 }
}
P.replay=replay
registerHooks({load(u,ctx,next){const r=next(u,ctx)
 if(u===url(BASE,'sim.mjs'))return {...r,source:String(r.source).replace(before,replacement)}
 if(u===url(BASE,'city.mjs')){let s=String(r.source);assert.equal(s.split('export function lot(').length,2);s=s.replace('export function lot(','function lotCore(');s+='\nexport function lot(...args){const p=globalThis.__siteReplay;if(args[0].tick<p.warm)return lotCore(...args);const prior=p.current,rows=[];p.current=rows;try{return lotCore(...args)}finally{p.current=prior;p.replay(args[0],rows)}}\n';return {...r,source:s}}
 return r}})
const {World}=await import(url(BASE,'sim.mjs')),{encode}=await import(url(BASE,'save.mjs')),{types}=await import(url(BASE,'roster.mjs'))
const n=Number(process.env.SEATS||12),map=Number(process.env.MAP||11),seed=Number(process.env.SEED||77),size=Number(process.env.SIZE||5),ticks=Number(process.env.TICKS||1800),conquest=process.env.CONQUEST!=='0',pop=Number(process.env.POP||500)
const w=new World({mode:1,conquest,watch:true,players:Array.from({length:n},(_,i)=>({name:'Seat '+(i+1),civ:i%9,color:i,bot:true,team:0})),map,size,seed,peace:true,hard:true,resources:1,era:0,pop,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})
while(w.tick<ticks&&w.win===-1)w.step()
assert(P.actual>0&&P.actual===P.replayed)
const hash=()=>createHash('sha256').update(encode(w)).digest('hex'),pct=(v,p)=>{const a=[...v].sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(p*a.length))]||0},groups={}
for(const [k,g] of Object.entries(P.groups))groups[k]={calls:g.calls,timedOpsEach:g.ops,oldP50us:pct(g.old,.5),oldP95us:pct(g.old,.95),candidateP50us:pct(g.candidate,.5),candidateP95us:pct(g.candidate,.95),oldWeightedUs:g.ops?g.oldMs*1000/g.ops:0,candidateWeightedUs:g.ops?g.candidateMs*1000/g.ops:0}
console.log(JSON.stringify({n,map,seed,size,edge:w.n,tick:w.tick,owned:w.owned.length,sha:hash(),actual:P.actual,replayed:P.replayed,lots:P.lots,minArmy:P.minArmy,maxArmy:P.maxArmy,groups}))
if(process.env.CONTROLS==='1'){
 const initial=hash();let comparisons=0,bridgeValid=0,bridgeInvalid=0
 const compare=(k,o,owner)=>{const x=w.__qaOriginalSite(k,o,owner),y=w.__qaCandidateSite(k,o,owner);assert.equal(x,y);comparisons++;if(k==='bridge')x?bridgeValid++:bridgeInvalid++;return x}
 const kinds=['field','house','barn','market','road','bridge','port','oil','townCenter'].filter(k=>types[k]?.b),spots=w.owned.filter(o=>o.b).slice(0,24)
 for(let y=8;y<w.n;y+=Math.max(12,Math.floor(w.n/12)))for(let x=8;x<w.n;x+=Math.max(12,Math.floor(w.n/12)))spots.push({x,y})
 for(const k of kinds)for(const q of spots)for(const owner of [-1,0,1,.5])for(const turn of [0,1])compare(k,w.snap(k,q.x,q.y,turn),owner)
 for(let j=0;j<w.land.length&&(bridgeValid<16||bridgeInvalid<16);j++)if(!w.land[j])compare('bridge',w.snap('bridge',j%w.n+.5,Math.floor(j/w.n)+.5),0)
 assert(bridgeValid&&bridgeInvalid,'actual bridge valid/invalid')
 const blocked=w.snap('field',w.players[0].hq.x,w.players[0].hq.y);assert.equal(w.__qaOriginalSite('field',blocked,0),false)
 const shape=(proto,method)=>{const seen=[],o=Object.create(proto);for(const k of ['x','y','size','span'])Object.defineProperty(o,k,{enumerable:true,get(){seen.push(k);return blocked[k]}});return {value:w[method]('field',o,0),seen}}
 for(const proto of [Object.prototype,null])assert.deepEqual(shape(proto,'__qaOriginalSite'),shape(proto,'__qaCandidateSite'))
 const desc=Object.getOwnPropertyDescriptor(w,'army'),army=desc.value
 const getter=method=>{let calls=0;Object.defineProperty(w,'army',{configurable:true,enumerable:desc.enumerable,get(){calls++;return army}});try{return {value:w[method]('field',blocked,0),calls}}finally{Object.defineProperty(w,'army',desc)}}
 assert.deepEqual(getter('__qaOriginalSite'),getter('__qaCandidateSite'))
 const some=method=>{let calls=0;const old=Object.getOwnPropertyDescriptor(army,'some');Object.defineProperty(army,'some',{configurable:true,value:function(...args){calls++;return Array.prototype.some.apply(this,args)}});try{return {value:w[method]('field',blocked,0),calls}}finally{if(old)Object.defineProperty(army,'some',old);else delete army.some}}
 assert.deepEqual(some('__qaOriginalSite'),some('__qaCandidateSite'));assert.equal(hash(),initial)
 console.log(JSON.stringify({alternateControls:{comparisons,bridgeValid,bridgeInvalid,observerFallback:'exact',worldSHA:initial}}))
}
