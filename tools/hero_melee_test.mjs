// Donald Trump is a non-combat leader. Every identity and civilization
// keeps the same local bomber strike, with no ordinary attack command.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {heroModels} from '../engine/heroes.mjs'
import {STRIKE_COOLDOWN,strikeRemaining} from '../engine/hero_power_status.mjs'
import {heroMeleeTarget} from '../engine/hero_melee.mjs'
import * as frontier from '../engine/frontier.mjs'

const base={map:0,seed:72,size:0,mode:0,peace:true,era:0,resources:2,reveal:2}
function make(civ=0){
 const w=new World({...base,players:[{name:'A',civ},{name:'B',civ:0}]},true)
 const p=w.players[0],hero=w.owned.find(u=>u.i===0&&u.k==='president')
 w.owned=w.owned.filter(u=>u.i===0&&['hq','president'].includes(u.k))
 w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.wild=[];w.cliffs=[];w.land.fill(1);w.terrain.fill(3);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const s of w.objs)w.footprint(s,j=>w.block[j]=s.id)
 hero.x=60.5;hero.y=60.5;hero.stance='defensive'
 w.layoutChanged();w.recount()
 return {w,p,hero}
}
function noBasicAttack(w,hero,target){
 const hp=target.hp
 assert.equal(w.can(hero,target),false,'Hero accepted an ordinary target')
 w.fire(hero,target)
 assert.equal(target.hp,hp,'Hero dealt basic attack damage')
}
assert(types.president.hero,'Hero lost its leader identity')
assert.equal(heroMeleeTarget('worker'),false,'Hero regained an ordinary contact target')
assert.equal(STRIKE_COOLDOWN,450,'Bomber strike is not a 45-second cooldown')

for(const civ of Array.from({length:11},(_,i)=>i)){
 const {w,p,hero}=make(civ)
 const foe=w.add(1,'worker',61.5,60.5);foe.stance='passive';w.recount()
 noBasicAttack(w,hero,foe)
 const target={x:hero.x+2,y:hero.y+1}
 assert(frontier.callStrike(w,hero,target.x,target.y),'Hero strike failed in civilization '+civ)
 assert.equal(hero.cd,STRIKE_COOLDOWN,'Hero cooldown missing in civilization '+civ)
 assert.equal(strikeRemaining(w,p,hero),STRIKE_COOLDOWN,'Hero readiness mismatch in civilization '+civ)
 const bombers=w.owned.filter(u=>u.i===0&&u.k==='heavyBomber'&&u.support)
 assert.equal(bombers.length,2,'Strike did not create two bombers in civilization '+civ)
 assert(bombers.every(u=>u.support.x===target.x&&u.support.y===target.y),'Bombers lost chosen strike point')
 assert.equal(frontier.callStrike(w,hero,target.x,target.y),false,'Cooldown did not block a second strike')
}

for(const id of heroModels){
 const {w,p,hero}=make(0);p.heroModel=id
 const foe=w.add(1,'rifle',61.5,60.5);foe.stance='passive';w.recount()
 noBasicAttack(w,hero,foe)
 assert.equal(p.heroModel,id,'Hero identity changed while testing '+id)
}

console.log('Pass: no basic hero attack across '+heroModels.length+' identities and 11 civilizations; two-bomber strike, own-vision target, 45-second recharge and cooldown guard')
