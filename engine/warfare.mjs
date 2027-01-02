// How a computer player fights. Troops gather at a staging ground and leave
// it as one army with a plan: march, form up short of the target, assault,
// and either exploit the win or pull back in time. Small task forces run
// their own missions on the side: scouting, raids on the economy, landings
// behind the lines and air strikes.
import {types} from './roster.mjs'
import {idleAssemblyBatch,localIdleAssembly} from './idle_assembly.mjs'
import {offered} from './doctrine.mjs'
import {layer,reachable as mineReachable} from './mines.mjs'
import {objective} from './recon.mjs'
import {ferry} from './landings.mjs'
import {regions} from './regions.mjs'
import {directSortie,fixed,MAX_FUEL} from './airfields.mjs'
import {addStrength,odds,force,merge,size,worth} from './counters.mjs'
import {gap,armed,soldier,foes,garrison,expected,corridor,corners,overdue} from './intel.mjs'

const go=(w,p,units,at,{attack=true,queue=false,what,target}={})=>{
 if(units.length)w.command(p.id,{kind:'go',ids:units.map(u=>u.id),what:what||(units.length>16?'box':'line'),attack,queue,target,x:at.x*100,y:at.y*100})
}
const middle=list=>{
 // The median ignores a few stragglers.
 const mid=k=>list.map(u=>u[k]).sort((a,b)=>a-b)[list.length>>1]
 return {x:mid('x'),y:mid('y')}
}
const live=(w,ids)=>ids.map(id=>w.ids[id]).filter(u=>u&&u.hp>0)
// What was decided and when, for tests and tools/arena.mjs.
const event=(w,m,type,n,extra)=>{m.events.push([w.tick,type,n,extra]);if(m.events.length>400)m.events.shift()}
const edge=w=>Math.sqrt(w.land.length)
const flyer=u=>types[u.k].air
const strike=['jet','cas','bomber','heavyBomber']

// ---- Home ------------------------------------------------------------------
// Open ground on the enemy's side of town where new troops assemble.
export function staging(w,p,m,s){
 if(m.stageAt>w.tick)return
 m.stageAt=w.tick+(m.stage?500:0)
 const home=m.towns[0],n=edge(w)
 const reach=s.sites.filter(a=>gap(a,home)<40&&!types[a.k].surface&&a.k!=='field').map(a=>gap(a,home)).sort((a,b)=>a-b)
 const rivals=w.players.filter(q=>!q.dead&&!w.allied(q.id,p.id)).map(q=>q.origin)
 // Never inside a neighbor's reach: two camps in sight of each other bleed
 // both armies dry. Under pressure the camp moves in behind the towers.
 const room=Math.min(99,...rivals.map(o=>gap(o,home)))*.4
 const r=m.shy>w.tick?11:Math.max(13,Math.min(room,Math.max(16,(reach[Math.floor(reach.length*.8)]||12)+5)))
 const labels=regions(w,{k:'rifle',i:p.id},n,false).labels
 const own=s.workers.find(u=>labels[Math.floor(u.x)+n*Math.floor(u.y)])
 const id=own?labels[Math.floor(own.x)+n*Math.floor(own.y)]:0
 let best=null,score=-Infinity
 for(let i=0;i<44;i++){
  const a=m.facing+(i%2?1:-1)*Math.ceil(i/2)*.14,d=r+(i%3)*2.5
  const x=home.x+Math.cos(a)*d,y=home.y+Math.sin(a)*d
  if(x<6||y<6||x>n-6||y>n-6)continue
  let open=0
  for(let dy=-5;dy<=5;dy+=1.25)for(let dx=-5;dx<=5;dx+=1.25){
   const j=Math.floor(x+dx)+n*Math.floor(y+dy)
   if(id?labels[j]===id:w.free(Math.floor(x+dx),Math.floor(y+dy)))open++
  }
  let near=99
  for(const o of rivals)near=Math.min(near,Math.hypot(o.x-x,o.y-y))
  for(const e of m.known.values())if(armed(e)&&(e.b||w.tick-e.t<400))near=Math.min(near,Math.hypot(e.x-x,e.y-y)+18)
  const v=open-Math.abs(a-m.facing)*7-(d-r)-Math.max(0,46-near)*3
  if(v>score){score=v;best={x,y}}
 }
 if(best&&(!m.stage||gap(best,m.stage)>5))m.stage=best
}
function rally(w,p,m,s){
 let n=0
 for(const a of s.sites){
  if(a.build||a.ghost||!['camp','academy','garage','mill','works'].includes(a.k)||n>=3)continue
  if(a.rally&&gap(a.rally,m.stage)<8)continue
  const turn=a.id*2.4
  const at={x:m.stage.x+Math.cos(turn)*3.5,y:m.stage.y+Math.sin(turn)*3.5}
  w.command(p.id,{kind:'go',ids:[a.id],what:'line',x:at.x*100,y:at.y*100});n++
 }
}
// A finished queue can wait for an open exit. Send the crowd outside it on.
function relieve(w,p,m,s,troops){
 const jam=s.sites.find(a=>a.q?.[0]?.left===0&&types[a.k].producer&&!types[a.k].shore)
 if(!jam)return
 const near=troops.filter(u=>!flyer(u)&&!u.foe&&!u.escort&&!u.braced&&u.job==='idle'&&gap(u,jam)<10).sort((a,b)=>gap(a,jam)-gap(b,jam)||a.id-b.id).slice(0,8)
 if(!near.length)return
 const n=edge(w),facing=Math.atan2(n/2-jam.y,n/2-jam.x)
 for(let j=0;j<12;j++){
  const a=facing+(j%2?1:-1)*Math.ceil(j/2)*Math.PI/6
  const x=Math.floor(jam.x+14*Math.cos(a)),y=Math.floor(jam.y+14*Math.sin(a))
  if(!w.free(x,y))continue
  go(w,p,near,{x:x+.5,y:y+.5},{what:'box'});return
 }
}
function assemble(w,p,m,troops){
 const late=localIdleAssembly(w.room)?idleAssemblyBatch(w,p,troops,u=>gap(u,m.stage)>(troops.length>50?17:12)):
  troops.filter(u=>!flyer(u)&&u.job==='idle'&&!u.foe&&!(u.nextMuster>w.tick)&&gap(u,m.stage)>(troops.length>50?17:12)).slice(0,14)
 if(!late.length||m.threats.length)return
 for(const u of late)u.nextMuster=w.tick+200
 const a=late[0].id*2.4
 go(w,p,late,{x:m.stage.x+Math.cos(a)*4,y:m.stage.y+Math.sin(a)*4},{what:'box'})
}

