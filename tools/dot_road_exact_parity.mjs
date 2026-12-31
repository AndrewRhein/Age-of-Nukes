import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {infrastructureQuote as now} from '../engine/infrastructure.mjs'
import {infrastructureQuote as old} from '../engine/dot_baseline_infrastructure.mjs'
let cases=0,valid=0,wet=0,visited=0
for(const seats of [2,4,12])for(const size of [0,2,5])for(const seed of [194,731]){
 const w=new World({players:Array.from({length:seats},(_,i)=>({civ:i%9,bot:false})),map:12,size,seed,peace:true,resources:3,mode:0,localPlaytestRulesVersion:1,unifiedRoads:true})
 const n=w.n
 for(let i=0;i<24;i++){
  const x=9+(i*19+seed)%Math.max(10,n-24),y=9+(i*29+seed)%Math.max(10,n-24)
  const ex=Math.max(8,Math.min(n-9,x+(i%2?1:-1)*(8+i%17))),ey=Math.max(8,Math.min(n-9,y+(i%3?1:-1)*(6+i%13)))
  const a=cell(x,y),b=cell(ex,ey),expected=old(w,0,a,b,n),actual=now(w,0,a,b,n)
  assert.deepEqual(actual,expected,'authoritative quote changed')
  const cells=new Set(),traced=now(w,0,a,b,n,j=>cells.add(j));assert.deepEqual(traced,expected,'observation changes geometry/cost')
  cases++;if(actual.valid)valid++;if(actual.bridgeCount)wet++;visited+=cells.size
 }
}
assert(valid>0&&wet>0&&visited>0)
console.log('Pass:',cases,'exact prior/current actual World quotes,',valid,'valid,',wet,'mixed, same with and without optional consultation callback; no authoritative geometry, validity, price changes')
