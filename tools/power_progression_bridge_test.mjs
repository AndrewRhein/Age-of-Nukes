// Desktop-facing ordinary progression. No direct score injection or cheat
// while the normal attack happens; use a real opening army and orders.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {DAMAGE_PER_POINT,common} from '../engine/battle_powers.mjs'
import {STRIKE_COOLDOWN} from '../engine/hero_power_status.mjs'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'power-progression-bridge'],{stdio:'inherit'})
let last,phase='connect'
const timer=setTimeout(()=>{child.kill();throw Error(`Power progression bridge timed out at ${phase}; ${JSON.stringify({tick:last?.tick,book:last?.battleBook,hero:last?.hero,note:last?.note})}`)},90000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const v=JSON.parse(m.value);assert(!v.error,v.error);if(v.units)last=v;if(check(v))return v}}
 const cmd=(kind,what,ids=[],x=0,y=0,target=0,attack=false)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),target,queue:false,attack}})
 await read(p=>p.token==='power-progression-bridge')
 send({op:'solo',count:2,civ:0,name:'Ordinary powers bridge',map:0,seed:198,level:0,size:0,reveal:2,resources:2,era:1})
 await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 let f=await read(p=>p.pause&&p.units),book=f.battleBook
 assert(!f.god&&!book.unlimited);assert.equal(book.points,0);assert.equal(book.damageToNext,DAMAGE_PER_POINT)
 assert.equal(book.damagePerPoint,DAMAGE_PER_POINT)
 for(const [k,d] of Object.entries(common))assert.equal(book.powers[k].cd,d.cd)
 phase='initial locked tree'
 cmd('up','pp+heal');f=await read(p=>p.pause&&p.units&&p.note?.includes('power points and prerequisites'));assert.deepEqual(Object.keys(f.battleBook.ready),[])
 const home=f.units.find(u=>u[2]===0&&u[1]==='hq'),enemy=f.units.find(u=>u[2]===1&&u[1]==='hq'),hero=f.units.find(u=>u[2]===0&&u[1]==='president')
 const troops=f.units.filter(u=>u[2]===0&&u[1]==='rifle');assert(home&&enemy&&hero&&troops.length)
 // Start ordinary combat through the real army order. The test has two
 // independent assertions: damage earns progress, and a support power
 // recharges normally. Keep the now-melee-capable hero at its own base;
 // using the same actor to approach the enemy made the test lose its hero
 // in otherwise healthy matches after the infantry roster changes.
 phase='normal combat'
 cmd('up','passive',[hero[0]])
 cmd('stop','',[hero[0]])
 cmd('go','line',troops.map(u=>u[0]),enemy[3],enemy[4],enemy[0],true)
 send({op:'speed',speed:2,pause:false})
 f=await read(p=>p.units&&(p.battleBook?.progress>0||p.battleBook?.points>0))
 const damageBook=f.battleBook;assert(damageBook.damageToNext<DAMAGE_PER_POINT||damageBook.points>0)
 assert(!damageBook.unlimited)
 phase='hero use and actual damage'
 send({op:'speed',speed:2,pause:true});f=await read(p=>p.pause&&p.units)
 const safeHero=f.units.find(u=>u[0]===hero[0]);assert(safeHero,'Hero lost despite passive home stance')
 const sx=safeHero[3],sy=safeHero[4]
 cmd('up','airstrike',[hero[0]],sx,sy);f=await read(p=>p.hero?.cd>0&&p.units)
 assert(f.hero.cd<=STRIKE_COOLDOWN&&f.hero.cd>=STRIKE_COOLDOWN-15)
 assert(f.units.find(u=>u[0]===hero[0])[23]>400)
 const before=f.hero.cd
 cmd('up','airstrike',[hero[0]],sx,sy)
 f=await read(p=>p.hero?.cd>0&&p.hero.cd<=before&&p.units&&p.note?.includes('Ready in'))
 assert(f.units.filter(u=>u[2]===0&&u[1]==='heavyBomber').length<=2,'Ordinary hero cooldown accepted repeated action')
 console.log(JSON.stringify({damageOnlyPoints:damageBook.points,damageToNext:damageBook.damageToNext,heroRemaining:f.hero.cd,pointSize:damageBook.damagePerPoint}))
 phase='God toggle'
 send({op:'speed',speed:2,pause:true});f=await read(p=>p.pause&&p.units);const paid=f.battleBook.points,progress=f.battleBook.progress
 cmd('chat','/god');f=await read(p=>p.pause&&p.god&&p.units);assert(f.battleBook.unlimited&&Object.keys(f.battleBook.ready).length===21);assert.equal(f.hero.cd,0)
 cmd('chat','/god');f=await read(p=>p.pause&&!p.god&&p.units);assert(!f.battleBook.unlimited);assert.equal(f.battleBook.points,paid);assert.equal(f.battleBook.progress,progress);assert(f.hero.cd>0)
 socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: actual desktop ordinary combat, damage-derived progress, zero-cost-start denial, longer hero recharge and temporary God restoration')
