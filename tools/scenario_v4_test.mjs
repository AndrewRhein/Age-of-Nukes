// Generic authored existing-game facility, ready berth and naval placement
// tests. No flight, targeting, ordnance or weapon behavior is exercised.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {commission,capacity} from '../engine/airfields.mjs'
import {canonicalScenario,scenarioRoom,scenarioTitle,readScenarioTitle,scenarioAnnouncement,announcedHash,hashPrefix,FORMAT,BUILTIN_KEYS,SIZE_KEYS} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'
const base=(size='small',count=2)=>({format:FORMAT,version:4,name:'Port and terminal',description:'Authored existing logistics objects.',tags:['port','terminal'],template:{map:'heartland',size,seed:42,kind:'blank',opening:'minimal',fairStarts:false},
 rules:{level:0,resources:1,era:2,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%9],team:i%2+1,color:i,bot:i>1,stock:null,era:null,start:null})),terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null,berths:[]})
const fixture=()=>{const s=base();s.seats[0].start=[40,40];s.seats[1].start=[140,140];return s}
const make=(s,opts={watch:false,seat:0})=>new World(scenarioRoom(s,opts)),copy=s=>structuredClone(s)
const fingerprint=w=>{
 const h=createHash('sha256')
 for(const a of [w.terrain,w.land,w.block,w.fields,w.oilLand])h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 h.update(JSON.stringify([w.tick,w.random.state,w.bases,w.players.map(p=>[p.civ,p.team,p.bot,p.stock,p.era,p.used,p.cap,p.sites]),w.owned.map(o=>[o.id,o.k,o.i,o.x,o.y,o.turn,o.home,o.inside,o.flight,o.job,o.sq,o.berths?[...o.berths]:null]),w.scenarioLayout]))
 return h.digest('hex')
}
function port(s){
 s.terrain=Array.from({length:20},(_,i)=>[75,75+i,20,'deep-water'])
 s.sites=[[0,'airport',60,46,1],[0,'heliport',60,60,0],[0,'armory',48,62,0]]
 for(let j=0;j<10;j++)s.sites.push([0,'home',20+j%5*3,56+Math.floor(j/5)*3,0])
 s.units=[[0,'landing',80,80,null],[0,'cargo',90,90,null]]
 return s
}
{
 const s=fixture(),p=scenarioPalette(4,'builtin:france',2)
 assert.equal(p.sites.length,35);assert.equal(p.units.length,36);assert.equal(p.berths.length,6)
 const airport=p.sites.find(o=>o.id==='airport');assert(airport.turnAllowed&&airport.footprint[0]===11&&airport.footprint[1]===3)
 const a=p.berths.find(o=>o.id==='airlift'),l=p.berths.find(o=>o.id==='lift')
 assert.equal(a.facility,'airport');assert.equal(a.capacity,12);assert.equal(a.state,'inside-ready')
 assert.equal(l.facility,'heliport');assert.equal(l.capacity,1);assert.equal(l.state,'at-helipad')
 assert.equal(p.units.find(o=>o.id==='landing').terrain,'deep-water')
 assert(!p.berths.some(o=>['bomber','heavyBomber','drone','strikeDrone','shahed','kamikaze'].includes(o.id)))
 for(const e of [...p.sites,...p.units,...p.berths])for(const field of ['damage','range','reload','target','payload','fuel','bombs','weapon','speed','hp'])assert(!Object.hasOwn(e,field))
 const old=scenarioPalette(3,'builtin:france',2);assert(!Object.hasOwn(old,'berths'));assert(!old.sites.some(x=>x.id==='airport'))
 const current=canonicalScenario(s),title=scenarioTitle('AoN2026122942','cafe',current.hash,s.name)
 assert(title.length<=48&&readScenarioTitle(title,'AoN2026122942','cafe'));assert(!readScenarioTitle(title,'AoN2026122941','cafe'))
 assert.equal(announcedHash(['Host: '+scenarioAnnouncement(current.hash,4)],hashPrefix(current.hash),4),current.hash)
 assert.equal(announcedHash(['Host: '+scenarioAnnouncement(current.hash,4)],hashPrefix(current.hash),3),null)
 assert.throws(()=>canonicalScenario({...s,version:8}),/version/)
 assert.throws(()=>canonicalScenario({...s,version:7}),/missing|unexpected/i)
 assert.throws(()=>canonicalScenario({...s,sites:[[0,'home',60,60,1]]}),/quarter-turn/)
 assert.throws(()=>canonicalScenario({...s,sites:[[0,'airport',60,60,4]]}),/quarter turn/)
 assert.throws(()=>canonicalScenario({...s,units:[[0,'airlift',60,60,null]]}),/unit kind/)
 assert.throws(()=>canonicalScenario({...s,berths:[[0,'airlift',60,60]]}),/owned authored airport/)
 assert.throws(()=>canonicalScenario({...s,sites:[[1,'airport',60,60,0]],berths:[[0,'airlift',60,60]]}),/owned authored airport/)
 assert.throws(()=>canonicalScenario({...s,sites:[[0,'heliport',60,60,0]],berths:[[0,'airlift',60,60]]}),/owned authored airport/)
 assert.throws(()=>canonicalScenario({...s,sites:[[0,'airport',60,60,0]],berths:Array(13).fill([0,'airlift',60,60])}),/Too many authored aircraft/)
 assert.throws(()=>canonicalScenario({...s,sites:[[0,'heliport',60,60,0]],berths:Array(2).fill([0,'lift',60,60])}),/Too many authored aircraft/)
 console.log('Pass V4 authoritative generic metadata, airport quarter-turn, facility ownership/type/capacity, no arbitrary aircraft positions, separate protocol')
}
{
 const s=port(fixture())
 s.berths=[...Array(11).fill([0,'airlift',60,46]),[0,'awacs',60,46],[0,'lift',60,60]]
 const a=make(s,{watch:true}),p=scenarioPreview(a),airport=a.owned.find(o=>o.k==='airport'),heliport=a.owned.find(o=>o.k==='heliport')
 assert.equal(airport.turn,1);assert.equal(airport.size,11);assert.equal(airport.span,3)
 let footprint=0;a.footprint(airport,j=>{assert.equal(a.block[j],airport.id);footprint++});assert.equal(footprint,33)
 assert.equal(airport.berths.size,capacity('airport'));assert.equal(airport.berths.size,12)
 for(const id of airport.berths){const u=a.ids[id];assert.equal(u.i,0);assert.equal(u.home,airport.id);assert.equal(u.inside,airport.id);assert.equal(u.flight,'ready')}
 const lift=a.owned.find(o=>o.k==='lift');assert.equal(lift.home,heliport.id);assert.equal(lift.job,'idle')
 assert(a.players[0].bot,'ready-only commission must not alter bot identity')
 assert.equal(p.authoredBerths.length,13);assert.equal(p.authoredSites.find(r=>r[1]==='airport')[6],1)
 assert.deepEqual(a.owned.filter(o=>['landing','cargo'].includes(o.k)).map(o=>[o.k,Math.floor(o.x),Math.floor(o.y)]),[['landing',80,80],['cargo',90,90]])
 const reordered=copy(s);reordered.berths.reverse();reordered.sites.reverse();reordered.units.reverse()
 assert.equal(canonicalScenario(s).hash,canonicalScenario(reordered).hash)
 assert.equal(fingerprint(a),fingerprint(make(reordered,{watch:true})))
 // Ordinary default commission still queues an existing computer-owned
 // transport; authored ready-only uses the same inside placement without
 // changing unrelated player state. No departure/flight is simulated.
 const single=port(fixture()),old=make(single,{watch:true}),ready=make(single,{watch:true})
 const stock=old.players[0].stock.slice(),before=old.players[0].bot
 const q=commission(old,old.owned.find(o=>o.k==='airport'),'airlift')
 const r=commission(ready,ready.owned.find(o=>o.k==='airport'),'airlift',true)
 assert.equal(q.flight,'queued');assert.equal(r.flight,'ready')
 assert(q.inside&&r.inside);assert.deepEqual(old.players[0].stock,stock);assert.deepEqual(ready.players[0].stock,stock)
 assert.equal(old.players[0].bot,before);assert.equal(ready.players[0].bot,before)
 const shallow=copy(s);shallow.terrain=shallow.terrain.map(([x,y,n])=>[x,y,n,'water'])
 assert.throws(()=>make(shallow),/deep-water hull/)
 const nearShore=copy(s);nearShore.units[0]=[0,'landing',75,75,null];assert.throws(()=>make(nearShore),/deep-water hull/)
 const tooClose=copy(s);tooClose.units[1]=[0,'cargo',82,80,null];assert.throws(()=>make(tooClose),/hull clearance/)
 const noArmory=copy(s);noArmory.sites=noArmory.sites.filter(r=>r[1]!=='armory');assert.throws(()=>make(noArmory),/Requires a completed Armory/)
 const tooEarly=copy(s);tooEarly.seats[0].era=1;assert.throws(()=>make(tooEarly),/later starting era|Advance to/)
 const over=copy(s);over.sites=over.sites.filter(r=>r[1]!=='home');assert.throws(()=>make(over),/population capacity/)
 const server={code:'V4-fake-room',start:1000},members=[{name:'One'},{name:'Two'}]
 // Both peers use the actual identical preimported opening. Their human
 // transports remain inside the ready berth; no flight or combat orders.
 const peer1=make(s,{server,members,seat:0}),peer2=make(reordered,{server,members,seat:1})
 assert.equal(fingerprint(peer1),fingerprint(peer2))
 const restored=decode(encode(clone(peer1)));assert.equal(fingerprint(peer1),fingerprint(restored))
 for(let i=0;i<30;i++){peer1.step();peer2.step();restored.step()}
 assert.equal(fingerprint(peer1),fingerprint(peer2));assert.equal(fingerprint(peer1),fingerprint(restored))
 console.log('Pass actual rotated footprint, 12 ready owner berths, transport helipad, normal default commission unchanged, actual hull depth/clearance and prerequisite/population checks, save/peer Worlds')
}
for(const [i,size] of SIZE_KEYS.entries()){
 const s=base(size,12),n=canonicalScenario(s).n
 s.seats.forEach((p,j)=>{p.start=[Math.round(24+(n-49)*(j%4)/3),Math.round(24+(n-49)*Math.floor(j/4)/2)]})
 for(const [i,p] of s.seats.entries()){
  const [x,y]=p.start;s.sites.push([i,'airport',x+10,y+10,i%4],[i,'heliport',x-10,y+10,0],[i,'home',x-10,y-6,0])
  s.berths.push([i,'airlift',x+10,y+10],[i,'lift',x-10,y+10])
 }
 const w=make(s,{watch:true}),p=scenarioPreview(w)
 assert.equal(p.authoredBerths.length,24);assert.equal(w.owned.filter(o=>o.k==='airport').length,12)
 assert.equal(w.owned.filter(o=>o.k==='airlift'&&o.inside&&o.flight==='ready').length,12)
 assert(w.players.every(p=>p.used<=p.cap))
}
console.log('Pass actual twelve-seat airports, rotated footprints and owned ordinary transport berths on all six sizes')
{
 const s=base('colossal',12)
 s.terrain=Array.from({length:35},(_,i)=>[20,120+i,408,'deep-water'])
 for(let i=0;i<12;i++){
  const x=[40,160,280,400][i%4],y=[50,220,390][Math.floor(i/4)];s.seats[i].start=[x,y]
  s.sites.push([i,'airport',x+10,y+10,i%4],[i,'heliport',x-10,y+10,0])
  for(let j=0;j<8;j++)s.sites.push([i,'home',x-20+j%4*3,y-2+Math.floor(j/4)*3,0])
  for(let j=0;j<12;j++)s.berths.push([i,'airlift',x+10,y+10])
  s.berths.push([i,'lift',x-10,y+10])
  for(let j=0;j<8;j++){
   const a=i*8+j;s.units.push([i,'landing',30+a%16*7,125+Math.floor(a/16)*5,null])
  }
 }
 const began=performance.now(),w=make(s,{watch:true}),p=scenarioPreview(w)
 assert.equal(p.authoredBerths.length,156)
 assert.equal(w.owned.filter(o=>o.k==='airlift'&&o.inside&&o.flight==='ready').length,144)
 assert.equal(w.owned.filter(o=>o.k==='lift').length,12)
 assert.equal(w.owned.filter(o=>o.k==='landing').length,96)
 assert(w.players.every(p=>p.used<=p.cap))
 console.log('Pass actual Colossal twelve-seat authored opening: 144 ready airport berths, 12 transport helipads, 96 ordinary naval transports, legal caps and real preview; '+(performance.now()-began).toFixed(0)+' ms assembly (not FPS)')
}
