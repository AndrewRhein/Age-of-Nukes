// Versioned, declarative Age of Nukes scenario files. Files are data only:
// no scripts, arbitrary paths, executable modules, actions or asset imports.
import {createHash} from 'node:crypto'
import {mapEdge,MAX_SEATS,MAX_TEAMS} from './maps.mjs'
import {nations,builtIn,types} from './roster.mjs'
import {civs} from './civs.mjs'
import {POPS,MINUTES,VICTORIES,encodeAuthoredSetup as encodeRoom,roomToken,ROOM_TITLE_LIMIT} from './lobby.mjs'
import {canonicalTriggers} from './scenario_triggers.mjs'

export const FORMAT='age-of-nukes-scenario', VERSION=1, VERSION2=2, VERSION3=3, VERSION4=4, VERSION5=5, VERSION6=6, VERSION7=7
export const MAX_BYTES=512*1024,MAX_RUNS=16384,MAX_CELLS=65536,MAX_RESOURCES=2048,MAX_REMOVALS=4096,MAX_SITES=1024,MAX_UNITS=4096,MAX_BERTHS=1024
export const MAP_KEYS=Object.freeze(['sapphire-coast','pine-inlet','sunset-basin','great-desert','desert-oasis','dune-sea','islands','team-islands','four-lakes','ring-basin','crossroads','heartland','river-valley','alpine-pass'])
export const SIZE_KEYS=Object.freeze(['small','medium','large','huge','vast','colossal'])
export const BUILTIN_KEYS=Object.freeze(['france','united-states','germany','united-kingdom','russia','israel','iran','china','japan'])
export const BRUSHES=Object.freeze({land:3,water:-1,'deep-water':-3})
export const SURFACES=Object.freeze(['grass','dead_grass','desert','snow'])
export const RESOURCES=Object.freeze({food:0,timber:1,steel:2})
export const V2_RESOURCES=Object.freeze({...RESOURCES,oil:3})
export const CIVILIAN_SITES=Object.freeze(['home','flats','office','farm','field','lumber','mine','market','townCenter','university','oil','refinery','hospital','road','bridge','port'])
export const CIVILIAN_UNITS=Object.freeze(['worker','trade','fishing','cargo'])
// V3 places stable, ordinary existing game roster IDs. No new equipment,
// custom stats, attack orders, strategic/transient assets or special
// airborne/berth/deployment states are accepted by this palette.
export const ROSTER_SITES=Object.freeze([...CIVILIAN_SITES,'camp','academy','garage','mill','works','heliport','shipyard','armory','repair','guard','bunker','fort','reinforced','lab','atGun','flak','coastal','fieldRepair'])
export const ROSTER_UNITS=Object.freeze([...CIVILIAN_UNITS,'rifle','mg','sniper','mortar','medic','engineer','scout','dog','special','flamer','humvee','lav','apc','lightTank','tank','heavyTank','destroyer','flameTank','arty','aa','radar','recovery','superTank','superArty'])
// V4 adds ordinary existing naval hulls and owned-facility berths, not
// arbitrary flight, weapon, deployment, payload or strategic states.
export const V4_SITES=Object.freeze([...ROSTER_SITES,'airport'])
export const V4_UNITS=Object.freeze([...ROSTER_UNITS,'boat','landing','corvette','frigate','ship','cruiser','battleship','tender'])
export const BERTH_UNITS=Object.freeze(['fighter','jet','cas','airlift','awacs','lift'])


