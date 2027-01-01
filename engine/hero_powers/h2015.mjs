// Sniper Ace Greta Lindqvist: Marked for Death. One bullet: 400 damage to the strongest enemy soldier or vehicle in the circle.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Marked for Death",
 text:"One bullet: 400 damage to the strongest enemy soldier or vehicle in the circle.",
 cooldown:350,radius:4,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
