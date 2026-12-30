import assert from 'node:assert/strict'
import {World,T} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {brief,heroStatus} from '../engine/dispatch.mjs'
import {encode,decode} from '../engine/save.mjs'

const w=new World({players:[{name:'Blue',civ:1},{name:'Red',civ:2}],map:0,seed:194},true)
const p=w.players[0],q=w.players[1]
const hero=w.owned.find(u=>u.i===0&&u.k==='president')
const other=w.owned.find(u=>u.i===1&&u.k==='president')
const core=({leadership,workday,...status})=>status
assert.equal(brief(w,0).hero.leadership.level,1)
assert(brief(w,0).hero.leadership.active)
assert.deepEqual(brief(w,0).hero.workday,{remaining:0,cooldown:0,active:false,blocked:"Leadership level 2 required."})
const expected={status:'field',focus:hero.id,hp:hero.max,max:hero.max,cd:0}
assert.deepEqual(core(brief(w,0).hero),expected)
assert.equal(brief(w,1).hero.focus,other.id)
assert.notEqual(brief(w,1).hero.focus,hero.id)
hero.hp-=25.7
hero.cd=118
assert.deepEqual(core(heroStatus(w,0)),{...expected,hp:Math.ceil(hero.max-25.7),cd:118})

// The actual holder, not a hidden passenger ID, is the selectable unit.
const carrier=w.add(0,'apc',hero.x,hero.y),airlift=w.add(0,'airlift',hero.x,hero.y)
hero.inside=carrier.id
carrier.passengers.push(hero.id)
assert.equal(heroStatus(w,0).status,'aboard')
assert(!heroStatus(w,0).leadership.active)
assert.equal(heroStatus(w,0).workday.blocked,'Select your own field hero.')
assert.equal(heroStatus(w,0).focus,carrier.id)
carrier.inside=airlift.id
airlift.passengers.push(carrier.id)
assert.equal(heroStatus(w,0).focus,airlift.id)
assert.deepEqual(heroStatus(decode(encode(w)),0),heroStatus(w,0))
assert.equal(heroStatus(w,1).focus,other.id)
hero.inside=0
carrier.passengers.length=0
assert.equal(heroStatus(w,0).status,'field')
assert.equal(heroStatus(w,0).focus,hero.id)

// Lost/queued statuses must never select a rival HQ, reveal enemy cargo,
// or claim a retraining order exists after a destroyed headquarters.
hero.hp=0
assert.equal(heroStatus(w,0).workday.blocked,'Select your own field hero.')
assert.deepEqual(core(heroStatus(w,0)),{status:'lost',focus:p.hq.id})
p.hq.q.push({k:'worker',left:27},{k:'president',left:135})
assert.deepEqual(core(heroStatus(w,0)),{status:'training',focus:p.hq.id,remaining:162})
p.hq.q.shift()
p.hq.q[0].left=0
assert.deepEqual(core(heroStatus(w,0)),{status:'training',focus:p.hq.id,remaining:0})
p.hq.hp=0
assert.deepEqual(core(heroStatus(w,0)),{status:'lost',focus:0})
assert.equal(heroStatus(w,1).focus,other.id)
assert.notEqual(heroStatus(w,0).focus,q.hq.id)
console.log('Pass: own hero health and readiness, transport chains, save/rejoin, queued replacements and lost HQ')

// Real simulated-time regeneration, across nations and a live transport.
// Use separate distant openings to avoid unrelated combat or medic effects.
{
 const game=new World({players:[{civ:0},{civ:5}],map:0,seed:194},true)
 const [a,b]=game.players
 const blue=game.owned.find(u=>u.i===0&&u.k==='president')
 const red=game.owned.find(u=>u.i===1&&u.k==='president')
 const prophet=game.add(0,'prophet',a.hq.x+5,a.hq.y+3)
 const ordinary=game.add(0,'rifle',a.hq.x+6,a.hq.y+3)
 const apc=game.add(1,'apc',b.hq.x+5,b.hq.y+3)
 const dead=game.add(0,'president',a.hq.x+7,a.hq.y+3)
 blue.hp=blue.max*.4;red.hp=red.max-.5;prophet.hp=20;ordinary.hp=10;dead.hp=0
 red.inside=apc.id;apc.passengers.push(red.id)
 game.recount()
 const advance=(g,n)=>{while(n--)g.step()}
 advance(game,T-1)
 assert.equal(blue.hp,blue.max*.4,'No fractional wall-clock or premature game-second healing')
 assert.equal(prophet.hp,20)
 advance(game,1)
 assert.equal(blue.hp,blue.max*.41)
 assert.equal(red.hp,red.max,'Aboard hero heals, capped at full')
 assert.equal(prophet.hp,20+prophet.max*.01)
 assert.equal(ordinary.hp,10,'Ordinary infantry do not receive hero regeneration')
 assert.equal(game.ids[dead.id],undefined,'Dead hero cannot revive')
 assert.equal(heroStatus(game,0).hp,Math.ceil(blue.hp))
 advance(game,3)
 const copies=[game,clone(game),decode(encode(game))]
 for(const g of copies){
  advance(g,2*T-3)
  assert.equal(g.ids[blue.id].hp,blue.max*.43)
  assert.equal(g.ids[red.id].hp,red.max)
  assert.equal(g.ids[prophet.id].hp,20+3*prophet.max*.01)
 }
 console.log('Pass: 1% maximum hero HP per simulated second, transport, Prophet, cap, no resurrection or infantry buff, clone and save continuation')
}
