// Drone Ace Yuki Tamsin: Drone Swarm. Twelve drones each dive on an enemy in the circle.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Drone Swarm",
 text:"Twelve drones each dive on an enemy in the circle.",
 cooldown:500,radius:7,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
