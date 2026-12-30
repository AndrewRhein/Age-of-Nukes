// Deterministic in-game match calibration: actual normal AI, no injected
// damage, stock or orders. Reports cumulative opponent HP removed rather
// than wall time or visual snapshots of a battle.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {common,DAMAGE_PER_POINT,report} from '../engine/battle_powers.mjs'
const suite=[{seed:41,map:0,era:0,resources:1},{seed:123,map:0,era:1,resources:2}]
const minutes=Number(process.argv[2]||20)
assert(Number.isInteger(minutes)&&minutes>=1&&minutes<=40)
const visFor=w=>new Uint8Array(w.n*w.n)
const only=process.argv[3]===undefined?null:Number(process.argv[3])
assert(only===null||only===41||only===123)
for(const c of suite.filter(c=>only===null||c.seed===only)){
 const w=new World({mode:0,watch:true,players:[{name:'A',civ:0,bot:true},{name:'B',civ:1,bot:true}],size:0,pop:200,peace:false,hard:false,victory:'conquest',...c})
 const vis=visFor(w),maxCost=Object.values(common).reduce((n,p)=>n+p.cost,0)
 function sample(){
  return {seed:c.seed,era:c.era,resources:c.resources,minutes:w.tick/600,ended:w.win!==-1,damagePerPoint:DAMAGE_PER_POINT,fullTreeCost:maxCost,seats:w.players.map(p=>{
   const r=report(w,p,vis,false).battleBook
   const earned=Math.floor(p.record.damage/DAMAGE_PER_POINT),spent=p.battleBook?.spent||0
   assert.equal(r.points+spent,earned)
   return {damage:Math.round(p.record.damage),earned,points:r.points,spent,learned:Object.keys(r.ready),used:p.used,era:p.era}
  })}
 }
 console.log(JSON.stringify(sample()))
 while(w.tick<minutes*600&&w.win===-1){w.step();if(w.tick%1800===0)console.log(JSON.stringify(sample()))}
 if(w.tick%1800!==0)console.log(JSON.stringify(sample()))
}
