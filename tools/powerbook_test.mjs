// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {report,POWERS,MILESTONES,powerbookRoom,gatheringTicks,masonLabor} from '../engine/powerbook.mjs'
import {workTicks,capacity} from '../engine/gathering.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {Results} from '../engine/results.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const room={map:0,size:0,seed:301,peace:true,mode:0,players:[{name:'A',civ:0},{name:'B',civ:2}],victory:'conquest'}
const order=(what)=>({kind:'powerbook',what,ids:[],x:0,y:0,target:0})
const act=(w,what,seat=0)=>w.command(seat,order(what))
const view=w=>report(w,w.players[0])
function arena(flags={}){
 const w=new World({...room,...flags},true),p=w.players[0],h=p.hq,hero=w.owned.find(u=>u.i===0&&u.k==='president')
 w.objs=[...w.players.map(p=>p.hq),hero];w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 hero.x=h.x+4.5;hero.y=h.y-1.5
 const u=w.add(0,'worker',h.x+3.5,h.y+.5)
 w.results=new Results(w);w.layoutChanged();w.recount()
 return {w,p,h,hero,u}
}
const advance=(w,until,max=3000)=>{const start=w.tick;while(!until()&&w.tick-start<max)w.step();assert(until(),'condition did not occur');return w.tick-start}
function rawReturn(f,cargo=17.5,resource=0){
 const {w,u,h}=f;w.idle(u);u.x=h.x+3.5;u.y=h.y+.5;u.job='return';u.target=h.id;u.carry=resource;u.cargo=cargo;w.recount()
 advance(w,()=>u.cargo===0,90)
}
const a=arena(),{w,p,u,h,hero}=a
assert.equal(p.influence,undefined);assert.equal(view(w).points,0);assert.equal(p.influence,undefined,'report must not mutate legacy state')
assert(!act(w,'unlock:harvest'));assert(!act(w,'cast:harvest'));assert(!act(w,'unlock:__proto__'));assert(!act(w,'unlock:harvest:bad'));assert(!act(w,'unlock:harvest',1));assert.equal(p.influence,undefined)
// Actual cargo return before existing mentor bonus. Relief, non-worker
// resource credits and God-mode cargo cannot mint Influence.
p.heroXp=225
const before=p.stock[0];rawReturn(a)
assert.equal(view(w).raw,17.5);assert.equal(p.stock[0]-before,19.25);assert.equal(p.heroXp,242.5)
p.civic={credits:8,carry:0,ready:{}}
w.command(0,{kind:'up',what:'civicRelief',ids:[h.id],x:0,y:0,target:0});assert.equal(view(w).raw,17.5)
p.god=true;rawReturn(a,17.5,1);assert.equal(view(w).raw,17.5);assert(!act(w,'unlock:harvest'));p.god=false
for(let i=0;i<5;i++)rawReturn(a,17.5,i%3)
assert.equal(view(w).raw,105);assert.equal(view(w).points,1);assert.equal(view(w).next,250)
assert(!act(w,'unlock:mason'));assert(act(w,'unlock:harvest'));assert.equal(view(w).points,0);assert(!act(w,'unlock:harvest'))
assert(act(w,'cast:harvest'));assert.equal(view(w).powers.harvest.active,300);assert.equal(view(w).powers.harvest.remaining,900)
assert.equal(view(w).event.key,'harvest');assert.deepEqual(view(w).event.markers,[[h.x,h.y]])
assert(!act(w,'cast:harvest'));assert.equal(capacity(p),17.5)
while(view(w).raw<1000)rawReturn(a,17.5,1)
assert.equal(view(w).earned,5);assert.equal(view(w).points,4);assert.equal(view(w).raw,MILESTONES.at(-1));rawReturn(a);assert.equal(view(w).raw,1000)
assert(act(w,'unlock:mason'));assert(act(w,'unlock:renewal'));assert.equal(view(w).points,0)
assert(!act(w,'cast:renewal'));assert.equal(view(w).powers.renewal.remaining,0)
const damaged=Array.from({length:8},(_,i)=>{const o=w.add(0,'worker',h.x+9+i,h.y+8);o.hp=10+i;return o})
const other=w.add(1,'worker',h.x+8,h.y+12);other.hp=3
const hidden=w.add(0,'worker',h.x+12,h.y+12);hidden.hp=4;hidden.inside=h.id
const defending=w.add(0,'worker',h.x+12,h.y+13);defending.hp=5;defending.defending=1
w.recount();assert(act(w,'cast:renewal'));assert.deepEqual(damaged.map(o=>o.hp),[23,24,25,26,27,28,16,17]);assert.equal(other.hp,3);assert.equal(hidden.hp,4);assert.equal(defending.hp,5);assert.equal(view(w).event.markers.length,6);assert(!act(w,'cast:renewal'))
// Legacy default/fixed/Watch/online flags have no report, earning or action.
for(const flags of [{watch:true},{mode:6},{code:'room'},{city:true},{front:true},{stress:true},{conquest:true},{deathMatch:true},{victory:'hill'}]){
 assert(!powerbookRoom({...room,...flags}))
 if(flags.stress){const game=new World({...room,...flags});assert.equal(view(game),null);assert(!act(game,'unlock:harvest'));continue}
 const f=arena(flags);assert.equal(view(f.w),null);assert(!act(f.w,'unlock:harvest'));assert.equal(f.p.influence,undefined)
 rawReturn(f);assert.equal(f.p.influence,undefined)
}
// Actual raw extraction and field labor: +25% continuously while active,
// preserving fractional accumulated work after expiry. No extra cargo.
function laborFixture(r,isField=false,pace=200){
 const f=arena({gatherPace:pace}),{w,p,h,u}=f
 p.influence={rawMilli:100000,unlocked:{harvest:true},until:{},ready:{},event:null}
 const o=isField?w.add(0,'field',h.x+7,h.y):w.node(Math.floor(h.x+6),Math.floor(h.y),r)
 u.x=o.x-1;u.y=isField?o.y-1:o.y;w.recount();w.order(u,o.x,o.y,o)
 return {...f,o}
}
for(const r of [0,1,2]){
 const f=laborFixture(r),{w,p,u,o}=f;const used=o.stock
 assert(act(w,'cast:harvest'));assert.equal(gatheringTicks(w,p,r),192);assert.equal(gatheringTicks(w,p,3),workTicks(p,3))
 advance(w,()=>u.cargo>0,260);assert.equal(u.cargo,17.5);assert.equal(o.stock,used-17.5);assert.equal(view(w).raw,100,'no Influence before return')
 advance(w,()=>u.cargo===0,150);assert.equal(view(w).raw,117.5)
}
{
 const f=laborFixture(0,true),{w,p,u,o}=f;assert(act(w,'cast:harvest'))
 advance(w,()=>o.crop>0,50);const at=w.tick;while(w.tick<300)w.step();const crop=o.crop,labor=o.labor;assert(crop>0);assert.equal(view(w).powers.harvest.active,0)
 advance(w,()=>u.cargo>0,500);assert.equal(u.cargo,17.5);assert(w.tick<at+2*workTicks(p,0),'partial field boost must persist after expiry');assert(crop>0||labor>0)
}
{
 const f=laborFixture(1,false,100),{w,p,u}=f;assert(act(w,'cast:harvest'));while(w.tick<300)w.step();assert(u.busy>300,'continuous labor accrued before expiration');const at=w.tick,prior=u.busy
 advance(w,()=>u.cargo>0,300);assert(w.tick-at<=Math.ceil(workTicks(p,1)-prior)+2);assert.equal(u.cargo,17.5)
}
// Mason and Community Workday use max, not a product; real paid site uses
// ordinary cost, ordinary construction completion and absolute cooldowns.
{
 const f=arena(),{w,p,u,h,hero}=f
 p.stock.fill(5000);p.heroXp=75;p.influence={rawMilli:450000,unlocked:{harvest:true,mason:true},ready:{},until:{},event:null}
 hero.x=h.x+7;hero.y=h.y+1;hero.job='idle';hero.hit=-100;u.x=h.x+5;u.y=h.y+1
 w.recount();assert(act(w,'cast:mason'));assert(w.command(0,{kind:'up',what:'communityWorkday',ids:[hero.id],x:0,y:0,target:0}))
 const prior=p.stock.slice();w.command(0,{kind:'build',what:'home',ids:[u.id],x:(h.x+7)*100,y:(h.y+1)*100,target:0});const site=w.owned.at(-1);assert.equal(site.k,'home');assert(site.plan);assert(p.stock[1]<prior[1]);const t=site.build
 advance(w,()=>site.build<t,80);assert.equal(t-site.build,1.5)
 assert.equal(masonLabor(w,p,u,{...site,k:'unrelated'}),1)
 const restored=decode(encode(w)),copied=clone(w)
 for(let i=0;i<240;i++)for(const game of [w,restored,copied])game.step()
 for(const game of [restored,copied]){assert.deepEqual(view(game),view(w));assert.deepEqual(game.players[0].stock,p.stock);assert.equal(game.ids[site.id].build,site.build)}
 assert.equal(view(w).powers.mason.active,0);assert(view(w).powers.mason.remaining>0);assert(!act(w,'cast:mason'))
 // Late command actual Timeline replay and independent fresh world.
 const start=clone(w),tl=new Timeline(0,100),initial=clone(w);const seq=1,stamp=(w.tick+1)*100
 const cmd=order('cast:harvest');const due=tl.add({seat:0,seq,stamp,nonce:'power'},cmd);assert(due>=w.tick)
 const play=(game,end)=>{while(game.tick<end){for(const o of tl.due(game.tick))game.command(o.seat,o.c);game.step()}}
 play(initial,due+20);tl.rewind(start.tick);play(start,due+20);assert.deepEqual(view(initial),view(start));assert.equal(view(start).powers.harvest.remaining,880)
}
console.log('Pass: real worker cargo/mentor/gifts/God isolation, milestone unlocks, raw and field labor, own renewal, no stacked Workday, fixed scope, actual save/clone/Timeline')

