// Stable squad IDs are command entities, while soldiers remain independent
// actors for animation, health, collision and casualties. Negative command
// IDs are reserved for a squad; positive IDs remain ordinary actor IDs.
export function selectCommand(w,seat,c){
 const valid=a=>a&&a.i===seat&&a.hp>0&&!a.inside&&!a.support&&a.k!=='fpv'
 const tokens=Array.isArray(c.ids)?[...new Set(c.ids)].filter(Number.isSafeInteger):[]
 const list=[],seen=new Set(),squads=new Set(),bySquad=new Map()
 const expand=c.kind!=='delete'&&!w.players[seat]?.bot
 for(const id of tokens){
  if(id>0){
   const a=w.ids[id]
   if(valid(a)){if(!seen.has(a)){list.push(a);seen.add(a)}
    if(expand&&a.sq)squads.add(a.sq)
   }
  }else if(id<0&&expand)squads.add(-id)
 }
 if(!squads.size)return list
 for(const a of w.army)if(a.sq&&squads.has(a.sq)&&valid(a)){
  let m=bySquad.get(a.sq)
  if(!m)bySquad.set(a.sq,m=[])
  m.push(a)
 }
 // Preserve token order (especially mixed selections), then append any
 // legacy soldier-ID expansions. Never trust a remotely requested owner.
 const result=[],added=new Set()
 const add=a=>{if(!added.has(a)){added.add(a);result.push(a)}}
 for(const id of tokens){
  if(id<0)for(const a of bySquad.get(-id)||[])add(a)
  else{const a=w.ids[id];if(seen.has(a))add(a)}
 }
 for(const m of bySquad.values())for(const a of m)add(a)
 return result
}

const queued=u=>u.route.length||u.patrol||['advance','move','attack','attackTo','build','mine'].includes(u.job)
// Group queued orders at dispatch time, not at the client snapshot. A
// member who reached the last waypoint early must wait for its comrades.
export function queueCohorts(group,queue){
 const bySquad=new Map()
 if(!queue)return bySquad
 for(const u of group)if(u.sq){
  let c=bySquad.get(u.sq)
  if(!c)bySquad.set(u.sq,c={m:[],wait:false,full:false,leg:{}})
  c.m.push(u);c.wait||=!!queued(u);c.full||=u.route.length>=20
 }
 for(const [sq,c] of bySquad)if(c.m.length<2)bySquad.delete(sq)
 return bySquad
}

// A leg is a shared plain object, preserved by save/restore and rollback.
// Release in the same simulation tick once all surviving deployed members
// with this leg reach its head. A casualty or removed order cannot block it.
export function releaseQueued(w,m){
 const ready=new Set()
 for(const u of m)if(u.job==='idle'&&u.route[0]?.squadLeg)ready.add(u.route[0].squadLeg)
 for(const leg of ready){
  const participants=m.filter(u=>u.route.some(v=>v.squadLeg===leg))
  if(!participants.length||participants.some(u=>u.job!=='idle'||u.route[0]?.squadLeg!==leg))continue
  for(const u of participants){u.patrol=null;w.dispatch(u,u.route.shift())}
 }
}
