// Rebel Leader Rafael Duarte: Popular Uprising. Ten armed volunteers join you for 45s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Popular Uprising",
 text:"Ten armed volunteers join you for 45s.",
 cooldown:600,radius:4,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
