// President Helena Voss: Rally the Nation.
import {own,fury,heal} from './kit.mjs'
export default {
 name:"Rally the Nation",
 text:"Nearby troops heal 15% and deal 35% more damage for 15s.",
 cooldown:450,radius:8,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list){fury(w,u,150);heal(w,u,u.max*.15)}
  return true
 },
}
