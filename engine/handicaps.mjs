// Optional local scenario adjustments. For starting stock, the normal opening and global
// resources dropdown are resolved first; only the starting stock is scaled.
export const percent=value=>Number.isInteger(value)&&value>=25&&value<=400?value:100
export const localHandicaps=room=>!room.code&&!room.city&&!room.front&&!room.stress&&!room.deathMatch
export function normalizedHandicaps(values,count){
 if(!Array.isArray(values))return []
 const rates=Array.from({length:count},(_,i)=>percent(values[i]))
 return rates.some(v=>v!==100)?rates:[]
}

// Optional local AI population *planning* target; zero keeps the historical
// seat-count ceiling. Human and fixed/online matches ignore overrides.
export const aiTarget=value=>[50,100,200,300,400,500].includes(value)?value:0
export function normalizedAiTargets(values,players){
 if(!Array.isArray(values))return []
 const targets=players.map((p,i)=>p.bot?aiTarget(values[i]):0)
 return targets.some(Boolean)?targets:[]
}

// One explicit room-wide online planning option. It is a deterministic,
// authenticated lobby setting, not a local handicap or extra population.
export const ONLINE_AI_GROWTH_TARGET=300
export const ONLINE_AI_GROWTH_VERSION=1
export const ONLINE_AI_GROWTH_MAX_SEATS=8
export const onlineAiGrowthAllowed=(value,mode,level,mask=0)=>value===0||value===ONLINE_AI_GROWTH_TARGET&&mode===1&&level===2&&!(mask&15)
export function activeOnlineAiGrowth(room){
 return room?.aiGrowthTarget===ONLINE_AI_GROWTH_TARGET&&room.aiGrowthVersion===ONLINE_AI_GROWTH_VERSION&&
  typeof room.code==='string'&&!!room.code&&typeof room.setup==='string'&&!!room.setup&&typeof room.wireTitle==='string'&&!!room.wireTitle&&room.mode===1&&room.level===2&&room.hard===true&&room.conquest===true&&!room.peace&&
  !room.scenario&&!room.authored&&!room.watch&&!room.city&&!room.front&&!room.stress&&!room.deathMatch&&!room.regicide&&!(room.sharedRules&15)
}
export function assertOnlineAiGrowthRoom(room){
 if(!Object.hasOwn(room,'aiGrowthTarget')&&!Object.hasOwn(room,'aiGrowthVersion'))return
 if(!activeOnlineAiGrowth(room))throw RangeError('AI growth target 300 requires an authenticated Hardest Conquest room.')
 if(!Array.isArray(room.players)||room.players.length<2||room.players.length>ONLINE_AI_GROWTH_MAX_SEATS)throw RangeError('AI growth target 300 supports at most 8 participating players. Host Automatic or remove computers.')
}

// Optional starting civilian workforce. Zero preserves the eight-worker opening.
export const workerTarget=value=>[3,5,12,16,20].includes(value)?value:0
export function normalizedWorkers(values,count){
 if(!Array.isArray(values))return []
 const targets=Array.from({length:count},(_,i)=>workerTarget(values[i]))
 return targets.some(Boolean)?targets:[]
}

// Only an ordinary local opening may choose distinct start epochs. Fixed
// and special scenarios keep their normal script and research; rooms
// always use the one shared epoch. -1 inherits the current global choice.
export const seatEra=value=>Number.isInteger(value)&&value>=0&&value<=3?value:-1
export const localSeatEras=room=>localHandicaps(room)&&!room.conquest&&!room.regicide&&
 (room.mode==null||room.mode===0)&&!['regicide','hill','wonder','defend'].includes(room.victory)
export function normalizedSeatEras(values,count){
 if(!Array.isArray(values))return []
 const eras=Array.from({length:count},(_,i)=>seatEra(values[i]))
 return eras.some(v=>v>=0)?eras:[]
}

// Standard local scenarios only. Scale finite neutral deposits after the
// entire normal map and opening have been generated, never during placement.
export const depositPercent=value=>value===50||value===150||value===200?value:100
export function depositAbundance(room){
 if(!localHandicaps(room)||room.conquest||room.regicide||(room.mode!=null&&room.mode!==0))return 100
 if(room.victory!=null&&!['conquest','hq','time','prosperity'].includes(room.victory))return 100
 return depositPercent(room.depositAbundance)
}
export function scaleNeutralDeposits(w){
 const rate=depositAbundance(w.room)
 if(rate===100)return
 const scale=deposit=>{
  if(!Number.isFinite(deposit.stock)||!Number.isFinite(deposit.initialStock))return
  deposit.stock=Math.round(deposit.stock*rate/100)
  deposit.initialStock=Math.round(deposit.initialStock*rate/100)
 }
 for(const o of w.objs)if(o.i<0&&o.k==='supply'&&(o.r===0||o.r===1||o.r===2))scale(o)
 // The player's starting pad is the same object as its entry in reserves.
 // Iterate the authoritative map once, rather than scaling any alias twice.
 for(const pad of w.reserves.values())scale(pad)
}
