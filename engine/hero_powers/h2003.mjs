// Field Medic Ana Kowal: Triage Zone. A field hospital heals allies inside 4% per second for 15s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Triage Zone",
 text:"A field hospital heals allies inside 4% per second for 15s.",
 cooldown:450,radius:6,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
