// Real fights for the hand-to-hand squads, on an open arena.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {land} from '../engine/ballistics.mjs'
export const arena=(seed=3,civs=[1,1])=>{
 const w=new World({players:civs.map(civ=>({civ,bot:false})),seed,map:0},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.recount()
 return w
}
export const squad=(w,i,k,x,y,stance='defensive')=>{
 const sq=w.newSquad(),count=types[k].squad
 return Array.from({length:count},(_,j)=>Object.assign(w.add(i,k,x+Math.floor(j/5)*.65*(i?1:-1),y+(j%5)*.65),{sq,squadCapacity:count,stance}))
}
const order=(w,men,x,y,target=0,attack=false)=>w.command(men[0].i,{kind:'go',what:'unit',ids:[...new Set(men.map(u=>-u.sq))],x:Math.round(x*100),y:Math.round(y*100),target,attack,queue:false})
const run=(w,n)=>{while(n--)w.step()}
const hp=m=>Math.round(m.reduce((n,u)=>n+Math.max(0,u.hp),0)),live=m=>m.filter(u=>u.hp>0).length
const cost=k=>types[k].cost.reduce((a,b)=>a+b,0)
const ALL=['raider','breacher','gurkha','legion','shield','samurai','warDog']
// An attack-move at one rifle squad, price for price as near as whole squads allow.
for(const k of ALL){
 const out={}
 for(const gap of [1,8]){
  const w=arena(),n=Math.max(1,Math.round(cost('rifle')/cost(k))),a=[],b=squad(w,1,'rifle',90+gap,90)
  for(let j=0;j<n;j++)a.push(...squad(w,0,k,90,90+j*2.6-(n-1)*1.3))
  w.recount();order(w,a,90+gap,91.3,0,true)
  let t=0,down=0,stuck=0
  for(;t<600&&live(a)&&live(b);t++){w.step();down+=b.filter(u=>u.surgeReaction?.start===w.tick-1).length}
  assert(!live(a)||!live(b),k+' fight never ended')
  out[gap]={won:live(a)>0,left:hp(a),foe:hp(b),down}
  console.log(`${n} ${k} squad(s), price ${cost(k)*n}, against 1 rifle squad, price ${cost('rifle')}, from ${gap}: ${live(a)}/${a.length} and ${live(b)}/${b.length} left after ${t} ticks, ${down} knocked down`)
 }
 if(['raider','gurkha','samurai','shield'].includes(k))assert(out[1].won,k+' must win in contact')
 if(k==='raider')assert(!out[8].won,'raiders in the open lose to rifles')
 assert.equal(out[1].down>0,['samurai','breacher','legion'].includes(k),k+' knock-downs')
}
// The attackers spread over a squad ordered by one of its members.
{
 const w=arena(),a=squad(w,0,'raider',90,90),b=squad(w,1,'rifle',96,90)
 for(const u of b){u.stance='passive';u.hp=u.max=5000}
 w.recount();order(w,a,b[7].x,b[7].y,b[7].id)
 run(w,45);const from=w.tick,hit=new Set();let swings=0
 for(let n=0;n<40;n++){w.step();swings+=w.fx.filter(f=>f.k==='raider'&&f.t===w.tick-1).length}
 for(const u of b)if(u.hp<u.max)hit.add(u.id)
 assert(hit.size>=4,'only '+hit.size+' targets');assert(a.filter(u=>u.fired>from).length>=7,'queueing')
 console.log(`Ordered at one rifleman: ${a.filter(u=>u.fired>from).length}/8 raiders swinging, ${hit.size} targets`)
}
// Idle troops see and charge; a faster bait does not lead them away.
{
 const w=arena(),a=squad(w,0,'gurkha',90,90,'aggressive'),b=w.add(1,'rifle',98,90);b.stance='passive';w.recount();run(w,60)
 assert(b.hp<=0,'idle gurkhas ignored a rifleman at 8')
 const bait=w.add(1,'humvee',96,90);bait.stance='passive';w.recount()
 w.command(1,{kind:'go',what:'unit',ids:[bait.id],x:14000,y:9000,target:0,attack:false,queue:false})
 let far=0;for(let n=0;n<400;n++){w.step();far=Math.max(far,...a.map(u=>u.x-90))}
 assert(far<24,'chased '+far);assert(a.every(u=>Math.abs(u.x-96)<9),'not back')
 console.log('Idle squad charges what it sees and gives up a chase after '+far.toFixed(1)+' tiles')
}
// Structures, and a wall in the way.
for(const k of ['breacher','legion','raider']){
 const w=arena(),a=squad(w,0,k,90,90),h=w.add(1,'home',97,91);w.layoutChanged();w.recount();const was=h.hp
 order(w,a,h.x,h.y,h.id);run(w,150)
 const dealt=was-Math.max(0,h.hp);assert(dealt>0&&a.every(u=>u.fired),k+' at a house')
 const v=arena(),c=squad(v,0,k,90,90),walls=[]
 for(let y=84;y<99;y++)walls.push(v.add(1,'reinforced',95.5,y+.5))
 v.layoutChanged();v.recount();const one=walls[7],full=one.hp
 order(v,c,one.x,one.y,one.id)
 for(let n=0;n<120;n++){v.step();assert(one.hp<=0||c.every(u=>u.x<95.01||Math.abs(u.y-91.5)>7.4||v.block[Math.floor(u.x)+v.n*Math.floor(u.y)]===0),'inside a wall')}
 assert(one.hp<full,k+' at a wall')
 console.log(k+': '+Math.round(dealt)+' to a house and '+Math.round(full-Math.max(0,one.hp))+'/'+full+' to one wall section')
}
// Dogs run straight through woods that stop a raider.
{
 const time=k=>{
  const w=arena(),a=squad(w,0,k,90,90),foe=w.add(1,'rifle',102,91.3)
  for(let y=70;y<112;y++)for(let x=94;x<98;x++)w.add(-1,'tree',x+.5,y+.5)
  for(const o of w.objs)if(o.k==='tree'){o.r=1;o.stock=100}
  foe.stance='passive';foe.hp=foe.max=9000;w.layoutChanged();w.recount();order(w,a,foe.x,foe.y,foe.id)
  let n=0;while(n<300&&foe.hp===foe.max){w.step();n++}
  return n
 }
 const dog=time('warDog'),man=time('raider');assert(dog<60&&dog*2<man,dog+' '+man)
 console.log('Through woods: dogs bite after '+dog+' ticks, raiders '+(man===300?'not within 300 (known: squads can hold at a wide wood)':'after '+man))
}
// The shield: half from the front, all of it from behind, nothing off a shell.
{
 const w=arena(),s=w.add(0,'shield',90,90);s.angle=0;w.recount()
 const take=(k,x)=>{const u=w.add(1,k,x,90),hp=s.hp;land(w,{u,i:1,k,target:s,power:20});return hp-s.hp}
 assert.deepEqual([take('rifle',95),take('mg',95),take('rifle',85),take('rocket',95)],[10,10,20,20])
}
console.log('Pass: melee squads close, spread, charge, floor, hold shields and come home')
