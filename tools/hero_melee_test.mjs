// Fictional basic attack for all existing game hero appearances. Actual match
// commands, independent ability timer, save/clone and desktop entry point.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {heroModels} from '../engine/heroes.mjs'
import {attackCooldown,heroMeleeTarget} from '../engine/hero_melee.mjs'
import {heroStatus,damage} from '../engine/dispatch.mjs'
import {mentoring} from '../engine/hero_leadership.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {scenarioRoom,FORMAT,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
import * as frontier from '../engine/frontier.mjs'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const setup={map:0,seed:72,size:0,mode:0,players:[{name:'A',civ:3},{name:'B',civ:3}],peace:true,era:0,resources:2,reveal:2}
const make=()=>{
 const w=new World(setup,true),[p,q]=w.players,hero=w.owned.find(u=>u.i===0&&u.k==='president'),other=w.owned.find(u=>u.i===1&&u.k==='president')
 w.owned=[p.hq,q.hq,hero,other];w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.wild=[];w.cliffs=[];w.land.fill(1);w.terrain.fill(3);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const s of [p.hq,q.hq])w.footprint(s,j=>w.block[j]=s.id)
 hero.x=60.5;hero.y=60.5;other.x=140.5;other.y=140.5;hero.stance='defensive';other.stance='passive';w.layoutChanged();w.recount();return {w,p,q,hero,other}
}
const cmd=(w,u,k,target,x=target?.x??0,y=target?.y??0)=>w.command(u.i,{kind:k,what:k==='go'?'line':k==='up'?'airstrike':'',ids:[u.id],x:Math.round(x*100),y:Math.round(y*100),target:target?.id??0,queue:false,attack:false})
const until=(w,check,max=300,along=()=>{})=>{for(let i=0;i<max&&!check();i++){w.step();along()}assert(check(),'Hero order did not complete')}
const contact=(w,h,u)=>{u.x=h.x+h.radius+u.radius+.012;u.y=h.y}
assert(types.president.melee&&types.president.damage===8&&types.president.delay===12&&types.president.hero)
assert(heroMeleeTarget('worker')&&heroMeleeTarget('president')&&heroMeleeTarget('rifle')&&!heroMeleeTarget('lightTank')&&!heroMeleeTarget('fighter')&&!heroMeleeTarget('repair'))
{
 // A normal scene opening needs no research and all 37 stable appearance
 // IDs share the same real unit definition. No replacement/spawn-all gimmick.
 const {w,p,hero}=make();assert.equal(p.era,0);assert.equal(hero.stance,'defensive')
 const foe=w.add(1,'worker',64.5,60.5);foe.stance='passive';w.recount()
 assert(w.can(hero,foe));assert.equal(heroMeleeTarget('worker'),true)
 const hp=foe.hp;w.fire(hero,foe);assert.equal(foe.hp,hp,'Attack landed outside contact')
 cmd(w,hero,'go',foe);assert.equal(hero.job,'attack')
 until(w,()=>foe.hp<hp,200)
 assert.equal(hp-foe.hp,types.president.damage);assert(hero.x>60.5&&w.gap(hero,foe)<=w.meleeReach(hero,foe)+.00001)
 const first=w.tick,ready=hero.heroMeleeReady;assert.equal(ready,first+types.president.delay);assert.equal(hero.cd,0)
 // A basic attack must not consume the existing separate hero-power timer.
 // Cast at an unrelated map point through its normal game command.
 cmd(w,hero,'up',null,hero.x,hero.y+8);assert(hero.cd>0&&p.strikeReady>w.tick);assert.equal(hero.heroMeleeReady,ready)
 const one=foe.hp
 // Save a real active contact fight while its hero ability has its own
 // recharge. Follow two copies until the next ordinary attack.
 const saved=decode(encode(w)),copied=clone(w)
 const summary=x=>[x.tick,x.ids[hero.id].heroMeleeReady,x.ids[hero.id].cd,x.players[0].strikeReady,x.ids[foe.id]?.hp,x.ids[hero.id].job]
 assert.deepEqual(summary(saved),summary(w));assert.deepEqual(summary(copied),summary(w))
 until(w,()=>foe.hp<one,60,()=>{saved.step();copied.step();assert.deepEqual(summary(saved),summary(w));assert.deepEqual(summary(copied),summary(w))})
 assert.equal(w.tick-first,types.president.delay);assert.equal(one-foe.hp,types.president.damage);assert(hero.cd>0);assert(heroStatus(w,0).cd>0)
 // Stop and ordinary movement still replace the explicit melee order.
 cmd(w,hero,'stop');assert.equal(hero.job,'idle')
 cmd(w,hero,'go',null,hero.x-4,hero.y);assert.equal(hero.job,'move');assert(!hero.target)
}
{
 const {w,p,hero}=make(),enemy=w.add(1,'worker',61.5,60.5),friendly=w.add(0,'worker',61.5,61.5),armor=w.add(1,'lightTank',61.5,59.5),air=w.add(1,'fighter',62,62),ship=w.add(1,'boat',64,64),site=w.add(1,'home',70,70)
 w.recount();contact(w,hero,enemy)
 for(const t of [friendly,armor,air,ship,site]){
  const hp=t.hp;assert(!w.can(hero,t),t.k+' invalid hero target');w.fire(hero,t);assert.equal(t.hp,hp)
 }
 // Every roster identity uses exactly the same unarmed game unit, and
 // ordinary firearms research must not accidentally boost basic melee.
 p.tech.guns=true
 for(const id of heroModels){
  p.heroModel=id;enemy.hp=enemy.max;hero.heroMeleeReady=w.tick
  w.fire(hero,enemy);assert.equal(enemy.max-enemy.hp,types.president.damage,'Different damage for identity '+id)
 }
 assert.equal(p.heroModel,heroModels.at(-1));assert.equal(attackCooldown(w,hero),types.president.delay)
 assert(!mentoring(w,hero),'A hero actively landing basic hits must not grant resting leadership')
 const hp=enemy.hp;w.fire(hero,enemy);assert.equal(enemy.hp,hp,'Multiple same-tick basic attacks')
 w.godMode(p,true);w.fire(hero,enemy);assert.equal(enemy.hp,hp,'God mode should not invent instant basic attack spam');w.godMode(p,false)
 hero.inside=p.hq.id;hero.heroMeleeReady=w.tick;w.fire(hero,enemy);assert.equal(enemy.hp,hp,'Aboard hero attacked');hero.inside=0
 // Real damage credit and usual death cleanup, then an existing paid
 // replacement order. Hero model and prior power readiness stay with seat.
 p.stock.fill(2500);p.strikeReady=w.tick+500;const identity=p.heroModel
 damage(w,hero,hero.hp+1,1,enemy.id);w.step();assert(!w.ids[hero.id]);assert.equal(heroStatus(w,0).status,'lost')
 w.command(0,{kind:'train',what:'president',ids:[p.hq.id],x:0,y:0,target:0})
 assert.equal(p.hq.q[0].k,'president')
 until(w,()=>w.owned.some(o=>o.i===0&&o.k==='president'&&o.hp>0),400)
 const replacement=w.owned.find(o=>o.i===0&&o.k==='president')
 assert.equal(p.heroModel,identity);assert.equal(attackCooldown(w,replacement),0);assert(replacement.cd>0,'Replacement erased ordinary power timer')
}
{
 const {w,p,hero}=make();hero.cd=300;p.strikeReady=w.tick+300
 const wolf={id:98765,k:'wolf',x:hero.x+.5,y:hero.y,hp:75,max:75,home:0,angle:0,move:false,next:0}
 w.wild=[wolf];hero.job='hunt';hero.quarry=wolf.id
 frontier.hunt(w,hero,types.president);assert.equal(wolf.hp,75-types.president.damage)
 const hp=wolf.hp;frontier.hunt(w,hero,types.president);assert.equal(wolf.hp,hp);assert.equal(hero.cd,300)
 assert.equal(attackCooldown(w,hero),types.president.delay)
 // A neutral wildlife contact shares only the basic attack timer; no
 // free extra combat action and no effect on a reusable hero power.
 assert.equal(p.strikeReady,w.tick+300)
}
// Actual desktop bridge attack command in a controlled, standard authored
// opening with an existing hero and a nearby opponent. The local UI sends
// the same Go/target command as in a normal game; no staged simulation RPC.
const scenario={format:FORMAT,version:3,name:'Basic hero contact',description:'Test ordinary hero command and contact.',tags:[],template:{map:'heartland',size:'small',seed:21,kind:'blank',opening:'standard',fairStarts:false},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2},seats:Array.from({length:2},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i],team:i+1,color:i,bot:false,stock:null,era:null,start:i===0?[40,40]:[140,140]})),terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
const opening=new World(scenarioRoom(scenario)),lead=opening.owned.find(u=>u.i===0&&u.k==='president')
let target=null
for(const [dx,dy] of [[9,6],[10,4],[8,8],[11,0],[-10,7],[5,10]]){
 const s=structuredClone(scenario);s.units=[[1,'rifle',Math.floor(lead.x+dx),Math.floor(lead.y+dy),1]]
 try{const trial=new World(scenarioRoom(s));const enemy=trial.owned.find(u=>u.i===1&&u.k==='rifle'&&Math.floor(u.x)===s.units[0][2]&&Math.floor(u.y)===s.units[0][3]&&trial.gap(trial.players[0].hq,u)>types.hq.range+1);if(enemy){target=s;break}}catch{}
}
assert(target,'Could not create legal nearby authored opponent')
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'hero-melee'],{stdio:'inherit'}),timer=setTimeout(()=>{child.kill();throw Error('Hero melee desktop bridge timed out')},30000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const x=JSON.parse(m.value);assert(!x.error,x.error);if(check(x))return x}}
 await read(x=>x.token==='hero-melee');send({op:'scenario_play',scenario:target,watch:false,seat:0,requestId:1})
 await read(x=>x.init);send({op:'speed',speed:2,pause:true})
 let snapshot=await read(x=>x.pause&&x.units),h=snapshot.units.find(u=>u[2]===0&&u[1]==='president'),v=snapshot.units.find(u=>u[2]===1&&u[1]==='rifle'&&Math.hypot(u[3]-h[3],u[4]-h[4])<14)
 assert(h&&v,'Missing actual nearby bridge opponent');assert.equal(snapshot.era,0)
 const hp=v[7]
 // Pause immediately, disable incidental starting-unit acquisition, and
 // then issue the actual hero order. No other unit should supply the hit.
 const others=snapshot.units.filter(u=>u[2]===0&&u[0]!==h[0]&&u[1]!=='hq').map(u=>u[0])
 send({op:'command',data:{kind:'up',what:'passive',ids:others,x:0,y:0,target:0}})
 send({op:'command',data:{kind:'stop',what:'',ids:others,x:0,y:0,target:0}})
 send({op:'command',data:{kind:'go' ,what:'line',ids:[h[0]],x:Math.round(v[3]*100),y:Math.round(v[4]*100),target:v[0]}})
 snapshot=await read(x=>x.units?.some(u=>u[0]===h[0]&&u[15]==='attack'));assert.equal(snapshot.hero.cd,0)
 send({op:'speed',speed:2,pause:false})
 snapshot=await read(x=>x.units?.some(u=>u[0]===v[0]&&u[7]<hp)&&x.units.some(u=>u[0]===h[0]&&u[16]>0));assert.equal(snapshot.hero.cd,0)
 socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: opening hero basic contact across all 37 identities, ordinary approach/target/Stop, true independent attack and ability timers, wildlife contact, target/ownership/aboard guards, God/basic cooldown, save/clone, real hero death and paid replacement, actual desktop attack order')
