import {types} from './roster.mjs'
import {objective} from './recon.mjs'
import {regions} from './regions.mjs'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// The outline of every island is public. Keep these terrain components
// separate from navigation, whose labels include unscouted obstructions.
function beach(w,p,boat,goal,n,tile,risk){
 const coast=w.coasts??=regions({owned:[],walkable:(_,j)=>w.land[j]},{i:0},n,false)
 const island=coast.labels[tile(goal)]
 // A scouted dock or naval yard can have its center in the water.
 const shore=island?coast.edges[island]:coast.edges.flat()
 let best,score=Infinity
 for(const j of shore){
  if(p.survey[j]&&w.block[j])continue
  for(const k of [j-1,j+1,j-n,j+n]){
   if(w.land[k]||p.survey[k]&&w.block[k])continue
   const point={x:k%n+.5,y:Math.floor(k/n)+.5}
   if(boat.missed.some(a=>distance(point,a)<5))continue
   let cost=distance(point,goal)+.65*distance(point,boat)
   if(risk&&cost<score)cost+=risk(point)
   if(cost<score){score=cost;best=point}
  }
 }
 return best
}

// One round trip at a time. Use ordinary orders for every move, including
// embarkation and unloading, so a blockade can strand or sink the force.
// hold can keep a loaded craft at the beach until the others are full too.
// risk(point) steers it to a stretch of coast with fewer guns.
export function ferry(w,p,boat,own,{hold,risk}={}){
 if(boat.job!=='idle')return
 const n=Math.sqrt(w.land.length)
 const tile=a=>Math.floor(a.x)+n*Math.floor(a.y)
 const go=(ids,point,extra={})=>w.command(p.id,{kind:'go',ids,what:'box',x:point.x*100,y:point.y*100,...extra})
 const sail=missed=>{
  // Remember several failed approaches so two sealed coves can't
  // bounce a loaded ship back and forth forever.
  boat.missed=missed?[...boat.missed,missed].slice(-6):[]
  const berth=beach(w,p,boat,boat.destination||p.origin,n,tile,boat.destination&&risk)
  boat.berth=berth
  boat.loadUntil=0
  if(berth)go([boat.id],berth)
 }
 if(!boat.berth)return sail()
 // The craft sails along the shore to meet its troops. Load there.
 if(boat.loadUntil&&!boat.destination&&boat.passengers.length)boat.berth={x:boat.x,y:boat.y}
 if(tile(boat)!==tile(boat.berth))return sail(boat.berth)
 if(boat.destination){
  const ids=boat.passengers.slice()
  w.command(p.id,{kind:'up',ids:[boat.id],what:'unload'})
  const landed=ids.filter(id=>w.ids[id]&&!w.ids[id].inside)
  if(landed.length)go(landed,boat.destination,{attack:true})
  if(boat.passengers.length)return sail(boat.berth)
  boat.destination=null
  return sail()
 }
 const boarding=own.filter(a=>a.job==='board'&&a.target===boat.id)
 if(!boat.loadUntil&&!boat.passengers.length){
  const troops=own.filter(a=>types[a.k].category==='Infantry'&&types[a.k].damage&&a.k!=='operator'&&
   a.job==='idle'&&!a.foe&&!a.braced&&!a.escort&&distance(a,p.origin)<40)
  // Leave a small garrison and prefer a short walk to the beach.
  const count=Math.min(types.landing.carry,troops.length-4)
  if(count<4)return
  troops.sort((a,b)=>distance(a,boat)-distance(b,boat))
  go(troops.slice(0,count).map(a=>a.id),boat,{target:boat.id})
  boat.loadUntil=w.tick+220
  return
 }
 if(boarding.length&&w.tick<boat.loadUntil)return
 if(boarding.length)go(boarding.map(a=>a.id),p.origin)
 if(!boat.passengers.length)return sail(boat.berth)
 if(hold?.(boat))return
 // The central island is a public objective. Only send later waves
 // toward enemy bases once our side holds it uncontested.
 const h=w.hill
 boat.destination=h&&(h.side!==w.alliance[p.id]||h.contested)?{x:h.x,y:h.y}:objective(w,p,p.origin)
 sail()
}