// Version 1 retains these stable keys even if a later build adds maps.
const plain=o=>o!==null&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)
function fail(s){throw Error(s)}
const whole=(v,lo,hi,label)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:fail(label+' must be a whole number from '+lo+' to '+hi+'.')
const choice=(v,list,label)=>list.includes(v)?v:fail('Invalid '+label+'.')
function keys(o,list,label){
 if(!plain(o)||Object.keys(o).length!==list.length||!list.every(k=>Object.hasOwn(o,k)))fail(label+' has missing or unexpected fields.')
}
const textOK=(v,max,label)=>typeof v==='string'&&v.isWellFormed()&&v.trim()===v&&v.length>=1&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)?v:fail('Invalid '+label+'.')
// JSON.parse alone silently accepts repeated keys. Reject ambiguous files
// before interpreting them, with a shallow bounded scanner over valid JSON.
export function noDuplicateKeys(raw){return scanDuplicateKeys(raw,false)}
// Canonical entry points have already parsed the full JSON successfully.
// They need decoded object keys, but not decoded string values.
function scanDuplicateKeys(raw,parsed){
 let at=0
 const jsonSpace=c=>c===32||c===9||c===10||c===13
 const ws=parsed?()=>{while(jsonSpace(raw.charCodeAt(at)))at++}:()=>{while(/\s/.test(raw[at]||'')&&at<raw.length)at++}
 function string(key=false){
  const begin=at++
  while(at<raw.length){const c=raw[at++];if(c==='\\'){at++;continue}if(c==='"')break}
  if(key||!parsed)return JSON.parse(raw.slice(begin,at))
 }
 function value(depth){
  if(depth>16)fail('Scenario JSON is nested too deeply.')
  ws()
  if(raw[at]==='{'){
   at++;ws();const seen=new Set()
   if(raw[at]==='}'){at++;return}
   for(;;){
    ws();const k=string(true)
    if(seen.has(k))fail('Scenario JSON has a repeated field: '+k+'.')
    seen.add(k);ws();at++;value(depth+1);ws()
    if(raw[at++]==='}')break
   }
  }else if(raw[at]==='['){
   at++;ws();if(raw[at]===']'){at++;return}
   for(;;){value(depth+1);ws();if(raw[at++]===']')break}
  }else if(raw[at]==='"'){string()}
  else if(parsed)while(at<raw.length){const c=raw.charCodeAt(at);if(c===44||c===125||c===93||jsonSpace(c))break;at++}
  else while(at<raw.length&&!/[\s,}\]]/.test(raw[at]))at++
 }
 value(0)
}
export function civIndex(key){
 if(typeof key!=='string')return -1
 if(key.startsWith('builtin:'))return BUILTIN_KEYS.indexOf(key.slice(8))
 if(key.startsWith('custom:')){const i=civs.findIndex(c=>c.key===key.slice(7));return i<0?-1:builtIn+i}
 return -1
}
export function civKey(id){
 if(!Number.isInteger(id)||id<0||id>=nations.length)fail('Invalid civilization.')
 if(id<builtIn&&!BUILTIN_KEYS[id])fail('Civilization is not available in scenario version 1.')
 return id<builtIn?'builtin:'+BUILTIN_KEYS[id]:'custom:'+civs[id-builtIn].key
}
export function canonicalScenarioTriggers(input,seats,version=VERSION4,n=null){
 if(![VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7].includes(version))fail('Unsupported scenario trigger context version.')
 const checked=canonicalTriggers(input,seats,{allowRegions:version>=VERSION5,allowFlow:version>=VERSION7,mapEdge:n})
 scanDuplicateKeys(input,true)
 return checked
}
export function canonicalScenario(input){
 let raw
 if(typeof input==='string'){
  if(Buffer.byteLength(input,'utf8')>MAX_BYTES)fail('Scenario exceeds 512 KiB.')
  try{raw=JSON.parse(input)}catch{fail('Invalid scenario JSON.')}
  scanDuplicateKeys(input,true)
 }else{
  let encoded
  try{encoded=JSON.stringify(input)}catch{fail('Scenario must be plain JSON data.')}
  if(!encoded||Buffer.byteLength(encoded,'utf8')>MAX_BYTES)fail('Scenario exceeds 512 KiB or is not JSON.')
  raw=input
 }
 if(!plain(raw))fail('Scenario must be a JSON object.')
 if(raw.format!==FORMAT)fail('Not an Age of Nukes scenario.')
 if(![VERSION,VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7].includes(raw.version))fail('Unsupported scenario version.')
 const v2=raw.version>=VERSION2,v3=raw.version>=VERSION3,v4=raw.version>=VERSION4,v6=raw.version>=VERSION6
 keys(raw,['format','version','name','template','rules','seats','terrain','resources',...v2?['description','tags','removals','sites','units','triggers']:[],...v4?['berths']:[],...v6?['surfaces']:[]],'Scenario')
 const name=textOK(raw.name,80,'scenario name')
 let metadata={}
 if(v2){
  const description=raw.description===''?'':textOK(raw.description,240,'scenario description')
  if(!Array.isArray(raw.tags)||raw.tags.length>8)fail('Scenario tags must contain up to eight short labels.')
  const tags=raw.tags.map(t=>textOK(t,24,'scenario tag')).sort()
  if(new Set(tags).size!==tags.length)fail('Scenario tags must be distinct.')
  metadata={description,tags}
 }
 keys(raw.template,['map','size','seed',...v2?['kind','opening','fairStarts']:[]],'Template')
 const template={map:choice(raw.template.map,MAP_KEYS,'map template'),size:choice(raw.template.size,SIZE_KEYS,'map size'),seed:whole(raw.template.seed,0,0x7ffffffe,'Seed')}
 if(v2){
  template.kind=choice(raw.template.kind,['generated','blank'],'template kind')
  template.opening=choice(raw.template.opening,['standard','minimal'],'opening')
  if(typeof raw.template.fairStarts!=='boolean')fail('Fair starts must be true or false.')
  template.fairStarts=raw.template.fairStarts
 }
 keys(raw.rules,['level','resources','era','pop','victory','minutes','reveal','speed'],'Rules')
 const v=raw.rules
 const rules={level:whole(v.level,0,2,'Difficulty'),resources:whole(v.resources,0,3,'Starting resources'),era:whole(v.era,0,3,'Starting era'),pop:choice(v.pop,POPS,'population limit'),victory:choice(v.victory,VICTORIES,'victory rule'),minutes:choice(v.minutes,MINUTES,'time limit'),reveal:whole(v.reveal,0,2,'Map reveal'),speed:whole(v.speed,1,2,'Match speed')}
 if(!Array.isArray(raw.seats)||raw.seats.length<2||raw.seats.length>MAX_SEATS)fail('Scenario needs 2–12 seats.')
 const n=mapEdge({map:MAP_KEYS.indexOf(template.map),size:SIZE_KEYS.indexOf(template.size),players:raw.seats})
 const colors=new Set();let bots=false
 const seats=raw.seats.map((s,i)=>{
  keys(s,['civ','team','color','bot','stock','era',...v2?['start']:[]],'Seat '+(i+1))
  if(civIndex(s.civ)<0)fail('Seat '+(i+1)+' requires installed civilization '+String(s.civ).slice(0,80)+'.')
  const team=whole(s.team,0,MAX_TEAMS,'Seat team'),color=whole(s.color,0,MAX_SEATS-1,'Seat color')
  if(colors.has(color))fail('Every seat needs a different color.');colors.add(color)
  if(typeof s.bot!=='boolean'||(!s.bot&&bots)||i===0&&s.bot)fail('Human seats must come first, beginning with seat 1.')
  if(s.bot)bots=true
  if(s.stock!==null&&(!Array.isArray(s.stock)||s.stock.length!==5))fail('Seat stock must be null or five resource amounts.')
  const stock=s.stock===null?null:s.stock.map(n=>whole(n,0,100000,'Starting stock'))
  const era=s.era===null?null:whole(s.era,0,3,'Seat era')
  const seat={civ:s.civ,team,color,bot:s.bot,stock,era}
  if(v2){
   if(s.start!==null&&(!Array.isArray(s.start)||s.start.length!==2))fail('Seat '+(i+1)+' start must be null or an x/y tile pair.')
   seat.start=s.start===null?null:s.start.map(c=>whole(c,18,n-19,'Start tile'))
  }
  return seat
 })
 if(!Array.isArray(raw.terrain)||raw.terrain.length>MAX_RUNS)fail('Too many terrain runs.')
 let cells=0
 const terrain=raw.terrain.map(row=>{
  if(!Array.isArray(row)||row.length!==4)fail('A terrain run needs x, y, length and brush.')
  const x=whole(row[0],0,n-1,'Terrain x'),y=whole(row[1],0,n-1,'Terrain y'),length=whole(row[2],1,n-x,'Terrain run length'),brush=choice(row[3],Object.keys(BRUSHES),'terrain brush')
  cells+=length;if(cells>(v2?n*n:MAX_CELLS))fail(v2?'Terrain painting exceeds the actual map area.':'Terrain painting exceeds 65,536 cells.')
  return [x,y,length,brush]
 }).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
 const merged=[]
 for(const row of terrain){
  const last=merged.at(-1)
  if(last&&last[1]===row[1]){
   const end=last[0]+last[2]
   if(row[0]<end)fail('Terrain runs overlap.')
   if(row[0]===end&&last[3]===row[3]){last[2]+=row[2];continue}
  }
  merged.push(row)
 }
 if(!Array.isArray(raw.resources)||raw.resources.length>MAX_RESOURCES)fail('Too many resource additions.')
 const seen=new Set()
 const resources=raw.resources.map(row=>{
  if(!Array.isArray(row)||row.length!==4)fail('A resource addition needs x, y, type and stock.')
  const x=whole(row[0],1,n-2,'Resource x'),y=whole(row[1],1,n-2,'Resource y'),kind=choice(row[2],Object.keys(v2?V2_RESOURCES:RESOURCES),'resource type'),stock=whole(row[3],1,20000,'Resource stock')
  const cell=x+y*n;if(seen.has(cell))fail('Resource additions overlap.');seen.add(cell)
  return [x,y,kind,stock]
 }).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
 let authored={}
 if(v2){
  if(!Array.isArray(raw.removals)||raw.removals.length>MAX_REMOVALS)fail('Too many neutral resource removals.')
  const removed=new Set()
  const removals=raw.removals.map(row=>{
   if(!Array.isArray(row)||row.length!==3)fail('A neutral removal needs x, y and expected resource type.')
   const x=whole(row[0],1,n-2,'Removal x'),y=whole(row[1],1,n-2,'Removal y'),kind=choice(row[2],Object.keys(V2_RESOURCES),'removal type')
   const j=x+y*n;if(removed.has(j))fail('Neutral removals overlap.');removed.add(j)
   return [x,y,kind]
  }).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
  if(template.kind==='blank'&&removals.length)fail('A blank template has no generated resources to remove.')
  const placement=(rows,allowed,limit,label)=>{
   if(!Array.isArray(rows)||rows.length>limit)fail('Too many authored '+label+' rows.')
   const seen=new Set(),groups=new Map(),grouped=v3&&label==='unit',rotated=v4&&label==='site'
   return rows.map(row=>{
    const facing=raw.version===VERSION7&&grouped&&Array.isArray(row)&&row.length===6
    if(!Array.isArray(row)||!facing&&row.length!==(grouped||rotated?5:4))fail('A '+label+' row needs seat, '+(v3?'existing roster':'civilian')+' kind, x and y'+(grouped?', and group ID or null.':rotated?', and quarter turn.':'.'))
    const i=whole(row[0],0,seats.length-1,'Placement seat'),kind=choice(row[1],allowed,label+' kind'),x=whole(row[2],1,n-2,'Placement x'),y=whole(row[3],1,n-2,'Placement y')
    const j=x+y*n;if(seen.has(j))fail('Authored '+label+' rows overlap.');seen.add(j)
    if(rotated){
     const turn=whole(row[4],0,3,'Site quarter turn')
     if(kind!=='airport'&&turn!==0)fail('Only the authored airport uses quarter-turn rotation in V4.')
     return [i,kind,x,y,turn]
    }
    if(!grouped)return [i,kind,x,y]
    const d=types[kind],group=row[4]
    if(!d.squad){if(group!==null)fail('An individual '+kind+' must have a null squad group.')}
    else if(group!==null||!d.specialistSquad){
     const id=whole(group,1,MAX_UNITS,'Squad group ID'),key=i+':'+id
     const g=groups.get(key)||{kind,count:0}
     if(g.kind!==kind)fail('A squad group must use the same existing unit kind.')
     if(++g.count>d.squad)fail('Squad group '+id+' exceeds its ordinary member count of '+d.squad+'.')
     groups.set(key,g)
    }
    if(facing){if(kind!=='worker'||group!==null)fail('Only individual authored V7 civilian workers support an initial heading.');return [i,kind,x,y,null,whole(row[5],0,3,'Worker initial heading')]}
    return [i,kind,x,y,group]
   }).sort((a,b)=>a[0]-b[0]||a[3]-b[3]||a[2]-b[2])
  }
  const sites=placement(raw.sites,v4?V4_SITES:v3?ROSTER_SITES:CIVILIAN_SITES,MAX_SITES,'site'),units=placement(raw.units,v4?V4_UNITS:v3?ROSTER_UNITS:CIVILIAN_UNITS,MAX_UNITS,'unit')
  const triggers=raw.triggers===null?null:canonicalScenarioTriggers(JSON.stringify(raw.triggers),seats.length,raw.version,n).document
  authored={removals,sites,units,triggers}
  if(v4){
   if(!Array.isArray(raw.berths)||raw.berths.length>MAX_BERTHS)fail('Too many authored facility berth rows.')
   const anchor=new Map(sites.map(row=>[row[0]+':'+row[2]+':'+row[3],row[1]])),counts=new Map()
   const berths=raw.berths.map(row=>{
    if(!Array.isArray(row)||row.length!==4)fail('A berth row needs seat, existing aircraft kind, owned facility x and y.')
    const i=whole(row[0],0,seats.length-1,'Berth seat'),kind=choice(row[1],BERTH_UNITS,'berth kind'),x=whole(row[2],1,n-2,'Facility x'),y=whole(row[3],1,n-2,'Facility y')
    const key=i+':'+x+':'+y,facility=types[kind].facility
    if(anchor.get(key)!==facility)fail('Berth at ('+x+', '+y+') requires a completed owned authored '+facility+'.')
    counts.set(key,(counts.get(key)||0)+1)
    if(counts.get(key)>(facility==='airport'?12:1))fail('Too many authored aircraft at facility ('+x+', '+y+').')
    return [i,kind,x,y]
   }).sort((a,b)=>a[0]-b[0]||a[3]-b[3]||a[2]-b[2]||(a[1]<b[1]?-1:a[1]>b[1]?1:0))
   authored.berths=berths
  }
 }
 const surfaces=v6?canonicalSurfaces(raw.surfaces,n):null
 const scenario={format:FORMAT,version:raw.version,name,...metadata,template,rules,seats,terrain:merged,resources,...authored,...v6?{surfaces}:{}}
 const canonical=JSON.stringify(scenario)
 if(Buffer.byteLength(canonical,'utf8')>MAX_BYTES)fail('Scenario exceeds 512 KiB.')
 const hash=createHash('sha256').update(canonical).digest('hex')
 return {scenario,canonical,hash,n}
}
// Appearance is independent of the gameplay terrain. Default cells are
// represented by absence; four stable material IDs have fixed R8 codes.
export function canonicalSurfaces(input,n){
 if(!Array.isArray(input)||input.length>MAX_RUNS)fail('Too many or missing surface runs.')
 let cells=0
 const rows=input.map(row=>{
  if(!Array.isArray(row)||row.length!==4)fail('A surface run needs x, y, length and appearance.')
  const x=whole(row[0],0,n-1,'Surface x'),y=whole(row[1],0,n-1,'Surface y'),length=whole(row[2],1,n-x,'Surface run length'),surface=choice(row[3],SURFACES,'surface appearance')
  cells+=length;if(cells>n*n)fail('Surface painting exceeds the actual map area.')
  return [x,y,length,surface]
 }).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
 const merged=[]
 for(const row of rows){
  const last=merged.at(-1)
  if(last&&last[1]===row[1]){
   const end=last[0]+last[2]
   if(row[0]<end)fail('Surface runs overlap.')
   if(row[0]===end&&last[3]===row[3]){last[2]+=row[2];continue}
  }
  merged.push(row)
 }
 return merged
}
export function surfaceBytes(s,n){
 if(!(s?.version>=VERSION6)||!s.surfaces.length)return null
 const bytes=new Uint8Array(n*n)
 for(const [x,y,length,k] of s.surfaces)bytes.fill(SURFACES.indexOf(k)+1,x+y*n,x+y*n+length)
 return bytes
}
export const scenarioHumans=s=>s.seats.filter(p=>!p.bot).length
export const scenarioOptions=s=>({map:MAP_KEYS.indexOf(s.template.map),size:SIZE_KEYS.indexOf(s.template.size),mode:0,...s.rules,cheats:false,
 seats:s.seats.map(({civ,team,color,bot})=>({civ:civIndex(civ),team,color,bot}))})