// ---- Defense ---------------------------------------------------------------
// Send enough to win and no more, nearest first. A lone scout does not pull
// the whole army, and a real attack brings everyone home.
function defend(w,p,m,s,troops){
 let list=m.threats,helping=false
 const press=size(force(list))
 m.siege=Math.max(m.siege||0,press)
 if(!list.length&&m.siege>=9){
  // They spent their army on our walls. Hit back before they rebuild it.
  if(troops.length>=16&&!m.op&&p.next>w.tick+60){
   p.next=w.tick+60;m.grudge=m.attacker??m.grudge
   event(w,m,'counterattack',troops.length)
  }
  m.siege=0
 }
 if(list.length)m.attacker=list[0].i
 if(!list.length){
  // Lend a hand to a teammate in trouble.
  const ally=w.players.find(q=>q!==p&&!q.dead&&w.allied(q.id,p.id)&&q.mind?.threats?.length>3)
  if(!ally||m.op||troops.length<10)return false
  list=ally.mind.threats;helping=true
 }
 if(w.tick<p.respond)return press>5
 const heart=helping?list[0]:list.reduce((a,b)=>gap(b,m.towns[0])<gap(a,m.towns[0])?b:a)
 const near=list.filter(e=>gap(e,heart)<16),foe=force(near.filter(armed))
 const targets=live(w,near.map(e=>e.id)),canReply=new Map()
 // A ground column cannot intercept an airborne raid. Choose defenders
 // with a weapon that can engage at least one of the spotted attackers.
 const pool=troops.filter((u,i)=>{
  if(u.job!=='idle'&&u.job!=='advance'||helping&&i%2===0||flyer(u)&&u.k!=='apache')return false
  if(!canReply.has(u.k))canReply.set(u.k,targets.some(v=>w.can(u,v)))
  return canReply.get(u.k)
 }).sort((a,b)=>gap(a,heart)-gap(b,heart)||a.id-b.id)
 const sent=[],power=new Map()
 for(const u of pool){
  if(sent.length>=3&&sent.length%3===0&&odds(power,foe)>=1.7)break
  sent.push(u);addStrength(power,u)
 }
 const chance=odds(power,foe)
 const surface=targets.some(e=>!types[e.k].air||e.landed)
 if(!helping&&surface&&chance<.95&&m.op&&m.op.stage!=='withdraw'){
  const army=live(w,m.op.ids)
  if(army.length&&(m.op.stage==='march'&&gap(middle(army),m.stage)<70||size(foe)>14&&gap(middle(army),m.stage)<55))withdraw(w,p,m,'recalled')
 }
 if(!helping&&chance<.7&&gap(heart,m.stage)<20&&!(m.shy>w.tick)){m.shy=w.tick+500;m.stageAt=0}
 // Outnumbered: hold by the towers instead of feeding troops in singly.
 const at=chance<.45&&sent.length>4&&!helping?fallback(m,s,heart):near.length>2?middle(near):heart
 go(w,p,sent,at,{what:sent.length>12?'box':'line'})
 // Workers step back from weapons that can actually hit them.
 const attackers=targets.filter(soldier)
 if(!helping&&attackers.length)for(const u of s.workers){
  if(u.fled>w.tick||!attackers.some(e=>gap(e,u)<9&&w.can(e,u))||w.tick-(u.hit??-100)>30&&gap(u,heart)>6)continue
  const home=m.towns[0],away=Math.atan2(home.y-heart.y,home.x-heart.x)
  u.fled=w.tick+80
  go(w,p,[u],{x:home.x+Math.cos(away)*9,y:home.y+Math.sin(away)*9},{attack:false})
 }
 p.respond=w.tick+30
 return helping||press>5
}
function fallback(m,s,at){
 const posts=s.sites.filter(a=>types[a.k].damage&&!a.build)
 return posts.length?posts.reduce((a,b)=>gap(a,at)<gap(b,at)?a:b):m.towns[0]
}

// ---- The main army ---------------------------------------------------------
function pickTarget(w,p,m,from,victim){
 const wonder=w.wonder?.sites.find(site=>site.i===victim)
 if(wonder)return wonder
 const known=foes(m,e=>e.b&&e.i===victim&&!types[e.k].surface&&!['wall','reinforced','gate'].includes(e.k))
 const silo=known.find(e=>e.k==='silo')
 if(silo)return silo
 let best=null,score=Infinity
 for(const e of known){
  const d=types[e.k],v=gap(e,from)-(d.producer?14:0)-(e.k==='hq'?6:0)-(['refinery','power','research','armory'].includes(e.k)?6:0)
  if(v<score){score=v;best=e}
 }
 return best||(overdue(w,m,victim)?w.players[victim].origin:null)
}
function chooseVictim(w,p,m,army){
 // A public project can be approached without a hidden building ID.
 const rival=w.wonder?.sites.find(site=>!w.allied(p.id,site.i))
 if(rival)return {victim:rival.i,at:rival,chance:odds(army,merge(expected(w,m,p,rival.i)))}
 let best=null,score=-Infinity
 for(const q of w.players){
  if(q.dead||w.allied(q.id,p.id))continue
  const at=pickTarget(w,p,m,m.stage,q.id)||q.origin
  const foe=merge(expected(w,m,p,q.id))
  const chance=odds(army,foe)
  let v=Math.min(chance,3)*100/(gap(m.stage,at)+55)
  if(foes(m,e=>e.k==='silo'&&e.i===q.id).length)v*=2.5
  if(m.grudge===q.id)v*=1.25
  // Teammates fall on the same enemy together.
  const joint=w.players.some(a=>a!==p&&!a.dead&&w.allied(a.id,p.id)&&a.mind?.op?.victim===q.id&&a.mind.op.stage!=='withdraw')
  if(joint)v*=1.7
  if(v>score){score=v;best={victim:q.id,at,chance,joint}}
 }
 return best
}
export function withdraw(w,p,m,why){
 const op=m.op
 if(!op||op.stage==='withdraw')return
 op.stage='withdraw';op.t=w.tick;op.why=why
 event(w,m,'withdraw',op.ids.length,why)
 const army=live(w,op.ids).filter(u=>!u.inside)
 go(w,p,army,m.stage,{attack:false,what:'box'})
}
function rest(w,p,m){
 const pause=(m.keen?800:1400)/m.style.nerve
 m.op=null
 p.next=w.tick+Math.floor(pause*(.8+w.random()*.5))
}

