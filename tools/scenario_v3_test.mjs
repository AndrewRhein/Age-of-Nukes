// Existing fictional game roster authoring only: generic placement,
// population, group identity, legal terrain and version compatibility.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,scenarioRoom,scenarioTitle,readScenarioTitle,scenarioAnnouncement,announcedHash,hashPrefix,FORMAT,BUILTIN_KEYS,ROSTER_SITES,ROSTER_UNITS,SIZE_KEYS,MAP_KEYS} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'

const base=(size='small',count=2)=>({format:FORMAT,version:3,name:'Grouped opening',description:'Existing roster authored in a blank map.',tags:['editor'],
 template:{map:'heartland',size,seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:i%2+1,color:i,bot:i>1,stock:null,era:null,start:null})),terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null})
const fixture=()=>{const s=base();s.seats[0].start=[40,40];s.seats[1].start=[140,140];return s}
const copy=s=>structuredClone(s),make=(s,opts={watch:false,seat:0})=>new World(scenarioRoom(s,opts))
const squad=(i,x,y,g,count=15)=>Array.from({length:count},(_,j)=>[i,'rifle',x+j%5,y+(j/5|0),g])
const digest=w=>{
 const h=createHash('sha256')
 for(const a of [w.terrain,w.land,w.block,w.fields,w.oilLand])h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 h.update(JSON.stringify([w.tick,w.squads,w.random.state,w.bases,w.players.map(p=>[p.civ,p.team,p.stock,p.era,p.used,p.cap,p.sites]),w.owned.map(o=>[o.id,o.k,o.i,o.x,o.y,o.sq,o.job,o.hp,o.build]),w.scenarioLayout]))
 return h.digest('hex')
}
{
 const s=fixture(),palette=scenarioPalette(3,'builtin:france',1)
 assert.equal(palette.sites.length,ROSTER_SITES.length);assert.equal(palette.units.length,ROSTER_UNITS.length)
 assert.equal(palette.version,3)
 const rifle=palette.units.find(u=>u.id==='rifle')
 assert.equal(rifle.squadSize,15);assert.equal(rifle.pop,10);assert(rifle.requiresGroup&&rifle.available)
 const medic=palette.units.find(u=>u.id==='medic'),flamer=palette.units.find(u=>u.id==='flamer')
 assert(medic.requiresGroup&&medic.squadSize===2&&medic.pop===2)
 assert(flamer.requiresGroup&&flamer.squadSize===6&&flamer.pop===6)
 const old=scenarioPalette(2,'builtin:france',1)
 assert(!old.units.some(u=>u.id==='rifle'))
 const early=scenarioPalette(3,'builtin:france',0).units.find(u=>u.id==='medic')
 assert(!early.available&&early.reason.includes('era'))
 assert.throws(()=>scenarioPalette(3,'custom:not-installed',0),/installed/)
 assert.throws(()=>scenarioPalette(3,'builtin:france',4),/era/)
 for(const o of [...palette.units,...palette.sites])for(const key of ['hp','damage','range','reload','target','weapon','ammo','speed','sight'])assert(!Object.hasOwn(o,key),'palette is generic metadata only')
 for(const kind of ['president','operator','strikeDrone','silo','airport','sub'])assert(![...palette.units,...palette.sites].some(o=>o.id===kind))
 const a=canonicalScenario(s),title=scenarioTitle('AoN2026122941','cafe',a.hash,s.name)
 assert(title.length<=48&&readScenarioTitle(title,'AoN2026122941','cafe'))
 assert(!readScenarioTitle(title,'AoN2026122940','cafe'))
 assert(!readScenarioTitle(title,'AoN2026122939','cafe'))
 assert.equal(announcedHash(['Host: '+scenarioAnnouncement(a.hash,3)],hashPrefix(a.hash),3),a.hash)
 assert.equal(announcedHash(['Host: '+scenarioAnnouncement(a.hash,3)],hashPrefix(a.hash),2),null)
 console.log('Pass authoritative V3 existing roster metadata, era/nation eligibility, generic-only fields and distinct version titles')
}
{
 const s=fixture()
 s.sites=[[0,'home',32,35],[0,'camp',36,50],[0,'academy',32,58],[1,'home',132,135]]
 s.units=[...squad(0,50,50,1),...squad(0,50,57,2,3),[0,'medic',58,53,null],[0,'scout',58,55,null],[0,'humvee',62,53,null],[0,'apc',66,53,null],...squad(1,150,150,1)]
 const a=make(s),p=scenarioPreview(a)
 const groups=Map.groupBy(a.owned.filter(o=>o.k==='rifle'),o=>o.sq)
 assert.equal(groups.size,3)
 assert.deepEqual([...groups.values()].map(g=>g.length).sort((a,b)=>a-b),[3,15,15])
 assert([...groups.values()].every(g=>g.every(o=>o.i===g[0].i)))
 assert.equal(a.players[0].used,17);assert.equal(a.players[1].used,10)
 assert(a.owned.filter(o=>o.k==='medic'||o.k==='scout').every(o=>!o.sq),'legacy null specialist rows remain individual')
 assert.equal(p.authoredUnits.length,s.units.length)
 assert.equal(p.authoredUnits.find(r=>r[1]==='rifle'&&r[0]===0)[6],1)
 const reordered=copy(s);reordered.units.reverse();reordered.sites.reverse()
 assert.equal(canonicalScenario(reordered).hash,canonicalScenario(s).hash)
 assert.equal(digest(make(reordered)),digest(a))
 const b=decode(encode(clone(a)))
 assert.equal(digest(a),digest(b))
 // No gameplay commands, no firing/targeting assertions: compare saved
 // initial authoring state and deterministic ordinary simulation only.
 for(let i=0;i<30;i++){a.step();b.step()}
 assert.equal(digest(a),digest(b))
 const server={code:'V3-fake-room',start:123456},members=[{name:'First'},{name:'Second'}]
 const x=make(s,{server,members,seat:0}),y=make(reordered,{server,members,seat:1})
 assert.equal(digest(x),digest(y))
 for(let i=0;i<35;i++){x.step();y.step()}
 assert.equal(digest(x),digest(y))
 console.log('Pass actual existing ground sites, grouped/partial squads, ordinary individual placements, pop, canonical identity, save/clone and online-shaped twins')
}
{
 const s=fixture()
 assert.throws(()=>canonicalScenario({...s,units:[[0,'rifle',50,50,null]]}),/Squad group/)
 assert.throws(()=>canonicalScenario({...s,units:[[0,'worker',50,50,1]]}),/null squad group/)
 assert.throws(()=>canonicalScenario({...s,units:[[0,'medic',50,50,1],[0,'medic',51,50,1],[0,'medic',52,50,1]]}),/member count/)
 assert.throws(()=>canonicalScenario({...s,units:[[0,'medic',50,50,1],[0,'scout',51,50,1]]}),/same existing unit kind/)
 assert.throws(()=>canonicalScenario({...s,units:squad(0,50,50,1,16)}),/member count/)
 assert.throws(()=>canonicalScenario({...s,units:[[0,'worker',50,50]]}),/group ID/)
 assert.throws(()=>canonicalScenario({...s,units:[[0,'operator',50,50,null]]}),/unit kind/)
 assert.throws(()=>canonicalScenario({...s,sites:[[0,'airport',50,50]]}),/site kind/)
 assert.throws(()=>make({...s,units:[[0,'rifle',50,50,1],[0,'rifle',56,50,1]]}),/spread out/)
 // A small water ring isolates one member even though its centroid is
 // near another. Actual connected movement components reject the group.
 const moat=copy(s);moat.terrain=[[79,79,3,'water'],[79,80,1,'water'],[81,80,1,'water'],[79,81,3,'water']]
 moat.units=[[0,'rifle',80,80,1],[0,'rifle',83,80,1]]
 assert.throws(()=>make(moat),/split across/)
 const spacing=copy(s);spacing.units=[[0,'humvee',60,60,null],[0,'medic',61,60,null]]
 assert.throws(()=>make(spacing),/starting clearance/)
 const wet=copy(s);wet.terrain=[[75,75,1,'water']];wet.units=[[0,'scout',75,75,null]]
 assert.throws(()=>make(wet),/cannot occupy/)
 const overlap=copy(s);overlap.sites=[[0,'camp',60,60]];overlap.units=[[0,'scout',60,60,null]]
 assert.throws(()=>make(overlap),/cannot occupy|starting clearance/)
 const tooEarly=copy(s);tooEarly.seats[0].era=0;tooEarly.units=[[0,'medic',60,60,null]]
 assert.throws(()=>make(tooEarly),/Advance|later/)
 const prerequisite=copy(s);prerequisite.sites=[[0,'academy',60,60]]
 assert.throws(()=>make(prerequisite),/Requires/)
 const restricted=copy(s);restricted.units=[[0,'superTank',60,60,null]]
 const item=scenarioPalette(3,'builtin:france',1).units.find(u=>u.id==='superTank')
 if(!item.available)assert.throws(()=>make(restricted),/Unavailable|unavailable|Advance/)
 const crowded=copy(s);crowded.units=[...squad(0,50,50,1),...squad(0,57,50,2)]
 assert.throws(()=>make(crowded),/population capacity/)
 console.log('Pass malformed and excluded roster IDs, invalid group count/spread/connectivity, blocked/wet/too-close ground placement, era/prerequisite/nation and population rejections')
}
{
 const s=fixture()
 s.sites=[[0,'home',32,35],[0,'camp',36,50],[0,'academy',32,58]]
 s.units=[[0,'medic',50,50,1],[0,'medic',51,50,1],...Array.from({length:6},(_,j)=>[0,'flamer',56+j%3,55+(j/3|0),2])]
 const world=make(s)
 const medics=world.owned.filter(o=>o.k==='medic'),flamers=world.owned.filter(o=>o.k==='flamer')
 assert.equal(medics.length,2);assert.equal(flamers.length,6)
 assert(medics.every(o=>o.sq===medics[0].sq&&o.squadCapacity===2))
 assert(flamers.every(o=>o.sq===flamers[0].sq&&o.squadCapacity===6))
 assert.notEqual(medics[0].sq,flamers[0].sq)
 assert.equal(world.players[0].used,8);assert.equal(digest(world),digest(decode(encode(world))))
 console.log('Pass authored specialist squad identity, six-flamer grouping, capacity and legacy-compatible canonical rows')
}
for(const [i,size] of SIZE_KEYS.entries()){
 const s=base(size,12),n=canonicalScenario(s).n
 s.seats.forEach((p,j)=>{p.start=[Math.round(24+(n-49)*(j%4)/3),Math.round(24+(n-49)*Math.floor(j/4)/2)]})
 for(const [i,p] of s.seats.entries()){
  const [x,y]=p.start;s.units.push([i,'scout',x+7,y+3,null]);s.sites.push([i,'camp',x-8,y+5])
 }
 const w=make(s,{watch:true});assert.equal(w.players.length,12);assert.equal(w.owned.filter(o=>o.k==='scout').length,12);assert.equal(w.owned.filter(o=>o.k==='camp').length,12)
}
console.log('Pass actual 12-seat generic roster placement on all six map sizes')
{
 const s=base('colossal',12);s.rules.pop=500
 for(let i=0;i<12;i++){
  const x=[40,160,280,400][i%4],y=[50,220,390][Math.floor(i/4)];s.seats[i].start=[x,y]
  for(let j=0;j<14;j++)s.sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3])
  for(let g=0;g<10;g++)s.units.push(...squad(i,x+10+(g%5)*7,y+3+Math.floor(g/5)*7,g+1))
  for(let j=0;j<(i<8?17:16);j++)s.units.push([i,'worker',x-10+j,y-14,null])
 }
 const began=performance.now(),w=make(s,{watch:true}),p=scenarioPreview(w)
 assert.equal(w.players.length,12);assert.equal(w.owned.filter(o=>!o.b).length,2000)
 assert.equal(w.owned.filter(o=>o.k==='rifle').length,1800)
 const groups=Map.groupBy(w.owned.filter(o=>o.k==='rifle'),o=>o.sq)
 assert.equal(groups.size,120);assert([...groups.values()].every(g=>g.length===15))
 assert(w.players.every(p=>p.used<=p.cap))
 assert.equal(p.authoredUnits.length,2000);assert.equal(p.authoredSites.length,168)
 console.log('Pass real Colossal generic roster opening: 2,000 authored units (120 grouped squads and workers), 12 seats, normal caps and real preview; '+(performance.now()-began).toFixed(0)+' ms construction/preview (not FPS)')
}
