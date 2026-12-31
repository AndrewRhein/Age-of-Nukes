// Controlled early AI economy observations, no competitive combat assertions.
import {pathToFileURL,fileURLToPath} from 'node:url'
const {World,nations}=await import(pathToFileURL((process.argv[2]||fileURLToPath(new URL('..',import.meta.url)))+'/engine/sim.mjs'))
const names=['France','United States','United Kingdom','Israel','China','Japan','Cordero Cartel','Poland']
for(const [map,n,seed] of [[0,2,301],[6,4,617]]){
 for(const name of names){
  const civ=nations.findIndex(n=>n[0]===name);if(civ<0)throw Error(name)
  const w=new World({map,size:n===2?0:1,seed,pop:200,players:Array.from({length:n},(_,i)=>({civ:i?0:civ,bot:i===0,level:1,team:0})),matchOptions:{version:1,disableMagic:true,disableWildlife:true}})
  for(const u of w.owned)if(u.i!==0&&!u.b)u.stance='passive'
  let p=w.players[0]
  const start=p.stock.slice()
  for(let i=0;i<900&&w.win===-1;i++)w.step()
  console.log(JSON.stringify({name,map,n,seed,tick:w.tick,era:p.era,workers:w.owned.filter(u=>u.i===0&&u.k==='worker'&&u.hp>0).length,sites:p.sites,known:Object.keys(p.tech).filter(k=>p.tech[k]).length,stock:p.stock.map(x=>Math.floor(x)),income:p.record.income,spent:p.record.spent,cap:p.cap,pending:p.pending,dead:p.dead,win:w.win,start}))
 }
}
