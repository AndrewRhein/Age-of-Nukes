// General Marcus Thorne: Rolling Barrage. Nine shells land across the target over four seconds.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Rolling Barrage",
 text:"Nine shells land across the target over four seconds.",
 cooldown:500,radius:5,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
