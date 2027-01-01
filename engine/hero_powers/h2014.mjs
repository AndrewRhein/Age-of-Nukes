// Combat Engineer Omar Nadir: Field Workshop. Repairs vehicles and buildings inside 3% per second for 20s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Field Workshop",
 text:"Repairs vehicles and buildings inside 3% per second for 20s.",
 cooldown:450,radius:7,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
