// Governor Solomon Tarrow: Call-Up Order. Training at buildings nearby jumps ahead 20s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Call-Up Order",
 text:"Training at buildings nearby jumps ahead 20s.",
 cooldown:600,radius:10,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
