import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {afterBuild,prioritySite,helpRadius} from '../engine/construction.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {createInterface} from 'node:readline'

const settings={players:[{civ:3,team:1},{civ:3,team:1},{civ:3,team:2}],map:0,size:0,seed:194,resources:1}
function arena(){
 const w=new World(settings,true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const worker=w.add(0,'worker',88.76,90.5)
 w.recount()
 const cmd=(ids,kind,what='',target=0,queue=false,x=0,y=0,seat=0)=>w.command(seat,{ids,kind,what,target,queue,x:x*100,y:y*100})
 function reserve(k,x,y){
  const old=w.last
  cmd([worker.id],'build',k,0,false,x,y)
  const o=w.ids[w.last];assert(w.last>old&&o.k===k&&o.plan)
  cmd([worker.id],'stop')
  return o
 }
 const near=reserve('home',85,90),far=reserve('home',91,94),done=reserve('home',90,90)
 const remote=reserve('home',110,110)
 cmd([worker.id],'go','unit',done.id,false,done.x,done.y)
 assert.equal(worker.target,done.id);assert(worker.project)
 return {w,worker,near,far,done,remote,cmd}
}
const command=(o,on)=>({ids:[o.id],kind:'up',what:'buildPriority',target:on,x:0,y:0})
function untilDone(w,worker,done){
 for(let n=0;n<1200&&worker.target===done.id;n++)w.step()
 assert.equal(done.build,0,'Assigned house never completed')
 assert.equal(done.hp,done.max)
 return worker.target
}
const {w,worker,near,far,done,remote,cmd}=arena()
assert(prioritySite(far)&&prioritySite(near)&&prioritySite(done))
assert(w.gap(worker,far)<=helpRadius(w,worker))
const defaultGame=clone(w),savedStock=w.players[0].stock.slice(),expenses=w.players[0].record.spent
assert.equal(untilDone(defaultGame,defaultGame.ids[worker.id],defaultGame.ids[done.id]),near.id,'Default existing nearest-site order changed')
const before=worker.target
assert.equal(w.command(1,command(far,1)),undefined)
assert(!far.buildPriority)
assert.equal(w.command(0,{...command(far,1),ids:[far.id,near.id]}),false)
for(const bad of [-1,2,'1',null])assert.equal(w.command(0,command(far,bad)),false)
assert.equal(w.command(0,command(worker,1)),false)
assert.equal(w.command(0,command(w.players[0].hq,1)),false)
const military=w.add(0,'camp',124,126,true)
assert.equal(w.command(0,command(military,1)),false)
assert(!military.buildPriority)
assert(w.command(0,command(far,1)));assert(w.command(0,command(far,1)))
assert(w.command(0,command(remote,1)))
assert(w.command(0,command(done,1)))
assert.equal(worker.target,before)
assert.deepEqual(w.players[0].stock,savedStock);assert.equal(w.players[0].record.spent,expenses)
const off=clone(w);assert(off.command(0,command(far,0)));assert(!off.ids[far.id].buildPriority)
assert.equal(untilDone(off,off.ids[worker.id],off.ids[done.id]),near.id,'Off or remote flag changed local selection')
const loaded=decode(encode(w)),copied=clone(w)
for(const game of [w,loaded,copied]){
 const u=game.ids[worker.id],d=game.ids[done.id],f=game.ids[far.id]
 assert.equal(f.buildPriority,true);assert.equal(d.buildPriority,true)
 assert.equal(untilDone(game,u,d),far.id,'Priority did not choose reachable project')
 assert.equal(d.buildPriority,undefined,'Completed site retains flag')
 assert.equal(game.command(0,command(d,1)),false)
 assert.equal(f.buildPriority,true)
 assert.equal(game.players[0].record.spent,expenses,'A priority purchase occurred')
 let previous=f.build,worked=false
 for(let n=0;n<160&&u.target===f.id;n++){game.step();if(f.build<previous){worked=true;assert.equal(previous-f.build,1);break}}
 assert(worked,'Preferred site never received actual construction labor')
 assert.equal(f.plan,false);assert.equal(f.buildPriority,true)
 assert.equal(game.command(0,command(f,0)),true)
 assert.equal(f.buildPriority,undefined)
}
console.log('Pass: actual paid local house construction, default nearest site, priority preference, nonlocal/military/invalid/other-owner rejection, on/off, unchanged costs/labor and save/clone')

// Priorities cannot introduce work after Stop, replace active/queued tasks,
// override field claims or harvest, or outrank reachability.
{
 const a=arena();const {w,worker,done,near,far,cmd}=a
 w.command(0,command(far,1));cmd([worker.id],'stop')
 for(let n=0;n<80;n++)w.step()
 assert.equal(worker.job,'idle');assert.equal(far.plan,true);assert.equal(done.plan,true)
 cmd([worker.id],'go','unit',done.id,false,done.x,done.y)
 cmd([worker.id],'go','unit',near.id,true,near.x,near.y)
 assert(worker.route.length)
 untilDone(w,worker,done)
 for(let n=0;n<20&&!worker.target;n++)w.step()
 assert.equal(worker.target,near.id)
}
{
 const {w,worker,done,near,far}=arena()
 w.command(0,command(far,1))
 // A second seat occupies the marked plan. Its priority does not attract
 // workers while the original closer eligible plan is available.
 const v=w.add(1,'worker',far.x,far.y);w.recount()
 assert.equal(untilDone(w,worker,done),near.id)
 assert(far.buildPriority);assert(v.hp>0)
}
{
 const {w,worker,done,near,far}=arena()
 w.command(0,command(far,1))
 // Isolate the marked site on an island, beyond reachable working cells.
 for(let y=far.y-3;y<=far.y+3;y++)for(let x=far.x-3;x<=far.x+3;x++)if(Math.abs(x-far.x)===3||Math.abs(y-far.y)===3)w.land[cell(x,y)]=0
 w.layoutChanged()
 assert.equal(untilDone(w,worker,done),near.id)
 assert(far.buildPriority)
}
{
 const {w,worker,done,near,far,cmd}=arena()
 w.command(0,command(far,1))
 const field=w.add(0,'field',92,87,true),other=w.add(0,'worker',93,87)
 w.recount();cmd([other.id],'go','unit',field.id,false,field.x,field.y)
 assert(w.command(0,command(field,1)))
 // Explicit construction reservation from its own farmer remains exclusive.
 assert.equal(untilDone(w,worker,done),far.id)
 assert.equal(other.target,field.id)
}
{
 const {w,worker,done,near,far,cmd}=arena()
 const field=w.add(0,'field',92,87,true),other=w.add(0,'worker',93,87)
 w.recount();cmd([other.id],'go','unit',field.id,false,field.x,field.y)
 assert(w.command(0,command(field,1)))
 cmd([worker.id],'stop')
 // Before the field is finished, the claimed priority must be skipped,
 // not simply lose to an equally marked site or a shorter distance.
 assert(field.build>0)
 done.build=0;done.plan=false;done.hp=done.max;w.layoutChanged()
 assert(afterBuild(w,worker,done));assert.equal(worker.target,near.id)
 assert.equal(other.target,field.id)
}
{
 const {w,worker,done,near,far,cmd}=arena()
 w.command(0,command(far,1))
 cmd([far.id],'delete')
 assert.equal(far.hp,0)
 assert.equal(w.command(0,command(far,1)),undefined)
 assert.equal(untilDone(w,worker,done),near.id)
}
{
 const {w,worker,done,near,far}=arena()
 w.command(0,command(far,1))
 const farm=w.add(0,'farm',84,98),field=w.add(0,'field',88,98)
 worker.x=86.5;worker.y=98.5;w.recount()
 assert(afterBuild(w,worker,farm));assert.equal(worker.target,field.id);assert.equal(worker.job,'gather')
 // Retained explicit gathering stays ahead of automatic follow-on work.
 assert(worker.task);assert.equal(afterBuild(w,worker,done),false)
}
{
 const {w,worker,done,near,far}=arena()
 // No other candidates: both flags coexist, original distance wins.
 assert(w.command(0,command(near,1)));assert(w.command(0,command(far,1)))
 assert.equal(untilDone(w,worker,done),near.id)
}
console.log('Pass: no idle diversion, explicit Shift route, allied obstruction and inaccessible site, field reservation, deleted site and harvesting precedence')

// Late orders reproduce the priority state and actual eventual choice on
// corrected and fresh clients, not only the serialized flag.
{
 const {w,worker,far,done}=arena(),timeline=new Timeline(0,100),fresh=clone(w),predicted=clone(w)
 const item={seat:0,seq:1,nonce:'priority',stamp:100},c=command(far,1)
 const advance=(world,until)=>{while(world.tick<until){for(const o of timeline.due(world.tick))world.command(o.seat,o.c);world.step()}return world}
 advance(predicted,3);const checkpoint=clone(predicted);advance(predicted,20)
 assert.equal(timeline.add(item,c),4);assert.equal(timeline.add(item,c),-1)
 timeline.rewind(3);const corrected=advance(checkpoint,20)
 timeline.rewind();const rejoined=advance(fresh,20)
 for(const game of [corrected,rejoined]){
  assert(game.ids[far.id].buildPriority)
  assert.equal(untilDone(game,game.ids[worker.id],game.ids[done.id]),far.id)
 }
 assert.equal(corrected.tick,rejoined.tick)
}
console.log('Pass: actual late relay timeline correction and duplicate rejection')

// A real local desktop bridge reports an eligible site's explicit false or
// true bit; private priorities never appear on old/foreign/observer rows.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'build-priority'],{stdio:'inherit'})
const timeout=setTimeout(()=>{child.kill();throw Error('Build priority bridge test timed out')},25000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const read=async check=>{for(;;){const v=await it.next();if(v.done)throw Error('Bridge closed');const p=JSON.parse(v.value);if(p.error)throw Error(p.error);if(check(p))return p}}
 await read(p=>p.token==='build-priority')
 const setup={op:'solo',name:'Priority test',civ:3,level:0,map:0,size:0,count:2,resources:1,seed:194,reveal:2}
 send(setup);await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 const opening=await read(p=>p.units&&p.pause)
 assert(opening.units.every(u=>u.length===37))
 const hq=opening.units.find(u=>u[1]==='hq'&&u[2]===0),workers=opening.units.filter(u=>u[1]==='worker'&&u[2]===0).map(u=>u[0])
 let request=0,spot
 for(const r of [7,10,13,16]){
  for(let a=0;a<12;a++){
   send({op:'check',request:++request,k:'home',x:hq[3]+Math.cos(a*Math.PI/6)*r,y:hq[4]+Math.sin(a*Math.PI/6)*r})
   const t=await read(p=>p.check==='home'&&p.request===request)
   if(t.valid&&!t.uncertain){spot=t;break}
  }
  if(spot)break
 }
 assert(spot)
 send({op:'command',data:{kind:'build',what:'home',ids:workers,x:spot.x*100,y:spot.y*100,target:0}})
 const get=p=>p.units?.find(u=>u[2]===0&&u[1]==='home'&&u[9]>0)
 const paid=await read(p=>!!get(p)),id=get(paid)[0]
 assert.equal(get(paid)[37],false)
 send({op:'command',data:command({id},1)})
 const on=await read(p=>get(p)?.[37]===true)
 assert.deepEqual(on.stock,paid.stock);assert.equal(on.tick,paid.tick)
 send({op:'command',data:command({id},0)})
 await read(p=>get(p)?.[37]===false)
 send({...setup,watch:true});const init=await read(p=>p.init);assert(init.watch)
 const watched=await read(p=>p.units)
 assert(watched.units.every(u=>u.length===37))
 socket.destroy()
 console.log('Pass: actual local desktop paused reservation, owner-only priority Off/On/Off updates, unchanged stock and tick, no spectator priority bit')
}finally{clearTimeout(timeout);child.kill();server.close()}
