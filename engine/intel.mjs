// What a computer player knows about its rivals. Everything here comes from
// tiles its own side can see right now, and it remembers what it saw last.
// The same fog of war a person plays under.
import {types} from './roster.mjs'
import {scout} from './recon.mjs'
import {regions} from './regions.mjs'
import {detected} from './naval.mjs'
import {hidden} from './specialties.mjs'
import {force,merge} from './counters.mjs'

export const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const FRESH=60,STALE=2400
// Ground a rival has not been seen on for this long is worth another look.
const RECHECK=900

export function observe(w,p,m){
 scout(w,p)
 const n=Math.sqrt(w.land.length),vis=p.survey,known=m.known
 const lit=a=>vis[Math.floor(a.x)+Math.floor(a.y)*n]
 for(const [id,e] of known){
  if(w.players[e.i].dead||!e.b&&w.tick-e.t>STALE){known.delete(id);continue}
  // Look at the spot again: gone means destroyed or moved away.
  if(!lit(e))continue
  const live=w.ids[id]
  if(!live||live.hp<=0)known.delete(id)
  else if(e.b)e.t=w.tick
  else if(gap(live,e)>1)e.lost=true
 }
 m.sighted=[]
 for(const a of w.active){
  if(a.i<0||w.allied(a.i,p.id)||a.plan||a.hp<=0||!lit(a)||types[a.k].transient)continue
  if(a.depth==='submerged'&&!detected(w,a,p.id)||hidden(w,a,p.id))continue
  let e=known.get(a.id)
  if(!e)known.set(a.id,e={id:a.id,k:a.k,i:a.i,b:a.b,first:w.tick})
  e.x=a.x;e.y=a.y;e.hp=a.hp;e.t=w.tick;e.lost=false;e.size=a.size
  m.sighted.push(e)
 }
 for(const q of w.players){
  if(w.allied(q.id,p.id)||q.dead)continue
  if(lit(q.origin))m.visited[q.id]=w.tick
 }
}
export const armed=e=>types[e.k].damage&&e.k!=='worker'
export const soldier=e=>armed(e)&&!e.b
export const foes=(m,test)=>{
 const list=[]
 for(const e of m.known.values())if(test(e))list.push(e)
 return list
}
// The mix a player expects before it has seen anything. Sightings replace it.
const opening=[[['rifle',14],['mg',3],['rocket',2],['lightTank',2],['tank',2]],
 [['rifle',12],['mg',4],['rocket',4],['lightTank',3],['tank',4],['mortar',2],['arty',1]],
 [['rifle',12],['mg',4],['rocket',5],['lightTank',3],['tank',6],['arty',2],['jet',1],['apache',1]]]
// Assume a rival has kept pace with us until scouts show otherwise.
export function expected(w,m,p,seat=-1){
 const seen=force(foes(m,e=>armed(e)&&(seat<0||e.i===seat)&&!types[e.k].sea))
 // An attack meets some of a city's towers, never all of them at once.
 for(const [k,n] of seen)if(types[k].b)seen.set(k,n*.4)
 let count=0,total=0
 for(const v of seen.values())count+=v
 for(const [,v] of opening[p.era])total+=v
 const likely=Math.max(12,m.strength*(m.keen?.55:.65)),guess=Math.max(likely*.12,likely-count)
 return merge(seen,new Map(opening[p.era].map(([k,v])=>[k,v*guess/total])))
}
// Enemy strength likely to be met around one place.
export function garrison(w,m,at,radius,since=1500){
 return force(foes(m,e=>armed(e)&&gap(e,at)<=radius&&(e.b||w.tick-e.t<=since)))
}

