// Demolitions Expert Boris Kettler: Bunker Buster. One deep charge: heavy damage to buildings, light to troops.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Bunker Buster",
 text:"One deep charge: heavy damage to buildings, light to troops.",
 cooldown:550,radius:4,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