import {geographicIslands,geographicTerrain,GEOGRAPHIC_EDGE} from './geographic_maps.mjs'
const sharedComponents=new Map()
function groundObjectiveAvailable(w,p,m,liveOnly=true){
 if(!m.keen||!w.room.conquest||w.room.peace||w.room.scenario||!w.islands||!geographicIslands(w.room.map))return false
 let labels=sharedComponents.get(w.room.map)
 const n=GEOGRAPHIC_EDGE
 if(!labels){
  const land=new Uint8Array(n*n),terrain=new Float32Array(n*n),q=new Int32Array(n*n)
  labels=new Int32Array(n*n);geographicTerrain(w.room.map,terrain,land)
  let id=0
  for(let i=0;i<labels.length;i++){
   if(!land[i]||labels[i])continue
   labels[i]=++id;let end=1;q[0]=i
   for(let head=0;head<end;head++){
    const j=q[head],x=j%n
    for(const a of [j-n,j+n,x?j-1:-1,x<n-1?j+1:-1])if(a>=0&&a<labels.length&&land[a]&&!labels[a]){labels[a]=id;q[end++]=a}
   }
  }
  sharedComponents.set(w.room.map,labels)
 }
 const zone=q=>labels[Math.floor(q.origin.x)+Math.floor(q.origin.y)*n]
 const own=zone(p)
 return !!own&&w.players.some(q=>(!liveOnly||!q.dead)&&!w.allied(p.id,q.id)&&zone(q)===own)
}
function mixedObjectiveClock(w,p,m){
 return groundObjectiveAvailable(w,p,m,false)
}

function launch(w,p,m,s,troops){
 // Full ranks and full stores: waiting longer gains nothing.
 const idle=p.used>=m.limit*.92&&[0,1,2].every(r=>p.stock[r]>3500)
 const urgent=w.wonder?.sites.some(site=>!w.allied(p.id,site.i))
 const shared=groundObjectiveAvailable(w,p,m)
 if(m.op||w.islands&&!shared||shared&&w.tick<p.next||(!urgent&&w.tick<p.next-(idle?900:0)))return
 const land=troops.filter(u=>!flyer(u)&&!u.foe&&gap(u,m.stage)<34)
 const pop=land.reduce((n,u)=>n+(types[u.k].pop||1)/(types[u.k].squad||1),0)
 const least=Math.max(m.keen?22:18,Math.min(m.limit*.24,(m.keen?22:18)+(s.age-(m.keen?5:7))*(m.keen?4.5:3.5)))
 const full=p.used>=m.limit*.9||p.used+3>=p.cap&&p.used>90
 if(urgent?land.length<10:pop<least&&!(full&&pop>30))return
 const power=force(land),pick=chooseVictim(w,p,m,power)
 if(!pick)return
 const patience=Math.max(0,w.tick-p.next)/600
 const need=((m.keen?1.12:1.25)-patience*.07-(pick.joint?.2:0))/m.style.nerve
 if(!urgent&&pick.chance<Math.max(.72,need)&&!full)return
 const path=corridor(w,p,m,m.stage,pick.at,{careful:.7})
 if(!path?.length){p.next=w.tick+400;return}
 // Form up out of range, then go in together.
 let form=m.stage
 for(const v of path)if(gap(v,pick.at)>=(pick.at.b?25:27)&&v.danger<1.2)form=v
 if(gap(m.stage,pick.at)<36)form=m.stage
 const guard=homeGuard(m,s,land),army=land.filter(u=>!guard.has(u))
 if(army.length<8)return
 const slow=Math.min(...army.map(u=>types[u.k].speed)),long=path.reduce((n,v,i)=>n+gap(v,path[i-1]||m.stage),0)
 m.op={stage:'march',victim:pick.victim,at:{x:pick.at.x,y:pick.at.y,id:pick.at.id},form:{x:form.x,y:form.y},ids:army.map(u=>u.id),start:size(force(army)),t:w.tick,due:w.tick+Math.ceil(long/slow*10*1.7)+150+army.length*3}
 m.grudge=pick.victim
 event(w,m,'offensive',army.length,+pick.chance.toFixed(2))
 // A big army splits in two and closes on the target from both sides.
 if(army.length>=26&&form!==m.stage){
  const side=w.random()<.5?1:-1,a=Math.atan2(form.y-pick.at.y,form.x-pick.at.x)+side*(1.2+w.random()*.7)
  const at={x:pick.at.x+Math.cos(a)*26,y:pick.at.y+Math.sin(a)*26},n=edge(w)
  if(at.x>6&&at.y>6&&at.x<n-6&&at.y<n-6&&!garrisonNear(w,m,at)){
   const way=corridor(w,p,m,m.stage,at,{careful:3})
   if(way?.reached){
    const quick=army.filter(u=>types[u.k].speed>=2.6&&!types[u.k].splash).sort((a,b)=>types[b.k].speed-types[a.k].speed||a.id-b.id).slice(0,Math.floor(army.length*.32))
    if(quick.length>=7){
     m.op.wing=quick.map(u=>u.id);m.op.side=way.at(-1)
     corners(way,6).forEach((v,i)=>go(w,p,quick,v,{queue:i>0,what:'box'}))
    }
   }
  }
 }
 const wing=new Set(m.op.wing||[])
 go(w,p,army.filter(u=>!wing.has(u.id)),form,{what:'box'})
}
const garrisonNear=(w,m,at)=>size(garrison(w,m,at,12))>3
// Leave a mixed handful behind. More of them once raiders have been seen.
function homeGuard(m,s,land){
 const most=Math.max(4,Math.min(m.keen?12:9,Math.floor(land.length*.13))),keep=new Set()
 for(const k of ['manpad','aa','rocket','mg','rifle','rifle','lightTank','tank','rifle','mg','rocket','rifle']){
  if(keep.size>=most)break
  const u=land.find(a=>a.k===k&&!keep.has(a))
  if(u)keep.add(u)
 }
 return keep
}
function campaign(w,p,m,s,troops){
 const op=m.op,army=live(w,op.ids).filter(u=>!u.inside)
 op.ids=army.map(u=>u.id)
 if(!army.length)return rest(w,p,m)
 const at=middle(army),age=w.tick-op.t
 if(op.stage==='withdraw'){
  const back=army.filter(u=>gap(u,m.stage)<18).length
  if(back>=army.length*.7||age>900)return rest(w,p,m)
  if(age%200<20)go(w,p,army.filter(u=>u.job==='idle'&&gap(u,m.stage)>=18),m.stage,{attack:false,what:'box'})
  return
 }
 const close=m.sighted.filter(e=>armed(e)&&gap(e,at)<20),foe=force(close),power=force(army),chance=odds(power,foe)
 const strength=size(power)
 if(op.stage==='march'){
  // A defeated game seat ends a still-preparing objective. Use the same
  // established return/cooldown state, without selecting a new goal here.
  if(m.keen&&w.room.conquest&&!w.room.peace&&w.players[op.victim]?.dead)return withdraw(w,p,m,'done')
  const wing=new Set(op.wing||[]),main=army.filter(u=>!wing.has(u.id))
  if(close.length>5&&chance<.6||strength<op.start*.5&&chance<1.3)return withdraw(w,p,m,'ambushed')
  const near=9+Math.sqrt(main.length)*.95
  const here=main.filter(u=>gap(u,op.form)<near).length,there=army.filter(u=>wing.has(u.id)&&gap(u,op.side)<near).length
  const set=here>=main.length*.82&&(!wing.size||there>=army.filter(u=>wing.has(u.id)).length*.7)
  if(!set&&w.tick<op.due){
   if(age%160<20)go(w,p,main.filter(u=>u.job==='idle'&&!u.foe&&gap(u,op.form)>=near),op.form,{what:'box'})
   return
  }
  if(!set&&here+there<army.length*.5)return withdraw(w,p,m,'scattered')
  event(w,m,'assault',army.length,+chance.toFixed(2))
  op.stage='assault';op.t=op.ordered=w.tick
  const fresh=pickTarget(w,p,m,at,op.victim)
  if(fresh)op.at={x:fresh.x,y:fresh.y,id:fresh.id}
  go(w,p,army,op.at,{what:army.length>30?'box':'staggered'})
  m.strikeAt=Math.min(m.strikeAt??0,w.tick);m.divert=true
  return
 }
 // Assault. Judge the fight as it goes, not only before it.
 if(strength<op.start*.68&&chance<.62||strength<op.start*.22||army.length<4)return withdraw(w,p,m,'losing')
 if(w.players[op.victim].dead){
  const next=strength>op.start*.55&&chooseVictim(w,p,m,power)
  if(!next||next.chance<1)return withdraw(w,p,m,'won')
  op.victim=next.victim;op.at={x:next.at.x,y:next.at.y,id:next.at.id}
  op.start=strength;op.ordered=w.tick
  go(w,p,army,op.at,{what:'box'});return
 }
 const loose=army.filter(u=>u.job==='idle'&&!u.foe)
 if(w.tick-op.ordered>=60&&(loose.length>=Math.max(3,army.length*.3)||w.tick-op.ordered>450)){
  const next=pickTarget(w,p,m,at,op.victim)||objective(w,p,at)
  if(!next)return withdraw(w,p,m,'done')
  op.at={x:next.x,y:next.y,id:next.id};op.ordered=w.tick
  go(w,p,army.filter(u=>!u.foe),op.at,{what:army.length>30?'box':'staggered'})
 }
 // Guns pick the strongpoints that are in sight.
 const post=close.filter(e=>e.b).sort((a,b)=>gap(a,at)-gap(b,at))[0]
 if(post)for(const u of army)if(['arty','mlrs','superArty'].includes(u.k)&&u.job==='idle'&&w.can(u,w.ids[post.id]||post))go(w,p,[u],post,{target:post.id})
 // Feed a fight that is being won with one more body of troops.
 const extra=troops.filter(u=>!flyer(u)&&!u.foe&&u.job==='idle'&&gap(u,m.stage)<34)
 if(chance>.85&&extra.length>=(m.keen?14:16)&&w.tick-(op.fed||op.t)>300){
  const keep=homeGuard(m,s,extra),more=extra.filter(u=>!keep.has(u))
  event(w,m,'reinforce',more.length)
  op.fed=w.tick;op.ids.push(...more.map(u=>u.id));op.start+=size(force(more))
  go(w,p,more,at,{what:'box'})
 }
}

