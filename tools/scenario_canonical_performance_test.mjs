// Strict raw JSON duplicate-key and canonical parity. Optional paired CPU
// samples against an explicit prior engine: timing is observational, not a gate.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as current from '../engine/scenario_data.mjs'
const args=process.argv.slice(2),opt=args.find(a=>a.startsWith('--baseline-engine='))
assert(args.every(a=>a===opt||a==='--benchmark'),'Use --baseline-engine=/path/to/engine [--benchmark]')
const prior=opt?await import(pathToFileURL(resolve(opt.slice(18),'scenario_data.mjs'))):null
const benchmark=args.includes('--benchmark')
assert(!benchmark||prior,'Benchmark requires an explicit prior engine')
const error=f=>{try{f()}catch(e){return [e.name,e.message]}throw Error('Expected rejection')}
const trigger=(version)=>({
 format:'age-of-nukes-scenario-triggers',version,
 objectives:[],...version>=3?{regions:[]}: {},
 triggers:[{id:'start',name:'Départ 🏞',...version===4?{initiallyEnabled:true,maxFires:1,cooldownTicks:0}:{},
 when:[{kind:'start'}],effects:[{kind:'message',audience:'all',title:'"Quote" \\ slash',text:'Café 🏞'}]}]
})
function fixture(version,seats=2,size='small',n=184,rows=0,workers=0){
 const v2=version>=2,v3=version>=3,v4=version>=4,v6=version>=6
 const s={format:current.FORMAT,version,name:'Café 🏞 — "Scénario"',
 ...v2?{description:'An escaped \\ path',tags:['b','á']}: {},
 template:{map:'sapphire-coast',size,seed:42,...v2?{kind:'generated',opening:'standard',fairStarts:false}:{}},
 rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:seats},(_,i)=>({civ:'builtin:'+current.BUILTIN_KEYS[i%current.BUILTIN_KEYS.length],team:i%2+1,color:i,bot:i>1,stock:null,era:null,...v2?{start:null}:{}})),
 terrain:Array.from({length:rows},(_,i)=>[i%n,Math.floor(i/n),1,i%2?'land':'water']),
 resources:Array.from({length:Math.min(rows,2048)},(_,i)=>[i%(n-2)+1,Math.floor(i/(n-2))+1,'timber',100])}
 if(v2)Object.assign(s,{removals:[],sites:[],units:Array.from({length:workers},(_,i)=>[i%seats,'worker',i%(n-2)+1,Math.floor(i/(n-2))+1,...v3?[null]:[],...version===7?[i%4]:[]]),triggers:trigger(version===7?4:version>=5?3:2)})
 if(v4)s.berths=[]
 if(v6)s.surfaces=Array.from({length:rows},(_,i)=>[i%n,Math.floor(i/n),1,i%2?'grass':'snow'])
 return s
}
function validate(s){
 const text=JSON.stringify(s), a=current.canonicalScenario(text)
 assert.deepEqual(a,current.canonicalScenario(s))
 assert.deepEqual(a,current.canonicalScenario(a.canonical))
 if(Buffer.byteLength(JSON.stringify(s,null,2))<=current.MAX_BYTES)assert.deepEqual(a,current.canonicalScenario(JSON.stringify(s,null,2)))
 assert.deepEqual(a,current.canonicalScenario(text.replaceAll('🏞','\\ud83c\\udfde')))
 const reordered=Object.fromEntries(Object.entries(s).reverse())
 assert.deepEqual(a,current.canonicalScenario('\r\n\t'+JSON.stringify(reordered)+'\r\n\t'))
 if(prior)assert.deepEqual(a,prior.canonicalScenario(text))
 const mutations=[
  [text.replace('"version":'+s.version,'"version":'+s.version+',"version":'+s.version),/repeated field: version/],
  [text.replace('"version":'+s.version,'"version":'+s.version+',"ver\\u0073ion":'+s.version),/repeated field: version/],
  [text.replace('"seed":42','"seed":42,"se\\u0065d":42'),/repeated field: seed/],
  [text.slice(0,-1)+',"nested":'+ '['.repeat(17)+'0'+']'.repeat(17)+'}',/nested too deeply/],
  [text.slice(0,-1)+',"nested":{"\\ud800":1,"\\ud800":2}}',/repeated field/],
  [text.replace(s.name.replaceAll('"','\\"'),'\\ud800'),/Invalid scenario name/],
  [text.slice(0,-1),/Invalid scenario JSON/],
  [text.replace('"name":','"name":"\\x",'),/Invalid scenario JSON/],
  [text+' '.repeat(current.MAX_BYTES-Buffer.byteLength(text)+1),/exceeds 512 KiB/]
 ]
 for(const [invalid,pattern] of mutations){
  const actual=error(()=>current.canonicalScenario(invalid));assert.match(actual[1],pattern)
  if(prior)assert.deepEqual(actual,error(()=>prior.canonicalScenario(invalid)))
 }
 return text
}
for(let version=1;version<=7;version++){
 const s=fixture(version),text=validate(s)
 // The exact byte limit is inclusive. Whitespace outside the canonical
 // document is valid JSON and must not change the canonical commitment.
 const boundary=text+' '.repeat(current.MAX_BYTES-Buffer.byteLength(text))
 assert.deepEqual(current.canonicalScenario(boundary),current.canonicalScenario(text))
 if(version>=2){
  const t=JSON.stringify(s.triggers), a=current.canonicalScenarioTriggers(t,2,version,184)
  if(prior)assert.deepEqual(a,prior.canonicalScenarioTriggers(t,2,version,184))
  for(const invalid of [t.replace('"id":"start"','"id":"start","\\u0069d":"start"'),t.replace('"name":','"name":"\\x",'),t.replace('Café 🏞','\\ud800')]){
   const e=error(()=>current.canonicalScenarioTriggers(invalid,2,version,184))
   if(prior)assert.deepEqual(e,error(()=>prior.canonicalScenarioTriggers(invalid,2,version,184)))
  }
 }
}
// The exported scanner keeps its previous behavior for callers that do not
// supply prevalidated JSON. Test escaped keys and malformed string values.
for(const invalid of ['{"a":1,"\\u0061":2}','{"a":"\\x"}','{"a":"unterminated}', '['.repeat(17)+'0'+']'.repeat(17)]){
 const e=error(()=>current.noDuplicateKeys(invalid))
 if(prior)assert.deepEqual(e,error(()=>prior.noDuplicateKeys(invalid)))
}
const large=[fixture(7,4,'large',264,2000,500),fixture(7,12,'colossal',448,7400,4096)]
for(const s of large)validate(s)
console.log('Pass: V1–V7 canonical bytes/hashes, raw/object/escaped Unicode/whitespace, duplicate escaped keys, invalid scalars, malformed JSON, depth, byte bound, direct scanner and raw trigger parity.')
if(benchmark){
 const stat=a=>{const b=a.slice().sort((a,b)=>a-b);return [b[Math.floor(b.length/2)],b[Math.ceil(b.length*.95)-1]].map(x=>+x.toFixed(3))}
 for(const s of [fixture(7),...large]){
  const input=JSON.stringify(s),expected=prior.canonicalScenario(input),times=[[],[]],ratios=[]
  for(let k=0;k<48;k++){
   const values=[]
   for(const j of k%2?[1,0]:[0,1]){
    const module=j?current:prior,start=process.cpuUsage(),result=module.canonicalScenario(input),t=process.cpuUsage(start)
    values[j]=(t.user+t.system)/1000
    assert.deepEqual(result,expected)
    if(k>=8)times[j].push(values[j])
   }
   if(k>=8)ratios.push(values[1]/values[0])
  }
  console.log(JSON.stringify({node:process.version,seats:s.seats.length,workers:s.units.length,terrainRuns:s.terrain.length,surfaceRuns:s.surfaces.length,bytes:Buffer.byteLength(input),hash:expected.hash,pairedSamples:40,cpuMsP50P95:{prior:stat(times[0]),current:stat(times[1]),ratio:stat(ratios)}}))
 }
}
