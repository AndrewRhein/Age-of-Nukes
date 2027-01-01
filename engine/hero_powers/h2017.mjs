// Diplomat Ingrid Falk: Ceasefire. Nobody in the circle, friend or enemy, can fire for 8s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Ceasefire",
 text:"Nobody in the circle, friend or enemy, can fire for 8s.",
 cooldown:500,radius:8,effect:'dawnWave',offensive:true,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
