// Existing ordinary map ridge packets, without modifying map generation.
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
const players=[0,1].map(i=>({name:'P'+i,civ:i,color:i,team:i,bot:false}))
const records=[]
for(const map of [8,9,10,13])for(const size of [0,5]){
 const w=new World({map,size,seed:731,mode:0,players,pop:500,resources:1,peace:true,hard:false,victory:'conquest'})
 records.push({map,n:w.n,runs:w.cliffs})
}
writeFileSync(process.argv[2],JSON.stringify(records))
