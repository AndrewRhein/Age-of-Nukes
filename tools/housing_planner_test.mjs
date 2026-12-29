import assert from 'node:assert/strict'
import {World,cell,N} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {housingPlanner,housingQuote} from '../engine/housing_planner.mjs'
import {PlacementView} from '../engine/placement.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const options={players:[{civ:0,bot:false},{civ:1,bot:false}],seed:175,map:0,size:0,resources:2,era:1,mode:0,peace:true,reveal:2}
function arena(extra={}){
 const w=new World({...options,...extra}),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();p.stock.fill(10000)
 const u=w.add(0,'worker',85,85),v=w.add(0,'worker',85,86)
 w.recount();return {w,p,u,v}
}
const anchor=(x=92,y=92)=>cell(x,y)+1
const order=(w,u,k='home',x=101,y=101,start=anchor(),queue=false)=>({kind:'buildPlot',what:k,ids:[u.id],x:x*100,y:y*100,target:start,queue})
const sites=(w,k='home')=>w.owned.filter(o=>o.i===0&&o.k===k)
const add=(a,b,m=1)=>a.map((v,i)=>v+(b[i]||0)*m)
function noop(extras,mutate=()=>{},k='home',x=101,y=101,start=null,queue=false){
 const {w,p,u}=arena(extras);mutate(w,p,u)
 const before=p.stock.slice(),cost=p.record.spent,count=w.owned.length,route=JSON.stringify(u.route),job=u.job
 w.command(0,order(w,u,k,x,y,start??anchor(),queue))
 assert.deepEqual(p.stock,before);assert.equal(p.record.spent,cost);assert.equal(w.owned.length,count);assert.equal(JSON.stringify(u.route),route);assert.equal(u.job,job)
}
for(const k of ['home','flats']){
 const {w,p,u,v}=arena(),pitch=types[k].size+1,price_=price(p,k),before=p.stock.slice()
 const c=order(w,u,k,92+3*pitch,92+3*pitch);c.ids.push(v.id)
 const q=housingQuote(w,k,c.target,c.x/100,c.y/100,N,p)
 assert(q.valid);assert.equal(q.count,16)
 w.command(0,c);w.recount()
 assert.equal(sites(w,k).length,16);assert.deepEqual(p.stock,add(before,price_,-16))
 assert.deepEqual(sites(w,k).map(s=>[s.x,s.y]),q.spots.map(o=>[o.x,o.y]))
 for(const s of sites(w,k)){assert(s.plan&&s.build);assert.deepEqual(s.planPaid,price_)}
 assert.equal(w.block[cell(92+types[k].size/2,92)],0,'Expected pedestrian alley');assert.equal(u.follow.length,15);assert.equal(v.follow.length,15)
 const last=sites(w,k).at(-1);const all=sites(w,k).map(s=>s.id)
 for(const copy of [w,decode(encode(w)),clone(w)]){
  const owner=copy.players[0],receipt=copy.ids[last.id].planPaid
  copy.command(0,{kind:'delete',what:'',ids:[last.id],x:0,y:0,target:0})
  assert.deepEqual(owner.stock,add(before,receipt,-15));assert.equal(copy.ids[last.id].hp,0)
  assert.equal(owner.record.spent,receipt.reduce((a,b)=>a+b,0)*15)
  copy.command(0,{kind:'delete',what:'',ids:[last.id],x:0,y:0,target:0});assert.deepEqual(owner.stock,add(before,receipt,-15))
  assert.deepEqual(sites(copy,k).filter(s=>s.hp>0).map(s=>s.id),all.slice(0,-1))
 }
 const dig=copy=>({stock:copy.players[0].stock,spent:copy.players[0].record.spent,random:copy.random.state,plans:sites(copy,k).map(s=>[s.id,s.plan,s.build,s.hp]),worker:[copy.ids[u.id].job,copy.ids[u.id].follow]})
 const decoded=decode(encode(w)),cloned=clone(w)
 for(let i=0;i<400;i++)for(const c of [w,decoded,cloned])c.step()
 assert.deepEqual(dig(w),dig(decoded));assert.deepEqual(dig(w),dig(cloned));assert(sites(w,k).some(s=>!s.build&&s.hp>0),'Builders never completed housing')
}
// Every rejection preserves prior orders and every cent of stock, including
// blocked footprint, terrain, resource, water, unaffordable and queue full.
noop({},(w,p)=>w.add(1,'home',95,95));noop({},(w)=>w.land[cell(95,95)]=0)
noop({},w=>w.block[cell(95,95)]=-1);noop({},w=>w.oilLand[cell(95,95)]=1)
noop({},(w,p)=>p.stock[1]=price(p,'home')[1]*15)
noop({},(w,p,u)=>u.route=Array.from({length:20},()=>({x:86,y:86})),'home',101,101,null,true)
noop({},()=>{},'home',120,120);noop({},()=>{},'home',2,2);noop({},()=>{},'home',101,101,0)
noop({},()=>{},'home',101,101,1.5);noop({},()=>{},'home',Infinity,101);noop({},()=>{},'field')
noop({},(w,p)=>p.era=0,'flats')
for(const flags of [{code:'online'},{watch:true},{city:true},{front:true},{stress:true},{mode:1,conquest:true},{mode:6,deathMatch:true},{mode:5,regicide:true},{mode:7,victory:'hill'},{victory:'wonder'},{victory:'defend'}]){
 assert(!housingPlanner(flags));noop(flags)
}
// Exact free/paid receipts in God mode, including transitioning across the
// sandbox toggle. No refunds can manufacture stock or reverse nonexistent spend.
{
 const {w,p,u}=arena(),before=p.stock.slice(),toggle=()=>w.command(0,{kind:'chat',what:'/god',ids:[],x:0,y:0})
 w.allowGod=true;toggle();assert(p.god)
 w.command(0,order(w,u,'home',95,95));const free=sites(w);assert(free.length===4&&free.every(s=>s.planPaid.every(v=>v===0)))
 toggle();assert(!p.god);assert.deepEqual(p.stock,before)
 for(const s of free)w.command(0,{kind:'delete',what:'',ids:[s.id],x:0,y:0,target:0})
 assert.deepEqual(p.stock,before);assert.equal(p.record.spent,0)
 w.step();w.command(0,order(w,u,'home',104,104,anchor(101,101)))
 const paid=sites(w).filter(s=>s.hp>0);assert.equal(paid.length,4);assert.deepEqual(p.stock,add(before,price(p,'home'),-4))
 toggle();assert(p.god)
 for(const s of paid)w.command(0,{kind:'delete',what:'',ids:[s.id],x:0,y:0,target:0})
 assert.deepEqual(p.savedStock,before);assert.equal(p.record.spent,0)
 toggle();assert.deepEqual(p.stock,before)
}
// Existing Shift route is preserved as one block reservation; direct single
// building order has the exact previous price and footprint.
{
 const {w,p,u}=arena(),before=p.stock.slice();u.job='move';u.dest={x:89,y:90};u.route=[{x:90,y:91}]
 const c=order(w,u,'home',95,95,anchor(),true);w.command(0,c)
 assert.equal(u.route.length,2);assert.equal(u.route[1].sites.length,4)
 assert.equal(u.job,'move');assert.deepEqual(p.stock,add(before,price(p,'home'),-4))
 const ordinary={...order(w,u,'home',108,108,0),kind:'build'};w.command(0,ordinary)
 assert.equal(sites(w).length,5);assert.deepEqual(p.stock,add(before,price(p,'home'),-5))
}
// Detached preview: real visibility, stale fog and known obstruction; no
// hidden contact leaked. Largest allowed and overflow always bounded.
{
 const {w,p,u}=arena(),view=new PlacementView(w,0,[]),fog=new Uint8Array(N*N)
 view.update(w,[],fog,[]);let q=view.check({k:'home',x:101,y:101,start:anchor(),request:1})
 assert(q.valid&&q.uncertain);assert.equal(q.count,16);assert.equal(q.request,1)
 const enemy=w.add(1,'home',95,95)
 view.update(w,[],fog,[]);assert.deepEqual(view.check({k:'home',x:101,y:101,start:anchor(),request:1}),q)
 fog.fill(255);view.update(w,[[enemy.id,enemy.k,enemy.i]],fog,[])
 q=view.check({k:'home',x:101,y:101,start:anchor()});assert(!q.valid&&!q.uncertain&&q.reason==='blocked');assert.equal(q.spots.filter(s=>!s.valid).length,1)
 q=view.check({k:'home',x:150,y:150,start:anchor()});assert(q.reason==='overflow'&&!q.spots.length)
 const back=housingQuote(w,'home',anchor(101,101),92,92,N,p);assert.equal(back.count,16);assert.deepEqual(back.spots.map(s=>[s.x,s.y]).sort(),Array.from({length:16},(_,j)=>[92+3*(j%4),92+3*Math.floor(j/4)]).sort())
}
// The actual late-command rewind path must leave an identical paid block
// and one partial cancellation in both the rewound and fresh simulations.
{
 const {w,p,u}=arena(),before=p.stock.slice(),start=clone(w),id=w.last+1,tl=new Timeline(0,100)
 const stamp=(seq,t,cmd)=>tl.add({seat:0,seq,stamp:t,nonce:'housing-'+seq},cmd)
 const cmd=order(w,u,'home',95,95)
 assert.equal(stamp(1,0,cmd),3)
 const play=(game,end)=>{while(game.tick<end){for(const o of tl.due(game.tick))game.command(o.seat,o.c);game.step()}}
 play(w,3);const checkpoint=clone(w);play(w,7);assert(w.ids[id+3]?.plan)
 const cancel={kind:'delete',what:'',ids:[id+3],x:0,y:0,target:0}
 assert.equal(stamp(2,100,cancel),4);assert.equal(stamp(2,100,cancel),-1)
 tl.rewind(3);play(checkpoint,7);tl.rewind();play(start,7)
 assert(!checkpoint.ids[id+3]&&!start.ids[id+3]);assert.equal(sites(checkpoint).length,3)
 assert.deepEqual(checkpoint.players[0].stock,add(before,price(p,'home'),-3))
 assert.deepEqual(checkpoint.players.map(p=>p.stock),start.players.map(p=>p.stock))
 assert.deepEqual(sites(checkpoint),sites(start))
}
console.log('Pass: actual housing plans, 16-site cap, costs/refunds, alleys, builder queues, default construction, terrain/fog/queue/era/special guards, save/clone')
// Actual TCP bridge Standard Solo offer and authoritative reservation. Watch,
// fixed/special and online room guards remain in command/preview layer.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){const end=Date.now()+15000;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out');await new Promise(ok=>{wake=ok;setTimeout(ok,50)})}}
async function open(extra={}){send({op:'solo',name:'Builder',civ:0,count:2,map:0,size:0,seed:175,resources:2,era:1,level:0,reveal:2,...extra});send({op:'speed',speed:1,pause:true});const init=await next(p=>p.init),state=await next(p=>p.stock&&p.pause);return {init,state}}
try{
 await next(p=>p.token==='token')
 const {init,state}=await open();assert(init.housingPlanner);assert.equal(state.tick,0)
 const worker=state.units.find(o=>o[1]==='worker'&&o[2]===0)
 assert(worker)
 let quote
 // Find a real legal 2x2 lot in the generated world around the capital.
 for(let x=Math.floor(init.center[0])-12;x<=init.center[0]+12&&!quote;x+=3)for(let y=Math.floor(init.center[1])-12;y<=init.center[1]+12&&!quote;y+=3){
  send({op:'check',k:'home',x:x+3,y:y+3,start:1+x+init.n*y,request:1})
  const q=await next(p=>p.check==='home');if(q.valid&&q.count===4)quote=q
 }
 assert(quote,'No legal site in real generated world')
 send({op:'command',data:{kind:'buildPlot',what:'home',ids:[worker[0]],x:quote.x*100,y:quote.y*100,target:quote.start,queue:false}})
 const paid=await next(p=>p.stock&&p.stock[1]===state.stock[1]-quote.cost[1]);assert.deepEqual(paid.stock,add(state.stock,quote.cost,-1))
 send({op:'check',k:'home',x:quote.x,y:quote.y,start:quote.start,request:2})
 assert.equal((await next(p=>p.request===2)).reason,'blocked')
 for(const extra of [{watch:true},{city:true},{conquest:true,mode:1},{mode:6},{mode:5}])assert(!Object.hasOwn((await open(extra)).init,'housingPlanner'))
 console.log('Pass: actual local desktop bridge capability, real map quote, paid reservation, fixed/special/Watch exclusion')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
