// Existing paid civilian era advancement only. No change to the unlocked
// rules, authored identities, construction prices or old local/shared setup.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World,T} from '../engine/sim.mjs'
import {price,types} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {localPlaytestOptions,localPlaytestReport,localGovernmentCenters} from '../engine/local_playtest_rules.mjs'
import {governmentEraSite,completedGovernment} from '../engine/government_centers.mjs'
import {dropFor} from '../engine/economy.mjs'
import {clone} from '../engine/clone.mjs'
import {decode,encode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
const wire={op:'solo',mode:0,localPlaytestRules:{version:1,governmentCenters:true}},flag=localPlaytestOptions(wire,0,false)
assert.deepEqual(flag,{localPlaytestRulesVersion:1,governmentCenters:true})
const active={mode:0,...flag},oldPlanner={mode:0,localPlaytestRulesVersion:1,civilianPlanner:1}
assert(localGovernmentCenters(active));assert(!localGovernmentCenters(oldPlanner));assert.deepEqual(localPlaytestReport(active),{version:1,governmentCenters:true})
for(const flags of [{code:'R'},{scenario:{}},{watch:true},{city:true},{conquest:true},{front:true},{stress:true},{deathMatch:true},{regicide:true},{mode:1},{sharedRules:7},{sharedRulesVersion:2},{victory:'hill'}]){
 const r={...active,...flags};assert(!localGovernmentCenters(r),JSON.stringify(r));assert(!localPlaytestReport(r).governmentCenters)
}
for(const extra of [{watch:true},{city:true},{front:true},{stress:true},{conquest:true},{code:'R'},{scenario:{}},{deathMatch:true},{regicide:true},{sharedRules:7},{sharedRulesVersion:2},{victory:'hill'},{mode:1},{op:'room'}]){
 assert.deepEqual(localPlaytestOptions({...wire,...extra},extra.mode??0,!!extra.watch),{},JSON.stringify(extra))
}
for(const packet of [{op:'solo',mode:0,governmentCenters:true},{...wire,localPlaytestRules:{version:2,governmentCenters:true}},{...wire,localPlaytestRules:{version:1,governmentCenters:'true'}},{...wire,localPlaytestRules:{version:1,civilianPlanner:true}}]){
 const result=localPlaytestOptions(packet,0,false)
 assert(!result.governmentCenters);assert(!localGovernmentCenters({mode:0,...result}))
}
const baseline=process.env.AON_GOVERNMENT_BASELINE?pathToFileURL(resolve(process.env.AON_GOVERNMENT_BASELINE)+'/').href:null
const old=baseline?{...(await import(baseline+'sim.mjs')),...(await import(baseline+'save.mjs'))}:null
const graph=(w,save=encode)=>deserialize(save(w))
const order=(w,i,a,k,what='',target=0)=>w.command(i,{kind:k,what,ids:[a.id],x:0,y:0,target,queue:false})
const run=(w,done,max=2400)=>{let steps=0;while(!done()&&steps++<max)w.step();assert(done(),'timeout at tick '+w.tick)}
function fixture(seats,flags=active,Engine=World,era=0,bot=false){
 const w=new Engine({players:Array.from({length:seats},(_,i)=>({civ:3,bot:i===0&&bot})),seed:41,map:0,size:0,peace:true,era,victory:'hq',pop:200,...flags},true)
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const q of w.players){q.stock.fill(5000);w.footprint(q.hq,j=>w.block[j]=q.hq.id)}
 const p=w.players[0],h=p.hq,first=w.add(0,'townCenter',78.5,87.5),second=w.add(0,'townCenter',78.5,99.5),enemy=w.add(1,'townCenter',114.5,87.5),worker=w.add(0,'worker',87.5,90.5)
 w.layoutChanged();w.recount();return {w,p,h,first,second,enemy,worker}
}
const stats=f=>({stocks:f.p.stock.slice(),spent:f.p.record.spent,era:f.p.era,queues:[f.h,f.first,f.second,f.enemy].map(a=>structuredClone(a.q)),pending:f.p.pending})
for(const seats of [2,4,12]){
 const f=fixture(seats),{w,p,h,first,second,enemy,worker}=f
 assert.equal(governmentEraSite(w,p),h);assert.equal(w.seated(p),true)
 for(const a of [h,first,second]){
  assert(w.orders(a).includes('ind')&&w.orders(a).includes('worker'))
  assert([0,1,2].every(r=>dropFor(worker,a,r)))
 }
 // Price/receipt and ordinary one global pending age queue stay exact.
 const before=stats(f),cost=price(p,'ind')
 order(w,0,enemy,'train','ind');assert.deepEqual(stats(f),before)
 p.stock.fill(0);order(w,0,first,'train','ind');assert.equal(first.q.length,0)
 p.stock=before.stocks.slice();order(w,0,first,'train','ind')
 assert.deepEqual(first.q[0].paid,cost);assert.equal(first.q[0].left,spec(p,'ind').time*T)
 assert.deepEqual(p.stock,before.stocks.map((v,r)=>v-(cost[r]||0)));assert.equal(p.era,0);assert.equal(p.pending,before.pending)
 const one=stats(f)
 for(const a of [h,second,first])order(w,0,a,'train','ind')
 assert.deepEqual(stats(f),one,'duplicate paid age research')
 order(w,0,first,'cancel','',first.q[0].serial);assert.deepEqual(stats(f),before,'exact ordinary refund')
 // Incomplete and unavailable centers cannot offer or pay an age order.
 const pending=w.add(0,'townCenter',92.5,110.5,true);w.recount();assert(!completedGovernment(pending,0));assert(!w.orders(pending).includes('ind'))
 order(w,0,pending,'train','ind');assert(!pending.q.length)
 const unavailable=w.add(0,'townCenter',104.5,110.5);unavailable.hp=0;w.recount();assert(!w.orders(unavailable).includes('ind'))
 order(w,0,unavailable,'train','ind');assert(!unavailable.q.length)
 order(w,0,first,'train','ind');assert.equal(first.q.length,1)
 const copied=clone(w),saved=decode(encode(w)),at=w.tick
 for(const game of [w,copied,saved]){
  assert(localGovernmentCenters(game.room));assert.equal(game.ids[first.id].k,'townCenter')
  run(game,()=>game.players[0].era===1,300);assert(game.players[0].tech.ind)
  assert.equal(game.tick-at,spec(game.players[0],'ind').time*T)
 }
 assert.deepEqual(graph(w),graph(copied));assert.deepEqual(graph(w),graph(saved))
 // Government remains seated through a literal lost HQ. Second age is
 // still the original paid research, and the oldest finished expansion is
 // the deterministic AI fallback; the old HQ pointer and role are unchanged.
 h.hp=0;w.step();assert(w.seated(p));assert.equal(governmentEraSite(w,p),first)
 const cash=p.stock.slice(),next=price(p,'avi')
 order(w,0,second,'train','avi');assert.deepEqual(second.q[0].paid,next);assert.deepEqual(p.stock,cash.map((v,r)=>v-(next[r]||0)))
 const once=p.stock.slice();order(w,0,first,'train','avi');assert.deepEqual(p.stock,once)
 const later=clone(w),start=w.tick
 for(const game of [w,later]){run(game,()=>game.players[0].era===2,300);assert(game.players[0].tech.avi);assert.equal(game.tick-start,spec(game.players[0],'avi').time*T)}
 assert.deepEqual(graph(w),graph(later));assert.equal(p.hq.k,'hq');assert.equal(first.k,'townCenter')
 console.log('Pass: '+seats+' seats actual two paid era advances from civic centers, one global queue, wrong owner/funds/incomplete/cancel/refund, lost HQ seat, exact saved/clone progression')
}
// Explicit new rule does not mutate historical authoritative IDs, costs,
// construction or rebuilding role. Paid actual worker reconstructs the HQ.
{
 const {w,p,h,first,worker}=fixture(2);h.hp=0;w.step()
 assert.equal(governmentEraSite(w,p),first)
 const spot=w.snap('hq',88.5,96.5),before=p.stock.slice(),cost=price(p,'hq');assert(w.site('hq',spot,0))
 w.command(0,{kind:'build',what:'hq',ids:[worker.id],x:Math.round(spot.x*100),y:Math.round(spot.y*100)})
 assert.equal(p.hq.k,'hq');assert.notEqual(p.hq.id,h.id);assert(p.hq.plan&&p.hq.build)
 assert.deepEqual(p.stock,before.map((v,r)=>v-(cost[r]||0)));assert.equal(governmentEraSite(w,p),first)
 assert(!w.orders(p.hq).includes('ind'))
 run(w,()=>p.hq.build===0);assert.equal(governmentEraSite(w,p),p.hq);assert(w.orders(p.hq).includes('ind'));assert(w.orders(first).includes('ind'))
 assert.equal(w.seated(p),true)
 console.log('Pass: historic primary HQ paid worker rebuild, incomplete fallback, completed identity restored')
}
// Existing legacy/default and explicit prior planner saves retain the
// original facility gating and the same complete gameplay graph.
for(const seats of [2,4,12])for(const flags of [{mode:0},oldPlanner]){
 const f=fixture(seats,flags),r=old&&fixture(seats,flags,old.World)
 for(const x of [f,...r?[r]:[]]){const {w,p,h,first}=x;assert(!w.orders(first).includes('ind'));order(w,0,first,'train','ind');assert(!first.q.length)
  order(w,0,h,'train','ind');assert.equal(h.q[0].k,'ind')
  for(let i=0;i<180;i++)w.step()
  assert.equal(p.era,1);assert(!w.orders(first).includes('avi'))
 }
 if(r){assert.deepEqual(graph(f.w),graph(r.w,old.encode))
  const legacy=decode(old.encode(r.w));assert(!localGovernmentCenters(legacy.room))
  assert(!legacy.orders(legacy.ids[r.first.id]).includes('avi'))
 }
}
console.log('Pass: actual legacy default and preexisting planner full saved graph 2/4/12, no implicit old save activation')
const scenario={format:'age-of-nukes-scenario',version:2,name:'Civic identity',description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'townCenter',78,87]],units:[],triggers:null}
const canonical=canonicalScenario(scenario);assert.equal(canonical.hash,'92616c0a1ff9cba57004058dd7e9531e0c3d148678fc30303b5ac41256b4f670')
for(const kind of ['hq','capital']){const doc=structuredClone(scenario);doc.sites[0][1]=kind;assert.throws(()=>canonicalScenario(doc),/Invalid site kind/)}
const authored=new World({...scenarioRoom(canonical.scenario,0,'Auditor'),...flag});assert(!localGovernmentCenters(authored.room))
const authoredTown=authored.owned.find(a=>a.i===0&&a.k==='townCenter');assert(authoredTown);assert(!authored.orders(authoredTown).includes('ind'))
console.log('Pass: existing authored literal settlement identity/hash unchanged, forced local flag excluded')
// Actual computer planning uses the same completed government selector for
// its existing civilian reserve and normal paid age order. No new choices.
for(const seats of [2,4,12])for(const era of [0,1]){
 const {w,p,h,first}=fixture(seats,active,World,era,true),sign=h.x>w.n/2?-1:1,sy=h.y>w.n/2?-1:1
 for(let i=0;i<10;i++)w.add(p.id,'home',first.x+sign*(5+i%3*3),first.y+sy*(5+Math.floor(i/3)*3))
 for(let i=0;i<40;i++)w.add(p.id,'worker',first.x+sign*(4+i%4*.8),first.y-sy*(5+Math.floor(i/4)*.8))
 for(let r=0;r<3;r++)for(let i=0;i<8;i++)w.node(Math.floor(first.x+sign*(8+i%4*3)),Math.floor(first.y-sy*(9+r*8+Math.floor(i/4)*3)),r)
 if(era===1)w.add(p.id,'mill',first.x-sign*8,first.y+sy*6)
 h.hp=0;w.layoutChanged();w.recount();const key=era?'avi':'ind',ordinary=w.command
 let receipt=null
 w.command=function(i,c){const a=this.ids[c.ids?.[0]],n=a?.q?.length,stock=this.players[i]?.stock.slice();const result=ordinary.call(this,i,c)
  if(i===p.id&&c.kind==='train'&&c.what===key&&a.q.length>n){assert(!receipt);assert.equal(a,first);const item=a.q.at(-1);assert.deepEqual(item.paid,price(p,key));assert.deepEqual(p.stock,stock.map((v,r)=>v-(item.paid[r]||0)));receipt=item}
  return result
 }
 try{w.ai(p)}finally{delete w.command}
 assert(receipt);assert.equal(p.era,era);assert.equal(first.q[0],receipt)
 assert.equal(governmentEraSite(w,p),first)
 console.log('Pass: '+seats+' seats actual AI ordinary reserve and paid civic fallback age '+era)
}