// ---- Missions --------------------------------------------------------------
const PRIZE={refinery:9,oil:8,silo:20,power:6,market:5,office:4,flats:3,farm:5,mine:5,lumber:4,university:4,research:6,home:2,townCenter:5,field:4,worker:4,trade:6,arty:4,mlrs:5,superArty:7,superTank:4}
// The richest thing the enemy has left badly guarded.
function softSpot(w,p,m,from,team,far=1){
 let best=null,score=0
 for(const e of m.known.values()){
  const prize=PRIZE[e.k]
  if(!prize||!e.b&&w.tick-e.t>500)continue
  const guard=garrison(w,m,e,11,900),risk=size(guard)
  if(risk&&odds(team,guard)<1.25)continue
  const v=prize*(.75+w.random()*.5)/(1+risk*.35)/(gap(e,from)*far+45)
  if(v>score){score=v;best=e}
 }
 return best
}
function travel(w,p,units,path,{attack=false}={}){
 const legs=corners(path,14)
 legs.forEach((v,i)=>go(w,p,units,v,{attack:attack&&i===legs.length-1,queue:i>0}))
}
// One-way drones and planes go out together, at something that cannot dodge.
function oneWay(w,p,m,s){
 const swarm=s.own.filter(u=>types[u.k].oneWay&&u.job==='idle')
 if(swarm.length<(m.keen?4:3)||w.tick<(m.swarmAt||0))return
 const at=middle(swarm)
 const prey=foes(m,e=>e.b?!types[e.k].surface&&e.k!=='field'&&!['wall','reinforced','gate'].includes(e.k):['arty','mlrs','superArty','superTank','sam'].includes(e.k)&&w.tick-e.t<100)
  .map(e=>({e,v:((PRIZE[e.k]||2)+(e.b&&armed(e)?4:0))/(gap(e,at)+50)})).sort((a,b)=>b.v-a.v)[0]?.e
 if(!prey)return
 m.swarmAt=w.tick+(m.keen?300:600)
 // Nobody knows the target by sight: fly there and hit what is found.
 go(w,p,swarm,prey,{target:w.ids[prey.id]&&w.tick-prey.t<30?prey.id:undefined})
 event(w,m,'one-way strike',swarm.length,prey.k)
}
// Ships that can lay mines close the water off their own yard.
function minefield(w,p,m,s){
 if(!offered(p.civ,'seaMine')||w.tick<(m.minesAt||0)||p.stock[2]<500||p.stock[4]<200)return
 m.minesAt=w.tick+400
 if(w.owned.reduce((n,a)=>n+Number(a.k==='seaMine'&&a.i===p.id),0)>=(m.keen?18:10))return
 const ship=s.own.find(u=>layer(p,u.k)&&u.job==='idle'&&!u.foe),yard=s.sites.find(a=>a.k==='port'||a.k==='shipyard')
 if(!ship||!yard)return
 const n=edge(w),out=Math.atan2(n/2-yard.y,n/2-yard.x)
 for(let i=0;i<14;i++){
  const a=out+(w.random()-.5)*2.2,r=11+w.random()*8,x=yard.x+Math.cos(a)*r,y=yard.y+Math.sin(a)*r
  if(x<3||y<3||x>n-3||y>n-3||w.terrain[Math.floor(x)+n*Math.floor(y)]>-1.5||!mineReachable(w,ship,{x,y}))continue
  w.command(p.id,{kind:'go',ids:[ship.id],what:'line mine',x:x*100,y:y*100});return
 }
}
function missions(w,p,m,s,troops){
 oneWay(w,p,m,s)
 scouts(w,p,m,s)
 airWing(w,p,m,s)
 for(const t of m.missions){
  t.ids=live(w,t.ids).map(u=>u.id)
  if(!t.ids.length){t.over=true;continue}
  // Publicly defeated seats invalidate preparing ground game objectives.
  if(m.keen&&w.room.conquest&&!w.room.peace&&t.type==='raid'&&t.stage==='sneak'&&w.players[t.at.owner]?.dead){homeward(w,p,m,t,live(w,t.ids));continue}
  ;(t.type==='drop'?dropStep:raidStep)(w,p,m,s,t)
 }
 m.missions=m.missions.filter(t=>!t.over)
 const due=w.tick>=m.raidAt||m.divert&&w.tick>=m.raidAt-900
 m.divert=false
 if(!due||m.missions.length>=(m.keen?2:1)+(w.islands?1:0)||m.threats.length>4||w.islands&&!s.own.some(u=>u.k==='lift'))return
 const ok=plan(w,p,m,s,troops)
 m.raidAt=w.tick+(ok?(m.keen?1100:2100)*(.7+w.random()*.7)/m.style.raids:250)
}
function plan(w,p,m,s,troops){
 const idle=troops.filter(u=>u.job==='idle'&&!u.foe&&!flyer(u)&&gap(u,m.stage)<40)
 // By air, when there is a helicopter and a squad to fill it.
 const lift=s.own.find(u=>u.k==='lift'&&u.job==='idle'&&!u.passengers.length&&!m.missions.some(t=>t.lift===u.id))
 if(lift&&(w.islands||w.random()<.55)){
  const order=['special','rocket','mg','flamer','rifle'],squad=idle.filter(u=>order.includes(u.k)).sort((a,b)=>order.indexOf(a.k)-order.indexOf(b.k)||a.id-b.id)
  const team=[...squad.filter(u=>u.k==='special'),...squad.filter(u=>u.k==='rocket').slice(0,4),...squad.filter(u=>u.k!=='special'&&u.k!=='rocket')].slice(0,8)
  const spot=team.length>=6&&softSpot(w,p,m,m.stage,force(team),.4)
  if(spot){
   const zone=landingZone(w,m,spot),path=zone&&corridor(w,p,m,lift,zone,{air:true,careful:5})
   if(path&&!path.some(v=>v.danger>4)){
    go(w,p,team,lift,{target:lift.id,attack:false})
    event(w,m,'landing behind the lines',team.length,spot.k)
    const at={x:spot.x,y:spot.y,id:spot.id}
    // Ownership comes only from the task's existing game sighting.
    if(m.keen&&w.room.conquest&&!w.room.peace&&Number.isInteger(spot.i))at.owner=spot.i
    m.missions.push({type:'drop',stage:'board',lift:lift.id,ids:team.map(u=>u.id),at,zone,t:w.tick})
    return true
   }
  }
 }
 if(w.islands)return false
 // On the ground: a fast column if there is one, otherwise a squad on foot.
 const wheels=idle.filter(u=>types[u.k].armor&&types[u.k].speed>=2.9&&types[u.k].damage).sort((a,b)=>types[b.k].speed-types[a.k].speed||a.id-b.id)
 const boots=idle.filter(u=>['rocket','mg','rifle','special','flamer'].includes(u.k)).sort((a,b)=>worth(b.k)-worth(a.k)||a.id-b.id)
 const count=m.keen?9:7,team=(wheels.length>=5?wheels:boots).slice(0,count)
 if(team.length<5||idle.length-team.length<6)return false
 const spot=softSpot(w,p,m,m.stage,force(team),.6)
 if(!spot)return false
 const path=corridor(w,p,m,m.stage,spot,{careful:5})
 if(!path?.reached)return false
 travel(w,p,team,path.slice(0,-1).length?path.slice(0,-1):path)
 event(w,m,'raid',team.length,spot.k)
 const at={x:spot.x,y:spot.y,id:spot.id}
 // Keep ownership from the existing game sighting, not from hidden objects.
 if(m.keen&&w.room.conquest&&!w.room.peace&&Number.isInteger(spot.i))at.owner=spot.i
 m.missions.push({type:'raid',stage:'sneak',ids:team.map(u=>u.id),at,path,start:team.length,t:w.tick})
 return true
}
function homeward(w,p,m,t,team){
 t.stage='home';t.t=w.tick
 const path=corridor(w,p,m,middle(team),m.stage,{careful:4})
 if(path?.length)travel(w,p,team,path)
 else go(w,p,team,m.stage,{attack:false})
}
function raidStep(w,p,m,s,t){
 const team=live(w,t.ids),at=middle(team),age=w.tick-t.t
 const close=m.sighted.filter(e=>armed(e)&&gap(e,at)<13),chance=odds(force(team),force(close))
 if(t.stage==='home'){
  if(gap(at,m.stage)<18||age>1500)t.over=true
  else if(team.every(u=>u.job==='idle')){if(t.again)t.over=true;t.again=true;go(w,p,team,m.stage,{attack:false})}
  return
 }
 if(close.length&&chance<.75||team.length<=(t.start||6)*.34)return t.type==='drop'?(t.stage='home',t.t=w.tick,go(w,p,team,m.stage,{attack:false})):homeward(w,p,m,t,team)
 if(t.stage==='sneak'){
  // Caught on the way by something small: brush it aside and carry on.
  if(gap(at,t.at)<11||team.filter(u=>u.job==='idle').length>team.length*.6){
   if(gap(at,t.at)>22&&age<1500&&!t.pushed){t.pushed=true;const path=corridor(w,p,m,at,t.at,{careful:4});if(path?.length)return travel(w,p,team,path)}
   t.stage='strike';t.t=w.tick;hit(w,p,m,t,team)
  }else if(age>1800)homeward(w,p,m,t,team)
  return
 }
 const gone=!m.known.has(t.at.id)
 if(gone&&!t.won){t.won=true;event(w,m,t.type+' succeeded',team.length)}
 const loose=team.filter(u=>u.job==='idle'&&!u.foe).length
 if(age>(m.keen?900:650))return homeward(w,p,m,t,team)
 if(gone&&loose||loose>team.length*.6&&w.tick-(t.hitAt||0)>60){
  const next=[...m.known.values()].filter(e=>PRIZE[e.k]&&gap(e,at)<17&&(e.b||w.tick-e.t<60)).sort((a,b)=>gap(a,at)/PRIZE[a.k]-gap(b,at)/PRIZE[b.k])[0]
  if(!next)return homeward(w,p,m,t,team)
  t.at={x:next.x,y:next.y,id:next.id};hit(w,p,m,t,team)
 }
}
function hit(w,p,m,t,team){
 t.hitAt=w.tick
 const seen=m.known.get(t.at.id)
 // Only a target somebody can see takes a direct order.
 go(w,p,team,t.at,{target:seen&&w.tick-seen.t<30&&w.ids[t.at.id]?t.at.id:undefined})
}
function landingZone(w,m,spot){
 const n=edge(w)
 let best=null,score=Infinity
 for(let i=0;i<40;i++){
  const a=i*2.4,r=6+i%5*1.5,x=Math.floor(spot.x+Math.cos(a)*r)+.5,y=Math.floor(spot.y+Math.sin(a)*r)+.5
  if(x<4||y<4||x>n-4||y>n-4||!w.land[Math.floor(x)+n*Math.floor(y)])continue
  const v=size(garrison(w,m,{x,y},9,900))*4+r
  if(v<score){score=v;best={x,y}}
 }
 return best
}
function dropStep(w,p,m,s,t){
 const lift=w.ids[t.lift],age=w.tick-t.t
 const aboard=lift?.hp>0?lift.passengers.length:0
 if(t.stage==='board'){
  if(!lift||lift.hp<=0){t.over=true;return}
  // Only an empty preparing game task owns this remembered seat. Once any
  // game passenger is aboard, retain the existing complete task lifecycle.
  if(m.keen&&w.room.conquest&&!w.room.peace&&aboard&&Object.hasOwn(t.at,'owner'))delete t.at.owner
  if(m.keen&&w.room.conquest&&!w.room.peace&&!aboard&&Number.isInteger(t.at.owner)&&!w.allied(p.id,t.at.owner)&&w.players[t.at.owner]?.dead){
   const team=live(w,t.ids),assigned=new Set(t.ids),normal=lift.i===p.id&&!lift.inside&&(lift.job==='pickup'||lift.job==='idle')
   const exact=team.length>0&&team.every(u=>u.i===p.id&&!u.inside&&u.job==='board'&&u.target===lift.id&&!u.abilityOrder&&!u.invocation?.cast&&!u.surgeCast)
   const unrelated=w.owned.some(u=>u.hp>0&&!u.inside&&u.job==='board'&&u.target===lift.id&&!assigned.has(u.id))
   const command={kind:'stop',ids:t.ids.slice()},selection=exact?w.selection(p.id,command):[]
   const safe=normal&&exact&&!unrelated&&selection.length===team.length&&selection.every(u=>assigned.has(u.id))
   if(safe){
    // Clear only actual task boarding orders with the ordinary game stop
    // command; the empty transport follows its existing lifecycle.
    w.command(p.id,command)
    if(team.every(u=>u.job!=='board'||u.target!==lift.id)){
     w.command(p.id,{kind:'up',ids:[lift.id],what:'unload'})
     t.over=true;return
    }
   }
  }
  const coming=live(w,t.ids).filter(u=>u.job==='board').length
  if(coming&&age<350)return
  if(aboard<4){w.command(p.id,{kind:'up',ids:[lift.id],what:'unload'});t.over=true;return}
  t.ids=lift.passengers.slice();t.start=aboard
  const path=corridor(w,p,m,lift,t.zone,{air:true,careful:5})||[]
  travel(w,p,[lift],[...path.slice(0,-1),t.zone].map(v=>({...v})))
  t.stage='fly';t.t=w.tick;return
 }
 if(t.stage==='fly'){
  if(!lift||lift.hp<=0){t.over=true;return}
  if(lift.job==='idle'||gap(lift,t.zone)<1.2){
   if(gap(lift,t.zone)>4&&age<900&&!t.pushed){t.pushed=true;go(w,p,[lift],t.zone,{attack:false});return}
   w.command(p.id,{kind:'up',ids:[lift.id],what:'unload'});t.stage='land';t.t=w.tick
  }
  return
 }
 if(t.stage==='land'){
  if(aboard&&age<120)return
  if(lift?.hp>0&&!aboard){
   const path=corridor(w,p,m,lift,m.stage,{air:true,careful:5})
   if(path?.length)travel(w,p,[lift],path)
   else go(w,p,[lift],m.stage,{attack:false})
  }
  const team=live(w,t.ids).filter(u=>!u.inside)
  if(!team.length){t.over=true;return}
  t.ids=team.map(u=>u.id);t.stage='strike';t.t=w.tick;hit(w,p,m,t,team);return
 }
 raidStep(w,p,m,s,t)
}

