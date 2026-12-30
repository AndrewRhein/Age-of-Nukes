// A whole match as bytes, so a player whose game closed can rejoin from the
// last save on disk instead of replaying the match from its first tick.
//
// The match is plain data apart from a few things that structured cloning
// cannot carry: the World and Results classes, the match's dice (a function
// that keeps its state), each computer player's style, which holds a
// function, and its rivalLand test, a closure. Each of those is written as a
// marker and rebuilt on reading. Anything else that is a function or a class
// stops the save, so a new kind of state cannot be lost without notice.
import {serialize,deserialize} from 'node:v8'
import {World,rng} from './sim.mjs'
import {Results} from './results.mjs'
import {styles} from './forces.mjs'
import {landTest} from './commander.mjs'
import {sanitizePolicy} from './market.mjs'
import {civicReview} from './civic_review.mjs'

const CLASSES=[World,Results]
const PLAIN=new Set([Object.prototype,Array.prototype,Map.prototype,Set.prototype,Date.prototype,null])

export function encode(world){
 const seen=new Map()
 const copy=(v,key)=>{
  if(typeof v==='function'){
   if(v.copy&&typeof v.state==='number')return {__rng:v.state}
   if(key==='rivalLand')return {__rivalLand:1}
   throw Error('Cannot save the function at '+key)
  }
  if(v===null||typeof v!=='object')return v
  const done=seen.get(v)
  if(done!==undefined)return done
  if(ArrayBuffer.isView(v)){seen.set(v,v);return v}
  // Saves are made from a copy of the match, whose styles are copies too.
  const style=typeof v.bias==='function'?styles.findIndex(s=>s.bias===v.bias):-1
  if(style>=0)return {__style:style}
  let out
  if(Array.isArray(v)){
   out=new Array(v.length);seen.set(v,out)
   for(let i=0;i<v.length;i++)out[i]=copy(v[i],key)
   return out
  }
  if(v instanceof Map){
   out=new Map();seen.set(v,out)
   for(const [k,x] of v)out.set(copy(k,key),copy(x,key))
   return out
  }
  if(v instanceof Set){
   out=new Set();seen.set(v,out)
   for(const x of v)out.add(copy(x,key))
   return out
  }
  if(v instanceof Date){seen.set(v,v);return v}
  const proto=Object.getPrototypeOf(v)
  const kind=CLASSES.findIndex(c=>c.prototype===proto)
  if(kind<0&&!PLAIN.has(proto))throw Error('Cannot save an object of class '+(proto?.constructor?.name||'?')+' at '+key)
  out={};seen.set(v,out)
  if(kind>=0)out.__class=kind
  for(const k of Object.keys(v))out[k]=copy(v[k],k)
  return out
 }
 return serialize(copy(world,'world'))
}

export function decode(bytes){
 const root=deserialize(bytes)
 const minds=[]
 const done=new Set()
 // Markers become the real thing in place; shared objects are visited once.
 const fix=v=>{
  if(v===null||typeof v!=='object'||ArrayBuffer.isView(v))return v
  if('__rng' in v)return rng(v.__rng)
  if('__style' in v)return styles[v.__style]
  if('__rivalLand' in v)return null
  if(done.has(v))return v
  done.add(v)
  if(Array.isArray(v)){for(let i=0;i<v.length;i++)v[i]=fix(v[i]);return v}
  if(v instanceof Map){
   const pairs=[...v].map(([k,x])=>[fix(k),fix(x)])
   v.clear()
   for(const [k,x] of pairs)v.set(k,x)
   return v
  }
  if(v instanceof Set){
   const items=[...v].map(fix)
   v.clear()
   for(const x of items)v.add(x)
   return v
  }
  if(v instanceof Date)return v
  for(const k of Object.keys(v))v[k]=fix(v[k])
  if('rivalLand' in v)minds.push(v)
  if('__class' in v){
   Object.setPrototypeOf(v,CLASSES[v.__class].prototype)
   delete v.__class
  }
  return v
 }
 const world=fix(root)
 // The rival test closes over its player and mind: build it again.
 for(const p of world.players){
  sanitizePolicy(p)
  if(p.mind&&minds.includes(p.mind))p.mind.rivalLand=landTest(world,p,p.mind)
 }
 // Retired features must not silently resume paid automation. Restore
 // ordinary camp roles and return precisely the paid annex investment once.
 // Already-paid workers and established district wings remain intact.
 if(!civicReview())for(const u of world.owned){
  delete u.repeatWorkers
  if(!u.depotAnnex)continue
  const p=world.players[u.i]
  if(p&&u.hp>0){
   const funds=p.god?(p.savedStock||p.stock):p.stock
   for(const [r,v] of (u.depotAnnex.paid||[]).entries())if(v){funds[r]+=v;p.record.spent-=v}
  }
  delete u.depotAnnex
 }
 return world
}
