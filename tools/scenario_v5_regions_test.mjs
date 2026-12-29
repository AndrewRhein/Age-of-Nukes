import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,canonicalScenarioTriggers,scenarioRoom,scenarioTitle,readScenarioTitle,scenarioAnnouncement,announcedHash,hashPrefix} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {canonicalTriggers,validRegionalProgress,report,advance,install,LIMITS} from '../engine/scenario_triggers.mjs'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
const copy=structuredClone
const region=(id,x,y,width,height)=>({id,name:id,x,y,width,height})
const condition=(region,seat=0,unit='worker',atLeast=1,holdTicks=1)=>({kind:'civilianRegion',seat,region,unit,atLeast,holdTicks})
const objective=(id,audience='all')=>({id,audience,title:id})
const trigger=(id,when,effects)=>({id,name:id,when,effects})
const complete=objective=>({kind:'complete',objective})
const done=objective=>({kind:'objectiveComplete',objective})
const doc=(regions,objectives,triggers)=>({format:'age-of-nukes-scenario-triggers',version:3,regions,objectives,triggers})
const fixture=()=>{const s=scenarioTemplate('balanced-two-townships').scenario;s.version=5;s.sites=s.sites.map(r=>[...r,0]);s.units=s.units.map(r=>[...r,null]);s.berths=[];return s}
const online=s=>new World(scenarioRoom(s,{server:{code:'REGION-TEST',start:1000},members:Array.from({length:s.seats.length},(_,i)=>({name:'Player '+i})),seat:0}))
const graph=w=>deserialize(encode(clone(w)))
const equalWorld=(a,b)=>assert(isDeepStrictEqual(graph(a),graph(b)),'actual saved World graphs diverged')
const one=doc([region('yard',58,44,4,7),region('depot',80,80,2,2)],[objective('arrival',0)],[trigger('dwell',[condition('yard',0,'worker',1,20)],[complete('arrival')])])
const example=canonicalScenario(readFileSync(new URL('scenario_v5_regions_example.json',import.meta.url),'utf8'));assert.equal(example.hash,canonicalScenario(scenarioV5RegionFixture()).hash);assert.equal(scenarioPreview(online(example.scenario)).authoredRegions.length,1)
{
 const s=fixture();s.triggers=one
 const a=canonicalScenario(s),b=copy(s);b.triggers.regions.reverse()
 assert.equal(canonicalScenario(b).hash,a.hash);assert.deepEqual(a.scenario.triggers.regions.map(r=>r.id),['depot','yard'])
 const nested=canonicalScenarioTriggers(JSON.stringify(one),2,5,a.n);assert.equal(nested.document.version,3)
 assert.equal(nested.hash,canonicalTriggers(nested.canonical,2,{allowRegions:true,mapEdge:a.n}).hash)
 assert.throws(()=>canonicalScenarioTriggers(JSON.stringify(one),2),/unsupported/)
 assert.throws(()=>canonicalScenario({...s,version:4}),/unsupported/)
 assert.throws(()=>canonicalScenarioTriggers(JSON.stringify(one),2,5),/mapEdge/)
 assert.throws(()=>canonicalScenarioTriggers(JSON.stringify(one),2,5,185),/mapEdge/)
 assert.throws(()=>canonicalScenarioTriggers(nested.canonical.replace('"version":3','"version":3,"version":3'),2,5,a.n),/repeated/)
 const invalid=(mutate,re)=>{const d=copy(s);mutate(d.triggers);assert.throws(()=>canonicalScenario(d),re)}
 invalid(t=>t.regions.push(copy(t.regions[0])),/duplicate ID/)
 invalid(t=>t.regions=Array.from({length:LIMITS.regions+1},(_,i)=>region('r'+i,80,80,1,1)),/entries/)
 invalid(t=>t.regions[0].width=0,/integer/)
 invalid(t=>t.regions[0].x=184,/integer/)
 invalid(t=>t.regions[0].width=184,/integer/)
 invalid(t=>t.regions[0].height=184,/integer/)
 invalid(t=>t.regions[0].name='bad\nlabel',/single-line/)
 invalid(t=>t.regions[0].extra='script',/unknown field/)
 invalid(t=>t.triggers[0].when[0].region='unknown',/unknown region/)
 invalid(t=>t.triggers[0].when[0].unit='rifle',/approved civilian/)
 invalid(t=>t.triggers[0].when[0].seat=2,/integer/)
 invalid(t=>t.triggers[0].when[0].atLeast=2001,/integer/)
 invalid(t=>t.triggers[0].when[0].holdTicks=0,/integer/)
 invalid(t=>t.triggers[0].when[0].holdTicks=LIMITS.ticks+1,/integer/)
 invalid(t=>t.triggers[0].when[0].action='move',/unknown field/)
 invalid(t=>t.triggers[0].when.push(done('arrival')),/dependency cycle/)
 const title=scenarioTitle('AoN2026122943','cafe',a.hash,s.name)
 assert(title.length<=48&&readScenarioTitle(title,'AoN2026122943','cafe'));assert(!readScenarioTitle(title,'AoN2026122942','cafe'))
 const announcement=scenarioAnnouncement(a.hash,5)
 assert.equal(announcedHash(['Host: '+announcement],hashPrefix(a.hash),5),a.hash);assert.equal(announcedHash(['Host: '+announcement],hashPrefix(a.hash),4),null)
 const v5=scenarioPalette(5,'builtin:france',2),v4=scenarioPalette(4,'builtin:france',2);assert.deepEqual({...v5,version:4},v4)
 const edited=applyScenario(a.canonical,a.hash,[{op:'set_triggers',document:one}]);assert.equal(edited.hash,a.hash)
 const old=fixture();old.version=4;const legacy=canonicalScenario(old);assert.throws(()=>applyScenario(legacy.canonical,legacy.hash,[{op:'set_triggers',document:one}]),/unsupported/)
 const copyRegion=applyScenario(a.canonical,a.hash,[{op:'copy_region',source:[70,70,4,4],destination:[80,80],transform:'mirror-x',layers:['terrain'],terrainMode:'overlay',seatMap:[]}])
 assert.deepEqual(copyRegion.scenario.triggers.regions,a.scenario.triggers.regions)
 const p=scenarioPreview(online(a.scenario));assert.deepEqual(p.authoredRegions,a.scenario.triggers.regions);assert.equal(p.authoredBerths.length,0)
 console.log('Pass strict V5 region IDs/bounds/role/seat/count/timer/dependency/version/duplicate checks, canonical named order, legacy parser rejects, V5 palette/transaction/preview and separate room token')
}
{
 const legacy=scenarioTemplate('community-prosperity').scenario;legacy.version=4;legacy.sites=legacy.sites.map(r=>[...r,0]);legacy.units=legacy.units.map(r=>[...r,null]);legacy.berths=[]
 const upgrade=copy(legacy);upgrade.version=5
 const a=canonicalScenario(legacy),b=canonicalScenario(upgrade);assert.notEqual(a.hash,b.hash);assert.deepEqual(a.scenario.triggers,b.scenario.triggers)
 const x=new World(scenarioRoom(a.canonical,{watch:true})),y=new World(scenarioRoom(b.canonical,{watch:true}))
 assert(!Object.hasOwn(y.scenarioTriggers,'regionHolds'));assert.deepEqual(scenarioPreview(y).authoredRegions,[])
 for(let i=0;i<5;i++){x.step();y.step()}
 assert.deepEqual(x.scenarioTriggers,y.scenarioTriggers);assert.deepEqual(report(x,0),report(y,0));assert.equal(report(y,0).version,2)
 console.log('Pass explicit V5 with existing legacy V2 trigger document retains exact trigger state and report shape')
}
{
 const s=fixture();s.triggers=doc([region('yard',58,44,4,7)],[objective('arrival',0),objective('dwell','all')],[
  trigger('arrival',[condition('yard',0,'worker',1,20)],[complete('arrival'),{kind:'message',audience:0,title:'Private arrival',text:'Workers stayed in the yard.'}]),
  trigger('phase',[done('arrival'),condition('yard',0,'worker',1,5)],[complete('dwell'),{kind:'message',audience:'all',title:'Milestone',text:'Civic phase complete.'}])
 ])
 const w=online(s),worker=w.owned.find(o=>o.i===0&&o.k==='worker')
 const go=(world,x,y)=>world.command(0,{kind:'go',what:'line',ids:[worker.id],x:x*100,y:y*100,target:0})
 const tickUntil=(world,predicate,max=300)=>{for(let i=0;i<max&&!predicate();i++)world.step();assert(predicate(),'actual worker did not reach expected condition')}
 assert.equal(w.scenarioTriggers.regionHolds[0][0],0)
 go(w,60,47);tickUntil(w,()=>w.scenarioTriggers.regionHolds[0][0]===5)
 assert.equal(w.scenarioTriggers.regionHolds[1][1],0,'phase guard must prevent pre-accrual')
 go(w,51,47);tickUntil(w,()=>w.scenarioTriggers.regionHolds[0][0]===0,100)
 assert.equal(report(w,0).objectives[0].completedAt,null)
 go(w,60,47);tickUntil(w,()=>w.scenarioTriggers.regionHolds[0][0]===10)
 const saved=decode(Buffer.from(encode(w))),cloned=clone(w)
 equalWorld(w,saved);equalWorld(w,cloned);assert(validRegionalProgress(w.scenarioTriggers,w.tick))
 const bad=copy(w.scenarioTriggers);bad.regionHolds[0][0]=999;assert(!validRegionalProgress(bad,w.tick))
 const wrong=copy(w.scenarioTriggers);wrong.regionHolds[1][0]=1;assert(!validRegionalProgress(wrong,w.tick))
 const start=w.tick
 for(let i=0;i<15;i++)for(const game of [w,saved,cloned])game.step()
 const r=report(w,0);assert.equal(r.objectives[0].completedAt,start+10);assert.equal(r.objectives[1].completedAt,start+15)
 for(const game of [saved,cloned]){equalWorld(w,game);assert.deepEqual(report(game,0),r)}
 assert.equal(r.version,3);assert.equal(report(w,1).objectives.length,1);assert(!JSON.stringify(report(w,1)).includes('Private arrival'))
 const packet=JSON.stringify(r);for(const key of ['regionHolds','regions','counts','holdTicks'])assert(!packet.includes(key),'No hidden live condition state exposed')
 assert(validRegionalProgress(w.scenarioTriggers,w.tick));const tampered=copy(w.scenarioTriggers);tampered.regionHolds[0][0]=1;assert(!validRegionalProgress(tampered,w.tick))
 assert.equal(r.messages.length,2);for(let i=0;i<8;i++)w.step();assert.equal(report(w,0).messages.length,2)
 console.log('Pass actual normal civilian move into named region, dwell reset on exit, re-entry contiguous threshold, objective gate waits exact next ticks, exact save/clone and private/public reports')
}
{
 const s=scenarioTemplate('coastal-logistics').scenario;s.version=5;s.triggers=doc([region('dock',80,80,20,20),region('crew',40,44,6,6)],
  [objective('cargo'),objective('any'),objective('not-worker'),objective('two-workers')],
  [trigger('cargo',[condition('dock',0,'cargo')],[complete('cargo')]),trigger('any',[condition('dock',0,'any')],[complete('any')]),
   trigger('not-worker',[condition('dock',0,'worker')],[complete('not-worker')]),trigger('two-workers',[condition('crew',0,'worker',2,2)],[complete('two-workers')])])
 const w=online(s);w.step();const r=report(w,0)
 assert.deepEqual(r.objectives.map(o=>o.completedAt),[1,1,null,null]);w.step();assert.equal(report(w,0).objectives[3].completedAt,2)
 // Minimal synthetic state only to isolate exact ownership/half-open border/
 // inside/dead exclusions; actual movement and berth opening tested above.
 const shape={tick:0,win:-1,n:184,room:{scenario:{version:5},mode:0,victory:'conquest'},players:[{id:0,stock:[0,0,0,0,0]},{id:1,stock:[0,0,0,0,0]}],alliance:[0,1],owned:[
  {i:0,k:'worker',hp:10,x:10,y:10},{i:0,k:'worker',hp:10,x:12,y:10},{i:1,k:'worker',hp:10,x:11,y:11},{i:0,k:'worker',hp:10,x:11,y:11,inside:7},{i:0,k:'worker',hp:0,x:11,y:11},{i:0,k:'trade',hp:10,x:11,y:11}
 ],note(){}}
 install(shape,JSON.stringify(doc([region('edge',10,10,2,2)],[objective('one'),objective('two'),objective('all')],
  [trigger('one',[condition('edge',0,'worker',1)],[complete('one')]),trigger('two',[condition('edge',0,'worker',2)],[complete('two')]),
   trigger('all',[condition('edge',0,'any',2)],[complete('all')])])))
 shape.tick=1;advance(shape);assert.deepEqual(report(shape,0).objectives.map(o=>o.completedAt),[1,null,1])
 console.log('Pass actual civilian cargo vs worker queries and grouped any counts; precise half-open ownership/inside/dead exclusions in isolated trigger state')
}
{
 const s=fixture();s.triggers=doc([region('yard',40,44,6,6)],[objective('a')],[trigger('a',[{kind:'stock',seat:0,resource:'food',atLeast:300},condition('yard',0,'worker',2,3)],[complete('a')])])
 s.seats[0].stock=[250,250,250,250,250]
 // Explicit declarative grant enables guard after its own tick, not during.
 s.triggers.triggers.push(trigger('grant',[{kind:'timer',ticks:5}],[{kind:'grant',seat:0,resource:'food',amount:50}]))
 const w=online(s);for(let i=0;i<5;i++)w.step();assert.equal(w.scenarioTriggers.regionHolds[0][1],0)
 for(let i=0;i<3;i++)w.step();assert.equal(report(w,0).objectives[0].completedAt,8)
 const same=copy(s);same.seats.forEach(p=>p.team=1);const ordinary=online(same);ordinary.step();assert.equal(ordinary.win,0);assert.equal(ordinary.scenarioTriggers.fired.length,0)
 console.log('Pass pre-effect guard semantics, existing grants/stock and normal victory precedence')
}
{
 const s=scenarioTemplate('twelve-boroughs').scenario;s.version=5;s.berths=[];s.rules.pop=500;s.sites=[];s.units=[]
 for(let i=0;i<12;i++){
  const [x,y]=s.seats[i].start
  for(let j=0;j<20;j++)s.sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3,0])
  for(let j=0;j<(i<8?167:166);j++)s.units.push([i,'worker',x+12+j%14,y-12+Math.floor(j/14),null])
 }
 const regions=Array.from({length:16},(_,i)=>region('r'+i,0,0,448,448))
 const triggers=Array.from({length:32},(_,i)=>trigger('t'+i,Array.from({length:4},(_,j)=>condition('r'+((i*4+j)%16),(i+j)%12,'worker',1,1000)),[{kind:'message',audience:0,title:'Later',text:'Civic dwell milestone'}]))
 s.triggers=doc(regions,[],triggers)
 const began=performance.now(),w=online(s),built=performance.now()
 for(let i=0;i<10;i++)w.step()
 assert.equal(w.scenarioTriggers.regionHolds.flat().filter(x=>x===10).length,128);assert.equal(w.scenarioTriggers.fired.length,0);assert(validRegionalProgress(w.scenarioTriggers,w.tick))
 const t=performance.now();assert.equal(w.owned.filter(o=>o.k==='worker').length,2000)
 const noTrigger=copy(s);noTrigger.triggers=null;const base=online(noTrigger),t0=performance.now();for(let i=0;i<10;i++)base.step();const t1=performance.now()
 console.log('Pass actual 12 seats / Colossal 2,000 civilian workers / maximum 16 regions, 32 triggers, 128 hold conditions; '+Math.round(built-began)+'ms opening, 10 actual ticks '+Math.round(t-built)+'ms with queries vs '+Math.round(t1-t0)+'ms without (not FPS)')
}
