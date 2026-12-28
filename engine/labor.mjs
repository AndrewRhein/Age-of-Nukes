// How workers stand while they work: hands on the tree, the rock or the wall,
// and up and down the rows of a field.
import {T,N} from './sim.mjs'
import {clearStep,steer,face} from './traffic.mjs'
import {spec} from './doctrine.mjs'

// Snapshot action at index 11. A gatherer's busy counter stores progress
// even while fighting and walking back. The fire tick drives the swing.
export function unitAction(u){
 if(u.busy&&!u.defending&&!(u.job==='gather'&&u.move))return 2
 return u.move?1:0
}

const round=v=>Math.round(v*10000)/10000
// Gathering and construction require a straight step to an assigned spot.
// Melee can also use a collision-checked turn to reach an open stretch of wall.
export function walkTo(w,u,x,y,sidestep=false){
 const dx=x-u.x,dy=y-u.y,len=Math.hypot(dx,dy),step=Math.min(len,spec(w.players[u.i],u.k).speed/T)
 if(len<.02)return false
 let vx=dx/len*step,vy=dy/len*step
 if(!clearStep(w,u,round(u.x+vx),round(u.y+vy),N))return false
 const side=steer(w,u,vx,vy,N,sidestep)
 if(side<0||(side&&!sidestep))return false
 if(side){vx=u.shiftX;vy=u.shiftY}
 u.x=round(u.x+vx);u.y=round(u.y+vy);u.walk+=step;u.move=true
 return true
}
// From the middle of the next tile up to the thing itself, unless somebody
// already works there.
const TOUCH=.24
export function closeIn(w,u,o){
 // Crews on a line of walls or pipes need the room to get past each other.
 if(o.diagonal||o.b&&o.size===1&&!o.span)return false
 const gap=w.gap(u,o)
 if(gap<=TOUCH+.02)return false
 const clamp=(v,c,h)=>Math.max(c-h,Math.min(c+h,v))
 const px=clamp(u.x,o.x,(o.span||o.size)/2),py=clamp(u.y,o.y,o.size/2),k=(gap-TOUCH)/gap
 const x=u.x+(px-u.x)*k,y=u.y+(py-u.y)*k
 if(!walkTo(w,u,x,y))return false
 face(u,px-u.x,py-u.y)
 return true
}
// Thirty places on a plot, five furrows of six, walked up one and down the
// next. The crop's own progress says which one is due.
export function stand(o){
 const n=Math.floor((o.crop||0)/5)%30,row=Math.floor(n/6),t=row%2?5-n%6:n%6
 return {x:o.x-1.43+row*.66,y:o.y-1.35+t*.54,angle:row%2?-Math.PI/2:Math.PI/2}
}