// Eyes first: a fast scout circles each rival in turn, home to home.
function scouts(w,p,m,s){
 for(const u of s.own){
  if(!['dog','scout','humvee','drone'].includes(u.k)||u.job!=='idle'||u.foe||m.busy.has(u.id)||(u.scoutAt||0)>w.tick)continue
  if(u.k==='humvee'&&s.own.some(a=>a.k==='dog'))continue
  const rivals=w.players.filter(q=>!q.dead&&!w.allied(q.id,p.id))
  if(!rivals.length)return
  const seen=q=>m.scouted[q.id]??-1e5
  const q=rivals.reduce((a,b)=>seen(a)+gap(a.origin,m.towns[0])*14<=seen(b)+gap(b.origin,m.towns[0])*14?a:b)
  m.scouted[q.id]=w.tick
  const n=edge(w),turn=w.random()*6.28,r=u.k==='drone'?12:17+w.random()*8,ring=[]
  for(let i=0;i<5;i++)ring.push({x:Math.max(3,Math.min(n-3,q.origin.x+Math.cos(turn+i*1.26)*r)),y:Math.max(3,Math.min(n-3,q.origin.y+Math.sin(turn+i*1.26)*r))})
  const path=corridor(w,p,m,u,ring[0],{careful:1.5,air:u.k==='drone'})
  if(!path?.length&&w.islands){u.scoutAt=w.tick+3000;continue}
  travel(w,p,[u],[...path||[],...ring,m.stage])
  u.scoutAt=w.tick+(m.keen?500:900)
 }
}
const availablePlane=u=>!u.resumeFlight&&!u.foe&&u.job==='idle'&&
 (u.inside?u.flight==='ready'||u.flight==='queued':u.flight==='takeoff'||!u.landed&&u.fuel>400)
