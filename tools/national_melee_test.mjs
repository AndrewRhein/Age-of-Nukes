// The national blades really swing: raised for the wind-up, low and ahead at the
// bite, always in the right fist, and the left hand stays on a two-handed grip.
import {createRequire} from 'node:module'
import {loadModel} from './kit.mjs'
import {meleeFigures,meleeClips as c,meleePoses,poseMelee} from './national_melee.mjs'
const THREE=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('three')
const V=THREE.Vector3,fail=m=>{throw Error(m)}
if(c.work+c.workFrames!==c.fall||c.fall+c.fallFrames!==c.salute||c.all!==meleePoses)fail('Rows overlap')
for(const [k,f] of Object.entries(meleeFigures)){
 const base=loadModel('vehicles',f.id,'blade')
 f.wear(THREE,base.root,base.team)
 const tip=i=>{
  const root=base.root.clone(true);poseMelee(THREE,root,i,k);root.updateMatrixWorld(true)
  const g=root.getObjectByName('blade')
  if(g.parent.name!=='r_hand')fail(k+' dropped the blade')
  root.traverse(o=>{if(o.matrixWorld.elements.some(x=>!Number.isFinite(x)))fail(k+' broken joint '+o.name+' row '+i)})
  if(f.two&&i<c.fall){
   const grip=g.localToWorld(new V(-.16,0,0)),left=root.getObjectByName('l_hand').localToWorld(new V(.006,-.073,.031))
   if(grip.distanceTo(left)>.12)fail(k+' left hand off the grip, row '+i+' '+grip.distanceTo(left).toFixed(3))
  }
  return g.localToWorld(new V(.5,0,0))
 }
 for(let i=0;i<meleePoses;i++)tip(i)
 const up=tip(c.work),hit=tip(c.fire)
 if(up.y<1.9||hit.y>1.2||hit.x<.6)fail(k+' blow does not land '+[up.y,hit.y,hit.x].map(x=>x.toFixed(2)))
}
console.log('Pass: national blades swing from overhead to the front in '+Object.keys(meleeFigures).join(' and '))
