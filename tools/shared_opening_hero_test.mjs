// Opening identity only. No hero stats, powers, combat, assets or new
// replacement behavior. Exhaustive known roster IDs and all seat counts.
import assert from 'node:assert/strict'
import {World,rng} from '../engine/sim.mjs'
import {heroModels,dealHeroes,openingHero,openingSharedHeroes,sharedOpeningHeroes,knownOpeningChoice,validOpeningVector,heroChoiceRoom} from '../engine/heroes.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const seed=724,ids=players=>players.map(p=>p.heroModel),room={code:'ROOM',mode:0,sharedRulesVersion:2,sharedRules:8}
assert.equal(heroModels.length,37);assert(new Set(heroModels).size===37)
for(const bad of [undefined,null,false,true,'189',188,226,189.5,NaN,Infinity])assert(!knownOpeningChoice(bad))
assert(knownOpeningChoice(-1));for(const id of heroModels)assert(knownOpeningChoice(id))
let cases=0
for(let n=2;n<=12;n++){
 const players=Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:i%4,bot:i>Math.max(1,n-3)}))
 const seeded=players.map(p=>({...p}));dealHeroes(seeded,seed,rng);const original=ids(seeded)
 const random=players.map(()=>-1)
 const apply=choices=>{const copy=seeded.map(p=>({...p}));openingSharedHeroes(copy,{...room,openingHeroChoices:choices});assert.equal(new Set(ids(copy)).size,n);return ids(copy)}
 assert.deepEqual(apply(random),original)
 for(const id of heroModels){
  const choices=random.slice();choices[0]=id
  const result=apply(choices),expected=original.slice(),other=expected.indexOf(id)
  if(other>0)expected[other]=expected[0];expected[0]=id
  assert.deepEqual(result,expected)
  choices[1]=id;assert.deepEqual(apply(choices),expected,'duplicate lower authenticated seat wins and no second reassignment');cases+=2
 }
 const swap=random.slice();swap[0]=original[1];swap[1]=original[0]
 assert.deepEqual(apply(swap),[original[1],original[0],...original.slice(2)])
 // All 2–12 human seats can choose a different exact ID with no duplicates.
 const all=players.map(p=>({...p,bot:false})),allSeed=all.map(p=>({...p}));dealHeroes(allSeed,seed,rng)
 const choices=heroModels.slice(0,n).reverse();openingSharedHeroes(allSeed,{...room,openingHeroChoices:choices});assert.deepEqual(ids(allSeed),choices)
 // Invalid raw vectors cannot change a passive seeded World.
 for(const bad of [[],null,[...random,189],random.map((v,i)=>i===0?'189':v),random.map((v,i)=>i===0?999:v),Array(n)])assert.deepEqual(apply(bad),original)
 if(players.at(-1).bot){const bad=random.slice();bad[n-1]=189;assert(!validOpeningVector(players,bad));assert.deepEqual(apply(bad),original)}
 for(const denied of [{code:''},{sharedRulesVersion:1},{sharedRules:7},{mode:1},{watch:true},{scenario:{}},{city:true},{front:true}]){
  const copy=seeded.map(p=>({...p}));openingHero(copy,{...room,openingHeroChoices:swap,...denied});assert.deepEqual(ids(copy),original)
 }
}
for(const n of [2,4,12]){
 const players=Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:i%4,bot:i>1})),base={players,map:0,size:0,seed,mode:0,peace:true,code:'ROOM'}
 const dealt=players.map(()=>({}));dealHeroes(dealt,seed,rng,{...base,...room})
 const plain=ids(dealt),random=players.map(()=>-1),same=new World({...base,...room,openingHeroChoices:random})
 assert.deepEqual(ids(same.players),plain);assert(!heroChoiceRoom(same.room),'Online opening never enables local replacement')
 const choices=random.slice();choices[0]=plain[1];choices[1]=plain[1]
 const chosen=new World({...base,...room,openingHeroChoices:choices})
 assert.deepEqual(ids(chosen.players),[plain[1],plain[0],...plain.slice(2)])
 for(const copy of [clone(chosen),decode(encode(chosen))]){assert.deepEqual(ids(copy.players),ids(chosen.players));assert.deepEqual(copy.room.openingHeroChoices,choices)}
 // Passive existing paid HQ recruitment keeps ordinary identity behavior;
 // no replacement simulation or death event is introduced.
 const p=chosen.players[0],hq=p.hq,start=chosen.owned.find(u=>u.i===0&&u.k==='president'),identity=p.heroModel
 chosen.owned=chosen.owned.filter(u=>u!==start);chosen.objs=chosen.objs.filter(u=>u!==start);delete chosen.ids[start.id];chosen.recount();p.stock=[10000,10000,10000,10000,10000]
 chosen.command(0,{kind:'train',what:'president',ids:[hq.id],target:0,x:0,y:0,heroModel:heroModels.find(id=>!ids(chosen.players).includes(id))})
 assert.equal(hq.q.length,1);assert(!Object.hasOwn(hq.q[0],'heroModel'));assert.equal(p.heroModel,identity)
}
console.log('Pass: '+cases+' exhaustive stable ID and duplicate choices across 2–12 seats, all random parity, swaps/chains, strict invalid/bot/legacy guards, actual 2/4/12 World identity and saved/copied vector, unchanged ordinary online HQ receipt')
