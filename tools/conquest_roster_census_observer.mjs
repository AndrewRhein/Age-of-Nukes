// QA-only pure aggregate roster census of existing own paid actor rows and retained abstract commitments.
// No position, target, weapon/class/name, unit ID, or other private object field is emitted.
// No World commands, policy calls, mutation, eligibility re-evaluation, or hidden information.
export function createRosterCensus(w,types,queueMembers){
 const n=w.players.length;
 const metrics=['workers','paidActors','civilianTaggedActors','noncivilianTaggedActors','outsidePaidActors','outsideNoncivilianTaggedActors','insidePaidActors','livingSquadMembers','outsideSquadMembers','nominalSquadMembers','squadGroups','ungroupedSquadMembers','nominalSquadPopulation','squadMissingMembers','used','pending','reserved','housingCap','policyCap','primaryStored','primaryLive','primarySquadMembers','secondaryStoredUnion','secondaryLiveUnion','secondaryMaxLive','secondaryMaxSquadMembers','acceptedLiveUnion','acceptedOverlap','acceptedLivingSquadUnion','pendingActorCount','plannerPendingContribution','pendingActorDifference','pendingActorOrders','pendingGroupEntries'];
 const result=Array.from({length:n},(_,seat)=>({seat,peaks:{},ticks:{live:0,policyKnown:0,policyBound:0,housingBound:0,primaryAccepted:0,secondaryAccepted:0,unknownMembership:0},samples:[]}));
 const setCount=(a,allowed)=>{const s=new Set();if(Array.isArray(a))for(const id of a)if(!allowed||allowed.has(id))s.add(id);return s};
 const union=(a,b)=>{for(const x of b)a.add(x);return a};
 const intersectionCount=(a,b)=>{let c=0;for(const x of a)if(b.has(x))c++;return c};
 function observe(world,sample){
  const accum=Array.from({length:n},()=>({workers:0,paidActors:0,civilianTaggedActors:0,noncivilianTaggedActors:0,outsidePaidActors:0,outsideNoncivilianTaggedActors:0,insidePaidActors:0,livingSquadMembers:0,outsideSquadMembers:0,ungroupedSquadMembers:0,groups:new Map(),totals:new Map(),liveIds:new Set(),squadIds:new Set(),pendingActorCount:0,plannerPendingContribution:0,pendingActorOrders:0,pendingGroupEntries:0}));
  for(const o of world.owned){
   const d=types[o.k],a=accum[o.i];if(!a||!d||o.hp<=0||o.b||o.support||d.transient)continue;
   a.paidActors++;if(o.k==='worker')a.workers++;
   const civilian=!!d.civilian||o.k==='worker';if(civilian)a.civilianTaggedActors++;else a.noncivilianTaggedActors++;
   if(o.inside)a.insidePaidActors++;else{a.outsidePaidActors++;if(!civilian)a.outsideNoncivilianTaggedActors++}
   a.liveIds.add(o.id);
   if(!d.squad)continue;
   a.livingSquadMembers++;a.squadIds.add(o.id);if(!o.inside)a.outsideSquadMembers++;
   if(!o.sq){a.ungroupedSquadMembers++;a.totals.set(o.k,(a.totals.get(o.k)||0)+1);continue}
   let g=a.groups.get(o.sq);if(!g){g={count:0,capacity:0,key:o.k};a.groups.set(o.sq,g)}
   g.count++;if(Number.isFinite(o.squadCapacity)&&o.squadCapacity>g.capacity)g.capacity=o.squadCapacity;
  }
  // Existing planner counts queues on its own current active rows; read the same paid actor-order subset only.
  for(const o of world.active){const a=accum[o.i];if(!a||o.hp<=0||!Array.isArray(o.q))continue;for(const q of o.q){const d=types[q.k];if(!d||d.tech||d.b||d.transient)continue;const members=queueMembers(q);if(!Number.isFinite(members)||members<1)continue;a.pendingActorCount+=members;a.plannerPendingContribution+=d.specialistSquad?members:1;a.pendingActorOrders++;if(members>1)a.pendingGroupEntries++}}
  for(const p of world.players){
   const a=accum[p.id],row=result[p.id];
   let nominalSquadMembers=a.ungroupedSquadMembers;
   for(const g of a.groups.values()){const q=Math.max(g.count,g.capacity);nominalSquadMembers+=q;a.totals.set(g.key,(a.totals.get(g.key)||0)+q)}
   let nominalSquadPopulation=0;for(const [k,number] of a.totals)nominalSquadPopulation+=Math.ceil(number*types[k].pop/types[k].squad);
   const m=p.mind,op=p.dead?null:m?.op,missions=p.dead?[]:Array.isArray(m?.missions)?m.missions.filter(x=>x&&!x.over):[];
   const ownPrimary=setCount(op?.ids,a.liveIds),primaryAny=setCount(op?.ids,null);
   const secondaryOwn=new Set(),secondaryAny=new Set();let secondaryMaxLive=0,secondaryMaxSquadMembers=0,unknown=op&&!Array.isArray(op.ids)?1:0;
   for(const mission of missions){if(!Array.isArray(mission.ids)){unknown++;continue}const s=setCount(mission.ids,a.liveIds);union(secondaryOwn,s);union(secondaryAny,setCount(mission.ids,null));secondaryMaxLive=Math.max(secondaryMaxLive,s.size);secondaryMaxSquadMembers=Math.max(secondaryMaxSquadMembers,intersectionCount(s,a.squadIds))}
   const overlap=intersectionCount(ownPrimary,secondaryOwn),accepted=new Set(ownPrimary);union(accepted,secondaryOwn);
   const v={tick:world.tick,dead:!!p.dead,workers:a.workers,paidActors:a.paidActors,civilianTaggedActors:a.civilianTaggedActors,noncivilianTaggedActors:a.noncivilianTaggedActors,outsidePaidActors:a.outsidePaidActors,outsideNoncivilianTaggedActors:a.outsideNoncivilianTaggedActors,insidePaidActors:a.insidePaidActors,livingSquadMembers:a.livingSquadMembers,outsideSquadMembers:a.outsideSquadMembers,nominalSquadMembers,squadGroups:a.groups.size,ungroupedSquadMembers:a.ungroupedSquadMembers,nominalSquadPopulation,squadMissingMembers:nominalSquadMembers-a.livingSquadMembers,used:p.used,pending:p.pending,reserved:p.used+p.pending,housingCap:p.cap,policyCap:Number.isFinite(m?.limit)?m.limit:null,primaryAccepted:!!op,secondaryAccepted:missions.length,membershipUnknown:unknown,primaryStored:primaryAny.size,primaryLive:ownPrimary.size,primarySquadMembers:intersectionCount(ownPrimary,a.squadIds),secondaryStoredUnion:secondaryAny.size,secondaryLiveUnion:secondaryOwn.size,secondaryMaxLive,secondaryMaxSquadMembers,acceptedLiveUnion:accepted.size,acceptedOverlap:overlap,acceptedLivingSquadUnion:intersectionCount(accepted,a.squadIds),pendingActorCount:a.pendingActorCount,plannerPendingContribution:a.plannerPendingContribution,pendingActorDifference:a.pendingActorCount-a.plannerPendingContribution,pendingActorOrders:a.pendingActorOrders,pendingGroupEntries:a.pendingGroupEntries};
   if(world.tick>0&&!p.dead){row.ticks.live++;if(v.policyCap!==null){row.ticks.policyKnown++;if(v.reserved>=v.policyCap&&v.housingCap>=v.policyCap)row.ticks.policyBound++;if(v.reserved>=v.housingCap&&v.housingCap<v.policyCap)row.ticks.housingBound++}if(v.primaryAccepted)row.ticks.primaryAccepted++;if(v.secondaryAccepted)row.ticks.secondaryAccepted++;if(unknown)row.ticks.unknownMembership++}
   for(const k of metrics)if(Number.isFinite(v[k])&&(!row.peaks[k]||v[k]>row.peaks[k].value))row.peaks[k]={value:v[k],tick:world.tick};
   if(sample)row.samples.push(v);
  }
 }
 observe(w,true);
 return {observe,output:()=>({version:1,scope:'Actual living paid individual actor rows, outside subset is potential rendering not on-screen visibility. Civilian tag vs noncivilian tag is roster metadata, not troop-class inference. Squad nominal capacity grouped from existing live rows, pending is official reserved population. Existing accepted abstract own cohort IDs counted only by deduplicated cardinality/intersection; no IDs emitted; missing membership separately counted. Pending actor counts read existing active owned queue entries only, no new eligibility evaluation; existing planner contribution uses the precise specialist-count branch, not a pending population claim. Per-tick exact maxima and fixed600-t samples.',metrics,rows:result})};
}