function sortieReach(w,u,e){
 const base=w.ids[u.home]
 if(!base||base.hp<=0||base.build)return false
 const way=gap(u,e)+gap(e,base)
 // Allow time for a firing pass, the turn home and runway traffic.
 const reserve=330+10*way/types[u.k].speed
 return (u.inside||u.flight==='takeoff'?MAX_FUEL:u.fuel)>reserve
}
function intercept(w,m,planes){
 const fighters=planes.filter(u=>u.k==='fighter')
 if(!fighters.length)return
 const threats=m.threats.filter(e=>types[e.k].air).sort((a,b)=>gap(a,m.towns[0])-gap(b,m.towns[0])||a.id-b.id)
 let sent=0
 for(const e of threats){
  const target=w.ids[e.id]
  if(!target||target.landed||target.inside||target.hp<=0)continue
  const assigned=fighters.filter(u=>u.resumeFlight?.target===e.id||u.target===e.id||u.foe===e.id).length
  if(assigned>=2)continue
  const ready=fighters.filter(u=>availablePlane(u)&&sortieReach(w,u,e)).sort((a,b)=>gap(a,e)-gap(b,e)||a.id-b.id)
  for(const u of ready.slice(0,2-assigned)){directSortie(w,u,e.x,e.y,target);sent++}
 }
 if(sent)event(w,m,'intercept',sent)
}
// Send only the planes counted in the wing. Use current sightings for
// moving targets and the last known ground position for hidden buildings.
function airWing(w,p,m,s){
 const planes=[...s.own.filter(u=>strike.includes(u.k)||u.k==='fighter'),...s.hangared]
 intercept(w,m,planes)
 if(w.tick<(m.strikeAt||0)||w.tick<m.raidAt-1500&&!m.op)return
 const flight=planes.filter(u=>strike.includes(u.k)&&availablePlane(u))
 const choppers=s.own.filter(u=>u.k==='apache'&&!u.foe&&u.job==='idle')
 const minimum=m.op?.stage==='assault'?2:3
 if(flight.length+choppers.length<minimum)return
 const focus=m.op?.stage==='assault'?m.op.at:null
 const defense=foes(m,e=>(types[e.k].anti||types[e.k].only==='air')&&armed(e)&&e.k!=='rifle'&&(e.b||w.tick-e.t<900))
 let best=null,wing,helos,score=0
 for(const e of m.known.values()){
  if(types[e.k].air||!e.b&&(e.t!==w.tick||e.lost))continue
  if(focus&&gap(e,focus)>20)continue
  const prize=(PRIZE[e.k]||0)+(armed(e)?e.b?4:5:0)
  if(!prize)continue
  const sorties=flight.filter(u=>sortieReach(w,u,e))
  const support=choppers.filter(u=>gap(u,e)<65)
  const count=sorties.length+support.length
  if(count<minimum)continue
  const flak=defense.filter(a=>gap(a,e)<12).length
  if(flak*2>count)continue
  const v=prize/(1+flak)/(gap(e,m.stage)+70)
  if(v>score){score=v;best=e;wing=sorties;helos=support}
 }
 if(!best)return
 m.strikeAt=w.tick+(m.keen?450:800)
 const target=best.t===w.tick&&!best.lost?w.ids[best.id]:null
 for(const u of wing)directSortie(w,u,best.x,best.y,target)
 go(w,p,helos,best,{target:target?.id})
 event(w,m,'air strike',wing.length+helos.length,best.k)
}

