// Read-only developer benchmark: actual seeded local Peaceful Watch cities,
// same map/civ/seat/seed/opening for the original and personality matches.
// The market is shared, so transaction totals are match-wide, not attributed
// to a particular seat. No combat quality, FPS or universal improvement claim.
import {runCase} from './ai_quality_benchmark.mjs'
import {ECONOMY_NAMES} from '../engine/economic_personality.mjs'
import {pathToFileURL} from 'node:url'
export const cases=[
 {seats:2,map:0,seed:41,size:0,ticks:5000,era:1,resources:2,aiTarget:100},
 {seats:4,map:12,seed:123,size:1,ticks:4200,era:1,resources:2,aiTarget:100},
 {seats:12,map:13,seed:321,size:1,ticks:2500,era:1,resources:2,aiTarget:50}
]
export function summarize(r){
 return {ticks:r.actualTicks,marketBought:r.economy.marketBought,marketSold:r.economy.marketSold,seats:r.seats.map((v,i)=>({seat:i,profile:ECONOMY_NAMES[r.economy.seats[i].profile],workers:v.end.workers,completedCivilian:v.end.sites.completed,completed:r.economy.seats[i].completed,freight:r.economy.seats[i].civilianFreight,assignedFreight:r.economy.seats[i].assignedFreight,workerDeliveries:v.grossWorkerDeliveries,creditedIncome:v.end.creditedIncome,stock:v.end.stock,spent:v.end.netRecordedSpent,below50:v.below50Ticks,housingFull:v.housingFullTicks,resourceChanges:v.observedResourceChanges,resourceComparisons:v.resourceComparisons,idle:v.observedIdleShare,blocked:v.observedBlockedShare,researchCompleted:v.newKnownTech,researchQueueEntries:v.observedNewTechQueueEntries,duplicateTechSamples:v.duplicateTechSamples,studySamples:v.studyActiveSamples,studyChanges:v.studyChanges}))}
}
export function compare(test){
 const original=summarize(runCase({...test,sample:100},false,true))
 const variants=test.seats===2?[[1,2],[3,0]]:[Array.from({length:test.seats},(_,i)=>i%4)]
 return {case:test,original,alternatives:variants.map(economy=>({economy,result:summarize(runCase({...test,economy,sample:100},false,true))}))}
}
function cli(){
 let chosen=cases,ticks=0
 for(let i=2;i<process.argv.length;i++){
  const k=process.argv[i],v=Number(process.argv[++i])
  if(k==='--seats'&&[2,4,12].includes(v))chosen=cases.filter(c=>c.seats===v)
  else if(k==='--ticks'&&Number.isInteger(v)&&v>0&&v<=36000)ticks=v
  else throw Error('Usage: node tools/ai_economic_personality_benchmark.mjs [--seats 2|4|12] [--ticks N]')
 }
 for(const c of chosen)console.log(JSON.stringify(compare({...c,...ticks?{ticks}:{}})))
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)cli()
