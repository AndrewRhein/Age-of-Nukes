// Admiral Rhea Okafor: Offshore Salvo. Six cruise missiles strike a line from twice the normal range.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Offshore Salvo",
 text:"Six cruise missiles strike a line from twice the normal range.",
 cooldown:600,radius:7,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
