import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World,cell} from '../engine/sim.mjs'
import {idleAssignmentAllowed,idleAssignable,access,fieldOwner} from '../engine/economy.mjs'
import {observe} from '../engine/recon.mjs'
import {capacity} from '../engine/gathering.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {scenarioRoom,FORMAT} from '../engine/scenario_data.mjs'
const room={players:[{civ:3,bot:false,name:'Human'},{civ:0,bot:true,name:'Other'}],map:0,size:0,seed:194,mode:0,era:0,resources:1,peace:true,victory:'conquest',reveal:0}
const own=w=>w.owned.filter(u=>u.i===0&&u.k==='worker')
const cmd=(ids,what='timber',target=5)=>({kind:'assignIdle',what,ids,x:0,y:0,target,queue:false,attack:false})
const stepTo=(w,condition,max=1000)=>{let t=0;while(!condition()&&t++<max)w.step();assert(condition(),'Condition did not occur within '+max+' ticks')}
function arena(flags={}){
 const w=new World({...room,...flags},true),p=w.players[0],h=p.hq
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players){q.stock.fill(5000);w.footprint(q.hq,j=>w.block[j]=q.hq.id)}
 w.layoutChanged();w.recount()
 return {w,p,h}
}
// Real generated opening, player-selected resource, deterministic cap, actual
// depletion, ordinary cargo, genuine stock/rolling delivery and saved tasks.
{
 const w=new World(room,true),p=w.players[0],workers=own(w),ids=workers.map(u=>u.id),before=p.stock.slice(),delivered=p.delivered?.[1]||0
 const vis=new Uint8Array(w.n*w.n);observe(w,p,vis)
 assert(idleAssignmentAllowed(w,p));assert(workers.length>=5&&workers.every(idleAssignable))
 const result=w.command(0,cmd(ids))
 assert.deepEqual(result,{assigned:5,idle:0})
 assert.deepEqual(p.stock,before)
 assert.equal(p.delivered?.[1]||0,delivered)
 assert.equal(workers.filter(u=>u.job==='gather').length,5)
 assert(workers.slice(5).every(idleAssignable))
 for(const u of workers.slice(0,5)){
  const source=w.ids[u.source];assert(source&&source.r===1&&source.stock>0&&vis[cell(source.x,source.y)]===255&&access(w,u,source))
  assert.equal(u.task.r,1)
 }
 const copies=[w,clone(w),decode(encode(w))],initial=workers.slice(0,5).map(u=>[u.source,w.ids[u.source].stock])
 for(const game of copies){
  stepTo(game,()=>(game.players[0].delivered?.[1]||0)>delivered,900)
  const next=game.players[0]
  assert(next.stock[1]>=before[1]+capacity(next));assert.equal(next.stock[1]-before[1],next.delivered[1]-delivered)
  assert(initial.some(([id,stock])=>(game.ids[id]?.stock||0)<stock))
 }
 assert.deepEqual(deserialize(encode(copies[0])),deserialize(encode(copies[1])))
 assert.deepEqual(deserialize(encode(copies[0])),deserialize(encode(copies[2])))
}
// Strict exclusion of busy, cargo, pending queue, explicit task, repair
// project and foreign workers; no changes to their existing game state.
{
 const {w,h}=arena({reveal:2}),node=w.node(Math.floor(h.x+7),Math.floor(h.y+2),2)
 const list=Array.from({length:10},(_,i)=>w.add(i===9?1:0,'worker',h.x+4,h.y+3+i*.5))
 w.layoutChanged();w.recount()
 w.order(list[0],node.x,node.y,node);list[1].cargo=2;list[1].carry=1
 list[2].route=[{x:h.x,y:h.y}];list[3].task={x:node.x,y:node.y,r:2,field:0}
 list[4].follow=[h.id];list[5].project={x:h.x,y:h.y}
 list[6].escort={id:list[8].id};list[7].inside=h.id
 const protectedIds=[0,1,2,3,4,5,6,7,9],frozen=protectedIds.map(i=>structuredClone(list[i]))
 assert.deepEqual(w.command(0,cmd(list.map(u=>u.id),'steel',50)),{assigned:1,idle:0})
 assert.equal(list[8].job,'gather');assert.equal(list[8].target,node.id)
 for(const [j,i] of protectedIds.entries())assert.deepEqual(list[i],frozen[j])
 const before=deserialize(encode(w))
 w.command(0,cmd([list[8].id],'invalid',5));w.command(0,cmd([list[8].id],'timber',3))
 assert.deepEqual(deserialize(encode(w)),before)
}
// Ordinary real fog (not remembered) and legal reachability including
// disconnected terrain. A hidden source cannot be discovered by assignment.
{
 const {w,p,h}=arena({reveal:0}),u=w.add(0,'worker',h.x+25,h.y),node=w.node(Math.floor(h.x+41),Math.floor(h.y),1)
 w.layoutChanged();w.recount()
 const vis=new Uint8Array(w.n*w.n);observe(w,p,vis);assert.equal(vis[cell(node.x,node.y)],0)
 assert.deepEqual(w.command(0,cmd([u.id])),{assigned:0,idle:1});assert(idleAssignable(u))
 assert.equal(w.notes.at(-1).text,'0 idle workers assigned to timber; 1 remained idle.')
 w.room.reveal=2;assert.deepEqual(w.command(0,cmd([u.id])),{assigned:1,idle:0})
}
{
 const {w,p,h}=arena({reveal:2}),u=w.add(0,'worker',h.x+4,h.y),node=w.node(Math.floor(h.x+13),Math.floor(h.y),1)
 const x=Math.floor(h.x+8)
 for(let y=0;y<w.n;y++)for(let j=x;j<x+3;j++)w.land[j+y*w.n]=0
 w.layoutChanged();w.recount();assert(!access(w,u,node))
 assert.deepEqual(w.command(0,cmd([u.id])),{assigned:0,idle:1});assert(idleAssignable(u))
 w.land.fill(1);w.layoutChanged();h.hp=0;w.recount()
 assert.deepEqual(w.command(0,cmd([u.id])),{assigned:0,idle:1});assert(idleAssignable(u))
 h.hp=h.max;w.recount();assert.deepEqual(w.command(0,cmd([u.id])),{assigned:1,idle:0})
}
// Completed free own plots are genuine food jobs with exclusive reservation.
// Already-reserved, unfinished, damaged and foreign fields stay untouched.
{
 const {w,p,h}=arena({reveal:2}),workers=Array.from({length:5},(_,i)=>w.add(0,'worker',h.x+5,h.y+4+i*.4))
 const fields=[0,1,2,3,4].map(i=>w.add(i===4?1:0,'field',h.x+9+i*3,h.y+4,i===2))
 fields[3].hp*=.5;w.layoutChanged();w.recount()
 w.order(workers[0],fields[0].x,fields[0].y,fields[0]);assert.equal(fieldOwner(w,fields[0]),workers[0])
 const result=w.command(0,cmd(workers.map(u=>u.id),'food',5));assert.deepEqual(result,{assigned:1,idle:3})
 assert.equal(fieldOwner(w,fields[0]),workers[0]);assert(fieldOwner(w,fields[1]))
 assert(fields.slice(2).every(f=>!fieldOwner(w,f)))
}
// Bounded 50 even for a large explicit roster, deterministic stable ID order.
{
 const {w,h}=arena({reveal:2}),node=w.node(Math.floor(h.x+7),Math.floor(h.y+2),2)
 const crew=Array.from({length:55},(_,i)=>w.add(0,'worker',h.x+3+(i%5)*.25,h.y+3+Math.floor(i/5)*.25))
 w.recount();assert.deepEqual(w.command(0,cmd(crew.map(u=>u.id).reverse(),'steel',50)),{assigned:50,idle:0})
 assert(crew.slice(0,50).every(u=>u.source===node.id)&&crew.slice(50).every(idleAssignable))
}
// Scoped command no-op (including exact decoded graph) in unsupported rooms,
// and optional full whole-graph parity with frozen #254 without commands.
function scenario(version){
 const s={format:FORMAT,version,name:'Idle assignment scope QA',template:{map:'heartland',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null}],terrain:[],resources:[]}
 if(version>=2){Object.assign(s,{description:'Scope test.',tags:['city'],template:{...s.template,kind:'blank',opening:'minimal',fairStarts:false},removals:[],sites:[],units:[],triggers:null});s.seats[0].start=[40,40];s.seats[1].start=[140,140]}
 if(version>=4)s.berths=[]
 return s
}
const cases=[['ordinary coded',{...room,code:'local-test',start:1}],['fixed conquest',{...room,mode:1,conquest:true}],['fixed City',{...room,city:true}],['fixed Death Match',{...room,mode:6,conquest:true,deathMatch:true}],['Watch',{...room,watch:true,players:room.players.map(p=>({...p,bot:true}))}]]
for(let v=1;v<=4;v++){const s=scenario(v);cases.push(['authored Solo V'+v,scenarioRoom(s,{seat:0})],['authored Watch V'+v,scenarioRoom(s,{watch:true})])}
let old
if(process.env.AON_IDLE_FROZEN_BACKEND){
 const load=path=>import(pathToFileURL(resolve(process.env.AON_IDLE_FROZEN_BACKEND,path)));old={...await load('engine/sim.mjs'),...await load('engine/save.mjs')}
}
for(const [label,opts] of [...cases,['ordinary untouched local',room]]){
 const w=new World(structuredClone(opts),true)
 if(old){
  const prior=new old.World(structuredClone(opts),true)
  for(let tick=0;tick<250;tick++){w.step();prior.step()}
  assert.deepEqual(deserialize(encode(w)),deserialize(old.encode(prior)),label+' default graph parity')
 }
 if(label==='ordinary untouched local')continue
 assert(!idleAssignmentAllowed(w,w.players[0]),label)
 const before=deserialize(encode(w))
 w.command(0,cmd(own(w).map(u=>u.id)))
 assert.deepEqual(deserialize(encode(w)),before,label+' accepted new order')
}
// Real Timeline command replay from same frozen pre-order state.
{
 const w=new World(room,true),first=clone(w),late=clone(w),tl=new Timeline(1,100)
 tl.add({seat:0,seq:1,stamp:100,nonce:'idle-resource-order'},cmd(own(w).map(u=>u.id)))
 const play=(game,end)=>{while(game.tick<end){for(const o of tl.due(game.tick))game.command(o.seat,o.c);game.step()}}
 play(first,110);tl.rewind(0);play(late,110)
 assert.deepEqual(deserialize(encode(first)),deserialize(encode(late)))
}
console.log('Pass: actual generated idle assignment, capped crew, visible reachable source/drop-off, exclusive field, protected existing jobs, true resource depletion/delivery, save/clone/replay and unsupported modes'+(old?', 14 full frozen #254 decoded world parity cases':''))
