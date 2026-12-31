// QA-only: actual local scenario_apply transaction on exact #607.
// Neutral authored houses and workers; no combat behavior or public relay.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {canonicalScenario,FORMAT,CIVILIAN_SITES} from '../engine/scenario_data.mjs'
const dir=mkdtempSync(join(tmpdir(),'aon-select-move-authority-'))
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent("globalThis.fetch=async()=>{throw Error('Public relay disabled in neutral local authoring QA')}"),'engine/bridge.mjs',String(server.address().port),'neutral-object-qa',dir],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),90000)
const doc=v=>({format:FORMAT,version:v,name:'Neutral relocation',description:'',tags:[],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[140,140]}],
 terrain:[[80,80,4,'deep-water']],resources:[[70,71,'steel',500]],removals:[],
 sites:[[0,'home',34,36,...v>=4?[0]:[]],[1,'home',134,136,...v>=4?[0]:[]]],
 units:[[0,'worker',42,45,...v>=3?[null]:[]],[1,'worker',142,145,...v>=3?[null]:[]]],
 triggers:null,...v>=4?{berths:[]}:{} })
const moved=(row,x,y)=>[row[0],row[1],x,y,...row.slice(4)]
const operation=(layer,row,to)=>[{op:'remove_civilian_'+layer,rows:[row]},{op:'add_'+layer,rows:[moved(row,...to)]}]
const has=(rows,row)=>rows.some(r=>JSON.stringify(r)===JSON.stringify(row))
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge closed');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 let id=0
 const request=async(op,data)=>{const requestId=++id;socket.write(JSON.stringify({op,requestId,...data})+'\n');return read(p=>p.scenario_result&&p.requestId===requestId)}
 const preview=async canonical=>request('scenario_preview',{scenario:canonical})
 const apply=async(base,ops,expectedHash=base.hash)=>request('scenario_apply',{scenario:base.canonical,expectedHash,operations:ops})
 const reject=async(base,ops,stage,pattern,expectedHash=base.hash)=>{
  const p=await apply(base,ops,expectedHash)
  assert.equal(p.ok,false);assert.equal(p.stage,stage,JSON.stringify(p));assert.match(p.error,pattern);assert(!Object.hasOwn(p,'canonical'));return p
 }
 const unchanged=async (base,before)=>{
  const p=await preview(base.canonical);assert(p.ok);assert.equal(p.hash,base.hash);assert.equal(p.preview,before.preview)
  assert.deepEqual(p.authoredSites,before.authoredSites);assert.deepEqual(p.authoredUnits,before.authoredUnits);assert.deepEqual(p.editorVisual,before.editorVisual)
 }
 await read(p=>p.token==='neutral-object-qa')
 const disk=()=>Object.fromEntries(readdirSync(dir).map(name=>[name,readFileSync(join(dir,name),'utf8')]))
 const initialDisk=disk()
 for(const v of [2,3,4,5]){
  const base=canonicalScenario(doc(v)),before=await preview(base.canonical);assert(before.ok,before.error)
  const source=base.scenario.sites[0],worker=base.scenario.units[0]
  assert.deepEqual(source,[0,'home',34,36,...v>=4?[0]:[]])
  assert.deepEqual(worker,[0,'worker',42,45,...v>=3?[null]:[]])
  // Same-anchor is exact canonical no-op, despite remove and re-add.
  for(const [layer,row] of [['sites',source],['units',worker]]){
   const same=await apply(base,operation(layer,row,row.slice(2,4)));assert(same.ok,same.error);assert.equal(same.hash,base.hash);assert.equal(same.canonical,base.canonical)
   assert.deepEqual(same.editorVisual,before.editorVisual)
  }
  // Existing authored anchor and overlap with adjacent real building footprint.
  await reject(base,operation('sites',source,[134,136]),'operation',/overlap|already|duplicate/i)
  const overlap=await apply(base,operation('sites',source,[135,136]))
  assert(!overlap.ok&&overlap.stage==='world'&&/footprint|overlap/i.test(overlap.error),JSON.stringify(overlap));assert(!Object.hasOwn(overlap,'canonical'))
  // Move onto deep water, and a stale exact row under a valid current hash.
  await reject(base,operation('units',worker,[81,80]),'world',/occupy|clearance|walkable|placement/i)
  await reject(base,operation('sites',[0,'office',34,36,...v>=4?[0]:[]],[72,80]),'operation',/exact matching/)
  await reject(base,operation('units',[0,'trade',42,45,...v>=3?[null]:[]],[75,83]),'operation',/exact matching/)
  await reject(base,operation('sites',source,[72,80]),'base',/Scenario changed\. Revalidate the base/i,'0'.repeat(64))
  await unchanged(base,before)
  // A valid site relocation, then worker relocation, with owner and suffix unchanged.
  const site=await apply(base,operation('sites',source,[72,80]));assert(site.ok,site.error)
  const siteDoc=canonicalScenario(site.canonical)
  assert(has(siteDoc.scenario.sites,moved(source,72,80)));assert(!has(siteDoc.scenario.sites,source))
  assert(has(siteDoc.scenario.sites,base.scenario.sites[1]));assert.deepEqual(siteDoc.scenario.units,base.scenario.units)
  assert.deepEqual(siteDoc.scenario.resources,base.scenario.resources);assert.deepEqual(siteDoc.scenario.terrain,base.scenario.terrain)
  assert(site.authoredSites.some(r=>r[0]===0&&r[1]==='home'&&r[2]===72&&r[3]===80))
  // Stale source in CURRENT moved doc rejects even when hash is current.
  await reject(siteDoc,operation('sites',source,[73,80]),'operation',/exact matching/)
  const person=await apply(siteDoc,operation('units',worker,[75,83]));assert(person.ok,person.error)
  const final=canonicalScenario(person.canonical);assert(has(final.scenario.units,moved(worker,75,83)));assert(!has(final.scenario.units,worker))
  assert.deepEqual(final.scenario.sites,siteDoc.scenario.sites);assert(has(final.scenario.units,base.scenario.units[1]))
  assert(person.authoredUnits.some(r=>r[0]===0&&r[1]==='worker'&&r[2]===75&&r[3]===83))
  const direct=await preview(final.canonical);assert(direct.ok);assert.equal(direct.hash,person.hash);assert.deepEqual(direct.editorVisual,person.editorVisual)
  // Exact inverse transaction reconstructs original canonical, equivalent
  // to native whole-document history adoption. No actual UI is claimed here.
  const undo=await apply(final,[...operation('units',moved(worker,75,83),[42,45]),...operation('sites',moved(source,72,80),[34,36])])
  assert(undo.ok,undo.error);assert.equal(undo.hash,base.hash);assert.equal(undo.canonical,base.canonical);assert.deepEqual(undo.editorVisual,before.editorVisual)
  await unchanged(base,before)
  assert.deepEqual(disk(),initialDisk,'authoring previews must not write scenario cache')
  console.log('Pass: actual local V'+v+' exact selected-row neutral House/worker move, same-anchor identity, occupied anchor/real footprint/water rejection, stale row/hash, owner/suffix, inverse canonical and no disk writes')
 }
 // Existing facility berth is outside the eligible civilian placement
 // palette. Verify explicit canonical/authority rejection rather than
 // inventing a berth field on an otherwise eligible civilian house.
 const bad=doc(4);bad.berths=[[0,'lift',34,36]]
 assert.throws(()=>canonicalScenario(bad),/heliport|facility|berth/i)
 assert(!CIVILIAN_SITES.includes('heliport'))
 const berth=doc(4);berth.sites.push([0,'heliport',60,60,0]);berth.berths=[[0,'lift',60,60]]
 const b=canonicalScenario(berth),before=await preview(b.canonical);assert(before.ok,before.error)
 assert(before.authoredBerths.some(r=>r[1]==='lift'))
 await reject(b,operation('sites',[0,'heliport',60,60,0],[66,60]),'operation',/only authored civilian sites/i)
 await unchanged(b,before)
 assert.deepEqual(disk(),initialDisk)
 console.log('Pass: actual authored generic transport berth remains untouched: invalid neutral-house berth cannot be canonicalized, non-civilian facility excluded from neutral object relocation')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close();rmSync(dir,{recursive:true,force:true})}
