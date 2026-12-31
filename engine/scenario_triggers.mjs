// Declarative authored scenario foundation, independent from the V1 map
// document and room transport. Only a future validated scenario loader may
// install this at tick zero. No arbitrary code, orders, timers, I/O or RNG.
import {createHash} from 'node:crypto'
export const FORMAT='age-of-nukes-scenario-triggers',VERSION=2,REGIONAL_VERSION=3,FLOW_VERSION=4
export const LIMITS=Object.freeze({bytes:65536,objectives:16,triggers:32,conditionsPerTrigger:4,effectsPerTrigger:4,effects:64,grant:1000,seatGrants:5000,ticks:216000,stock:1000000,sites:2000,regions:16,regionUnits:2000})
// Future flow documents have separate bounds; legacy limits are unchanged.
export const FLOW_LIMITS=Object.freeze({maxFires:8,minCooldown:100,executedEffects:256,minCueTicks:10,maxCueTicks:300,counters:16,counterMagnitude:1000000})
const COUNTER_OPS=['eq','gte','lte'],COUNTER_WRITES=['setCounter','addCounter'],NEUTRAL_EFFECTS=['message','complete','setTriggerEnabled','showCue',...COUNTER_WRITES]
const RESOURCES=['food','timber','steel','oil','money']
const REGION_UNITS=['worker','trade','fishing','cargo']
const regionalUnit=(v,where)=>v==='any'||REGION_UNITS.includes(v)?v:fail(where,'expected an approved civilian unit kind or any')
const CIVILIAN_SITES=new Set(['hq','townCenter','home','flats','office','farm','field','lumber','mine','market','university','oil','refinery','road','pipe'])
const fail=(where,why)=>{throw new Error(`${where}: ${why}`)}
const own=(o,k)=>Object.hasOwn(o,k)
const object=(o,where,required,optional=[])=>{
 if(!o||typeof o!=='object'||Array.isArray(o))fail(where,'expected an object')
 for(const k of Object.keys(o))if(!required.includes(k)&&!optional.includes(k))fail(where,`unknown field ${k}`)
 for(const k of required)if(!own(o,k))fail(where,`missing field ${k}`)
 return o
}
const integer=(v,where,min,max)=>{if(!Number.isSafeInteger(v)||v<min||v>max)fail(where,`expected an integer ${min}–${max}`);return v}
const list=(v,where,min,max)=>{if(!Array.isArray(v)||v.length<min||v.length>max)fail(where,`expected ${min}–${max} entries`);return v}
const id=(v,where)=>{if(typeof v!=='string'||!/^[a-z][a-z0-9_-]{0,31}$/.test(v))fail(where,'expected a lowercase ID (up to 32 letters, digits, _ or -)');return v}
const text=(v,where,max,empty=false)=>{
 if(typeof v!=='string'||/[\p{Cc}\p{Cf}\p{Cs}]/u.test(v))fail(where,'expected plain single-line text')
 const normalized=v.normalize('NFC').trim()
 if((!empty&&!normalized)||Array.from(normalized).length>max)fail(where,`text must be ${empty?0:1}–${max} characters`)
 return normalized
}
const seat=(v,where,seats)=>integer(v,where,0,seats-1)
const audience=(v,where,seats)=>v==='all'?'all':seat(v,where,seats)
const resource=(v,where)=>{if(!RESOURCES.includes(v))fail(where,'unknown resource');return v}
const site=(v,where)=>{if(!CIVILIAN_SITES.has(v))fail(where,'expected an eligible civilian site');return v}
const unique=(s,k,where)=>{if(s.has(k))fail(where,`duplicate ID ${k}`);s.add(k);return k}

