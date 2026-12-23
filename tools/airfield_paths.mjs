// Fly real departures and arrivals on longer runways. Needs no bake.
// Matches never stretch the strip. This only measures whether a larger
// airfield lot would launch and recover a full wing faster, and whether the
// landing pattern still fits on the map at the sites those lots allow.
import {World,nations,N} from '../engine/sim.mjs'
import {recall,radius} from '../engine/airfields.mjs'

const LOTS=[[11,3],[15,5],[19,5],[25,7]]
const WING=['fighter','fighter','jet','jet','cas','bomber']
const ARRIVAL=['airlift','awacs','bomber']
const step=(w,n)=>{while(n--)w.step()}

// Launch six aircraft, send them 30 tiles out, then recall them together.
function cycle(span,kinds){
 const stretch=span/11
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:19,conquest:true})
 w.players[0].stock.fill(9000);w.recount()
 const b=w.add(0,'airport',81.5,88.5)
 b.stretch=stretch
 const planes=kinds.map(k=>w.spawn(b,k))
 for(const a of planes)w.command(0,{kind:'up',ids:[b.id],what:'dispatch',target:a.id})
 let t=0
 while(planes.some(a=>a.landed||a.inside)&&t<600){w.step();t++}
 const launch=t
 for(const a of planes)w.command(0,{kind:'go',ids:[a.id],x:(b.x-30)*100,y:(b.y-12)*100})
 step(w,120)
 for(const a of planes)recall(w,a)
 let recover=0,around=0,reach=0
 const lined=new Map()
 while(planes.some(a=>!a.inside)&&recover<2400){
  w.step();recover++
  for(const a of planes){
   if(lined.get(a.id)&&!a.lined&&!a.landed)around++
   lined.set(a.id,!!a.lined)
   if(!a.inside)reach=Math.max(reach,Math.hypot(a.x-b.x,a.y-b.y))
  }
 }
 return {launch,recover,around,reach,lost:planes.filter(a=>a.hp<=0).length,
  home:planes.filter(a=>a.inside).length}
}

// The approach turns east of the threshold and holds further east, so a
// site whose pattern crosses the map edge forces aircraft into the border.
function pattern(span,x){
 const end=x+5*span/11
 let east=0
 for(const k of ARRIVAL){
  const r=radius(k)
  const far=end+Math.max(4,2*r+3)
  const hold=end+2*r+2+Math.max(3.6,1.15*r)+5*.8
  east=Math.max(east,far+r,hold)
 }
 return east
}

const sites=LOTS.map(([span,size])=>({span,size,bases:0,none:0,cramped:0,margin:Infinity}))
for(let map=0;map<3;map++)for(const seed of [1,329,752]){
 const w=new World({players:nations.map(([name],civ)=>({name,civ})),map,seed,conquest:true})
 for(const p of w.players)for(const lot of sites){
  const {span,size}=lot
  lot.bases++
  let best=null,distance=Infinity
  for(let dx=-20;dx<=20;dx++)for(let dy=-20;dy<=20;dy++){
   const x=Math.round(p.hq.x+dx-span/2)+span/2,y=Math.round(p.hq.y+dy-size/2)+size/2
   const d=Math.hypot(dx,dy)
   if(d<distance&&w.site('airport',{x,y,span,size},p.id)){best={x,y};distance=d}
  }
  if(!best){lot.none++;continue}
  const room=N-pattern(span,best.x)
  lot.margin=Math.min(lot.margin,room)
  if(room<0)lot.cramped++
 }
}

const rows=LOTS.map(([span,size],i)=>{
 const wing=cycle(span,WING),heavy=cycle(span,['airlift','airlift','awacs','bomber','bomber','bomber'])
 const s=sites[i]
 return {lot:span+'x'+size,runway:(7.7*span/11).toFixed(1),
  launch6s:(wing.launch/10).toFixed(1),recover6s:(wing.recover/10).toFixed(1),
  heavyRecover:(heavy.recover/10).toFixed(1),goArounds:wing.around+heavy.around,
  lost:wing.lost+heavy.lost,patternReach:Math.max(wing.reach,heavy.reach).toFixed(1),
  nearestSiteMissing:s.none+'/'+s.bases,patternOffMap:s.cramped,
  worstEastMargin:Number.isFinite(s.margin)?s.margin.toFixed(1):'-'}
})
console.table(rows)
