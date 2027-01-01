// Spy Chief Idris Calder: Dead Drop Network. Reveals any area of the map for 25s. Enemies there deal 30% less damage for 10s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Dead Drop Network",
 text:"Reveals any area of the map for 25s. Enemies there deal 30% less damage for 10s.",
 cooldown:450,radius:13,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
