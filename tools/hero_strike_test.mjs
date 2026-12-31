import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {callStrike} from '../engine/frontier.mjs'
import {STRIKE_COOLDOWN,strikeRemaining} from '../engine/hero_power_status.mjs'
import {heroMeleeTarget} from '../engine/hero_melee.mjs'

const w=new World({players:[{name:'Blue',civ:1},{name:'Red',civ:2}],map:0,seed:194},true)
const p=w.players[0]
const hero=w.owned.find(u=>u.i===p.id&&u.k==='president')
assert(hero,'the opening player should receive the field hero')
assert.equal(heroMeleeTarget('rifle'),false,'the hero has no basic attack')
const target={x:hero.x+1,y:hero.y}
const before=w.owned.length
assert.equal(callStrike(w,hero,target.x,target.y),true,'a point in personal sight should launch the power')
const bombers=w.owned.filter(u=>u.i===p.id&&u.k==='heavyBomber'&&u.support)
assert.equal(bombers.length,2,'the power launches two heavy bombers')
assert.equal(hero.cd,STRIKE_COOLDOWN,'the hero stores the 45-second cooldown')
assert.equal(p.strikeReady,w.tick+STRIKE_COOLDOWN,'the player readiness clock matches the hero')
assert.equal(strikeRemaining(w,p,hero),STRIKE_COOLDOWN)
assert.equal(callStrike(w,hero,target.x,target.y),false,'a second cast is blocked during cooldown')
assert.equal(w.owned.length,before+2,'a blocked cast cannot add another sortie')
assert(bombers.every(u=>u.skyTick===w.tick),'both bombers enter from the sky on the cast tick')
console.log('Pass: hero strike launches two sky-entry bombers, has no basic attack, and recharges in 45 seconds')