// ---- Islands ---------------------------------------------------------------
// The fleet screens, the craft cross together, and the beachhead fights on.
function seaborne(w,p,m,s,troops){
 const craft=s.own.filter(u=>u.k==='landing'),fleet=s.own.filter(u=>types[u.k].sea&&types[u.k].damage)
 const n=edge(w),coast=w.coasts??=regions({owned:[],walkable:(_,j)=>w.land[j]},{i:0},n,false)
 const island=u=>coast.labels[Math.floor(u.x)+n*Math.floor(u.y)],home=island(p.origin)
 const loaded=craft.filter(b=>b.passengers.length>=4&&!b.destination&&!(b.loadUntil>w.tick&&s.own.some(a=>a.job==='board'&&a.target===b.id)))
 const want=Math.max(1,Math.ceil(craft.length*.75))
 if(loaded.length)m.loadedAt??=w.tick;else m.loadedAt=undefined
 const screen=fleet.length>=Math.min(m.keen?12:9,2+s.age*.8)||w.tick-m.loadedAt>1500
 const start=(!mixedObjectiveClock(w,p,m)||!m.op)&&w.tick>=p.next&&loaded.length&&screen&&(loaded.length>=want||w.tick-m.loadedAt>700)
 if(start){
  event(w,m,'landing',loaded.length)
  p.next=w.tick+(m.keen?1300:1800);m.sailFrom=w.tick+130;m.loadedAt=undefined
  const at=w.hill||objective(w,p,p.origin)
  if(at)go(w,p,fleet.filter(u=>u.job==='idle'),at,{what:'staggered'})
 }
 // Land where the guns are not, even if the walk is longer.
 const posts=foes(m,e=>armed(e)&&(e.b||w.tick-e.t<900)&&!types[e.k].sea)
 const risk=v=>{let r=0;for(const e of posts)if(Math.abs(e.x-v.x)<14&&Math.abs(e.y-v.y)<14)r+=e.b?7:1.5;return Math.min(r,60)}
 for(const b of craft)ferry(w,p,b,m.home,{risk,hold:()=>!(w.tick>=m.sailFrom&&w.tick<m.sailFrom+60)})
 // Troops already across press on to the nearest thing that matters.
 const ashore=troops.filter(u=>!flyer(u)&&island(u)&&island(u)!==home),idle=ashore.filter(u=>u.job==='idle'&&!u.foe)
 if(idle.length&&w.tick>=(m.beachAt||0)){
  const at=middle(idle),next=foes(m,e=>e.b&&island(e)===island(at)&&!types[e.k].surface).sort((a,b)=>gap(a,at)-gap(b,at))[0]
  if(next)go(w,p,idle,next)
  m.beachAt=w.tick+60
 }
 // Warships answer raiders, then sweep the enemy coast as one squadron.
 const calm=fleet.filter(u=>u.job==='idle'&&!u.foe)
 const raiders=m.sighted.filter(e=>types[e.k].sea&&armed(e)&&s.sites.some(a=>gap(a,e)<22))
 if(raiders.length&&calm.length)go(w,p,calm,raiders[0])
 else if(w.tick>=(m.fleetAt||0)&&w.tick>=p.next-600&&calm.length>=Math.min(m.keen?12:9,2+s.age*.8)){
  const at=w.hill||objective(w,p,p.origin)
  if(at)go(w,p,calm,at,{what:'staggered'})
  m.fleetAt=w.tick+(m.keen?700:1100)
 }
 // Clear the slipway: idle hulls ride at anchor off the yard.
 const jam=s.sites.find(a=>a.q?.[0]?.left===0&&types[a.k].shore)
 if(jam)go(w,p,s.own.filter(u=>types[u.k].sea&&u.job==='idle'&&!u.foe&&!u.passengers.length&&gap(u,jam)<9).slice(0,4),{x:n/2+(jam.x-n/2)*.72,y:n/2+(jam.y-n/2)*.72},{attack:true,what:'line'})
}

