// Actual scenario file, map, room commitment and save/replay invariants.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync,symlinkSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {roomTitle,readRoomTitle} from '../engine/lobby.mjs'
import {canonicalScenario,scenarioRoom,checkScenarioRoom,scenarioOptions,scenarioTitle,readScenarioTitle,scenarioAnnouncement,announcedHash,hashPrefix,FORMAT,MAP_KEYS,SIZE_KEYS,BUILTIN_KEYS,MAX_BYTES,MAX_CELLS,MAX_RESOURCES} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {prepareIslandTerrain,terrainAt} from '../engine/maps.mjs'
import {scenarioStore} from '../engine/scenario_store.mjs'

const base=(map='sapphire-coast',size='small',count=2)=>({format:FORMAT,version:1,name:'Shared valley',template:{map,size,seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:i%2+1,color:i,bot:i>1,stock:null,era:null})),terrain:[],resources:[]})
const copy=v=>structuredClone(v)
const hash=w=>{
 const h=createHash('sha256')
 for(const a of [w.terrain,w.land,w.block,w.fields,w.oilLand])h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 h.update(JSON.stringify([w.tick,w.random.state,w.bases,[...w.reserves.values()],w.players.map(p=>[p.civ,p.color,p.team,p.bot,p.stock,p.era,p.tech,p.used,p.cap]),w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.stock,o.hp,o.build,o.job,o.resource,o.source,o.cargo]),w.wild]))
 return h.digest('hex')
}
const invalid=(s,part)=>assert.throws(()=>canonicalScenario(s),part)
{
 const s=base()
 assert.equal(canonicalScenario(s).scenario.template.seed,42)
 assert.equal(canonicalScenario({...s,template:{...s.template,seed:0}}).scenario.template.seed,0)
 invalid({...s,version:8},/version/)
 invalid({...s,version:7},/missing|unexpected/i)
 invalid({...s,version:3},/unexpected/)
 invalid({...s,version:2},/unexpected/)
 invalid({...s,extra:true},/unexpected/)
 invalid({...s,template:{...s.template,seed:0x7fffffff}},/Seed/)
 invalid({...s,template:{...s.template,map:'other'}},/map template/)
 invalid({...s,name:'bad\nname'},/name/)
 invalid({...s,rules:{...s.rules,pop:177}},/population/)
 invalid({...s,rules:{...s.rules,speed:8}},/speed/)
 invalid({...s,seats:[{...s.seats[0],civ:'custom:not-installed'},s.seats[1]]},/installed civilization/)
 invalid({...s,seats:[s.seats[0],{...s.seats[1],color:0}]},/different color/)
 invalid({...s,seats:[{...s.seats[0],bot:true},s.seats[1]]},/Human seats/)
 invalid({...s,seats:[s.seats[0],{...s.seats[1],stock:[1,2,3,4,100001]}]},/Starting stock/)
 invalid({...s,seats:[s.seats[0],{...s.seats[1],era:4}]},/Seat era/)
 invalid({...s,terrain:[[0,0,2,'land'],[1,0,1,'water']]},/overlap/)
 invalid({...s,terrain:[[183,0,2,'land']]},/length/)
 invalid({...s,terrain:[[1,1,1,'script']]},/brush/)
 invalid({...s,terrain:[[1.5,1,1,'land']]},/Terrain x/)
 invalid({...s,resources:[[10,10,'food',20],[10,10,'steel',20]]},/overlap/)
 invalid({...s,resources:[[10,10,'oil',20]]},/resource type/)
 invalid({...s,resources:[[10,10,'steel',0]]},/Resource stock/)
 invalid({...s,resources:Array(MAX_RESOURCES+1).fill([1,1,'food',20])},/Too many/)
 invalid({...s,template:{...s.template,size:'colossal'},terrain:Array.from({length:200},(_,i)=>[0,i,448,'land'])},/65,536/)
 invalid('x'.repeat(MAX_BYTES+1),/512 KiB/)
 invalid('{bad',/JSON/)
 invalid(JSON.stringify(s).replace('"version":1','"version":1,"version":1'),/repeated field/)
 invalid(JSON.stringify(s).replace('"version":1','"version":1,"ver\\u0073ion":1'),/repeated field/)
 const opts=scenarioOptions(s),digest=canonicalScenario(s).hash
 for(const mark of ['', 'cafe']){
  const title=scenarioTitle('AoN2026122939',mark,digest,s.name)
  assert(title.length<=48)
  assert.deepEqual(readScenarioTitle(title,'AoN2026122939',mark),{prefix:hashPrefix(digest),name:title.split(' ').slice(2).join(' ')})
  assert.equal(readRoomTitle(title,'AoN2026122939',mark),null)
  assert.equal(readScenarioTitle(title,'AoN2026122938',mark),null)
  const normal=roomTitle('AoN2026122935',mark,{...opts,title:'Regular'})
  assert(readRoomTitle(normal,'AoN2026122935',mark))
  assert.equal(readScenarioTitle(normal,'AoN2026122935',mark),null)
  assert.equal(readScenarioTitle(title+'x'.repeat(48),'AoN2026122939',mark),null)
 }
 assert.equal(announcedHash(['Host: '+scenarioAnnouncement(digest)],hashPrefix(digest)),digest)
 assert.equal(announcedHash(['Host: hello'],hashPrefix(digest)),null)
 // Historical examples above stay unchanged. The current scenario
 // tokens reject all immediately previous builds, even with equal civ mark.
 const fresh=['AoN2027010261','AoN2027010262','AoN2027010263','AoN2027010264','AoN2027010265','AoN2027010266','AoN2027010267']
 const previous=[...['AoN202612319','AoN202612320'].flatMap(prefix=>Array.from({length:5},(_,i)=>prefix+(i+2))),...Array.from({length:5},(_,i)=>'AoN202701010'+(i+1)),'AoN2027010112','AoN2027010113','AoN2027010114','AoN2027010115','AoN2027010116','AoN2027010122','AoN2027010123','AoN2027010124','AoN2027010125','AoN2027010126','AoN2027010127',...Array.from({length:7},(_,i)=>'AoN202701013'+(i+2)),...Array.from({length:7},(_,i)=>'AoN202701019'+(i+1)),...Array.from({length:7},(_,i)=>'AoN202701020'+(i+1)),...Array.from({length:7},(_,i)=>'AoN202701021'+(i+1)),...Array.from({length:7},(_,i)=>'AoN202701022'+(i+1)),...Array.from({length:7},(_,i)=>'AoN202701023'+(i+1)),...Array.from({length:7},(_,i)=>'AoN202701024'+(i+1)),...Array.from({length:7},(_,i)=>'AoN202701025'+(i+1))]
 for(const current of fresh){
  const next=scenarioTitle(current,'cafe',digest,s.name)
  assert(next.length<=48&&readScenarioTitle(next,current,'cafe'))
  assert(!readScenarioTitle(next,current,'aadd'))
  for(const retired of previous)assert(!readScenarioTitle(next,retired,'cafe'))
  for(const other of fresh.filter(b=>b!==current))assert(!readScenarioTitle(next,other,'cafe'))
  for(const ordinary of ['AoN2027010260','AoN2027010250','AoN2027010240','AoN2027010230','AoN2027010220','AoN2027010210','AoN2027010200','AoN2027010190','AoN2027010130','AoN2027010120','AoN2027010110','AoN2027010100'])assert(!readRoomTitle(next,ordinary,'cafe'))
 }
 for(const retired of previous){
  const title=scenarioTitle(retired,'cafe',digest,s.name)
  for(const current of fresh)assert(!readScenarioTitle(title,current,'cafe'))
 }
 const conflict=digest.slice(0,40)+(digest.slice(40)==='0'.repeat(24)?'1':'0').repeat(24)
 assert.throws(()=>announcedHash(['Host: '+scenarioAnnouncement(digest),'Guest: '+scenarioAnnouncement(conflict)],hashPrefix(digest)),/Conflicting/)
 console.log('Pass: strict keys/types/duplicate JSON/seat/map/size/stock/brush/limits, separate immutable digest titles and conflicting full announcements')
}
// Independent original point-wise mask oracle. The preview may optimize
// its geometry raster, but both strict radii, interior bounds and all live
// tile predicates must agree for every cell of a real generated World.
function assertPreviewMasks(w,p){
 const n=w.n,units=new Uint8Array(n*n),edit=new Uint8Array(n*n),resource=new Uint8Array(n*n)
 for(const a of [...w.owned.filter(o=>!o.b),...(w.wild||[])]){
  const cx=Math.floor(a.x),cy=Math.floor(a.y)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const x=cx+dx,y=cy+dy;if(x>=0&&y>=0&&x<n&&y<n)units[x+y*n]=1
  }
 }
 const near=(x,y,r)=>w.bases.some(([a,b])=>(x-a)**2+(y-b)**2<r*r)
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
  const j=x+y*n
  edit[j]=+(!units[j]&&!w.block[j]&&!w.fields[j]&&!w.oilLand[j]&&!near(x,y,18))
  resource[j]=+(!units[j]&&!near(x,y,6)&&w.free(x,y))
 }
 assert.deepEqual(Buffer.from(p.editMask,'base64'),Buffer.from(edit),'exact terrain protection')
 assert.deepEqual(Buffer.from(p.resourceMask,'base64'),Buffer.from(resource),'exact resource protection')
}
function editablePair(w){
 const p=scenarioPreview(w),mask=Buffer.from(p.editMask,'base64')
 assertPreviewMasks(w,p)
 for(let y=1;y<w.n-1;y++)for(let x=1;x<w.n-2;x++)if(mask[x+y*w.n]&&mask[x+1+y*w.n])return {p,x,y}
 throw Error('Template has no editable adjacent tiles')
}
{
 const s=base(),r=scenarioRoom(s,{watch:true}),w=new World(r)
 const normal={...r};delete normal.scenario;delete normal.scenarioHash
 const old=new World(normal)
 assert.equal(hash(w),hash(old),'empty overlay leaves ordinary world and RNG exact')
 const {p,x,y}=editablePair(w),a=copy(s),b=copy(s)
 a.terrain=[[x+1,y,1,'land'],[x,y,1,'land']]
 a.resources=[[x+1,y,'steel',300],[x,y,'food',175]]
 b.terrain=[[x,y,2,'land']]
 b.resources=[...a.resources].reverse()
 a.seats[1].stock=b.seats[1].stock=[5,6,7,8,9];a.seats[1].era=b.seats[1].era=2
 const ca=canonicalScenario(a),cb=canonicalScenario(b)
 assert.equal(ca.canonical,cb.canonical);assert.equal(ca.hash,cb.hash)
 const wa=new World(scenarioRoom(ca.canonical,{watch:true})),wb=new World(scenarioRoom(cb.canonical,{watch:true}))
 assert.equal(hash(wa),hash(wb))
 assert.equal(wa.terrain[x+y*w.n],3);assert.equal(wa.land[x+y*w.n],1)
 assert.deepEqual(wa.players[1].stock,[5,6,7,8,9]);assert.equal(wa.players[1].era,2)
 assert(wa.objs.some(o=>Math.floor(o.x)===x&&Math.floor(o.y)===y&&o.r===0&&o.stock===175))
 assert(wa.objs.some(o=>Math.floor(o.x)===x+1&&Math.floor(o.y)===y&&o.r===2&&o.stock===300))
 const q=scenarioPreview(wa);assertPreviewMasks(wa,q)
 assert.equal(Buffer.from(q.preview,'base64')[x+y*w.n],173)
 assert.equal(Buffer.from(q.editMask,'base64')[x+y*w.n],0)
 assert.equal(Buffer.from(q.resourceMask,'base64')[x+y*w.n],0)
 const hq=w.players[0].hq,hx=Math.floor(hq.x),hy=Math.floor(hq.y)
 assert.throws(()=>new World(scenarioRoom({...s,terrain:[[hx,hy,1,'water']]},{watch:true})),/protected/)
 assert.throws(()=>new World(scenarioRoom({...s,resources:[[hx,hy,'food',50]]},{watch:true})),/free land/)
 assert.throws(()=>new World(scenarioRoom({...s,terrain:[[x,y,1,'water']],resources:[[x,y,'food',50]]},{watch:true})),/free land/)
 const tampered=scenarioRoom(a,{watch:true})
 tampered.seed++
 assert.throws(()=>new World(tampered),/seed/)
 const wrong=scenarioRoom(a,{watch:true});wrong.scenario.name+='!';assert.throws(()=>new World(wrong),/digest/)
 for(let i=0;i<260;i++){wa.step();wb.step()}
 assert.equal(hash(wa),hash(wb))
 const restored=decode(encode(clone(wa)))
 checkScenarioRoom(restored.room)
 assert.equal(restored.room.scenarioHash,ca.hash);assert.equal(hash(wa),hash(restored))
 for(let i=0;i<120;i++){wa.step();restored.step()}
 assert.equal(hash(wa),hash(restored),'scenario save/resume stayed deterministic')
 const members=[{name:'Peer one'},{name:'Peer two'}],server={code:'fake-room',start:123456}
 const online1=new World(scenarioRoom(ca.canonical,{server,members,seat:0})),online2=new World(scenarioRoom(cb.canonical,{server,members,seat:1}))
 for(let i=0;i<150;i++){online1.step();online2.step()}
 assert.equal(hash(online1),hash(online2),'same preimported scenario => identical peer worlds')
 assert.throws(()=>scenarioRoom(a,{server,members:[members[0]],seat:0}),/human seats/)
 console.log('Pass: exact empty default world, canonical sorting, actual terrain/resource/stock/era, protected sites, twin worlds, save/clone/continuation, identical online-shaped peers')
}
let generated=0,maxMs=0
for(const [map,size,count] of [...MAP_KEYS.map(k=>[k,'small',2]),...SIZE_KEYS.map((size,i)=>[[MAP_KEYS[0],MAP_KEYS[6],MAP_KEYS[12],MAP_KEYS[13],MAP_KEYS[4],MAP_KEYS[11]][i],size,12])]){
 const s=base(map,size,count),started=performance.now(),w=new World(scenarioRoom(s,{watch:true})),{p,x,y}=editablePair(w)
 assert.equal(w.players.length,count)
 const row=Buffer.from(p.editMask,'base64')
 assert.equal(row.length,w.n*w.n)
 for(const [i,player] of w.players.entries()){
  assert(player.hq.hp>0&&w.land[Math.floor(player.hq.x)+Math.floor(player.hq.y)*w.n])
  assert.equal(row[Math.floor(player.hq.x)+Math.floor(player.hq.y)*w.n],0)
  assert.equal(player.civ,i%BUILTIN_KEYS.length)
 }
 s.terrain=[[x,y,1,'land']];s.resources=[[x,y,'timber',420]]
 const applied=new World(scenarioRoom(s,{watch:true}))
 assert.equal(applied.terrain[x+y*w.n],3)
 assert(applied.objs.some(o=>Math.floor(o.x)===x&&Math.floor(o.y)===y&&o.r===1&&o.stock===420))
 assert.deepEqual(w.bases,applied.bases)
 maxMs=Math.max(maxMs,performance.now()-started);generated++
}
console.log('Pass:',generated,'actual templates/size cases including all 14 maps and all six sizes with twelve seats, slowest paired preview+play World '+maxMs.toFixed(0)+'ms (not frame rate)')
{
 const s=base('heartland','small',4)
 s.version=2;Object.assign(s.template,{kind:'blank',opening:'minimal',fairStarts:false})
 Object.assign(s,{description:'',tags:[],removals:[],sites:[],units:[],triggers:null})
 const starts=[[18,18],[50,18],[18,50],[165,165]]
 s.seats.forEach((seat,i)=>{seat.start=starts[i]})
 const w=new World(scenarioRoom(s,{watch:true})),p=scenarioPreview(w)
 assert.deepEqual(w.bases,starts);assertPreviewMasks(w,p)
 console.log('Pass: exact legacy and custom edge/overlapping opening apron masks, all cells')
}
// Ring Islands computes one exact immutable radius context for the whole
// terrain pass. Check standalone per-tile formula and generated World bytes,
// including an explicit shifted start and unchanged non-ring/template paths.
{
 for(const [size,count,custom] of [['small',3,false],['colossal',12,false],['colossal',6,true]]){
  const s=base('islands',size,count)
  if(custom){
   s.version=2;Object.assign(s.template,{kind:'generated',opening:'standard',fairStarts:false})
   Object.assign(s,{description:'',tags:[],removals:[],sites:[],units:[],triggers:null})
   s.seats.forEach(seat=>seat.start=null)
   const generated=new World(scenarioRoom(s,{watch:true}))
   s.seats.forEach((seat,i)=>seat.start=generated.bases[i].slice());s.seats[0].start[0]+=2
  }
  const w=new World(scenarioRoom(s,{watch:true})),n=w.n,mid=n/2
  const context=prepareIslandTerrain(w.room,mid,w.bases)
  assert(context&&Object.isFrozen(context)&&Object.isFrozen(context.homes)&&context.homes.every(Object.isFrozen))
  assert(!Object.hasOwn(w,'islandTerrain'),'Terrain context must not be retained in World state')
  const terrain=new Float32Array(n*n),land=new Uint8Array(n*n)
  for(let j=0;j<n*n;j++){
   const x=j%n+.5,y=(j/n|0)+.5
   const expected=terrainAt(w.room,x,y,mid,w.bases,null)
   assert(Object.is(expected,terrainAt(w.room,x,y,mid,w.bases,null,context)),'Prepared ring island formula changed')
   terrain[j]=expected;land[j]=+(expected>=0)
  }
  assert.deepEqual(w.terrain,terrain);assert.deepEqual(w.land,land)
  assertPreviewMasks(w,scenarioPreview(w))
 }
 for(const [map,count] of [['islands',2],['islands',4],['team-islands',6],['heartland',6]]){
  const w=new World(scenarioRoom(base(map,'small',count),{watch:true}))
  assert.equal(prepareIslandTerrain(w.room,w.n/2,w.bases),null,'Non-ring map must use original terrain path')
 }
 console.log('Pass: exact immutable ring island terrain pass, custom start, original standalone and non-ring paths')
}


{
 const folder=mkdtempSync(join(tmpdir(),'aon-scenario-cache-'))
 try{
  const value=canonicalScenario(base()),store=scenarioStore(folder)
  store.put(value);assert.equal(scenarioStore(folder).get(value.hash).canonical,value.canonical)
  assert.equal(store.get('../not-a-hash'),null)
  const corrupt='f'.repeat(64)
  writeFileSync(join(folder,'scenario-cache',corrupt+'.json'),value.canonical)
  assert.equal(scenarioStore(folder).get(corrupt),null)
  const external=join(folder,'outside.json');writeFileSync(external,value.canonical)
  const symlink='a'.repeat(64);symlinkSync(external,join(folder,'scenario-cache',symlink+'.json'))
  assert.equal(scenarioStore(folder).get(symlink),null)
 }finally{rmSync(folder,{recursive:true,force:true})}
 console.log('Pass: persistent content-addressed cache, misnamed files and symlink rejection')
}
