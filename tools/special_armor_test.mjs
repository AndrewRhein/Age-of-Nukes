// The combat walker and the Char 2C bake as jointed shared models that stand on the ground.
import assert from 'node:assert/strict'
import {types} from '../engine/sim.mjs'
import {mounts} from '../engine/mounts.mjs'
import {drawUnits} from './kit.mjs'
const list=[],catalog={},baked=drawUnits(['walker','char2c'],types,catalog,m=>list.push(m)-1)
for(const [k,keys,length] of [['walker',['body','legL','legR','turret','barrel'],[.8,1.4]],['char2c',['body','turret','barrel'],[3.1,3.6]]]){
 const m=catalog[k]
 assert.deepEqual([...m.keys].sort(),[...keys].sort(),k+' parts')
 assert.deepEqual(baked.mounts[k],mounts[k],k+' mount matches engine/mounts.mjs')
 let low=Infinity,x0=Infinity,x1=-Infinity,faces=0
 m.frames[0].forEach(([i,x,y],j)=>{
  faces+=list[i].paint.length
  for(const v of list[i].indices){
   low=Math.min(low,list[i].vertices[3*v+2]+y)
   if(!['turret','barrel'].includes(m.keys[j])){const at=list[i].vertices[3*v]+x;x0=Math.min(x0,at);x1=Math.max(x1,at)}
  }
 })
 assert.ok(Math.abs(low)<.04,k+' stands on the ground: '+low)
 assert.ok(x1-x0>length[0]&&x1-x0<length[1],k+' length '+(x1-x0))
 assert.ok(faces<22000,k+' triangles '+faces)
 console.log(k,faces,'triangles,',(x1-x0).toFixed(2),'tiles long')
}
// Both hips share one height, one either side of the hull.
const hip=k=>catalog.walker.frames[0][catalog.walker.keys.indexOf(k)]
assert.ok(hip('legL')[2]===hip('legR')[2]&&hip('legL')[3]===-hip('legR')[3]&&hip('legL')[3]<0)
console.log('Pass: combat walker and Char 2C models')