function memberNames(players){
 const names=new Map()
 for(const p of players)names.set(p.name,(names.get(p.name)||0)+1)
 const used=new Map()
 for(const p of players)if(names.get(p.name)>1){const n=(used.get(p.name)||0)+1;used.set(p.name,n);p.name+=' '+n}
 return players
}
export function scenarioRoom(input,{watch=false,seat=0,name='Commander',server=null,members=null}={}){
 const {scenario:s,hash}=canonicalScenario(input),options=scenarioOptions(s),online=!!server
 whole(seat,0,s.seats.length-1,'Playtest seat')
 if(online&&(!Array.isArray(members)||members.length!==scenarioHumans(s)||members.length<2||watch))fail('All designated human seats must be filled before starting the scenario.')
 const players=memberNames(options.seats.map((v,i)=>{
  const bot=online?v.bot:watch||i!==seat
  const label=bot?nations[v.civ][0]:online?members[i]?.name:name
  return {name:typeof label==='string'&&label.trim()?label.trim().slice(0,24):'Commander',civ:v.civ,color:v.color,team:v.team,bot}
 }))
 if(online&&(typeof server.code!=='string'||!server.code||server.code.length>128||!Number.isFinite(server.start)||server.start<0))fail('Invalid scenario room start.')
 const {seats,...rules}=options
 return {...online?{code:server.code,start:server.start}:{},...rules,seats,players,watch:!online&&watch,seed:s.template.seed,peace:s.rules.level===0,hard:s.rules.level===2,
  scenario:s,scenarioHash:hash,setup:encodeRoom(options)}
}
// World always rechecks the canonical data and its fixed room setup, not
// just a client-provided digest. The ordinary path never calls this.
export function checkScenarioRoom(room){
 const {scenario:s,hash}=canonicalScenario(room.scenario),options=scenarioOptions(s)
 if(room.scenarioHash!==hash)fail('Scenario content does not match its digest.')
 for(const k of ['map','size','mode','level','resources','era','pop','victory','minutes','reveal','speed','cheats'])if(room[k]!==options[k])fail('Scenario room rules do not match the file.')
 if(room.seed!==s.template.seed||room.peace!==(s.rules.level===0)||room.hard!==(s.rules.level===2))fail('Scenario seed or difficulty changed.')
 if(['city','front','stress','conquest','regicide','deathMatch','god','handicaps','seatWorkers','seatEras','depositAbundance','gatherPace','secondaryDeadline','aiTargets'].some(k=>room[k]))fail('Scenario cannot be combined with a different opening or override.')
 if(!Array.isArray(room.players)||room.players.length!==s.seats.length)fail('Scenario seat count changed.')
 for(const [i,p] of room.players.entries()){
  const v=options.seats[i]
  if(!p||p.civ!==v.civ||p.team!==v.team||p.color!==v.color||typeof p.bot!=='boolean'||room.code&&p.bot!==v.bot)fail('Scenario seat '+(i+1)+' changed.')
 }
 if(room.code&&(room.watch||scenarioHumans(s)<2)||!room.code&&(room.watch?room.players.some(p=>!p.bot):room.players.filter(p=>!p.bot).length!==1))fail('Scenario player mode changed.')
 room.scenario=s
 return s
}
// Dedicated room-title marker: not a normal packed room code. The first
// 160 bits of SHA256 fit in the relay's immutable 48-character title even
// with installed civ packs. The full digest is verified in a chat line.
const HASH=/^[a-f0-9]{64}$/
export function hashPrefix(hash){
 if(typeof hash!=='string'||!HASH.test(hash))fail('Invalid scenario digest.')
 return Buffer.from(hash.slice(0,40),'hex').toString('base64url')
}
const MARK='!'
export function scenarioTitle(build,civMark,hash,name){
 const start=roomToken(build,civMark)+' '+MARK+hashPrefix(hash)+' '
 const budget=ROOM_TITLE_LIMIT-start.length
 if(budget<1)fail('Scenario title cannot fit in the lobby.')
 let title=''
 for(const {segment} of new Intl.Segmenter('en',{granularity:'grapheme'}).segment(textOK(name,80,'scenario name'))){
  if(title.length+segment.length>budget)break
  title+=segment
 }
 return start+(title.trimEnd()||'Map'.slice(0,budget))
}
export function readScenarioTitle(title,build,civMark=''){
 const start=roomToken(build,civMark)+' '+MARK
 if(typeof title!=='string'||title.length>ROOM_TITLE_LIMIT||!title.isWellFormed()||/[\u0000-\u001f\u007f]/.test(title)||!title.startsWith(start))return null
 const end=title.indexOf(' ',start.length),prefix=title.slice(start.length,end),name=title.slice(end+1)
 if(end<0||!(/^[A-Za-z0-9_-]{27}$/).test(prefix)||Buffer.from(prefix,'base64url').length!==20||Buffer.from(prefix,'base64url').toString('base64url')!==prefix||!name||name.trim()!==name)return null
 return {prefix,name}
}
export const scenarioAnnouncement=(hash,version=VERSION)=>'!scenario-v'+choice(version,[VERSION,VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7],'scenario version')+' '+(HASH.test(hash)?hash:fail('Invalid scenario digest.'))
export function announcedHash(chat,prefix,version=VERSION){
 const hashes=new Set()
 for(const line of Array.isArray(chat)?chat:[]){
  const m=typeof line==='string'&&line.match(/^.*: !scenario-v([1234567]) ([a-f0-9]{64})$/)
  if(m&&Number(m[1])===version&&hashPrefix(m[2])===prefix)hashes.add(m[2])
 }
 if(hashes.size>1)fail('Conflicting full scenario digests were announced. Rehost the room.')
 return hashes.size===1?[...hashes][0]:null
}
export const cleanScenarioChat=(chat,version=VERSION)=>Array.isArray(chat)?chat.filter(line=>typeof line!=='string'||!new RegExp('^.*: !scenario-v'+version+' [a-f0-9]{64}$').test(line)):[]
