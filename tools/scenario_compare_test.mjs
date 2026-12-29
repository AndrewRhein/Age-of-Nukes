import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode} from '../engine/save.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {configureScenarioTemplate} from '../engine/scenario_template_config.mjs'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {prepareScenarioComparison,scenarioRevisionSnapshot,compareScenarioRevisions,ScenarioComparisonError,MAX_COMPARE_REPORT_BYTES} from '../engine/scenario_compare.mjs'
const copy=structuredClone,world=s=>new World(scenarioRoom(s,{watch:true}))
const snapshot=v=>scenarioRevisionSnapshot(world(v.canonical))
function compare(a,b,limit=16){
 const prepared=prepareScenarioComparison(a,b,undefined,undefined,limit),left=snapshot(prepared.before),right=prepared.before.hash===prepared.after.hash?left:snapshot(prepared.after)
 const result=compareScenarioRevisions(prepared,left,right)
 assert(Buffer.byteLength(JSON.stringify(result))<=MAX_COMPARE_REPORT_BYTES)
 return result
}
const tiles=mask=>{
 if(!mask.bits){assert.equal(mask.changedTiles,0);assert.equal(mask.bounds,null);return []}
 const b=Buffer.from(mask.bits,'base64'),out=[]
 assert.equal(b.length,Math.ceil(mask.edge**2/8))
 for(let i=0;i<mask.edge**2;i++)if(b[i>>3]&(1<<(i&7)))out.push([i%mask.edge,Math.floor(i/mask.edge)])
 assert.equal(out.length,mask.changedTiles)
 const xs=out.map(p=>p[0]),ys=out.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys)
 assert.deepEqual(mask.bounds,[x,y,Math.max(...xs)-x+1,Math.max(...ys)-y+1])
 return out
}
const checkDiffError=(a,b,ha,hb,limit,stage,re)=>assert.throws(()=>prepareScenarioComparison(a,b,ha,hb,limit),e=>e instanceof ScenarioComparisonError&&e.stage===stage&&re.test(e.message))
{
 const all=[scenarioTemplate('river-valley-classic').scenario,scenarioTemplate('balanced-two-townships').scenario,scenarioTemplate('four-river-crossings').scenario,scenarioTemplate('coastal-logistics').scenario,scenarioV5RegionFixture()]
 for(const s of all){
  const reordered=Object.fromEntries(Object.entries(s).reverse()),a=canonicalScenario(s),b=JSON.stringify(reordered,null,2)
  const r=compare(a.canonical,b)
  assert(r.sameHash);assert.equal(r.validation.worlds,1);assert.equal(r.before.hash,r.after.hash)
  assert.deepEqual(r.fields,{metadata:[],template:[],rules:[]});assert(!r.summary.versionChanged);assert.equal(r.summary.authoredTerrainTiles,0);assert.equal(r.summary.actualTerrainTiles,0);assert.equal(r.summary.actualNeutralChanges,0)
  assert.equal(r.seats.length,0);assert.equal(r.actual.starts.length,0);assert.equal(r.resources.changeRecords,0);assert.equal(r.sites.changeRecords,0);assert.equal(r.units.changeRecords,0);assert.equal(r.berths.changeRecords,0)
  assert.equal(r.triggers.changeRecords,0);assert.equal(r.regions.changeRecords,0)
  assert.deepEqual(tiles(r.terrain.mask),[]);assert.deepEqual(tiles(r.actual.terrain.mask),[])
 }
 const s=all[1],a=canonicalScenario(s)
 checkDiffError('{"version":2,"version":2}',a.canonical,undefined,undefined,16,'before',/repeated/)
 checkDiffError(a.canonical,'{"version":2,"version":2}',undefined,undefined,16,'after',/repeated/)
 checkDiffError(' '.repeat(512*1024+1),a.canonical,undefined,undefined,16,'before',/512 KiB/)
 checkDiffError(a.canonical,' '.repeat(512*1024+1),undefined,undefined,16,'after',/512 KiB/)
 checkDiffError(a.canonical,a.canonical,'0'.repeat(64),undefined,16,'before',/hash changed/)
 checkDiffError(a.canonical,a.canonical,a.hash,'bad',16,'after',/hash changed/)
 checkDiffError(a.canonical,a.canonical,undefined,undefined,33,'request',/Detail limit/)
 checkDiffError(a.canonical,a.canonical,undefined,undefined,-1,'request',/Detail limit/)
 const longKey='x'.repeat(1000),ambiguous='{'+JSON.stringify(longKey)+':0,'+JSON.stringify(longKey)+':1}'
 assert.throws(()=>prepareScenarioComparison(ambiguous,a.canonical),e=>e.stage==='before'&&e.message.length<=512)
 const validated=prepareScenarioComparison(a.canonical,bare(a),a.hash,a.hash,0);assert.equal(validated.detailLimit,0)
 function bare(v){return JSON.parse(v.canonical)}
 console.log('Pass V1–V5 formatting/property-order same hash and zero semantic changes, one World fast path, strict raw duplicate/size/stale hash/detail bounds for both inputs')
}
{
 const a=scenarioTemplate('balanced-two-townships').scenario;a.template.fairStarts=false
 a.terrain=[[70,70,4,'land'],[75,70,2,'water']]
 const b=copy(a);b.name='After workshop';b.description='A changed city';b.tags=['city','edited'];b.rules.pop=300;b.seats[0].stock=[100,200,300,400,500]
 b.seats[1].color=5
 b.terrain=[[71,70,2,'land'],[73,70,1,'deep-water'],[75,70,2,'water'],[78,70,2,'water']]
 b.resources=b.resources.filter(r=>!(r[0]===48&&r[1]===40));const food=b.resources.find(r=>r[0]===48&&r[1]===48);food[3]+=100;b.resources.push([80,80,'steel',200])
 b.sites=b.sites.filter(r=>r[0]!==0);b.sites.push([0,'home',36,34])
 b.units=b.units.filter(r=>!(r[0]===0&&r[2]===42));b.units.push([0,'worker',44,45])
 const r=compare(a,b),repeated=compare(a,b);assert.deepEqual(r,repeated)
 assert.equal(r.validation.worlds,2);assert.equal(r.summary.metadataFields,3);assert.equal(r.summary.ruleFields,1);assert.equal(r.summary.seatChanges,2)
 assert.equal(r.terrain.added,2);assert.equal(r.terrain.removed,1);assert.equal(r.terrain.modified,1);assert.equal(r.terrain.mask.changedTiles,4)
 assert.deepEqual(tiles(r.terrain.mask),[[70,70],[73,70],[78,70],[79,70]])
 // Explicit authored land removal reveals underlying land: actual terrain
 // differs only on the newly wet cells and modified deep-water tile.
 assert.equal(r.actual.terrain.mask.changedTiles,3);assert.deepEqual(tiles(r.actual.terrain.mask),[[73,70],[78,70],[79,70]])
 assert.equal(r.actual.terrain.landToWater,3)
 assert.deepEqual([r.resources.added,r.resources.removed,r.resources.modified],[1,1,1]);assert.deepEqual(tiles(r.resources.mask),[[48,40],[48,48],[80,80]])
 assert.deepEqual([r.sites.added,r.sites.removed,r.sites.modified],[1,1,0]);assert.deepEqual(tiles(r.sites.mask),[[36,34],[34,36]])
 assert.deepEqual([r.units.added,r.units.removed,r.units.modified],[1,1,0])
 assert.equal(r.actual.neutralResources.modified,1);assert.equal(r.actual.neutralResources.added,1);assert.equal(r.actual.neutralResources.removed,1)
 assert.equal(r.actual.neutralResources.resourceTotals.find(x=>x.kind==='food').stockDelta,100);assert.equal(r.actual.neutralResources.resourceTotals.find(x=>x.kind==='steel').stockDelta,-300)
 const noDetails=compare(a,b,0);assert.equal(noDetails.resources.details.length,0);assert.equal(noDetails.resources.omitted,3);assert.deepEqual(noDetails.resources.mask,r.resources.mask)
 assert.deepEqual(noDetails.summary,r.summary)
 const reverse=compare(b,a);assert.equal(reverse.before.hash,r.after.hash);assert.equal(reverse.terrain.added,r.terrain.removed);assert.equal(reverse.resources.removed,r.resources.added)
 assert.deepEqual(reverse.terrain.mask,r.terrain.mask)
 console.log('Pass exact authored brush transition masks vs actual terrain/land, resource/seat/rule/metadata/civilian anchors diff, bounded no-detail counts and inverse compare')
}
{
 const a=scenarioTemplate('river-valley-classic').scenario,b=copy(a);b.template.seed=192
 const r=compare(a,b);assert.equal(r.terrain.mask.changedTiles,0);assert.equal(r.resources.changeRecords,0);assert(r.actual.terrain.mask.changedTiles>0);assert(r.actual.neutralResources.changeRecords>0);assert.equal(r.fields.template[0].field,'seed')
 const bigger=configureScenarioTemplate('river-valley-classic',{size:'colossal',seatCount:4,humanCount:2,seed:0}).scenario
 const q=compare(a,bigger);assert.equal(q.alignment.actualComparable,false);assert.equal(q.alignment.authoredEdge,448);assert.equal(q.actual.terrain.comparable,false);assert(!Object.hasOwn(q.actual.terrain,'mask'));assert.equal(q.actual.neutralResources.comparable,false);assert.equal(q.actual.neutralResources.resourceTotals.length,4);assert.equal(q.summary.actualTerrainTiles,null);assert(q.actual.starts.length>=2)
 const small=configureScenarioTemplate('blank-city-canvas',{size:'small'}).scenario,medium=configureScenarioTemplate('blank-city-canvas',{size:'medium'}).scenario
 medium.terrain=[[200,100,3,'water']]
 const alignedAuthored=compare(small,medium)
 assert.equal(alignedAuthored.alignment.authoredEdge,224);assert(!alignedAuthored.alignment.actualComparable)
 assert.deepEqual(tiles(alignedAuthored.terrain.mask),[[200,100],[201,100],[202,100]])
 const src=copy(a);src.version=2;src.description='';src.tags=[];src.template={...src.template,kind:'generated',opening:'standard',fairStarts:false};src.seats=src.seats.map(p=>({...p,start:null}));src.removals=[];src.sites=[];src.units=[];src.triggers=null
 const upgrade=compare(a,src);assert(upgrade.summary.versionChanged&&!upgrade.sameHash);assert.equal(upgrade.fields.template.length,0);assert.equal(upgrade.fields.metadata.length,0);assert.equal(upgrade.seats.length,0);assert.equal(upgrade.actual.terrain.mask.changedTiles,0);assert.equal(upgrade.actual.neutralResources.changeRecords,0)
 const w=world(src),p=scenarioPreview(w),mask=Buffer.from(p.removalMask,'base64'),j=mask.findIndex(v=>v>=1&&v<=3);assert(j>=0)
 const at=[j%w.n,Math.floor(j/w.n)],kind=['food','timber','steel'][mask[j]-1],after=copy(src)
 after.removals=[[...at,kind]];after.resources=[[...at,kind,1234]]
 const replacement=compare(src,after);assert.equal(replacement.removals.added,1);assert.equal(replacement.resources.added,1);assert.deepEqual(tiles(replacement.removals.mask),[at]);assert.equal(replacement.actual.neutralResources.modified,1)
 console.log('Pass actual generated seed changes, explicit non-aligned different dimensions, V1→V2 equivalent legacy defaults and actual generated-neutral replacement')
}
{
 const base=scenarioTemplate('balanced-two-townships').scenario,v3=copy(base);v3.version=3;v3.units=v3.units.map(r=>[...r,null])
 const v4=copy(v3);v4.version=4;v4.sites=v4.sites.map(r=>[...r,0]);v4.berths=[]
 const v5=copy(v4);v5.version=5
 for(const [a,b] of [[base,v3],[v3,v4],[v4,v5]]){
  const r=compare(a,b);assert(r.summary.versionChanged);assert.equal(r.sites.changeRecords,0);assert.equal(r.units.changeRecords,0);assert.equal(r.actual.terrain.mask.changedTiles,0);assert.equal(r.actual.neutralResources.changeRecords,0)
 }
 const grouped=copy(v3);grouped.units.push([0,'rifle',70,70,1],[0,'rifle',71,70,1],[0,'rifle',72,70,1])
 const regrouped=copy(grouped);for(const unit of regrouped.units)if(unit[4]===1)unit[4]=2
 const groupDiff=compare(grouped,regrouped)
 assert.equal(groupDiff.units.modified,3);assert.deepEqual(tiles(groupDiff.units.mask),[[70,70],[71,70],[72,70]])
 assert(groupDiff.units.details.every(d=>d.before[4]===1&&d.after[4]===2))
 const a=scenarioTemplate('coastal-logistics').scenario,b=copy(a)
 b.berths.push([0,'airlift',60,46]);b.berths=b.berths.filter(r=>r[1]!=='lift')
 b.sites.find(r=>r[1]==='airport')[4]=0
 const r=compare(a,b);assert.equal(r.berths.addedRows,1);assert.equal(r.berths.removedRows,1);assert.equal(r.berths.retainedRows,1);assert.equal(r.berths.changeRecords,2)
 assert.deepEqual(tiles(r.berths.mask),[[60,46],[60,60]]);assert.equal(r.sites.modified,1);assert.equal(r.sites.details[0].before[4],1);assert.equal(r.sites.details[0].after[4],0)
 console.log('Pass V2→V3→V4→V5 legacy normalization of group/turn defaults, actual existing generic berth multiset and site rotation comparison')
}
{
 const a=scenarioV5RegionFixture(),b=copy(a)
 b.triggers.regions[0].x=58;b.triggers.regions[0].name='New yard'
 b.triggers.objectives[0].title='Updated private arrival'
 b.triggers.triggers[0].when[0].holdTicks=190
 b.triggers.triggers.reverse();b.triggers.objectives.reverse()
 const r=compare(a,b)
 assert.equal(r.regions.modified,1);assert.equal(r.regions.affectedRegionMask.changedTiles,7*8);assert.deepEqual(r.regions.affectedRegionMask.bounds,[57,43,7,8])
 assert.equal(r.objectives.modified,1);assert.equal(r.triggers.modified,1);assert(r.triggerOrder.relativeOrderChanged);assert(r.objectiveOrder.relativeOrderChanged)
 assert.equal(r.actual.terrain.mask.changedTiles,0);assert.equal(r.summary.actualNeutralChanges,0)
 const inserted=copy(a);inserted.triggers.triggers.unshift({id:'welcome',name:'Welcome',when:[{kind:'start'}],effects:[{kind:'message',audience:'all',title:'Welcome',text:'A new scenario task.'}]})
 const addition=compare(a,inserted);assert.equal(addition.triggers.added,1);assert(addition.triggerOrder.changed&&!addition.triggerOrder.relativeOrderChanged)
 const no=copy(a);no.triggers=null;const deleted=compare(a,no)
 assert(deleted.triggerDocument.changed);assert.equal(deleted.regions.removed,1);assert.equal(deleted.triggers.removed,2);assert.equal(deleted.objectives.removed,2)
 console.log('Pass V5 named region footprint union, objective/trigger identity edits, meaningful order change and trigger document removal, unchanged actual terrain')
}
{
 const a=scenarioTemplate('twelve-boroughs').scenario;a.sites=[];a.units=[];a.rules.pop=500
 for(let i=0;i<12;i++){
  const [x,y]=a.seats[i].start
  for(let j=0;j<20;j++)a.sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3])
  for(let j=0;j<(i<8?167:166);j++)a.units.push([i,'worker',x+12+j%14,y-12+Math.floor(j/14),null])
 }
 const b=copy(a);for(const r of b.units)r[3]+=28;for(const r of b.resources)r[3]+=100
 b.terrain=Array.from({length:81},(_,i)=>[1,100+i,446,'water'])
 const began=performance.now(),prepared=prepareScenarioComparison(a,b,undefined,undefined,8),left=world(prepared.before.canonical),right=world(prepared.after.canonical)
 const graph=deserialize(encode(clone(right))),beforeSnapshot=scenarioRevisionSnapshot(left),afterSnapshot=scenarioRevisionSnapshot(right),worlds=performance.now()
 const r=compareScenarioRevisions(prepared,beforeSnapshot,afterSnapshot),done=performance.now()
 assert(isDeepStrictEqual(deserialize(encode(clone(right))),graph),'comparison mutated actual World')
 assert.equal(r.units.beforeCount,2000);assert.equal(r.units.afterCount,2000);assert.equal(r.units.added,2000);assert.equal(r.units.removed,2000);assert.equal(r.units.omitted,3992)
 assert.equal(r.sites.unchanged,240);assert.equal(r.resources.modified,36)
 assert.equal(r.terrain.mask.changedTiles,81*446);assert.equal(r.actual.terrain.mask.changedTiles,81*446)
 assert.equal(tiles(r.units.mask).length,4000);assert.equal(tiles(r.terrain.mask).length,81*446)
 const bytes=Buffer.byteLength(JSON.stringify(r));assert(bytes<MAX_COMPARE_REPORT_BYTES)
 console.log('Pass actual 12-seat Colossal 2,000 worker revisions / 240 homes, 4,000 changed unit anchors and '+(81*446)+' exact terrain cells, bounded '+bytes+' byte report; '+Math.round(worlds-began)+' ms World/snapshot, '+Math.round(done-worlds)+' ms comparison (not FPS)')
}
