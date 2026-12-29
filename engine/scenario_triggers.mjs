// Declarative authored scenario foundation, independent from the V1 map
// document and room transport. Only a future validated scenario loader may
// install this at tick zero. No arbitrary code, orders, timers, I/O or RNG.
import {createHash} from 'node:crypto'
export const FORMAT='age-of-nukes-scenario-triggers',VERSION=2
export const LIMITS=Object.freeze({bytes:65536,objectives:16,triggers:32,conditionsPerTrigger:4,effectsPerTrigger:4,effects:64,grant:1000,seatGrants:5000,ticks:216000,stock:1000000,sites:2000})
const RESOURCES=['food','timber','steel','oil','money']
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
export function canonicalTriggers(input,seats){
 integer(seats,'seats',2,12)
 if(typeof input!=='string'||Buffer.byteLength(input,'utf8')>LIMITS.bytes)fail('document',`expected JSON text no larger than ${LIMITS.bytes} bytes`)
 let raw;try{raw=JSON.parse(input)}catch{fail('document','invalid JSON')}
 object(raw,'document',['format','version','objectives','triggers'])
 if(raw.format!==FORMAT||raw.version!==VERSION)fail('document','unsupported trigger format/version')
 const objectiveIds=new Set(),triggerIds=new Set()
 const objectives=list(raw.objectives,'objectives',0,LIMITS.objectives).map((o,i)=>{
  const at=`objectives[${i}]`;object(o,at,['id','audience','title'],['description'])
  return {id:unique(objectiveIds,id(o.id,at+'.id'),at),audience:audience(o.audience,at+'.audience',seats),title:text(o.title,at+'.title',80),description:own(o,'description')?text(o.description,at+'.description',180,true):''}
 })
 const objective=(v,where)=>{const k=id(v,where);if(!objectiveIds.has(k))fail(where,`unknown objective ${k}`);return k}
 const grants=Array(seats).fill(0),edges=new Map(objectives.map(o=>[o.id,new Set()]));let totalEffects=0
 const triggers=list(raw.triggers,'triggers',1,LIMITS.triggers).map((tr,i)=>{
  const at=`triggers[${i}]`;object(tr,at,['id','name','when','effects'])
  const triggerId=unique(triggerIds,id(tr.id,at+'.id'),at),name=text(tr.name,at+'.name',80)
  const when=list(tr.when,at+'.when',1,LIMITS.conditionsPerTrigger).map((c,j)=>{
   const where=`${at}.when[${j}]`
   if(!c||typeof c!=='object'||Array.isArray(c))fail(where,'expected a condition object')
   switch(c.kind){
    case 'start':object(c,where,['kind']);return {kind:'start'}
    case 'timer':object(c,where,['kind','ticks']);return {kind:'timer',ticks:integer(c.ticks,where+'.ticks',1,LIMITS.ticks)}
    case 'stock':object(c,where,['kind','seat','resource','atLeast']);return {kind:'stock',seat:seat(c.seat,where+'.seat',seats),resource:resource(c.resource,where+'.resource'),atLeast:integer(c.atLeast,where+'.atLeast',1,LIMITS.stock)}
    case 'completedSite':object(c,where,['kind','seat','site','atLeast']);return {kind:'completedSite',seat:seat(c.seat,where+'.seat',seats),site:site(c.site,where+'.site'),atLeast:integer(c.atLeast,where+'.atLeast',1,LIMITS.sites)}
    case 'objectiveComplete':object(c,where,['kind','objective']);return {kind:'objectiveComplete',objective:objective(c.objective,where+'.objective')}
    default:fail(where,'unknown condition kind')
   }
  })
  if(when.length>1&&when.some(c=>c.kind==='start'))fail(at+'.when','start is a standalone first-tick condition')
  const effects=list(tr.effects,at+'.effects',1,LIMITS.effectsPerTrigger).map((e,j)=>{
   const where=`${at}.effects[${j}]`
   if(++totalEffects>LIMITS.effects)fail(where,'too many effects in document')
   if(!e||typeof e!=='object'||Array.isArray(e))fail(where,'expected an effect object')
   switch(e.kind){
    case 'message':object(e,where,['kind','audience','title','text']);return {kind:'message',audience:audience(e.audience,where+'.audience',seats),title:text(e.title,where+'.title',48),text:text(e.text,where+'.text',160)}
    case 'complete':object(e,where,['kind','objective']);return {kind:'complete',objective:objective(e.objective,where+'.objective')}
    case 'grant':{
     object(e,where,['kind','seat','resource','amount']);const i=seat(e.seat,where+'.seat',seats),amount=integer(e.amount,where+'.amount',1,LIMITS.grant)
     grants[i]+=amount;if(grants[i]>LIMITS.seatGrants)fail(where,'seat exceeds the total authored grant budget')
     return {kind:'grant',seat:i,resource:resource(e.resource,where+'.resource'),amount}
    }
    case 'victory':object(e,where,['kind','seat']);return {kind:'victory',seat:seat(e.seat,where+'.seat',seats)}
    default:fail(where,'unknown effect kind')
   }
  })
  for(const c of when)if(c.kind==='objectiveComplete')for(const e of effects)if(e.kind==='complete')edges.get(c.objective).add(e.objective)
  return {id:triggerId,name,when,effects}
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
 const document={format:FORMAT,version:VERSION,objectives,triggers},canonical=JSON.stringify(document)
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
 const {document,hash}=canonicalTriggers(input,w.players.length)
 // Plain data; saves, clones and deterministic rewind retain all progress.
 w.scenarioTriggers={document,hash,lastTick:0,fired:[],completed:[],messages:[],granted:w.players.map(()=>[0,0,0,0,0]),outcome:null}
 return hash
}
const live=p=>p&&!p.dead&&!p.forfeit
const eligible=p=>live(p)&&!p.god
const complete=(s,k)=>s.completed.some(o=>o.id===k)
const test=(w,s,c)=>{
 switch(c.kind){
  case 'start':return w.tick===1
  case 'timer':return w.tick>=c.ticks
  case 'stock':{const p=w.players[c.seat];return eligible(p)&&p.stock[RESOURCES.indexOf(c.resource)]>=c.atLeast}
  case 'completedSite':{const p=w.players[c.seat];return eligible(p)&&(p.sites[c.site]||0)>=c.atLeast}
  case 'objectiveComplete':return complete(s,c.objective)
  default:return false
 }
}
// Called only after normal World recount and objective/defeat settlement.
// All readiness is decided before ANY effects run. Authored ordering then
// determines the log, not the eligibility; dependent chains wait one tick.
export function advance(w){
 const s=w.scenarioTriggers
 if(!s||w.win!==-1||w.tick<=s.lastTick)return
 s.lastTick=w.tick
 const ready=s.document.triggers.filter(t=>!s.fired.some(f=>f.id===t.id)&&t.when.every(c=>test(w,s,c)))
 if(!ready.length)return
 const winners=[]
 for(const t of ready){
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
  }
 }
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
export function report(w,id){
 const s=w.scenarioTriggers
 if(!s||!Number.isInteger(id)||id<0||id>=w.players.length)return null
 return {format:FORMAT,version:VERSION,objectives:s.document.objectives.filter(o=>visible(o.audience,id)).map(o=>({id:o.id,title:o.title,description:o.description,completedAt:s.completed.find(c=>c.id===o.id)?.tick??null})),
  messages:s.messages.filter(m=>visible(m.audience,id)).map(m=>({title:m.title,text:m.text,tick:m.tick})),authoredGrants:s.granted[id].slice(),
  outcome:s.outcome?{winner:s.outcome.winner,tick:s.outcome.tick}:null}
}
