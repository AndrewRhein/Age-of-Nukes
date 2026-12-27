import {MAX_SEATS,MAX_TEAMS,sizes,biomes} from './maps.mjs'

// The lobby service relays a room's title and its members, nothing else. The
// rest of the match setup (map, options, and a team, nation and colour for
// every seat) rides in the title as a short code right after the version.
export const POPS=[75,100,150,200,250,300,400,500,750,1000,1500,2000]
export const MINUTES=[15,30,45,60,90]
export const VICTORIES=['conquest','hq','time']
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
// Room for more nations than there are. Raising it changes every code.
const NATIONS=12,COLORS=12,HEAD=6,PAINT=5
// Each option and how many values it can take, in order.
const FIELDS=[['map',biomes.length],['size',sizes.length],['mode',MODES.length],['level',3],['resources',4],['era',4],
 ['pop',POPS.length],['victory',VICTORIES.length],['minutes',MINUTES.length],['reveal',3],['speed',2],['humans',MAX_SEATS]]
// The bridge version tracks the movement rules of the underlying build.
// Keep the separate mode format in the packed options. Earlier decoders
// reject the excess digit and we reject their codes at the same version.
const FORMAT=2n
// Team and nation of one seat. All seats together fit in one digit more than
// there are seats, so the length tells how many there are.
const SEAT=BigInt((MAX_TEAMS+1)*NATIONS)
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
  return {civ:whole(s.civ,NATIONS),team:whole(s.team,MAX_TEAMS+1),color:free.splice(i,1)[0],bot:!!s.bot}
 })
 const near=(list,v,fallback)=>{const i=list.indexOf(v);return i<0?fallback:i}
 return {map:whole(o.map,biomes.length),size:whole(o.size,sizes.length,2),mode:near(MODES,o.mode,0),level:whole(o.level,3,1),
  resources:whole(o.resources,4,1),era:whole(o.era,4),pop:near(POPS,o.pop,POPS.length-1),victory:near(VICTORIES,o.victory,0),
  minutes:near(MINUTES,o.minutes,1),reveal:whole(o.reveal,3),speed:o.speed===2?1:0,
  humans:seats.filter(s=>!s.bot).length-1,seats}
}
// Shift builds change local replay. Reserve the leading header digit
// for these rules independently of how the seats and colours are packed.
// Old clients reject this header as out of range. Their rooms start with 0.
const WORKER_RULES=BASE**BigInt(HEAD-1)
export function encode(o){
 const v=normalize(o)
 const options=FIELDS.reduce((n,[k,size])=>n*BigInt(size)+BigInt(v[k]),FORMAT)
 if(options>=WORKER_RULES)throw RangeError('Room options exceed the header')
 const head=WORKER_RULES+options
 // The colours are a pick of distinct numbers: store each as its place
 // among the ones still free.
 const free=Array.from({length:COLORS},(_,i)=>i)
 let paint=0n
 for(let i=0;i<COLORS;i++){
  const c=v.seats[i]?.color??free[0],at=free.indexOf(c)
  paint=paint*BigInt(COLORS-i)+BigInt(at);free.splice(at,1)
 }
 return write(head,HEAD)+write(paint,PAINT)+write(v.seats.reduce((n,s)=>n*SEAT+BigInt(s.team*NATIONS+s.civ),0n),v.seats.length+1)
}
export const CODE=new RegExp('^[0-9A-Za-z]{'+(HEAD+PAINT+3)+','+(HEAD+PAINT+MAX_SEATS+1)+'}$')
// The match options as World reads them, or null for a code from somewhere else.
export function decode(code){
 if(typeof code!=='string'||!CODE.test(code))return null
 let n=read(code.slice(0,HEAD))
 if(n<WORKER_RULES)return null
 n-=WORKER_RULES
 const v={}
 for(const [k,size] of [...FIELDS].reverse()){v[k]=Number(n%BigInt(size));n/=BigInt(size)}
 if(n!==FORMAT)return null
 const tail=code.slice(HEAD+PAINT),marks=[]
 let pack=read(tail)
 for(let i=0;i<tail.length-1;i++){marks.unshift(Number(pack%SEAT));pack/=SEAT}
 if(pack)return null
 const humans=v.humans+1
 if(humans>marks.length)return null
 let paint=read(code.slice(HEAD,HEAD+PAINT))
 const picks=[]
 for(let i=COLORS-1;i>=0;i--){picks[i]=Number(paint%BigInt(COLORS-i));paint/=BigInt(COLORS-i)}
 if(paint)return null
 const free=Array.from({length:COLORS},(_,i)=>i),colors=picks.map(at=>free.splice(at,1)[0])
 return {map:v.map,size:v.size,conquest:v.mode===1,peace:v.level===0,hard:v.level===2,level:v.level,resources:v.resources,era:v.era,
  pop:POPS[v.pop],victory:VICTORIES[v.victory],minutes:MINUTES[v.minutes],reveal:v.reveal,speed:v.speed+1,humans,...modeRules(MODES[v.mode]),
  seats:marks.map((m,i)=>({civ:m%NATIONS,team:Math.floor(m/NATIONS),color:colors[i],bot:i>=humans}))}
}
// Everyone in the room when it starts, then the computer players. A seat
// nobody took is left out.
export function roster(setup,members,nations){
 const people=members.slice(0,setup.humans).map((m,i)=>({...m,color:setup.seats[i].color,team:setup.seats[i].team}))
 const bots=setup.seats.filter(s=>s.bot).map(s=>({name:nations[s.civ%nations.length][0],civ:s.civ%nations.length,color:s.color,team:s.team,bot:true}))
 return [...people,...bots]
}
