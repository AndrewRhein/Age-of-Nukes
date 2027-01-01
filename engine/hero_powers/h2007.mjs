// Senator Lucia Marin: Public Works Bill. Construction nearby jumps ahead 35%. Workers build and gather 50% faster for 25s.
import {own,foes,fury} from './kit.mjs'
export default {
 name:"Public Works Bill",
 text:"Construction nearby jumps ahead 35%. Workers build and gather 50% faster for 25s.",
 cooldown:600,radius:9,effect:'dawnWave',offensive:false,
 // Return true, or a short reason why this spot will not do.
 cast(w,p,e){
  const list=own(w,p.id,e.x,e.y,this.radius,u=>!u.b)
  if(!list.length)return 'Choose your troops.'
  for(const u of list)fury(w,u,150)
  return true
 },
}
