// Ranger Captain Nadia Petrosk: Forced March. Your troops move 30% faster for 25s and the ground ahead is revealed.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Forced March",
 text:"Your troops move 30% faster for 25s and the ground ahead is revealed.",
 cooldown:400,radius:9,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
