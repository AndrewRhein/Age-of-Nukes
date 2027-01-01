import assert from 'node:assert/strict'
import {World,types,cell} from '../engine/sim.mjs'
import {advantage} from '../engine/ballistics.mjs'
import {visibleReactions} from '../engine/dome_surge.mjs'
import {localMatchOptions,magicEnabled,wildlifeEnabled} from '../engine/match_options.mjs'
import {report as battleReport} from '../engine/battle_powers.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const arena=(seed=3,civ=1,seats=2,room={})=>{
 const w=new World({players:Array.from({length:seats},()=>({civ,bot:false})),seed,map:0,era:1,...room},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u])); for(const p of w.players){p.hq.x=p.id===0?20:180;p.hq.y=20+p.id*7}
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.recount()
 return w
}
function trial(seed,civ,kind,enemy,n,spread,seats=2){
 const w=arena(seed,civ,seats),v=w.add(0,kind,99,96),R=[];v.stance='stand'
 for(let z=0;z<n;z++){
  const sq=w.newSquad(),k=types[enemy],cols=enemy==='rifle'?5:Math.ceil(k.squad/2)
  const a=Array.from({length:k.squad},(_,j)=>Object.assign(w.add(1,enemy,99+(z-(n-1)/2)*spread+(j%cols-(cols-1)/2)*.65,101+Math.floor(j/cols)*.65),{sq,squadCapacity:k.squad,stance:'defensive'})); R.push(...a)
  w.command(1,{kind:'go',what:'unit',ids:[-sq],x:v.x*100,y:v.y*100,target:v.id,attack:true})
 }
 w.recount();let t=0,maxReacts=0
 for(;t<500&&v.hp>0&&R.some(u=>u.hp>0);t++){w.step();maxReacts=Math.max(maxReacts,R.filter(u=>u.surgeReaction).length)}
 return {civ,kind,enemy,n,spread,seats,t,vhp:Math.round(v.hp),vmax:v.max,alive:R.filter(u=>u.hp>0).length,reacts:maxReacts}
}

for(const civ of [0,1,4])for(const spread of [2,4,6]){
 const result=trial(3,civ,'tank','rifle',2,spread)
 assert(result.vhp>result.vmax*.2&&result.alive===0&&result.reacts>1,JSON.stringify(result))
 assert.deepEqual(result,trial(3,civ,'tank','rifle',2,spread),'actual deterministic replay of game encounter')
 console.log('  Game-only encounter:',JSON.stringify(result))
}
for(const seats of [4,12]){
 const result=trial(3,1,'tank','rifle',2,4,seats)
 assert(result.vhp>0&&result.alive===0&&result.reacts>1,JSON.stringify(result))
}
for(const civ of [0,1,4]){
 const result=trial(3,civ,'tank','rocket',2,4)
 assert(result.vhp<=0&&result.alive>0,'specialist counter must remain useful '+JSON.stringify(result))
}
for(const k of ['rifle','mg','sniper','scout','engineer','special']){
 assert(advantage(k,'tank')<.25,k+' vehicle resistance')
 assert(advantage(k,'home')>.25,k+' separate structure role')
}
assert(advantage('rocket','tank')>1&&advantage('manpad','apache')>0)
for(const k of ['radar','recovery','dog','medic','prophet','invoker'])assert.equal(types[k].damage,0,k+' remains unarmed')
assert.equal(types.worker.damage,3)
console.log('Pass: actual game tank defeats two paid-size ordinary squads in 9 layouts, 4/12-seat smoke and dedicated specialist counter')
function hitFixture(block=false,room={}){
 const w=arena(3,1,2,room),tank=w.add(0,'lightTank',96,100),target=w.add(1,'special',100.8,100)
 target.sq=w.newSquad();target.squadCapacity=6
 tank.stance=target.stance='passive'
 if(block){w.land[cell(101.2,100)]=0;w.layoutChanged()}
 w.recount();const before={x:target.x,y:target.y,hp:target.hp,sq:target.sq}
 w.fire(tank,target);const h=w.hits.find(h=>h.target===target);assert(h)
 while(w.tick<h.due)w.step()
 assert(target.hp>0&&target.hp<before.hp&&target.surgeReaction)
 if(room.disableMagic||room.sharedRules===48){
  assert(!magicEnabled(w.room)&&!wildlifeEnabled(w.room),'actual ordinary opt-outs must be active')
  assert(!battleReport(w,w.players[0],new Uint8Array(w.n*w.n).fill(255),false).battleBook,'non-hero magic stayed suppressed during ordinary hit')
  assert(!w.surgeEvents?.length,'ordinary reaction must not fabricate a magical presentation event')
 }
 assert.equal(target.sq,before.sq);assert.equal(target.surgeReaction.end-target.surgeReaction.start,16)
 assert.deepEqual(visibleReactions(w,[[tank.id]]),[])
 assert.deepEqual(visibleReactions(w,[[target.id],[tank.id]]),[[target.id,target.surgeReaction.start,target.surgeReaction.end,0]])
 const saved=decode(encode(w)),copy=clone(w),old=target.surgeReaction.start
 for(let i=0;i<35;i++){
  w.step();saved.step();copy.step()
  for(const other of [saved,copy]){
   const q=other.ids[target.id]
   assert.deepEqual([q.hp,q.x,q.y,q.sq,q.surgeReaction],[target.hp,target.x,target.y,target.sq,target.surgeReaction],'reacting World save/clone drift')
  }
  if(target.surgeReaction)assert.equal(target.surgeReaction.start,old)
 }
 assert(!target.surgeReaction,'recover after timed animation')
 if(block)assert(target.x<101,'reaction cannot cross a blocked game tile')
 else assert(target.x>before.x+1.2,'visible game displacement persists')
 assert.equal(target.sq,before.sq)
 return w
}
hitFixture();hitFixture(true)
const disabled=localMatchOptions({op:'solo',mode:0,matchOptions:{version:1,disableMagic:true,disableWildlife:true}},0,false)
hitFixture(false,{mode:0,...disabled})
hitFixture(true,{mode:0,code:'QA',sharedRulesVersion:3,sharedRules:48})
console.log('Pass: ordinary hit, visible reaction, collision, recovery and exact save/clone with both local and shared magic/wildlife disabled')
console.log('Pass: real paid-class game hit, authored reaction clock, collision, recovery, visibility and exact mid-reaction save/clone')