// A coarse map of danger for planning a route. Six tiles to a square.
const S=6
export function corridor(w,p,m,from,to,{air=false,careful=1}={}){
 const n=Math.sqrt(w.land.length),c=Math.ceil(n/S)
 const danger=new Float32Array(c*c)
 for(const e of m.known.values()){
  if(!e.b&&w.tick-e.t>900)continue
  const d=types[e.k],bites=armed(e)&&(!air||d.anti||d.only==='air')
  if(!bites&&!e.b)continue
  const r=bites?(d.range||0)+7:air?0:9,weight=bites?3:.8
  for(let y=Math.max(0,Math.floor((e.y-r)/S));y<=Math.min(c-1,Math.floor((e.y+r)/S));y++)
   for(let x=Math.max(0,Math.floor((e.x-r)/S));x<=Math.min(c-1,Math.floor((e.x+r)/S));x++){
    const d2=(x*S+3-e.x)**2+(y*S+3-e.y)**2
    if(d2<=r*r)danger[x+y*c]+=weight*(1-Math.sqrt(d2)/r*.6)
   }
 }
 const labels=air?null:regions(w,{k:'rifle',i:p.id},n,false).labels
 const tile=a=>Math.floor(a.x)+Math.floor(a.y)*n
 let id=air?1:labels[tile(from)]
 if(!id)for(let r=1;r<5&&!id;r++)for(const [dx,dy] of [[r,0],[-r,0],[0,r],[0,-r]])id||=labels[tile({x:from.x+dx,y:from.y+dy})]
 if(!id)return null
 const spot=(x,y)=>{
  if(air)return {x:Math.min(n-2,x*S+3),y:Math.min(n-2,y*S+3)}
  for(const [dx,dy] of [[3,3],[2,2],[4,4],[4,2],[2,4],[1,3],[5,3],[3,1],[3,5]]){
   const X=x*S+dx,Y=y*S+dy
   if(X>1&&Y>1&&X<n-2&&Y<n-2&&labels[X+Y*n]===id)return {x:X+.5,y:Y+.5}
  }
  return null
 }
 const at=a=>Math.min(c-1,Math.floor(a.x/S))+Math.min(c-1,Math.floor(a.y/S))*c
 const start=at(from),goal=at(to)
 const cost=new Float32Array(c*c).fill(Infinity),prev=new Int32Array(c*c).fill(-1),done=new Uint8Array(c*c),spots=new Map()
 cost[start]=0
 // Small grids: a sorted open list is cheaper than a heap here.
 const open=[start]
 let end=-1,near=Infinity
 while(open.length){
  let b=0
  for(let i=1;i<open.length;i++)if(cost[open[i]]<cost[open[b]])b=i
  const j=open[b];open[b]=open.at(-1);open.pop()
  if(done[j])continue
  done[j]=1
  const x=j%c,y=Math.floor(j/c),left=Math.hypot(x-goal%c,y-Math.floor(goal/c))
  if(left<near){near=left;end=j}
  if(j===goal)break
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const X=x+dx,Y=y+dy,k=X+Y*c
   if(!dx&&!dy||X<0||Y<0||X>=c||Y>=c||done[k])continue
   if(!spots.has(k))spots.set(k,spot(X,Y))
   if(!spots.get(k))continue
   const g=cost[j]+Math.hypot(dx,dy)*(1+danger[k]*careful)
   if(g<cost[k]){cost[k]=g;prev[k]=j;open.push(k)}
  }
 }
 if(end<0||near>4)return null
 const path=[]
 for(let j=end;j>=0&&j!==start;j=prev[j])path.push({...spots.get(j),danger:danger[j]})
 path.reverse()
 path.reached=near<=1.5
 return path
}
// Keep only the corners of a route, for a short queue of orders.
export function corners(path,most=8){
 const out=[]
 for(let i=0;i<path.length;i++){
  const a=path[i-1],b=path[i],c=path[i+1]
  if(a&&c&&Math.sign(Math.round(b.x-a.x))===Math.sign(Math.round(c.x-b.x))&&Math.sign(Math.round(b.y-a.y))===Math.sign(Math.round(c.y-b.y))&&i%4)continue
  out.push(b)
 }
 while(out.length>most)out.splice(1+Math.floor(out.length/2),1)
 return out
}
export const overdue=(w,m,i)=>w.tick-(m.visited[i]??-RECHECK)>=RECHECK