// Strictly parse canonical data, not executable source. Fixed key order is
// independent of input whitespace/property order; array order is authored.
export function canonicalTriggers(input,seats,{allowRegions=false,allowFlow=false,mapEdge=null}={}){
 integer(seats,'seats',2,12)
 if(typeof input!=='string'||Buffer.byteLength(input,'utf8')>LIMITS.bytes)fail('document',`expected JSON text no larger than ${LIMITS.bytes} bytes`)
 let raw;try{raw=JSON.parse(input)}catch{fail('document','invalid JSON')}
 const flow=raw?.version===FLOW_VERSION,regional=raw?.version===REGIONAL_VERSION||flow
 object(raw,'document',['format','version','objectives','triggers',...regional?['regions']:[]],flow?['counters']:[])
 if(raw.format!==FORMAT||raw.version!==VERSION&&!(raw.version===REGIONAL_VERSION&&allowRegions)&&!(flow&&allowRegions&&allowFlow))fail('document','unsupported trigger format/version')
 const objectiveIds=new Set(),triggerIds=new Set(),regionIds=new Set(),counterIds=new Set()
 const counters=flow&&own(raw,'counters')?list(raw.counters,'counters',1,FLOW_LIMITS.counters).map((c,i)=>{
  const at=`counters[${i}]`;object(c,at,['id','name','initial'])
  return {id:unique(counterIds,id(c.id,at+'.id'),at),name:text(c.name,at+'.name',80),initial:integer(c.initial,at+'.initial',-FLOW_LIMITS.counterMagnitude,FLOW_LIMITS.counterMagnitude)}
 }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0):null
 const counter=(v,where)=>{const k=id(v,where);if(!counterIds.has(k))fail(where,`unknown counter ${k}`);return k}
 let regions=[]
 if(regional){
  integer(mapEdge,'mapEdge',184,448);if(mapEdge%8)fail('mapEdge','expected an actual map edge in whole tiles')
  regions=list(raw.regions,'regions',0,LIMITS.regions).map((r,i)=>{
   const at='regions['+i+']';object(r,at,['id','name','x','y','width','height'])
   const key=unique(regionIds,id(r.id,at+'.id'),at),name=text(r.name,at+'.name',80),x=integer(r.x,at+'.x',0,mapEdge-1),y=integer(r.y,at+'.y',0,mapEdge-1)
   return {id:key,name,x,y,width:integer(r.width,at+'.width',1,mapEdge-x),height:integer(r.height,at+'.height',1,mapEdge-y)}
  }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
 }
 const objectives=list(raw.objectives,'objectives',0,LIMITS.objectives).map((o,i)=>{
  const at=`objectives[${i}]`;object(o,at,['id','audience','title'],['description'])
  return {id:unique(objectiveIds,id(o.id,at+'.id'),at),audience:audience(o.audience,at+'.audience',seats),title:text(o.title,at+'.title',80),description:own(o,'description')?text(o.description,at+'.description',180,true):''}
 })
 const objective=(v,where)=>{const k=id(v,where);if(!objectiveIds.has(k))fail(where,`unknown objective ${k}`);return k}
 const grants=Array(seats).fill(0),edges=new Map(objectives.map(o=>[o.id,new Set()]));let totalEffects=0,executedEffects=0
 // Resolve the complete flow namespace before validating effects.
 const knownTriggers=new Set()
 if(flow)for(const [i,tr] of list(raw.triggers,'triggers',1,LIMITS.triggers).entries()){
  const at=`triggers[${i}]`;object(tr,at,['id','name','initiallyEnabled','maxFires','cooldownTicks','when','effects'])
  unique(knownTriggers,id(tr.id,at+'.id'),at)
 }
 const triggers=list(raw.triggers,'triggers',1,LIMITS.triggers).map((tr,i)=>{
  const at=`triggers[${i}]`;object(tr,at,['id','name',...flow?['initiallyEnabled','maxFires','cooldownTicks']:[],'when','effects'])
  const triggerId=unique(triggerIds,id(tr.id,at+'.id'),at),name=text(tr.name,at+'.name',80)
  let initiallyEnabled=true,maxFires=1,cooldownTicks=0
  if(flow){
   if(typeof tr.initiallyEnabled!=='boolean')fail(at+'.initiallyEnabled','expected a boolean')
   initiallyEnabled=tr.initiallyEnabled;maxFires=integer(tr.maxFires,at+'.maxFires',1,FLOW_LIMITS.maxFires)
   cooldownTicks=integer(tr.cooldownTicks,at+'.cooldownTicks',maxFires===1?0:FLOW_LIMITS.minCooldown,maxFires===1?0:LIMITS.ticks)
  }
  const when=list(tr.when,at+'.when',1,LIMITS.conditionsPerTrigger).map((c,j)=>{
   const where=`${at}.when[${j}]`
   if(!c||typeof c!=='object'||Array.isArray(c))fail(where,'expected a condition object')
   switch(c.kind){
    case 'start':object(c,where,['kind']);return {kind:'start'}
    case 'timer':object(c,where,['kind','ticks']);return {kind:'timer',ticks:integer(c.ticks,where+'.ticks',1,LIMITS.ticks)}
    case 'stock':object(c,where,['kind','seat','resource','atLeast']);return {kind:'stock',seat:seat(c.seat,where+'.seat',seats),resource:resource(c.resource,where+'.resource'),atLeast:integer(c.atLeast,where+'.atLeast',1,LIMITS.stock)}
    case 'completedSite':object(c,where,['kind','seat','site','atLeast']);return {kind:'completedSite',seat:seat(c.seat,where+'.seat',seats),site:site(c.site,where+'.site'),atLeast:integer(c.atLeast,where+'.atLeast',1,LIMITS.sites)}
    case 'objectiveComplete':object(c,where,['kind','objective']);return {kind:'objectiveComplete',objective:objective(c.objective,where+'.objective')}
    case 'counterCompare':{
     if(!counters)fail(where,'named counters require declared V4 flow counters')
     object(c,where,['kind','counter','operator','value']);if(!COUNTER_OPS.includes(c.operator))fail(where+'.operator','expected eq, gte or lte')
     return {kind:'counterCompare',counter:counter(c.counter,where+'.counter'),operator:c.operator,value:integer(c.value,where+'.value',-FLOW_LIMITS.counterMagnitude,FLOW_LIMITS.counterMagnitude)}
    }
    case 'civilianRegion':{
     if(!regional)fail(where,'civilian regions require trigger version 3 in scenario V5')
     object(c,where,['kind','seat','region','unit','atLeast','holdTicks'])
     const key=id(c.region,where+'.region');if(!regionIds.has(key))fail(where+'.region','unknown region '+key)
     return {kind:'civilianRegion',seat:seat(c.seat,where+'.seat',seats),region:key,unit:regionalUnit(c.unit,where+'.unit'),atLeast:integer(c.atLeast,where+'.atLeast',1,LIMITS.regionUnits),holdTicks:integer(c.holdTicks,where+'.holdTicks',1,LIMITS.ticks)}
    }
    default:fail(where,'unknown condition kind')
   }
  })
  if(when.length>1&&when.some(c=>c.kind==='start'))fail(at+'.when','start is a standalone first-tick condition')
  if(flow&&when.some(c=>c.kind==='start')&&(!initiallyEnabled||maxFires!==1))fail(at+'.when','start must be initially enabled and one-shot')
  const rawEffects=list(tr.effects,at+'.effects',1,LIMITS.effectsPerTrigger)
  const counterRelated=when.some(c=>c.kind==='counterCompare')||rawEffects.some(e=>COUNTER_WRITES.includes(e?.kind))
  const effects=rawEffects.map((e,j)=>{
   const where=`${at}.effects[${j}]`
   if(++totalEffects>LIMITS.effects)fail(where,'too many effects in document')
   if(!e||typeof e!=='object'||Array.isArray(e))fail(where,'expected an effect object')
   if(flow&&(maxFires>1||counterRelated)&&!NEUTRAL_EFFECTS.includes(e.kind))fail(where,counterRelated?'counter-related effects are limited to messages, objective completion, named activation and counter writes':'repeat effects are limited to messages, objective completion and named activation')
   switch(e.kind){
    case 'showCue':{
     if(!flow)fail(where,'tutorial cues require V4 named flow')
     object(e,where,['kind','audience','title','text','durationTicks','region'])
     const region=e.region===null?null:id(e.region,where+'.region');if(region!==null&&!regionIds.has(region))fail(where+'.region','unknown region '+region)
     return {kind:'showCue',audience:audience(e.audience,where+'.audience',seats),title:text(e.title,where+'.title',48),text:text(e.text,where+'.text',160),durationTicks:integer(e.durationTicks,where+'.durationTicks',FLOW_LIMITS.minCueTicks,FLOW_LIMITS.maxCueTicks),region}
    }
    case 'message':object(e,where,['kind','audience','title','text']);return {kind:'message',audience:audience(e.audience,where+'.audience',seats),title:text(e.title,where+'.title',48),text:text(e.text,where+'.text',160)}
    case 'complete':object(e,where,['kind','objective']);return {kind:'complete',objective:objective(e.objective,where+'.objective')}
    case 'grant':{
     object(e,where,['kind','seat','resource','amount']);const i=seat(e.seat,where+'.seat',seats),amount=integer(e.amount,where+'.amount',1,LIMITS.grant)
     grants[i]+=amount;if(grants[i]>LIMITS.seatGrants)fail(where,'seat exceeds the total authored grant budget')
     return {kind:'grant',seat:i,resource:resource(e.resource,where+'.resource'),amount}
    }
    case 'victory':object(e,where,['kind','seat']);return {kind:'victory',seat:seat(e.seat,where+'.seat',seats)}
    case 'setCounter':case 'addCounter':{
     if(!counters)fail(where,'named counters require declared V4 flow counters')
     const key=e.kind==='setCounter'?'value':'delta';object(e,where,['kind','counter',key])
     return {kind:e.kind,counter:counter(e.counter,where+'.counter'),[key]:integer(e[key],where+'.'+key,-FLOW_LIMITS.counterMagnitude,FLOW_LIMITS.counterMagnitude)}
    }
    case 'setTriggerEnabled':{
     if(!flow)fail(where,'unknown effect kind')
     object(e,where,['kind','trigger','enabled']);const target=id(e.trigger,where+'.trigger')
     if(!knownTriggers.has(target))fail(where+'.trigger','unknown trigger '+target)
     if(typeof e.enabled!=='boolean')fail(where+'.enabled','expected a boolean')
     return {kind:'setTriggerEnabled',trigger:target,enabled:e.enabled}
    }
    default:fail(where,'unknown effect kind')
   }
  })
  for(const c of when)if(c.kind==='objectiveComplete')for(const e of effects)if(e.kind==='complete')edges.get(c.objective).add(e.objective)
  if(flow&&(executedEffects+=effects.length*maxFires)>FLOW_LIMITS.executedEffects)fail(at,'maximum executed effect budget exceeded')
  return {id:triggerId,name,...flow?{initiallyEnabled,maxFires,cooldownTicks}:{},when,effects}
 })
 // Even mutually dependent one-shot objectives cannot loop at runtime, but
 // reject the authoring deadlock/cycle instead of silently never completing.
 const visited=new Set(),visiting=new Set()
 const visit=k=>{
  if(visiting.has(k))fail('objectives','dependency cycle at '+k)
  if(visited.has(k))return
  visiting.add(k);for(const child of edges.get(k))visit(child);visiting.delete(k);visited.add(k)
 }
 for(const k of objectiveIds)visit(k)
 const document={format:FORMAT,version:raw.version,...regional?{regions}:{},...counters?{counters}:{},objectives,triggers},canonical=JSON.stringify(document)
 if(Buffer.byteLength(canonical,'utf8')>LIMITS.bytes)fail('document','canonical document exceeds byte bound')
 return {document,canonical,hash:createHash('sha256').update(canonical).digest('hex')}
}

// This is deliberately not called by the V1 map loader or multiplayer
// transport. A trusted future V2 adapter can validate the hash, install
// identical canonical bytes at the same opening tick, and expose report().
export function install(w,input){
 if(!w||w.tick!==0||w.win!==-1||own(w,'scenarioTriggers'))fail('world','install only once before the first game tick')
 const room=w.room||{}
 if(room.city||room.front||room.stress||room.deathMatch||room.conquest||room.regicide||(room.mode!=null&&room.mode!==0)||!['conquest','hq','time','prosperity'].includes(room.victory??'conquest'))fail('world','ordinary Standard scenario required')
 const {document,hash}=canonicalTriggers(input,w.players.length,{allowRegions:room.scenario?.version>=5,allowFlow:room.scenario?.version>=7,mapEdge:w.n})
 // Plain data; saves, clones and deterministic rewind retain all progress.
 w.scenarioTriggers={document,hash,lastTick:0,fired:[],completed:[],messages:[],granted:w.players.map(()=>[0,0,0,0,0]),outcome:null,...document.version>=REGIONAL_VERSION?{regionHolds:document.triggers.map(t=>t.when.map(c=>c.kind==='civilianRegion'?0:null))}:{},...document.version===FLOW_VERSION?{flow:document.triggers.map(t=>({enabled:t.initiallyEnabled,count:0,nextTick:1}))}:{},...document.counters?{counters:document.counters.map(c=>c.initial)}:{}}
 return hash
}
const live=p=>p&&!p.dead&&!p.forfeit
const eligible=p=>live(p)&&!p.god
const complete=(s,k)=>s.completed.some(o=>o.id===k)
const counterIndex=(document,id)=>document.counters.findIndex(c=>c.id===id)
const compareCounter=(document,state,c)=>{const value=state[counterIndex(document,c.counter)];return c.operator==='eq'?value===c.value:c.operator==='gte'?value>=c.value:value<=c.value}
const writeCounter=(document,state,e)=>{const i=counterIndex(document,e.counter),limit=FLOW_LIMITS.counterMagnitude;state[i]=e.kind==='setCounter'?e.value:Math.max(-limit,Math.min(limit,state[i]+e.delta))}
const test=(w,s,c)=>{
 switch(c.kind){
  case 'start':return w.tick===1
  case 'timer':return w.tick>=c.ticks
  case 'stock':{const p=w.players[c.seat];return eligible(p)&&p.stock[RESOURCES.indexOf(c.resource)]>=c.atLeast}
  case 'completedSite':{const p=w.players[c.seat];return eligible(p)&&(p.sites[c.site]||0)>=c.atLeast}
  case 'objectiveComplete':return complete(s,c.objective)
  case 'counterCompare':return compareCounter(s.document,s.counters,c)
  default:return false
 }
}
// A new regional document is a distinct scenario protocol. Legacy saved
// trigger state remains byte/shape-compatible; validate the extra bounded
// progress fields when loading a V5 checkpoint before allowing a rejoin.
export function validRegionalProgress(s,tick){
 if(s?.document?.version!==REGIONAL_VERSION)return true
 if(!Number.isSafeInteger(s.lastTick)||s.lastTick<0||s.lastTick>tick||!Array.isArray(s.fired)||!Array.isArray(s.regionHolds)||s.regionHolds.length!==s.document.triggers.length)return false
 return s.document.triggers.every((t,i)=>{
  const h=s.regionHolds[i],fired=s.fired.some(f=>f.id===t.id)
  return Array.isArray(h)&&h.length===t.when.length&&t.when.every((c,j)=>c.kind==='civilianRegion'?
   Number.isSafeInteger(h[j])&&h[j]>=0&&h[j]<=c.holdTicks&&h[j]<=s.lastTick&&(!fired||h[j]===c.holdTicks):h[j]===null)
 })
}
// V4 save/rejoin validates bounded progress against the exact canonical
// document and occurrence log. Reconstruct activation/count/cooldown from
// authored effects, never trust a saved arbitrary enabled flag or counter.
export function validScenarioTriggerProgress(s,tick,seats=null){
 if(s?.document?.version!==FLOW_VERSION)return validRegionalProgress(s,tick)
 const rows=s.document.triggers,known=new Map(rows.map((t,i)=>[t.id,i])),limit=rows.reduce((n,t)=>n+t.maxFires,0)
 const safe=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max
 const exactKeys=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k))
 const exactArray=(a,n)=>Array.isArray(a)&&a.length===n&&Object.keys(a).length===n
 if(!safe(seats,2,12)||!safe(s.lastTick,0,tick)||!Array.isArray(s.fired)||s.fired.length>limit||!Array.isArray(s.flow)||s.flow.length!==rows.length||!Array.isArray(s.regionHolds)||s.regionHolds.length!==rows.length)return false
 if(!Array.isArray(s.messages)||s.messages.length>FLOW_LIMITS.executedEffects||!Array.isArray(s.completed)||s.completed.length>s.document.objectives.length||!Array.isArray(s.granted)||s.granted.length!==seats)return false
 const state=rows.map(t=>({enabled:t.initiallyEnabled,count:0,nextTick:1})),messages=[],completed=[],done=new Set(),grants=Array.from({length:seats},()=>[0,0,0,0,0]),victories=new Map()
 const counters=s.document.counters?.map(c=>c.initial)
 if(counters?(!own(s,'counters')||!exactArray(s.counters,counters.length)):own(s,'counters'))return false
 let previous=0,at=0
 while(at<s.fired.length){
  const first=s.fired[at]
  if(!exactKeys(first,['id','tick'])||!safe(first.tick,previous+1,s.lastTick))return false
  const stamp=first.tick,group=[];let previousIndex=-1
  while(at<s.fired.length&&s.fired[at]?.tick===stamp){
   const f=s.fired[at++],i=known.get(f.id)
   if(!exactKeys(f,['id','tick'])||i===undefined||i<=previousIndex)return false
   previousIndex=i;const t=rows[i],p=state[i]
   if(!p.enabled||p.count>=t.maxFires||stamp<p.nextTick)return false
   if(t.when.some(c=>c.kind==='start'&&stamp!==1||c.kind==='timer'&&stamp<c.ticks||c.kind==='objectiveComplete'&&!done.has(c.objective)||c.kind==='counterCompare'&&!compareCounter(s.document,counters,c)))return false
   p.count++;p.nextTick=stamp+t.cooldownTicks
   if(!Number.isSafeInteger(p.nextTick))return false
   group.push(i)
  }
  const activation=new Map()
  for(const i of group)for(const e of rows[i].effects){
   if(COUNTER_WRITES.includes(e.kind))writeCounter(s.document,counters,e)
   else if(e.kind==='setTriggerEnabled')activation.set(e.trigger,e.enabled)
   else if(e.kind==='message')messages.push({audience:e.audience,title:e.title,text:e.text,tick:stamp})
   else if(e.kind==='complete'&&!done.has(e.objective)){done.add(e.objective);completed.push({id:e.objective,tick:stamp})}
   else if(e.kind==='grant')grants[e.seat][RESOURCES.indexOf(e.resource)]+=e.amount
   else if(e.kind==='victory'){if(!victories.has(stamp))victories.set(stamp,new Set());victories.get(stamp).add(rows[i].id)}
  }
  for(const [id,enabled] of activation)state[known.get(id)].enabled=enabled
  previous=stamp
 }
 if(counters&&!counters.every((v,i)=>own(s.counters,i)&&s.counters[i]===v))return false
 const recordsEqual=(a,b,keys)=>exactArray(a,b.length)&&b.every((v,i)=>own(a,i)&&exactKeys(a[i],keys)&&keys.every(k=>a[i][k]===v[k]))
 if(!recordsEqual(s.flow,state,['enabled','count','nextTick'])||!recordsEqual(s.messages,messages,['audience','title','text','tick'])||!recordsEqual(s.completed,completed,['id','tick']))return false
 if(!exactArray(s.granted,grants.length)||!grants.every((r,i)=>own(s.granted,i)&&exactArray(s.granted[i],r.length)&&r.every((v,j)=>own(s.granted[i],j)&&safe(s.granted[i][j],0,v))))return false
 if(s.outcome!==null){
  const o=s.outcome,eligible=victories.get(o?.tick)
  if(!exactKeys(o,['winner','tick','triggers'])||!safe(o.tick,1,s.lastTick)||o.tick!==s.lastTick||!(o.winner===-2||safe(o.winner,0,seats-1))||!Array.isArray(o.triggers)||!o.triggers.length||!eligible||new Set(o.triggers).size!==o.triggers.length||o.triggers.some(k=>!eligible.has(k)))return false
  const ordered=[...eligible];let index=-1
  for(const id of o.triggers){const next=ordered.indexOf(id);if(next<=index)return false;index=next}
 }
 return rows.every((t,i)=>{
  const h=s.regionHolds[i],p=state[i],inactive=!p.enabled||p.count>=t.maxFires||p.nextTick>s.lastTick
  return Array.isArray(h)&&h.length===t.when.length&&t.when.every((c,j)=>c.kind==='civilianRegion'?safe(h[j],0,Math.min(c.holdTicks,s.lastTick))&&(!inactive||h[j]===0):h[j]===null)
 })
}
// Evaluate all non-region guards first. During eligible ticks count only
// owned, alive, outside-facility approved civilian objects, never arbitrary
// roster or hidden progress packets. Group queries per seat and rectangle.
// A continuous threshold can be maintained by different eligible objects;
// no path, order or targeting behavior is changed.
function regionalReady(w,s,allowed=null){
 const pending=[],bySeat=new Map(),regions=new Map(s.document.regions.map(r=>[r.id,r]))
 for(const [i,t] of s.document.triggers.entries()){
  if(allowed?!allowed(i,t):s.fired.some(f=>f.id===t.id)){
   if(allowed)resetHolds(s,i)
   continue
  }
  const h=s.regionHolds[i],guards=t.when.every(c=>c.kind==='civilianRegion'||test(w,s,c))
  if(!guards){
   for(let j=0;j<h.length;j++)if(h[j]!==null)h[j]=0
   continue
  }
  const conditions=[]
  for(const [j,c] of t.when.entries())if(c.kind==='civilianRegion'){
   if(!eligible(w.players[c.seat])){h[j]=0;conditions.push({j,c,query:null});continue}
   let byRegion=bySeat.get(c.seat)
   if(!byRegion){byRegion=new Map();bySeat.set(c.seat,byRegion)}
   let query=byRegion.get(c.region)
   if(!query){query={rect:regions.get(c.region),counts:[0,0,0,0,0]};byRegion.set(c.region,query)}
   conditions.push({j,c,query})
  }
  pending.push({i,t,conditions})
 }
 if(bySeat.size)for(const u of w.owned){
  if(u.hp<=0||u.inside||u.support)continue
  const kind=REGION_UNITS.indexOf(u.k),queries=bySeat.get(u.i)
  if(kind<0||!queries)continue
  for(const {rect,counts} of queries.values())if(u.x>=rect.x&&u.x<rect.x+rect.width&&u.y>=rect.y&&u.y<rect.y+rect.height){counts[kind]++;counts[4]++}
 }
 const ready=[]
 for(const {i,t,conditions} of pending){
  let all=true
  for(const {j,c,query} of conditions){
   const count=query?.counts[c.unit==='any'?4:REGION_UNITS.indexOf(c.unit)]??0
   const h=s.regionHolds[i]
   h[j]=count>=c.atLeast?Math.min(c.holdTicks,h[j]+1):0
   if(h[j]<c.holdTicks)all=false
  }
  if(all)ready.push(t)
 }
 return ready
}
// Called only after normal World recount and objective/defeat settlement.
// All readiness is decided before ANY effects run. Authored ordering then
// determines the log, not the eligibility; dependent chains wait one tick.
const resetHolds=(s,i)=>{const h=s.regionHolds[i];for(let j=0;j<h.length;j++)if(h[j]!==null)h[j]=0}
export function advance(w){
 const s=w.scenarioTriggers
 if(!s||w.win!==-1||w.tick<=s.lastTick)return
 s.lastTick=w.tick
 const flow=s.document.version===FLOW_VERSION
 const ready=flow?regionalReady(w,s,(i,t)=>s.flow[i].enabled&&s.flow[i].count<t.maxFires&&w.tick>=s.flow[i].nextTick):s.document.version===REGIONAL_VERSION?regionalReady(w,s):s.document.triggers.filter(t=>!s.fired.some(f=>f.id===t.id)&&t.when.every(c=>test(w,s,c)))
 if(!ready.length)return
 const winners=[],activation=flow?new Map():null
 for(const t of ready){
  if(flow){const i=s.document.triggers.indexOf(t),state=s.flow[i];state.count++;state.nextTick=w.tick+t.cooldownTicks;resetHolds(s,i)}
  s.fired.push({id:t.id,tick:w.tick})
  for(const e of t.effects)switch(e.kind){
   case 'message':{
    const event={audience:e.audience,title:e.title,text:e.text,tick:w.tick}
    s.messages.push(event);w.note(e.audience==='all'?-1:e.audience,e.title+': '+e.text);break
   }
   case 'complete':if(!complete(s,e.objective))s.completed.push({id:e.objective,tick:w.tick});break
   case 'grant':{
    const p=w.players[e.seat];if(!eligible(p))break
    const r=RESOURCES.indexOf(e.resource)
    // Explicit scenario gift, never genuine earned income, production,
    // Prosperity progress, hero/Influence advancement or refund credit.
    p.stock[r]+=e.amount;s.granted[e.seat][r]+=e.amount;break
   }
   case 'victory':if(eligible(w.players[e.seat]))winners.push({seat:e.seat,trigger:t.id});break
   case 'showCue':break // presentation derives from the already recorded occurrence, never simulation state
   case 'setCounter':case 'addCounter':if(flow)writeCounter(s.document,s.counters,e);break
   case 'setTriggerEnabled':if(flow)activation.set(e.trigger,e.enabled);break
  }
 }
 // Eligibility was snapshotted before effects. Apply final ordered writes
 // after the batch; enabling never resets a count or cooldown.
 if(flow)for(const [id,enabled] of activation){const i=s.document.triggers.findIndex(t=>t.id===id);s.flow[i].enabled=enabled;if(!enabled)resetHolds(s,i)}
 if(winners.length){
  const sides=new Set(winners.map(v=>w.alliance[v.seat]))
  const winner=sides.size>1?-2:w.players.find(p=>eligible(p)&&sides.has(w.alliance[p.id])).id
  s.outcome={winner,tick:w.tick,triggers:[...new Set(winners.map(v=>v.trigger))]}
  w.win=winner
 }
}
const visible=(audience,seat)=>audience==='all'||audience===seat
// Never return hidden condition details, private objectives/messages or an
// opponent's authored grants. Caller is responsible for verified seat; the
// V1 bridge does not publish this report yet.
function cueReport(w,s,id,vis){
 if(s.document.version!==FLOW_VERSION||!s.document.triggers.some(t=>t.effects.some(e=>e.kind==='showCue')))return null
 const rows=new Map(s.document.triggers.map(t=>[t.id,t])),regions=new Map(s.document.regions.map(r=>[r.id,r])),cues=[]
 for(const f of s.fired){
  const t=rows.get(f.id)
  for(const [index,e] of t.effects.entries())if(e.kind==='showCue'&&visible(e.audience,id)){
   const eventId=createHash('sha256').update(JSON.stringify([s.hash,f.id,f.tick,index])).digest('hex')
   let target=null
   if(e.region!==null&&vis?.length===w.n*w.n){
    const r=regions.get(e.region),x=r.x+Math.floor((r.width-1)/2),y=r.y+Math.floor((r.height-1)/2)
    if(vis[y*w.n+x]===255)target=[x+.5,y+.5]
   }
   cues.push({id:eventId,title:e.title,text:e.text,tick:f.tick,durationTicks:e.durationTicks,target})
  }
 }
 return cues
}
export function report(w,id,vis=null){
 const s=w.scenarioTriggers
 if(!s||!Number.isInteger(id)||id<0||id>=w.players.length)return null
 const cues=cueReport(w,s,id,vis)
 return {format:FORMAT,version:s.document.version,objectives:s.document.objectives.filter(o=>visible(o.audience,id)).map(o=>({id:o.id,title:o.title,description:o.description,completedAt:s.completed.find(c=>c.id===o.id)?.tick??null})),
  messages:s.messages.filter(m=>visible(m.audience,id)).map(m=>({title:m.title,text:m.text,tick:m.tick})),authoredGrants:s.granted[id].slice(),
  outcome:s.outcome?{winner:s.outcome.winner,tick:s.outcome.tick}:null,...cues!==null?{cues}:{}}
}
