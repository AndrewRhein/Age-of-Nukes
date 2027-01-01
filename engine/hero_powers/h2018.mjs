// Weather Scientist Noor Haddix: Cold Front. Enemies inside move 40% slower and freeze for light damage for 14s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Cold Front",
 text:"Enemies inside move 40% slower and freeze for light damage for 14s.",
 cooldown:450,radius:8,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
