import {nations} from './roster.mjs'
import {sharedMask,sharedMarkers,sharedModeAllowed} from './shared_rules.mjs'
import {MAX_SEATS,MAX_TEAMS,sizes,biomes} from './maps.mjs'
import {geographicMap,GEOGRAPHIC_SIZE} from './geographic_maps.mjs'
import {onlineAiGrowthAllowed,ONLINE_AI_GROWTH_TARGET,ONLINE_AI_GROWTH_VERSION} from './handicaps.mjs'

// The lobby service relays a room's title, its members and its chat, nothing
// else. The rest of the match setup (map, options, and a team, nation and
// colour for every seat) rides in the title as a short code right after the
// version. The title cannot change once the room is up, so every later change
// is a chat line that carries the setup before and after it (fold, below).
export const POPS=[75,100,150,200,250,300,400,500,750,1000,1500,2000]
export const MINUTES=[15,30,45,60,90]
export const VICTORIES=['conquest','hq','time','prosperity']
// Keep the three local scenarios in their existing menu slots (2–4).
// Only shared modes get a slot in the room code.
const MODES=[0,1,5,6,7,8,9]
export function modeRules(mode){
 if(mode===5)return {regicide:true,conquest:false,victory:'regicide'}
 if(mode===8||mode===9)return {conquest:false,victory:mode===8?'wonder':'defend'}
 if(mode===7)return {conquest:false,victory:'hill'}
 if(mode===6)return {deathMatch:true,conquest:true,resources:1,era:3}
 return {}
}
const DIGITS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const BASE=BigInt(DIGITS.length)
// Room for more nations than there are. Raising it changes every code. Custom
// civs can take it higher; everyone in the room has the same ones (engine/civs.mjs).
const NATIONS=Math.max(12,nations.length),COLORS=12,HEAD=7,PAINT=5
// Each option and how many values it can take, in order.
const FIELDS=[['map',biomes.length],['size',sizes.length],['mode',MODES.length],['level',3],['resources',4],['era',4],
 ['pop',POPS.length],['victory',VICTORIES.length],['minutes',MINUTES.length],['reveal',3],['speed',2],['cheats',2],['humans',MAX_SEATS],['sharedRules',16]]
// Authored V1–V5 saves have a fixed legacy metadata codec, independent of
// ordinary room extensions. Its 14 maps and option radices never grow.
const AUTHORED_FIELDS=[['map',14],['size',6],['mode',7],['level',3],['resources',4],['era',4],
 ['pop',12],['victory',4],['minutes',5],['reveal',3],['speed',2],['cheats',2],['humans',12]]
// The bridge version identifies the full underlying build. Rule A includes Willow Marsh and immutable shared civilian and opening identity options; it retains
// six base62 option digits after the explicit leading format digit.
// Older decoders reject the leading rule digit even if the code length fits.
const FORMAT=0n
// Team and nation of one seat. With up to 12 nations all seats together fit in
// one digit more than there are seats, with more they need a few extra. Every
// number of seats has a length of its own, so the length tells how many there are.
const SEAT=BigInt((MAX_TEAMS+1)*NATIONS)
const WIDTHS=Array.from({length:MAX_SEATS+1},(_,n)=>{let w=n+1;while(BASE**BigInt(w)<SEAT**BigInt(n))w++;return w})
const write=(n,width)=>{
 let s=''
 for(let i=0;i<width;i++){s=DIGITS[Number(n%BASE)]+s;n/=BASE}
 if(n)throw RangeError('Room setup exceeds its allotted digits')
 return s
}
const read=s=>[...s].reduce((n,c)=>n*BASE+BigInt(DIGITS.indexOf(c)),0n)
const whole=(v,n,fallback=0)=>Number.isInteger(v)&&v>=0&&v<n?v:fallback

