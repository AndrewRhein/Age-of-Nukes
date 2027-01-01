// Press Secretary Callum Reyes: Breaking Story. Enemy troops doubt the war and deal 30% less damage for 18s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Breaking Story",
 text:"Enemy troops doubt the war and deal 30% less damage for 18s.",
 cooldown:450,radius:9,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
