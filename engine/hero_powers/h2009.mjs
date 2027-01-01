// Party Commissar Yuri Balan: No Step Back. Troops lose 8% health, then move 30% faster and hit 35% harder for 18s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"No Step Back",
 text:"Troops lose 8% health, then move 30% faster and hit 35% harder for 18s.",
 cooldown:400,radius:8,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
