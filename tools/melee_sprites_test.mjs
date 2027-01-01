// The melee table names real units, its clips fill the sheet without overlap,
// and the weapon comes down in front of the man on the blow's fourth frame.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {types} from '../engine/sim.mjs'
import {MELEE,meleeClips as c,meleeModel,poseMelee} from './melee_sprites.mjs'
import {loadModel} from './kit.mjs'
const THREE=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('three')
const rows=new Map()
for(const [name,first,n] of [['idle',c.idle,1],['run',c.run,c.strides],['work',c.work,c.workFrames],['fall',c.fall,c.fallFrames],['salute',c.salute,c.saluteFrames],['cheer',c.cheer,c.cheerFrames]])
 for(let i=first;i<first+n;i++){assert(!rows.has(i),name+' overlaps '+rows.get(i));rows.set(i,name)}
assert.equal(rows.size,c.all)
let drawn=0
for(const [k,row] of Object.entries(MELEE)){
 assert(types[k],k+' is no unit')
 if(!row?.model)continue
 assert(types[k].melee,k+' is no melee unit')
 assert.equal(row.blow.length,c.workFrames,k)
 const model=meleeModel({THREE,load:loadModel},row),head=i=>{
  const root=model.root.clone(true)
  poseMelee(THREE,root,i,row,model.team)
  return [root.getObjectByName('weapon').localToWorld(new THREE.Vector3(.5,0,0)),new THREE.Box3().setFromObject(root,true).min.y]
 }
 const [up]=head(c.work+1),[hit]=head(c.work+3)
 assert(up.y>1.6,k+' does not wind up: '+up.y)
 assert(hit.x>.8&&hit.y<1.5,k+' does not strike forward: '+hit.toArray())
 for(const i of [c.idle,c.run+4,c.work+3]){const low=head(i)[1];assert(Math.abs(low)<.09,k+' feet off the ground at '+i+': '+low)}
 drawn++
}
assert(drawn>=4)
console.log('Pass: '+drawn+' melee soldiers wind up, strike forward and keep their feet on the ground')
