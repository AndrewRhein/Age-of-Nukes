// Prime Minister Tomas Adler: Emergency Budget. Gain 30 Money per worker and 60 per building nearby, up to 700.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Emergency Budget",
 text:"Gain 30 Money per worker and 60 per building nearby, up to 700.",
 cooldown:600,radius:10,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
