// QA-only own aggregate actor/population census for a supported local planning target.
// No units, classes, locations, targets, groups, policies or commands are emitted or invoked.
export function createPopulationObservation(w,types,expected){
 const n=w.players.length,rows=Array.from({length:n},(_,seat)=>({seat,firstKnown:null,knownTicks:0,liveTicks:0,policyBoundTicks:0,housingBoundTicks:0,peaks:{},samples:[]}));
 function observe(world,sample){
  const counts=Array.from({length:n},()=>({paidActors:0,workers:0}));
  for(const o of world.owned){const a=counts[o.i],d=types[o.k];if(!a||!d||o.hp<=0||o.b||o.support||d.transient)continue;a.paidActors++;if(o.k==='worker')a.workers++}
  for(const p of world.players){const a=counts[p.id],row=rows[p.id],policyCap=Number.isFinite(p.mind?.limit)?p.mind.limit:null;
   if(policyCap!==null&&policyCap!==expected)throw Error('Native planning limit differs from expected ordinary local setting');
   if(policyCap!==null&&row.firstKnown===null)row.firstKnown={tick:world.tick,limit:policyCap};
   const v={tick:world.tick,dead:!!p.dead,paidActors:a.paidActors,workers:a.workers,nonworkerPaidActors:a.paidActors-a.workers,used:p.used,pending:p.pending,reserved:p.used+p.pending,housingCap:p.cap,policyCap};
   if(world.tick>0&&!p.dead){row.liveTicks++;if(policyCap!==null){row.knownTicks++;if(v.reserved>=policyCap&&v.housingCap>=policyCap)row.policyBoundTicks++;if(v.reserved>=v.housingCap&&v.housingCap<policyCap)row.housingBoundTicks++}}
   for(const k of ['paidActors','workers','nonworkerPaidActors','used','pending','reserved','housingCap'])if(!row.peaks[k]||v[k]>row.peaks[k].value)row.peaks[k]={value:v[k],tick:world.tick};
   if(sample)row.samples.push(v);
  }
 }
 observe(w,true);
 return {observe,output:()=>({version:1,scope:'Actual living paid own actor rows, workers distinct, nonworker aggregate includes all other paid roster roles; no squad, class, target or group details. Exact per-tick count peaks, native paid reservation and planning/housing pressure, fixed600-t samples.',rows})};
}