// Reserve a ground detachment for the public hill. Use ordinary movement,
// known contacts and the terrain only. Island troops must cross by boat.
function contestHill(w,p,m,troops){
 const h=w.hill
 const guard=new Set(m.guardHill||[])
 const onIsland=u=>w.coasts.labels[Math.floor(u.y)*w.n+Math.floor(u.x)]===w.coasts.labels[h.y*w.n+h.x]
 const ground=troops.filter(u=>!flyer(u)&&!u.escort&&!u.braced&&(!w.islands||w.coasts&&onIsland(u)))
 const team=ground.filter(u=>guard.has(u.id))
 if(w.tick>=(m.hillAt||0)){
  m.hillAt=w.tick+100
  const limit=w.islands?ground.length:Math.min(24,Math.ceil(ground.length*.45))
  const ready=ground.filter(u=>!guard.has(u.id)&&!u.foe&&(u.job==='idle'||u.job==='advance'))
  ready.sort((a,b)=>gap(a,h)-gap(b,h)||a.id-b.id)
  team.push(...ready.slice(0,Math.max(0,limit-team.length)))
  const waiting=team.filter(u=>!u.foe&&gap(u,h)>h.radius-1)
  if(waiting.length){
   // A lake's near shore is accessible without crossing the water.
   const r=h.radius>9?(h.radius-4)/gap(p.origin,h):0
   const at={x:h.x+(p.origin.x-h.x)*r,y:h.y+(p.origin.y-h.y)*r}
   const march=waiting.filter(u=>!guard.has(u.id)||u.job==='idle')
   go(w,p,march,at,{what:'box'})
  }
  // Rival armies can hold opposite banks beyond sight indefinitely.
  // Keep guards in the ring and sweep the shore with the rest. An
  // unseen rival gives no coordinates, so patrol toward the far bank.
  if(h.contested&&h.radius>9){
   const free=team.filter(u=>!u.foe&&u.job==='idle'&&gap(u,h)<h.radius-1)
   const patrol=free.slice(0,Math.floor(free.length*.65))
   if(patrol.length){
    const at=middle(patrol),r=(h.radius-4)/Math.max(1,gap(at,h))
    const seen=m.sighted.find(e=>!e.b&&!flyer(e)&&!types[e.k].sea&&gap(e,h)<=h.radius)
    go(w,p,patrol,seen||{x:h.x+(h.x-at.x)*r,y:h.y+(h.y-at.y)*r},{what:'box'})
   }
  }
  m.guardHill=team.map(u=>u.id)
 }
 for(const u of team)m.busy.add(u.id)
 return troops.filter(u=>!m.busy.has(u.id))
}

export function runWar(w,p,m,s){
 if(!m.stage)return
 m.busy=new Set([...m.op?.ids||[],...m.missions.flatMap(t=>t.lift?[...t.ids,t.lift]:t.ids)])
 let troops=s.army.filter(u=>!m.busy.has(u.id)&&!types[u.k].sea&&!types[u.k].oneWay&&!u.inside&&!u.landed&&!u.evading&&!fixed(u.k)&&!['dog','scout'].includes(u.k))
 if(w.hill&&!w.room.peace)troops=contestHill(w,p,m,troops)
 m.home=[...troops,...s.own.filter(u=>u.job==='board'&&!m.busy.has(u.id)),...s.own.filter(u=>u.k==='landing')]
 const busy=!w.strikes.length&&defend(w,p,m,s,troops)
 if(!busy){relieve(w,p,m,s,troops);assemble(w,p,m,w.islands?troops.filter(u=>gap(u,p.origin)<60):troops)}
 rally(w,p,m,s)
 if(w.room.peace)return
 minefield(w,p,m,s)
 if(w.islands)seaborne(w,p,m,s,troops)
 if(m.op)campaign(w,p,m,s,troops)
 else if(!busy)launch(w,p,m,s,troops)
 missions(w,p,m,s,troops)
}
