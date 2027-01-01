// Special Forces Colonel Dmitri Varga: Night Raid. Six commandos drop onto the target and fight for 40s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Night Raid",
 text:"Six commandos drop onto the target and fight for 40s.",
 cooldown:600,radius:3,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
