// Tank Commander Viktor Hale: Steel Charge. Vehicles move and fire 50% faster and take 40% less damage for 12s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Steel Charge",
 text:"Vehicles move and fire 50% faster and take 40% less damage for 12s.",
 cooldown:500,radius:8,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