{
 const w=arena(),tank=w.add(0,'lightTank',96,100),other=w.add(0,'lightTank',96,101)
 const v=w.add(1,'special',100.8,100)
 for(const u of [tank,other,v])u.stance='passive'
 w.recount()
 w.fire(tank,v);while(!v.surgeReaction)w.step()
 const previous=structuredClone(v.surgeReaction)
 for(let i=0;i<2;i++)w.step()
 w.fire(other,v);const h=w.hits.find(h=>h.target===v)
 assert(h);while(w.tick<h.due)w.step()
 assert(v.hp>0&&v.surgeReaction&&v.surgeReaction.start===previous.start&&v.surgeReaction.end===previous.end,'successive game hit must not endlessly renew interruption')
}
{
 const w=arena(),tank=w.add(0,'lightTank',95,100),sq=w.newSquad(),men=[]
 tank.stance='passive'
 for(let i=0;i<6;i++)men.push(Object.assign(w.add(1,'special',100+(i%3)*.75,100+(i/3|0)*.75),{sq,squadCapacity:6,stance:'passive'}))
 w.recount();for(let i=0;i<30;i++)w.step()
 const old=men.map(u=>u.halt)
 assert(old.every(Boolean),'pre-impact squad has actual formation slots')
 w.fire(tank,men[0]);while(!men.some(u=>u.surgeReaction))w.step()
 assert(men.every(u=>u.sq===sq&&u.hp>0))
 for(let i=0;i<80;i++)w.step()
 assert(men.every((u,i)=>u.sq===sq&&!u.surgeReaction&&u.halt&&u.halt!==old[i]&&Math.hypot(u.x-u.halt.x,u.y-u.halt.y)<.08),'recovered squad should dress new formation')
 const settled=men.map(u=>[u.x,u.y])
 for(let i=0;i<20;i++)w.step()
 assert.deepEqual(men.map(u=>[u.x,u.y]),settled,'reformed squad jitters')
}
console.log('Pass: overlapping game hits do not extend recovery; actual specialist squad reforms and settles')
