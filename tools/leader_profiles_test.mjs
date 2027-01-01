import assert from 'node:assert/strict'
import {heroModels,heroIdentities,knownHero,dealHeroes,openingHero,replacementHero,completedHeroIdentity} from '../engine/heroes.mjs'
const local={localPlaytestRulesVersion:1,mode:0,heroChoice:true}
const shared={sharedRulesVersion:2,sharedRules:8,mode:0,code:'TEST'}
const random=()=>()=>.95
const players=Array.from({length:heroIdentities.length},(_,id)=>({id}))
assert.equal(heroModels.length,37)
assert.equal(heroIdentities.length,109)
for(const id of [226,1000,1049,1001.5,'1001',2000,2025])assert(!knownHero(id))
for(const id of [2001,2024])assert(knownHero(id),'an invented hero is a known identity')
dealHeroes(players,1,random)
assert(players.every(p=>heroModels.includes(p.heroModel)))
for(const room of [local,shared]){
 dealHeroes(players,1,random,room)
 assert.deepEqual(new Set(players.map(p=>p.heroModel)),new Set(heroIdentities))
}
openingHero(players,{...shared,openingHeroChoices:players.map((_,i)=>i<2?1001:-1)})
assert.equal(players[0].heroModel,1001)
assert.equal(new Set(players.map(p=>p.heroModel)).size,109)
const world={room:local,players:[{id:0,heroModel:190},{id:1,heroModel:1002}]}
const localPlayer=world.players[0]
const site={k:'hq',i:0,hp:1}
openingHero(world.players,{...local,startingHero:1004})
assert.equal(localPlayer.heroModel,1004)
assert(!replacementHero(world,localPlayer,site,1002))
completedHeroIdentity(world,localPlayer,site,{k:'president',heroModel:1048})
assert.equal(localPlayer.heroModel,1048)
// An invented hero replaces a portrait leader the same way.
completedHeroIdentity(world,localPlayer,site,{k:'president',heroModel:2003})
assert.equal(localPlayer.heroModel,2003)
console.log('Pass: 109 identity draw with 24 invented heroes, legacy pool, shared duplicates, starting and replacement portraits')
