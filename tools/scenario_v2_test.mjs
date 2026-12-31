import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,scenarioRoom,scenarioTitle,readScenarioTitle,scenarioAnnouncement,announcedHash,hashPrefix,FORMAT,MAP_KEYS,SIZE_KEYS,BUILTIN_KEYS,VERSION2} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {report as triggerReport} from '../engine/scenario_triggers.mjs'

const v2=(map='sapphire-coast',size='small',count=2)=>({format:FORMAT,version:2,name:'River workshop',description:'Author a city from scratch.',tags:['city','workshop'],
 template:{map,size,seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%9],team:i%2+1,color:i,bot:i>1,stock:null,era:null,start:null})),terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null})
const author=()=>{const s=v2();s.seats[0].start=[40,40];s.seats[1].start=[140,140];return s}
const copy=o=>structuredClone(o),world=(s,opts={watch:true})=>new World(scenarioRoom(s,opts))
const fingerprint=w=>{
 const h=createHash('sha256')
 for(const a of [w.terrain,w.land,w.block,w.fields,w.oilLand])h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 h.update(JSON.stringify([w.tick,w.win,w.random.state,w.bases,[...w.reserves.values()],w.players.map(p=>[p.civ,p.team,p.color,p.stock,p.era,p.used,p.cap,p.tech]),w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.stock,o.job,o.resource,o.source,o.cargo,o.build]),w.wild,w.scenarioLayout,w.scenarioTriggers]))
 return h.digest('hex')
}
const invalid=(s,error)=>assert.throws(()=>canonicalScenario(s),error)
{
 const s=author(),a=canonicalScenario(s),t=copy(s);t.tags.reverse()
 assert.equal(a.hash,canonicalScenario(t).hash)
 invalid({...s,version:8},/version/)
 invalid({...s,version:7},/missing|unexpected/i)
 invalid({...s,description:'bad\nline'},/description/)
 invalid({...s,tags:['same','same']},/distinct/)
 invalid({...s,template:{...s.template,kind:'freeform'}},/template kind/)
 invalid({...s,template:{...s.template,opening:'custom-script'}},/opening/)
 invalid({...s,template:{...s.template,fairStarts:1}},/Fair starts/)
 invalid({...s,seats:[{...s.seats[0],start:[17,40]},s.seats[1]]},/Start tile/)
 invalid({...s,seats:[{...s.seats[0],start:[40.2,40]},s.seats[1]]},/Start tile/)
 invalid({...s,removals:[[80,80,'food']]},/blank template/)
 invalid({...s,sites:[[0,'unknown',60,60]]},/site kind/)
 invalid({...s,units:[[0,'unknown',60,60]]},/unit kind/)
 invalid({...s,units:[[0,'worker',60,60],[1,'worker',60,60]]},/overlap/)
 invalid({...s,triggers:{format:'no',version:2}},/missing|unsupported/)
 const close=copy(s);close.seats[1].start=[50,40];assert.throws(()=>world(close),/32 tiles/)
 const title=scenarioTitle('AoN2026122940','cafe',a.hash,s.name)
 assert(title.length<=48&&readScenarioTitle(title,'AoN2026122940','cafe'))
 assert.equal(readScenarioTitle(title,'AoN2026122939','cafe'),null)
 assert.equal(announcedHash(['Host: '+scenarioAnnouncement(a.hash,2)],hashPrefix(a.hash),1),null)
 assert.equal(announcedHash(['Host: '+scenarioAnnouncement(a.hash,2)],hashPrefix(a.hash),2),a.hash)
 console.log('Pass V2 strict version/metadata/start/templates/civilian roles, canonical tags, distinct V1/V2 title and digest announcement')
}
{
 const s=author(),start=world(s)
 assert.deepEqual(start.bases,[[40,40],[140,140]])
 assert.deepEqual(start.owned.map(o=>o.k),['hq','hq'],'minimal uses only mandatory civilian HQs and oil reserves')
 assert(start.terrain.every(v=>v===3)&&start.land.every(v=>v===1))
 assert.equal(start.reserves.size,2);assert.equal(start.wild.length,0);assert.equal(start.cliffs.length,0)
 assert(!start.objs.some(o=>o.i<0&&o.r!==undefined),'blank minimal has no scattered neutral nodes')
 const p=scenarioPreview(start);assert.deepEqual(p.bases,s.seats.map(p=>p.start))
 assert.equal(Buffer.from(p.removalMask,'base64').some(Boolean),false)
 // An actually authored water basin, roads, civilian buildings and units.
 for(let y=70;y<78;y++)s.terrain.push([70,y,12,'water'])
 s.resources=[[48,48,'food',180],[32,48,'timber',300],[48,40,'steel',500],[65,65,'oil',2000],[148,148,'food',180],[132,148,'timber',300],[148,140,'steel',500]]
 s.sites=[[0,'home',34,36],[0,'farm',48,37],[0,'road',56,56],[0,'bridge',72,71],[0,'port',69,75],[0,'oil',65,65],[0,'refinery',60,65],[1,'home',134,136]]
 s.units=[[0,'worker',42,45],[0,'worker',43,45],[0,'trade',57,57],[0,'fishing',74,73],[0,'cargo',78,74],[1,'worker',142,145]]
 s.template.fairStarts=true
 s.seats[0].stock=[100,200,300,400,500]
 const a=world(s,{watch:false,seat:0}),q=scenarioPreview(a)
 assert.equal(a.terrain[74+73*a.n],-1)
 assert(a.owned.some(o=>o.k==='fishing'&&o.x===74.5&&o.y===73.5))
 assert(a.owned.some(o=>o.k==='cargo'&&o.x===78.5&&o.y===74.5))
 assert(a.owned.some(o=>o.k==='bridge')&&a.owned.some(o=>o.k==='port'))
 assert.equal(a.players[0].stock[0],100)
 assert(q.oilFields.some(([x,y,stock])=>x===65&&y===65&&stock===2000))
 assert.equal(q.authoredSites.length,s.sites.length);assert.equal(q.authoredUnits.length,s.units.length)
 assert.deepEqual(q.fairness.warnings,[])
 // Same canonical file independently generates the same complete authored opening.
 const reversed=copy(s);reversed.resources.reverse();reversed.sites.reverse();reversed.units.reverse();reversed.terrain.reverse()
 assert.equal(canonicalScenario(reversed).hash,canonicalScenario(s).hash)
 assert.equal(fingerprint(world(reversed,{watch:false,seat:0})),fingerprint(a))
 const unaffordable=copy(s);unaffordable.sites.push([0,'flats',52,55])
 assert.throws(()=>world(unaffordable),/later starting era/)
 unaffordable.seats[0].era=1;assert(world(unaffordable).owned.some(o=>o.k==='flats'))
 const hqOverlap=copy(s);hqOverlap.sites.push([0,'home',40,40]);assert.throws(()=>world(hqOverlap),/legal footprint/)
 const waterWorker=copy(s);waterWorker.units.push([1,'worker',75,74]);assert.throws(()=>world(waterWorker),/cannot occupy/)
 const landBoat=copy(s);landBoat.units.push([1,'cargo',125,125]);assert.throws(()=>world(landBoat),/cannot occupy/)
 const low=copy(s);low.resources=low.resources.filter(r=>r[0]!==148||r[1]!==140);assert.throws(()=>world(low),/Fair starts.*Steel/)
 low.template.fairStarts=false;assert(scenarioPreview(world(low)).fairness.warnings.some(x=>x.includes('Steel')))
 const uneven=copy(s);uneven.resources.push([34,50,'timber',5000]);assert.throws(()=>world(uneven),/Timber varies/)
 const crowded=author();crowded.units=Array.from({length:15},(_,i)=>[0,'worker',35+i,51])
 assert.throws(()=>world(crowded),/population capacity/);crowded.sites=[[0,'home',34,36]];assert.equal(world(crowded).players[0].used,15)
 const reserved=author();reserved.resources=[[47,34,'oil',200]];assert.throws(()=>world(reserved),/free land|clear 3/)
 const centers=author();centers.sites=Array.from({length:4},(_,i)=>[0,'townCenter',70+i*8,120])
 assert.equal(world(centers).players[0].sites.townCenter,4)
 centers.sites.push([0,'townCenter',102,120]);assert.throws(()=>world(centers),/townCenter limit of 4/)
 console.log('Pass actual blank minimal, custom HQs, authored civilian sites/road/oil and land/sea units, exact stock, fairness and illegal placement/capacity checks')
}
{
 const s=author();s.template.kind='generated';s.template.opening='standard';s.template.map='river-valley'
 const a=world(s),p=scenarioPreview(a)
 assert.deepEqual(a.bases,s.seats.map(p=>p.start));assert(a.players.every(p=>p.hq.hp>0&&p.pad.stock>0))
 assert(a.owned.some(o=>o.k==='home')&&a.owned.some(o=>o.k==='worker'))
 const mask=Buffer.from(p.removalMask,'base64'),j=mask.findIndex(r=>r>=1&&r<=3),x=j%a.n,y=j/a.n|0,kind=['food','timber','steel'][mask[j]-1]
 assert(j>=0)
 const target=a.ids[a.block[j]]
 s.removals=[[x,y,kind]]
 s.terrain=[[x,y,1,'land']]
 s.resources=[[x,y,'food',333]]
 const b=world(s),q=scenarioPreview(b)
 assert(!b.ids[target.id]||b.ids[target.id].k!==target.k||b.ids[target.id].stock!==target.stock)
 assert(q.nodes.some(r=>r[0]===x&&r[1]===y&&r[2]===0&&r[3]===333))
 assert.equal(Buffer.from(q.removalMask,'base64')[j],0)
 const wrong=copy(s);wrong.removals=[[x,y,kind==='timber'?'food':'timber']];assert.throws(()=>world(wrong),/No matching generated/)
 const protectedStart=copy(s);const near=a.objs.find(o=>o.i===-1&&o.r===0&&Math.hypot(o.x-a.bases[0][0],o.y-a.bases[0][1])<15)
 protectedStart.removals=[[Math.floor(near.x),Math.floor(near.y),'food']];assert.throws(()=>world(protectedStart),/protected opening/)
 const oil=mask.findIndex(r=>r===4)
 if(oil>=0){const removeOil=copy(s);removeOil.removals=[[oil%a.n,oil/a.n|0,'oil']];removeOil.terrain=[];removeOil.resources=[];const drained=world(removeOil);assert(!drained.reserves.has(oil));assert.equal(drained.oilLand[oil],0)}
 console.log('Pass generated custom starts, actual expected neutral removal/repaint/replacement and protected opening checks')
}
{
 const s=author()
 s.triggers={format:'age-of-nukes-scenario-triggers',version:2,objectives:[{id:'arrival',audience:0,title:'Private arrival'},{id:'done',audience:'all',title:'Public task'}],
 triggers:[{id:'welcome',name:'Arrival',when:[{kind:'start'}],effects:[{kind:'message',audience:0,title:'Welcome',text:'Private note'},{kind:'complete',objective:'arrival'},{kind:'grant',seat:0,resource:'food',amount:50}]},
 {id:'later',name:'Later',when:[{kind:'timer',ticks:5}],effects:[{kind:'complete',objective:'done'}]}]}
 const value=canonicalScenario(s)
 const a=world(value.canonical,{watch:false,seat:0})
 assert(a.scenarioTriggers&&a.scenarioTriggers.fired.length===0)
 a.step()
 assert.deepEqual(a.scenarioTriggers.granted[0],[50,0,0,0,0])
 assert(triggerReport(a,0).objectives.some(o=>o.id==='arrival'&&o.completedAt===1))
 assert(!triggerReport(a,1).objectives.some(o=>o.id==='arrival'))
 const b=decode(encode(clone(a)));assert.equal(fingerprint(a),fingerprint(b))
 for(let i=0;i<9;i++){a.step();b.step()}
 assert.equal(fingerprint(a),fingerprint(b));assert.equal(a.scenarioTriggers.granted[0][0],50)
 assert(triggerReport(a,1).objectives.some(o=>o.id==='done'&&o.completedAt===5))
 const server={code:'SCENARIO-V2',start:1000},members=[{name:'First'},{name:'Second'}]
 const peer1=world(value.canonical,{server,members,seat:0}),peer2=world(value.canonical,{server,members,seat:1})
 for(let i=0;i<25;i++){peer1.step();peer2.step()}
 assert.equal(fingerprint(peer1),fingerprint(peer2))
 const changed=copy(s);changed.triggers.triggers[0].effects[2].amount++
 assert.notEqual(canonicalScenario(changed).hash,value.hash)
 // Authored abstract objective victory is still settled by the same
 // deterministic runtime, even on a blank custom map.
 const win=copy(s);win.triggers={format:'age-of-nukes-scenario-triggers',version:2,objectives:[],triggers:[{id:'finish',name:'Finish',when:[{kind:'timer',ticks:2}],effects:[{kind:'victory',seat:1}]}]}
 const finished=world(win,{watch:false,seat:0});finished.step();assert.equal(finished.win,-1);finished.step();assert.equal(finished.win,1)
 console.log('Pass actual nested trigger canonical hash, tick-zero install, one-shot grants, owner reports and deterministic save/online-shaped playback')
}
for(const [i,size] of SIZE_KEYS.entries()){
 const s=v2(MAP_KEYS[[0,6,12,13,4,11][i]],size,12)
 const n=canonicalScenario(s).n
 s.seats.forEach((p,j)=>{p.start=[Math.round(24+(n-49)*(j%4)/3),Math.round(24+(n-49)*Math.floor(j/4)/2)]})
 const w=world(s),p=scenarioPreview(w)
 assert.equal(w.players.length,12);assert.deepEqual(w.bases,s.seats.map(p=>p.start))
 assert.equal(w.owned.length,12)
 assert.equal(p.fairness.rows.length,12)
 assert(w.players.every(p=>p.hq.hp>0&&p.pad.stock>0))
}
for(const map of MAP_KEYS){
 const s=v2(map,'small',2);s.template.kind='generated';s.template.opening='standard'
 const w=world(s);assert(w.players.every(p=>p.hq.hp>0&&p.pad.stock>0))
}
console.log('Pass all six sizes with twelve actual custom blank starts and all 14 standard generated V2 templates')