// Actual generated local TCP bridge. Normal human starting workers, genuine
// gathering commands and real returned loads unlock the first power. No clock
// injection, fake report or test-only server hook.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test,timeout=20000){const end=Date.now()+timeout;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out');await new Promise(ok=>{wake=ok;setTimeout(ok,60)})}}
async function open(extra={}){send({op:'solo',name:'Local Powerbook',civ:0,count:2,map:0,size:0,seed:41,level:0,gatherPace:200,resources:3,era:0,reveal:2,...extra});send({op:'speed',speed:1,pause:true});return {init:await next(p=>p.init),state:await next(p=>p.stock&&p.pause)}}
try{
 await next(p=>p.token==='token')
 const {init,state}=await open();assert.equal(state.powerbook.points,0);assert.equal(state.powerbook.next,100)
 send({op:'command',data:order('unlock:harvest')});const bad=await next(p=>p.stock&&p.note?.includes('Need'));assert(!bad.powerbook.powers.harvest.unlocked)
 const people=state.units.filter(o=>o[1]==='worker'&&o[2]===0)
 const raw=init.nodes.filter(n=>n[5]===0||n[5]===1||n[5]===2).sort((a,b)=>Math.hypot(a[1]-init.center[0],a[2]-init.center[1])-Math.hypot(b[1]-init.center[0],b[2]-init.center[1]))
 assert(people.length===8&&raw.length>10)
 for(const [i,u] of people.entries()){const node=raw[i];send({op:'command',data:{kind:'go',ids:[u[0]],x:node[1]*100,y:node[2]*100,target:node[0],what:''}})}
 send({op:'speed',speed:2,pause:false})
 const earned=await next(p=>p.powerbook?.points>=1,55000);assert(earned.powerbook.raw>=100);send({op:'speed',speed:1,pause:true});await next(p=>p.stock&&p.pause)
 send({op:'command',data:order('unlock:harvest')});const unlocked=await next(p=>p.powerbook?.powers.harvest.unlocked);assert.equal(unlocked.powerbook.points,earned.powerbook.points-1)
 send({op:'command',data:order('cast:harvest')});const cast=await next(p=>p.powerbook?.powers.harvest.active===300);assert.equal(cast.powerbook.powers.harvest.remaining,900);assert.equal(cast.powerbook.event.key,'harvest');assert.deepEqual(cast.gathering.ticks,[192,192,192]);assert.equal(cast.gathering.load,17.5)
 for(const flags of [{watch:true},{mode:6},{city:true}]){const fixed=await open(flags);assert(!('powerbook' in fixed.state))}
 console.log('Pass: actual local TCP bridge genuine cargo earned first Influence, unlock/cast and paused game-clock effect, Watch/fixed isolation')
}finally{socket.destroy();server.close();child.kill()}