// Tidy whatever the setup screen sent. Seats people join come first, then the
// computer players, and no two seats share a colour.
export function normalize(o){
 const list=(Array.isArray(o.seats)?o.seats:[]).slice(0,MAX_SEATS)
 while(list.length<2)list.push({})
 list[0]={...list[0],bot:false}
 const order=[...list.filter(s=>!s.bot),...list.filter(s=>s.bot)]
 const free=Array.from({length:COLORS},(_,i)=>i)
 const seats=order.map(s=>{
  const wish=whole(s.color,COLORS,-1),i=free.includes(wish)?free.indexOf(wish):0
  return {civ:whole(s.civ,nations.length),team:whole(s.team,MAX_TEAMS+1),color:free.splice(i,1)[0],bot:!!s.bot}
 })
 const near=(list,v,fallback)=>{const i=list.indexOf(v);return i<0?fallback:i}
 const map=whole(o.map,biomes.length),mask=sharedMask(o.sharedRules,o.mode??0),growth=o.aiGrowthTarget===undefined?0:o.aiGrowthTarget
 if(!onlineAiGrowthAllowed(growth,o.mode??0,o.level,mask)||o.aiGrowthVersion!==undefined&&(growth!==ONLINE_AI_GROWTH_TARGET||o.aiGrowthVersion!==ONLINE_AI_GROWTH_VERSION))throw RangeError('AI growth target must be Automatic or 300 in Hardest Conquest.')
 return {map,size:geographicMap(map)?GEOGRAPHIC_SIZE:whole(o.size,sizes.length,2),mode:near(MODES,o.mode,0),level:whole(o.level,3,1),
  resources:whole(o.resources,4,1),era:whole(o.era,4),pop:near(POPS,o.pop,POPS.length-1),victory:near(VICTORIES,o.victory,0),
  minutes:near(MINUTES,o.minutes,1),reveal:whole(o.reveal,3),speed:o.speed===2?1:0,cheats:o.cheats?1:0,
  humans:seats.filter(s=>!s.bot).length-1,sharedRules:mask,...growth?{aiGrowthTarget:growth}:{},seats}
}
// Explicit code-format/rules discriminator. Earlier builds used 0..6
// with five option digits. This format can now grow without exceeding
// the relay's fixed title budget; assert the whole schema fits, not just
// the specific options somebody happened to choose.
const RULE_DIGIT=BASE**BigInt(HEAD-1)
const BUILD_RULES=10n
const OPTION_COUNT=FIELDS.reduce((n,[,size])=>n*BigInt(size),1n)
if(OPTION_COUNT>RULE_DIGIT)throw RangeError('Room option schema exceeds the header')
export const roomCodeInfo=Object.freeze({
 headerDigits:HEAD,colorDigits:PAINT,ruleDigit:Number(BUILD_RULES),
 optionCapacity:Number(RULE_DIGIT),optionCount:Number(OPTION_COUNT),
 maxMapsWithCurrentRules:Number(RULE_DIGIT/(OPTION_COUNT/BigInt(biomes.length))),
 seatWidths:Object.freeze(WIDTHS.slice())
})
// A–D remain byte-exact for Automatic. E–H add only the explicit
// room-wide planning target to the same immutable header and title width.
export function encode(o){
 const v=normalize(o),variant=BigInt((v.sharedRules>>4)+(v.aiGrowthTarget?4:0))
 return encodePacked({...v,sharedRules:v.sharedRules&15},FIELDS,BUILD_RULES+variant)
}
// This is only an authored scenario's saved metadata, never an ordinary
// room title or accepted ordinary setup. Keep exact prior format-8 bytes.
export function encodeAuthoredSetup(o){
 if(o?.mode!==0||!Number.isInteger(o.map)||o.map<0||o.map>=14||!Number.isInteger(o.size)||o.size<0||o.size>=6||
  o.sharedRules!==undefined&&o.sharedRules!==0||o.aiGrowthTarget!==undefined&&o.aiGrowthTarget!==0||o.aiGrowthVersion!==undefined)throw RangeError('Invalid authored scenario setup metadata.')
 const v=normalize(o)
 if(AUTHORED_FIELDS.some(([k,size])=>v[k]<0||v[k]>=size))throw RangeError('Authored scenario setup exceeds its fixed schema.')
 return encodePacked(v,AUTHORED_FIELDS,8n)
}
function encodePacked(v,fields,buildRules){
 const options=fields.reduce((n,[k,size])=>n*BigInt(size)+BigInt(v[k]),FORMAT)
 if(options>=RULE_DIGIT)throw RangeError('Room options exceed the header')
 const head=buildRules*RULE_DIGIT+options
 // The colours are a pick of distinct numbers: store each as its place
 // among the ones still free.
 const free=Array.from({length:COLORS},(_,i)=>i)
 let paint=0n
 for(let i=0;i<COLORS;i++){
  const c=v.seats[i]?.color??free[0],at=free.indexOf(c)
  paint=paint*BigInt(COLORS-i)+BigInt(at);free.splice(at,1)
 }
 return write(head,HEAD)+write(paint,PAINT)+write(v.seats.reduce((n,s)=>n*SEAT+BigInt(s.team*NATIONS+s.civ),0n),WIDTHS[v.seats.length])
}
export const CODE=new RegExp('^[0-9A-Za-z]{'+(HEAD+PAINT+WIDTHS[2])+','+(HEAD+PAINT+WIDTHS[MAX_SEATS])+'}$')
// The setup behind a code, as encode takes it, or null for a code from
// somewhere else.
export function parse(code){
 if(typeof code!=='string'||!CODE.test(code))return null
 let n=read(code.slice(0,HEAD))
 const variant=n/RULE_DIGIT-BUILD_RULES
 if(variant<0n||variant>7n)return null
 const growth=variant>=4n?ONLINE_AI_GROWTH_TARGET:0
 n%=RULE_DIGIT
 const v={}
 for(const [k,size] of [...FIELDS].reverse()){v[k]=Number(n%BigInt(size));n/=BigInt(size)}
 v.sharedRules|=Number(variant%4n)<<4
 if(geographicMap(v.map)&&v.size!==GEOGRAPHIC_SIZE||n!==FORMAT||!sharedModeAllowed(v.sharedRules,MODES[v.mode])||!onlineAiGrowthAllowed(growth,MODES[v.mode],v.level,v.sharedRules))return null
 const tail=code.slice(HEAD+PAINT),marks=[],count=WIDTHS.indexOf(tail.length)
 if(count<0)return null
 let pack=read(tail)
 for(let i=0;i<count;i++){marks.unshift(Number(pack%SEAT));pack/=SEAT}
 if(pack||marks.some(m=>m%NATIONS>=nations.length))return null
 const humans=v.humans+1
 if(humans>marks.length)return null
 let paint=read(code.slice(HEAD,HEAD+PAINT))
 const picks=[]
 for(let i=COLORS-1;i>=0;i--){picks[i]=Number(paint%BigInt(COLORS-i));paint/=BigInt(COLORS-i)}
 if(paint||picks.slice(count).some(Boolean))return null
 const free=Array.from({length:COLORS},(_,i)=>i),colors=picks.map(at=>free.splice(at,1)[0])
 return {map:v.map,size:v.size,mode:MODES[v.mode],level:v.level,resources:v.resources,era:v.era,pop:POPS[v.pop],
  victory:VICTORIES[v.victory],minutes:MINUTES[v.minutes],reveal:v.reveal,speed:v.speed+1,cheats:!!v.cheats,
  ...v.sharedRules?{sharedRules:v.sharedRules}:{},...growth?{aiGrowthTarget:growth}:{},seats:marks.map((m,i)=>({civ:m%NATIONS,team:Math.floor(m/NATIONS),color:colors[i],bot:i>=humans}))}
}
// The relayed name is limited to 48 UTF-16 code units. The canonical
// AoNYYYYMMDDbb build identifier remains readable in source/logs; only its
// decimal suffix is represented in six base62 digits on the wire. The x
// marker is disjoint from all previous numeric AoN prefixes. A single fixed
// width digest segment (or none) retains installed-civ compatibility.
export const ROOM_TITLE_LIMIT=48
export function roomToken(build,civMark=''){
 if(typeof build!=='string'||!/^AoN[0-9]{10}$/.test(build)||typeof civMark!=='string'||!(/^(?:[a-f0-9]{4})?$/.test(civMark)))throw RangeError('Invalid PC room version')
 return 'AoNx'+write(BigInt(build.slice(3)),6)+civMark
}
const segmenter=new Intl.Segmenter('en',{granularity:'grapheme'})
function fitName(value,budget){
 const name=String(value||'Game').toWellFormed().replace(/[\u0000-\u001f\u007f]/g,' ').trim()||'Game'
 let fitted=''
 for(const {segment} of segmenter.segment(name)){
  if(fitted.length+segment.length>budget)break
  fitted+=segment
 }
 return fitted.trimEnd()||'Game'.slice(0,budget)
}
export function roomTitle(build,civMark,options){
 const code=encode(options),start=roomToken(build,civMark)+' '+code+' '
 const budget=Math.min(17,ROOM_TITLE_LIMIT-start.length)
 if(budget<1)throw RangeError('Room setup is too large for the 48-character lobby title. Use a smaller custom civilization pack.')
 return start+fitName(options.title,budget)
}
export function readRoomTitle(title,build,civMark=''){
 if(typeof title!=='string'||title.length>ROOM_TITLE_LIMIT||!title.isWellFormed()||/[\u0000-\u001f\u007f]/.test(title))return null
 const prefix=roomToken(build,civMark)+' '
 if(!title.startsWith(prefix))return null
 const end=title.indexOf(' ',prefix.length)
 if(end<0)return null
 const code=title.slice(prefix.length,end),name=title.slice(end+1)
 if(!name||name.length>17||name.trim()!==name||!parse(code))return null
 return {code,name}
}
// The match options as World reads them, or null.
export function decode(code){
 const o=parse(code)
 if(!o)return null
 const {mode,...rest}=o
 const rules={...rest,conquest:mode===1,peace:o.level===0,hard:o.level===2,regicide:false,deathMatch:false,
  humans:o.seats.filter(s=>!s.bot).length,...modeRules(mode),...sharedMarkers(o.sharedRules,mode),...o.aiGrowthTarget?{mode,aiGrowthVersion:ONLINE_AI_GROWTH_VERSION}:{}}
 if(rules.victory==='prosperity')rules.cheats=false
 return rules
}
// One change to a setup, made by someone who saw it as `from` and wanted `to`,
// applied to the setup as it is by now. Only what they changed moves, so two
// people changing different things at once both get their way.
const SCALARS=['map','size','mode','level','resources','era','pop','victory','minutes','reveal','speed','cheats']
const MARKS=['civ','team','color']
const alike=(a,b)=>MARKS.every(k=>a[k]===b[k])
export function merge(now,from,to){
 const out={...now},total=now.seats.length
 const mask=now.sharedRules||0,growth=now.aiGrowthTarget||0
 if((from.sharedRules||0)!==mask||(to.sharedRules||0)!==mask||(from.aiGrowthTarget||0)!==growth||(to.aiGrowthTarget||0)!==growth||!sharedModeAllowed(mask,from.mode)||!sharedModeAllowed(mask,to.mode)||!onlineAiGrowthAllowed(growth,from.mode,from.level,mask)||!onlineAiGrowthAllowed(growth,to.mode,to.level,mask))return now
 for(const k of SCALARS)if(from[k]!==to[k])out[k]=to[k]
 const split=o=>[o.seats.filter(s=>!s.bot).map(s=>({...s})),o.seats.filter(s=>s.bot).map(s=>({...s}))]
 const [people,bots]=split(now),[oldPeople,oldBots]=split(from),[newPeople,newBots]=split(to)
 const touch=(list,was,is)=>{for(let i=0;i<list.length&&i<was.length&&i<is.length;i++)for(const k of MARKS)if(was[i][k]!==is[i][k])list[i][k]=is[i][k]}
 touch(people,oldPeople,newPeople)
 const more=newBots.length-oldBots.length
 if(more<0){
  // Computers were removed: the first one that differs is where they sat.
  let at=newBots.findIndex((s,i)=>!alike(s,oldBots[i]))
  if(at<0)at=newBots.length
  bots.splice(Math.min(at,Math.max(0,bots.length+more)),-more)
 }else{
  touch(bots,oldBots,newBots)
  bots.push(...newBots.slice(oldBots.length))
 }
 // Seats without a computer are for people. Seat one always is.
 bots.splice(Math.max(1,total-1))
 while(people.length+bots.length>total)people.pop()
 while(people.length+bots.length<total)people.push({civ:0,team:0,color:-1,bot:false})
 out.seats=[...people,...bots]
 return parse(encode(out))
}
export const change=(from,to)=>'set '+from+' '+to
const CHANGE=/^(.*): (set|sync) ([0-9A-Za-z]+) ([0-9A-Za-z]+)$/
// How many other lines may follow the last change before the host repeats it:
// the service keeps only the end of a long conversation.
const REPEAT=6
const reads=line=>{
 const hit=typeof line==='string'&&line.match(CHANGE),from=hit&&parse(hit[3]),to=hit&&parse(hit[4])
 return from&&to&&from.seats.length===to.seats.length?{who:hit[1],sync:hit[2]==='sync',a:hit[3],b:hit[4],from,to}:null
}
// The setup of a room as everyone in it sees it now: the one it opened with
// and every change since, in the order the service relayed them. `seen` is
// what this returned last time, so a change counts even after the service
// drops it from the list. Returns the setup's code, the conversation with
// each change named, and the line the host should add, if any, so that
// people who come later or missed something see the same.
export function fold(code,chat,seen=null){
 const lines=Array.isArray(chat)?chat:[],initial=parse(code),mask=initial?.sharedRules||0,growth=initial?.aiGrowthTarget||0
 // The relay chat prefix is merely the display name, not an authenticated
 // seat. Neither a mutable set nor sync line may rewrite the title's immutable settings.
 const marks=lines.map(reads).map(m=>m&&(m.from.sharedRules||0)===mask&&(m.to.sharedRules||0)===mask&&(m.from.aiGrowthTarget||0)===growth&&(m.to.aiGrowthTarget||0)===growth&&sharedModeAllowed(mask,m.from.mode)&&sharedModeAllowed(mask,m.to.mode)&&onlineAiGrowthAllowed(growth,m.from.mode,m.from.level,mask)&&onlineAiGrowthAllowed(growth,m.to.mode,m.to.level,mask)?m:null),first=marks.find(Boolean)
 let now,at=0
 if(seen){
  // The new lines are those after the longest stretch both lists share.
  at=Math.min(seen.lines.length,lines.length)
  while(at&&!seen.lines.slice(-at).every((l,i)=>l===lines[i]))at--
 }
 if(seen&&(parse(seen.setup)?.sharedRules||0)===mask&&(parse(seen.setup)?.aiGrowthTarget||0)===growth&&(at||!seen.lines.length||!first))now=parse(seen.setup)
 // The oldest change still listed says what the setup was before it.
 else{now=first?first.from:parse(code);at=0}
 for(let i=at;i<lines.length;i++){
  const m=marks[i]
  if(!m)continue
  if(!m.sync){now=merge(now,m.from,m.to);continue}
  // The host says how things stand, as of the change it names. Anything
  // that got in between was made without the host knowing: it still counts.
  let j=i-1
  while(j>=0&&marks[j]?.b!==m.a)j--
  now=m.to
  for(j++;j<i;j++)if(marks[j]&&!marks[j].sync)now=merge(now,marks[j].from,marks[j].to)
 }
 const setup=encode(now),last=marks.findLastIndex(Boolean),b=last<0?code:marks[last].b
 const log=lines.flatMap((line,i)=>{
  const m=marks[i]
  if(!m)return [line]
  return m.sync?[]:[{who:m.who,set:Object.fromEntries(SCALARS.filter(k=>m.from[k]!==m.to[k]).map(k=>[k,m.to[k]])),seats:m.to.seats.some((s,i)=>s.bot!==m.from.seats[i].bot||!alike(s,m.from.seats[i]))}]
 })
 const repeat=setup!==b||last>=0&&lines.length-1-last>=REPEAT
 return {setup,lines,log,sync:repeat?'sync '+b+' '+setup:''}
}
// Everyone in the room when it starts, then the computer players. A seat
// nobody took is left out, and when more people came than there were free
// seats, the first computers make room.
export function roster(setup,members,nations){
 const people=members.slice(0,setup.seats.length).map((m,i)=>({...m,color:setup.seats[i].color,team:setup.seats[i].team}))
 const bots=setup.seats.slice(people.length).filter(s=>s.bot).map(s=>({name:nations[s.civ%nations.length][0],civ:s.civ%nations.length,color:s.color,team:s.team,bot:true}))
 return [...people,...bots]
}