// A real large authored opening, not a renderer-only placeholder. The
// scenario permits thousands of explicitly placed civilian workers while
// retaining actual housing capacity and map occupancy constraints.
{
 const s=v2('heartland','colossal',12)
 s.rules.pop=500
 for(let i=0;i<12;i++){
  const x=[40,160,280,400][i%4],y=[50,220,390][Math.floor(i/4)]
  s.seats[i].start=[x,y]
  for(let j=0;j<20;j++)s.sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3])
  for(let j=0;j<(i<8?167:166);j++)s.units.push([i,'worker',x+12+j%14,y-12+Math.floor(j/14)])
 }
 const began=performance.now(),w=world(s),p=scenarioPreview(w)
 assert.equal(w.players.length,12)
 assert.equal(w.owned.filter(o=>o.k==='worker').length,2000)
 assert.equal(w.owned.filter(o=>o.k==='home').length,240)
 assert(w.players.every(p=>p.used<=p.cap))
 assert.equal(p.authoredUnits.length,2000);assert.equal(p.authoredSites.length,240)
 assert.equal(new Set(w.owned.filter(o=>o.k==='worker').map(o=>Math.floor(o.x)+Math.floor(o.y)*w.n)).size,2000)
 console.log('Pass actual Colossal authored opening: 12 seats, 2,000 workers, 240 houses, legal population and preview; '+(performance.now()-began).toFixed(0)+' ms construction/preview (not FPS)')
}
