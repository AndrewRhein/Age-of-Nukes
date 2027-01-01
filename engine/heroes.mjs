import {sharedEnabled} from './shared_rules.mjs'

// Model numbers are stable across catalog reordering. Shared by the baker and simulation.
export const heroModels = Object.freeze([190,189,191,192,193,194,195,
  ...Array.from({length:30},(_,i)=>196+i)])

// Portrait identities have no bakeable player model. Keep heroModels stable.
// Invented characters by role (invented_heroes.gd names them) follow, from 2001.
export const inventedHeroes=Object.freeze(Array.from({length:10},(_,i)=>2001+i))
export const heroIdentities=Object.freeze([...heroModels,...Array.from({length:48},(_,i)=>1001+i),...inventedHeroes])

export function dealHeroes(players,seed,rng,room){
  const pool=room&&(heroChoiceRoom(room)||sharedOpeningHeroes(room))?heroIdentities:heroModels
  const random=rng(seed ^ 0x9e3779b9)
  const deck=[...pool]
  for(const p of players){
    if(!deck.length)deck.push(...pool)
    const i=Math.floor(random()*deck.length)
    p.heroModel=deck.splice(i,1)[0]
  }
}


// Explicit local Standard identity choice only. The common new-match
// rules validator alone supplies the versioned capability. No role, costs,
// effects, training timing or power data are defined here.
export const knownHero = id => Number.isInteger(id) && heroIdentities.includes(id)
export const heroChoiceRoom = room => room?.localPlaytestRulesVersion===1 && room.mode===0 && room.heroChoice===true && !room.code && !room.scenario &&
 !room.watch && !room.city && !room.conquest && !room.front && !room.stress

// Only the pre-start authenticated ordinary opening vector is eligible.
// It is independent of the local replacement receipt path below.
export const sharedOpeningHeroes=room=>sharedEnabled(room,'heroChoice')
export const knownOpeningChoice=id=>id===-1||knownHero(id)
export function validOpeningVector(players,choices){
 return Array.isArray(players)&&Array.isArray(choices)&&choices.length===players.length&&players.every((p,i)=>Object.hasOwn(choices,i)&&knownOpeningChoice(choices[i])&&(!p.bot||choices[i]===-1))
}
export function openingSharedHeroes(players,room){
 const choices=room.openingHeroChoices
 if(!sharedOpeningHeroes(room)||!validOpeningVector(players,choices))return
 const reserved=new Set()
 // Lower authenticated seat wins a duplicate. Later requests never steal
 // an identity assigned to an earlier winner; unchosen draws stay seeded.
 for(let i=0;i<players.length;i++){
  const id=choices[i]
  if(id===-1||reserved.has(id))continue
  reserved.add(id)
  const own=players[i],other=players.find((p,j)=>j!==i&&p.heroModel===id)
  if(other)other.heroModel=own.heroModel
  own.heroModel=id
 }
}
export function openingHero(players,room){
  if(sharedOpeningHeroes(room)){openingSharedHeroes(players,room);return}
  if(!heroChoiceRoom(room)||!knownHero(room.startingHero)||players[0]?.bot)return
  const own=players[0],other=players.find((p,i)=>i>0&&p.heroModel===room.startingHero)
  // Swap only the deal's chosen identity; every other draw stays exact.
  if(other)other.heroModel=own.heroModel
  own.heroModel=room.startingHero
}
export function availableHero(players,seat,id){
  return knownHero(id)&&players[seat]&&!players.some((p,i)=>i!==seat&&p.heroModel===id)
}
// Only the existing explicitly selected local hero choice gains an alternate
// civic producer. Receipt identity and ordinary global hero limit stay fixed.
export function localHeroRecruitment(world,player,site){
 return heroChoiceRoom(world.room)&&player?.id===0&&!player.bot&&!!site&&site.i===player.id&&
  site.hp>0&&!site.build&&!site.plan&&(site.k==='hq'||site.k==='townCenter')
}
export function replacementHero(world,player,site,id){
  return localHeroRecruitment(world,player,site)&&availableHero(world.players,player.id,id)
}
export function completedHeroIdentity(world,player,site,receipt){
  if(receipt?.k==='president'&&replacementHero(world,player,site,receipt.heroModel))
   player.heroModel=receipt.heroModel
}
