// This state belongs to World, including during a rewind. Nothing here uses
// local wall time, a particular camera, or a seat's current network status.
import {types,price} from './roster.mjs'
import {techPrice,trait} from './doctrine.mjs'
import {outerUnit} from './transport.mjs'
import {leadership,mentoring,workdayStatus} from './hero_leadership.mjs'
import {strikeRemaining,strikeBlocked} from './hero_power_status.mjs'
import {standings,scale} from './investment.mjs'
import {resources} from './rules.mjs'
import {localHeroRecruitment} from './heroes.mjs'
import {heroPowers} from './hero_powers/index.mjs'

export function startRecord(){
 return {kills:0,lost:0,buildings:0,damage:0,peak:0,income:0,spent:0,launches:0,intercepts:0}
}
export function sample(w){
 const point=standings(w).map(pair=>pair.map(v=>v/scale))
 w.timeline.push([w.tick,...point])
 // Bound the final packet even in marathon games.
 if(w.timeline.length>120){w.timeline=w.timeline.filter((_,i)=>i%2===0);w.interval*=2}
}

function event(w,p,kind,u,from=-1){
 const list=p.dispatch, t=w.tick
 // One report per front, with a fresh location if a building is lost.
 if(kind!=='ping'&&list.some(a=>a.kind===kind&&t-a.t<80&&
  (kind!=='study'&&kind!=='built'&&kind!=='lost'||a.k===u.k)&&
  (a.x-u.x)**2+(a.y-u.y)**2<144))return
 const entry={kind,t,x:u.x,y:u.y,k:u.k,from}
 if(kind==='army'||kind==='worker'||kind==='base'||kind==='lost')p.lastAttack=entry
 list.push(entry)
 if(list.length>16)list.shift()
}
export function complete(w,u,kind,k){
 const p=w.players[u.i]
 if(p.dispatch)event(w,p,kind,{k,x:u.x,y:u.y})
}
export function damage(w,u,amount,seat,id,godCast=false){
 if(u.riot&&!u.riot.open&&w.allied(seat,u.i))return
 if(u.battleShield>w.tick&&w.hostile(seat,u.i))amount*=.6
 const before=u.hp
 u.hp-=amount;u.hit=w.tick;u.attacker=id
 const victim=w.players[u.i],source=w.players[seat]
 if(!victim?.record||before<=0||types[u.k].transient)return
 if(u.hp<=0&&!u.b)victim.record.lost++
 if(!source?.record||w.allied(seat,u.i))return
 const r=source.record
 const credited=Math.min(before,amount)
 r.damage+=credited
 // Result stats stay factual; cheat-enabled HP changes do not add to the
 // permanent battlefield power budget (including delayed cheat effects).
 if(source.god||godCast)source.battleGodDamage=(source.battleGodDamage||0)+credited
 if(u.hp<=0){
  if(u.b)r.buildings++
  else r.kills++
 }
 if(!victim.bot){
  const kind=u.b?(u.hp<=0?'lost':'base'):u.k==='worker'?'worker':'army'
  // A volley should only search the recent reports once for its victim.
  if(u.reportUntil>w.tick&&kind!=='lost')return
  u.reportUntil=w.tick+20
  event(w,victim,kind,u)
 }
}

// Use the relay's existing chat envelope. Team filtering is for gameplay,
// not cryptographic privacy. Commands never become public chat by fallback.
export function message(w,p,text){
 const i=p.id
 if(text.startsWith('/ping ')){
  const m=/^\/ping (attack|defend|help) (\d{1,4}) (\d{1,4})$/.exec(text)
  if(!m||+m[2]>=w.n||+m[3]>=w.n||p.nextPing>w.tick)return
  p.nextPing=w.tick+12
  // Only allies see a signal: in free-for-all, say so instead of nothing.
  if(!w.players.some(q=>q!==p&&!q.dead&&!q.bot&&w.allied(i,q.id)))w.note(i,'Signals reach teammates only. Set teams in the lobby to signal a friend.')
  for(const q of w.players)if(!q.dead&&w.allied(i,q.id))
   event(w,q,'ping',{k:m[1],x:+m[2]+.5,y:+m[3]+.5},i)
  return
 }
 if(text.startsWith('/give ')){
  const m=/^\/give (\d{1,2}) ([0-4]) (100|500)$/.exec(text)
  const q=m&&w.players[+m[1]]
  if(!q||q===p||q.dead||q.forfeit||!w.allied(i,q.id)||p.god||q.god)return w.note(i,'Choose a living ally.')
  const r=+m[2],amount=+m[3]
  if(p.stock[r]<amount)return w.note(i,'Need '+(amount-Math.floor(p.stock[r]))+' more '+resources[r])
  p.stock[r]-=amount;q.stock[r]+=amount
  w.note(i,'Sent '+amount+' '+resources[r]+' to '+q.name)
  w.note(q.id,p.name+' sent you '+amount+' '+resources[r])
  return
 }
 const team=text.startsWith('/team ')
 if(team)text=text.slice(6)
 if(!text)return
 w.chat.push({seat:i,text,t:w.tick,...team?{team:true}:{}})
 if(w.chat.length>30)w.chat.shift()
}
// Only the followed seat's own offers. Use the same per-resource rounding
// as World.pay, including custom copy discounts. No rival or lab IDs.
export function copiedPrices(p){
 const offers={}
 if(trait(p,'copies'))for(const k of p.known){
  if(!p.tech[k]&&techPrice(p,k)<1)offers[k]=price(p,k)
 }
 return offers
}

