// Defense Minister Kenji Arata: Iron Umbrella. Everything you own inside takes 40% less damage for 20s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Iron Umbrella",
 text:"Everything you own inside takes 40% less damage for 20s.",
 cooldown:500,radius:9,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
