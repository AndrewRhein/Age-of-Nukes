import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {damage} from '../engine/dispatch.mjs'
import {common,report,delivery,step,tree} from '../engine/battle_powers.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'

const w=new World({map:0,seed:12,players:[{civ:0},{civ:1}]})
const [p,q]=w.players
const {x,y}=p.origin
const vis=new Uint8Array(w.n*w.n)
const view=()=>report(w,p,vis,false).battleBook
const order=(what,a=x,b=y)=>w.command(0,{kind:'up',what:'pp'+what,x:a*100,y:b*100,ids:[]})
assert.equal(tree(q),common)
assert.equal(view().points,5)
assert(!order('+raid'))
assert(!order('!heal'))
assert(order('+heal'))
assert(!order('+heal'))
assert(!order('+fury'))
assert.equal(view().points,0)
delivery(w,p,450)
assert.equal(view().points,1)
w.tick=300
assert.equal(view().points,2)
p.record.damage=600
assert.equal(view().points,3)
assert(!order('!heal'))
const rifle=w.add(0,'rifle',x+1,y),enemy=w.add(1,'tank',x+1,y+1)
w.recount()
rifle.hp=1
assert(!order('!heal',q.origin.x,q.origin.y))
assert(!order('!heal',NaN,y))
assert.equal(p.battleBook.ready.heal,0)
assert(order('!heal'))
assert.equal(rifle.hp,1+rifle.max*.4)
assert(!order('!heal'))
assert.equal(report(w,q,vis,false).battleEvents.length,0)
assert.equal(report(w,q,vis,true).battleBook,undefined)
p.record.damage=60000
for(const k of ['labor','fury','shield','bolt','raid','renew','tempest'])assert(order('+'+k))
assert(order('!labor'))
assert(w.active.some(u=>u.k==='worker'&&u.i===0&&u.battleLabor===w.tick+350))
w.fire(rifle,enemy)
const baseline=w.hits.at(-1).power
rifle.cd=0
assert(order('!fury'))
w.fire(rifle,enemy)
assert(Math.abs(w.hits.at(-1).power-baseline*1.35)<1e-8)
assert(order('!renew'))
assert.equal(rifle.hp,rifle.max)
assert(order('!shield'))
damage(w,rifle,10,1,enemy.id)
assert.equal(rifle.hp,rifle.max-6)
assert(order('!bolt'))
const before=enemy.hp
w.tick++;step(w)
assert.equal(enemy.hp,before)
w.tick++;step(w)
assert(enemy.hp<before)
assert(order('!raid'))
assert.equal(w.battleEvents.at(-1).hits.length,6)
assert(order('!tempest'))
assert.equal(w.battleEvents.at(-1).hits.length,7)
for(const game of [clone(w),decode(encode(w)),w]){
 for(let i=0;i<65;i++){game.tick++;step(game)}
 assert(game.ids[enemy.id].hp<=0)
 assert.equal(game.ids[rifle.id].hp,rifle.max-6)
 assert.equal(game.battleEvents.length,0)
 assert.equal(game.players[0].battleBook.ready.raid,1302)
}
w.tick=1200
assert(order('!heal'))
p.dead=true
assert(!order('!fury'))
console.log('Pass: shared powers, earnings, prerequisites, vision, buffs, delayed hits, friendly fire, cooldowns, saves and replay cloning')