const powerCard=id=>{const d=heroPowers[id];return {name:d.name,text:d.text,radius:d.radius,cooldown:d.cooldown}}
// The owner can always locate their hero, even when the model disappears
// inside a friendly transport or garrison. Never describe another seat's
// hero or passenger roster: this is local HUD data, not match state.
export function heroStatus(w,seat){
 const rank=leadership(w.players[seat])
 let hq=0,alternate=0,training=null
 for(const u of w.owned){
  if(u.i!==seat||u.hp<=0||u.plan)continue
  if(u.k==='president'){
   const outer=outerUnit(w,u)
   if(!outer)continue
   const p=w.players[seat],blocked=strikeBlocked(w,p,u)
   return {status:u.inside?'aboard':'field',focus:outer.id,hp:Math.ceil(u.hp),max:u.max,cd:strikeRemaining(w,p,u),...heroPowers[p.heroModel]?{power:powerCard(p.heroModel)}:{},...p.god&&blocked?{strikeBlocked:blocked}:{},leadership:{...rank,active:mentoring(w,u)},workday:workdayStatus(w,w.players[seat],u)}
  }
  const civic=u.k==='townCenter'&&localHeroRecruitment(w,w.players[seat],u)
  if(u.build||u.k!=='hq'&&!civic)continue
  if(u.k==='hq')hq=u.id
  else if(!alternate||u.id<alternate)alternate=u.id
  let remaining=0
  for(const q of u.q){
   remaining+=Math.max(0,q.left)
   if(q.k==='president'){
    training={status:'training',focus:u.id,remaining}
    break
   }
  }
 }
 return {...(training||{status:'lost',focus:hq||alternate}),leadership:{...rank,active:false},workday:workdayStatus(w,w.players[seat],null)}
}

export function brief(w,seat){
 const p=w.players[seat]
 const chat=w.chat.filter(a=>!a.team||w.allied(seat,a.seat)).slice(-6)
 return {
  chat:chat.map(a=>a.team?[a.seat,a.text,a.t,true]:[a.seat,a.text,a.t]),
  dispatch:p.dispatch.filter(a=>w.tick-a.t<100).slice(-8),
  lastAttack:p.lastAttack,
  hero:heroStatus(w,seat),
  statusRows:w.players.map(q=>[q.dead,...w.allied(seat,q.id)?[q.used,q.cap,q.producers]:[]]),
  ...(w.win===-1?{}:{report:w.players.map(q=>({...q.record,damage:Math.round(q.record.damage),reason:q.forfeit|| (q.dead?'Lost production':'Survived')})),timeline:w.timeline})
 }
}

// The crown follows the owner's tank into an airlift and, during service,
// its hangar. Other seats can only mark an actual tank in their sight.
// Resolve against all visible rows before the bridge drops unchanged ones.
export function regicideReport(w,seat,units){
 const focus=outerUnit(w,w.ids[w.players[seat].commandTank])
 const report={commandTanks:[]}
 for(const row of units){
  const id=row[0],owner=row[2]
  if(owner===seat){
   if(focus?.id!==id||focus.i!==seat)continue
   report.commandFocus=id
  }else if(w.players[owner].commandTank!==id)continue
  report.commandTanks.push(id)
 }
 return report
}
