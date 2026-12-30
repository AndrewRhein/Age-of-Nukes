// Retire a fictional RTS building from live construction, without changing
// its stable roster ID, previously placed objects, or scenario semantics.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {liveConstructionReason,price,types} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {PlacementView} from '../engine/placement.mjs'
import {canonicalScenario,scenarioRoom,FORMAT,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const reason=liveConstructionReason('fieldRepair')
assert(reason&&!liveConstructionReason('repair')&&types.fieldRepair.b)
const setup={map:0,seed:42,size:0,mode:0,players:[{name:'A',civ:3},{name:'B',civ:3}],peace:true,era:2,resources:2,reveal:2}
const cmd=(w,u,k,pt,kind='build')=>w.command(u.i,{kind,what:k,ids:[u.id],x:Math.round(pt.x*100),y:Math.round(pt.y*100),target:0,queue:false,attack:false})
const stamp=w=>({last:w.last,stock:w.players[0].stock.slice(),spent:w.players[0].record.spent,objects:w.owned.length})
const find=(w,k)=>{for(let y=28;y<w.n-28;y+=2)for(let x=28;x<w.n-28;x+=2){const pt=w.snap(k,x,y);if(w.site(k,pt,0))return pt}throw Error('no legal placement')}
{
 const w=new World(setup,true),p=w.players[0];p.stock.fill(2000);p.era=2
 const worker=w.owned.find(u=>u.i===0&&u.k==='worker'),engineer=w.add(0,'engineer',p.hq.x+5,p.hq.y+5);w.recount()
 const pt=find(w,'fieldRepair'),before=stamp(w)
 for(const u of [worker,engineer]){cmd(w,u,'fieldRepair',pt);assert.equal(w.notes.at(-1).text,reason);assert.deepEqual(stamp(w),before)}
 cmd(w,worker,'fieldRepair',pt,'buildPlot');assert.deepEqual(stamp(w),before)
 // Preview and actual commands agree; the retired site can be placed by
 // scenario authoring, not by a normal play-side order.
 const view=new PlacementView(w,0,[]),vis=new Uint8Array(w.n*w.n).fill(255)
 view.update(w,w.active.map(u=>[u.id,u.k,u.i]),vis,[])
 const quote=view.check({k:'fieldRepair',x:pt.x,y:pt.y,request:22})
 assert.equal(quote.valid,false);assert.equal(quote.reason,reason);assert.equal(quote.request,22)
 w.godMode(p,true);const cheat=stamp(w);cmd(w,worker,'fieldRepair',pt);assert.equal(w.notes.at(-1).text,reason);assert.deepEqual(stamp(w),cheat)
 w.godMode(p,false);const good=find(w,'repair'),paid=price(p,'repair'),initial=p.stock.slice()
 cmd(w,worker,'repair',good);assert.equal(w.owned.at(-1).k,'repair');assert.deepEqual(p.stock,initial.map((v,r)=>v-(paid[r]||0)))
}
// An existing station keeps its functionality and identity after save/load,
// and an existing paid placement remains finishable rather than being deleted.
const authored=v=>({format:FORMAT,version:v,name:'Existing field service site',description:'Legacy authored civilian service structures.',tags:[],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:Array.from({length:2},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i],team:i+1,color:i,bot:false,stock:null,era:null,start:i===0?[40,40]:[140,140]})),terrain:[],resources:[],removals:[],sites:[[0,'fieldRepair',60,60],[0,'repair',76,60]].map(row=>v>=4?[...row,0]:row),units:[[0,'worker',58,60,null]],triggers:null,...v>=4?{berths:[]}: {}})
for(const version of [3,4,5]){
 const s=authored(version),canonical=canonicalScenario(s),palette=scenarioPalette(version,'builtin:france',2)
 assert(palette.sites.some(r=>r.id==='fieldRepair'&&r.available),'old scenario authoring palette was broken')
 assert.equal(canonicalScenario(canonical.scenario).hash,canonical.hash)
 const w=new World(scenarioRoom(s)),a=w.owned.find(o=>o.k==='fieldRepair'),b=w.owned.find(o=>o.k==='repair')
 assert(a&&!a.build&&b&&!b.build);assert(scenarioPreview(w).authoredSites.some(row=>row[1]==='fieldRepair'))
 // Model and runtime IDs remain stable; no migration that silently deletes
 // a scenario's existing objects. Ordinary existing repair rates unchanged.
 const worker=w.owned.find(o=>o.i===0&&o.k==='worker'),v=w.add(0,'lightTank',63.5,60.5),v2=w.add(0,'lightTank',79.5,60.5)
 v.hp=v.max-25;v2.hp=v2.max-25
 const plan=w.add(0,'fieldRepair',86,72,true);w.recount()
 const l=decode(encode(clone(w))),la=l.ids[a.id],lb=l.ids[b.id],t=l.ids[v.id],t2=l.ids[v2.id]
 assert(la.k==='fieldRepair'&&lb.k==='repair'&&l.ids[plan.id].build>0)
 l.tick=10;l.indexTargets();l.stepUnit(la);l.stepUnit(lb)
 assert.equal(t.hp,v.hp+types.fieldRepair.repairs);assert.equal(t2.hp,v2.hp+types.repair.repairs)
 const before=stamp(l);cmd(l,l.ids[worker.id],'fieldRepair',{x:90,y:75});assert.deepEqual(stamp(l),before)
 // Already-existing legacy reservation can still accept an explicit worker
 // repair/build job (the command creates no new building).
 l.command(0,{kind:'go',what:'line',ids:[worker.id],x:8600,y:7200,target:plan.id,queue:false,attack:false})
 assert.equal(l.ids[worker.id].job,'build');assert.equal(l.ids[worker.id].target,plan.id)
}
// Exercise the live desktop service command path, including a legal paid
// Repair depot and a stale field station preview/command in God mode.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'field-repair-off'],{stdio:'inherit'}),timer=setTimeout(()=>{child.kill();throw Error('desktop bridge test timed out')},30000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const v=JSON.parse(m.value);assert(!v.error,v.error);if(check(v))return v}}
 await read(p=>p.token==='field-repair-off')
 send({op:'solo',name:'Default field service',civ:3,level:0,map:0,size:0,count:2,era:2,resources:2,reveal:2})
 await read(p=>p.init);send({op:'speed',speed:1,pause:true});let frame=await read(p=>p.pause&&p.units)
 const worker=frame.units.find(u=>u[1]==='worker'&&u[2]===0),before=frame.stock.slice();assert(worker)
 const build=(k,x,y)=>send({op:'command',data:{kind:'build',what:k,ids:[worker[0]],x:x*100,y:y*100,target:0}})
 send({op:'check',k:'fieldRepair',x:50,y:50,request:44})
 const quote=await read(p=>p.check==='fieldRepair');assert.equal(quote.valid,false);assert.equal(quote.reason,reason)
 build('fieldRepair',50,50);frame=await read(p=>p.note===reason&&p.units);assert.deepEqual(frame.stock,before);assert(!frame.units.some(u=>u[1]==='fieldRepair'))
 send({op:'command',data:{kind:'chat',what:'/god',ids:[],x:0,y:0,target:0}})
 frame=await read(p=>p.god&&p.units);const god=frame.stock.slice()
 build('fieldRepair',50,50);frame=await read(p=>p.note===reason&&p.units);assert.deepEqual(frame.stock,god);assert(!frame.units.some(u=>u[1]==='fieldRepair'))
 send({op:'command',data:{kind:'chat',what:'/god',ids:[],x:0,y:0,target:0}})
 frame=await read(p=>p.god===false&&p.units);assert.deepEqual(frame.stock,before)
 let placed=false
 for(let y=38;y<90&&!placed;y+=5)for(let x=38;x<90&&!placed;x+=5){
  send({op:'check',k:'repair',x,y,request:45});const q=await read(p=>p.check==='repair');if(!q.valid)continue
  build('repair',q.x,q.y);frame=await read(p=>p.units?.some(u=>u[1]==='repair'&&u[2]===0));assert(frame.stock[1]<before[1]);placed=true
 }
 assert(placed,'ordinary Repair depot was unavailable');socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: retired field station rejected by live World and desktop preview/build, including God mode; ordinary Repair depot preserved; authored v3–v5 and saved stations/legacy construction/repair behavior intact')
