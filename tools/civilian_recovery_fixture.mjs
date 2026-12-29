// Test-only authored layout: a mature remote Steel patch, its completed
// civilian mine, and an alternative outside the old patch radius beside
// a surviving headquarters. Initial goods/units/terrain are prepared once.
// No cargo, labor, income, or resources are injected after World starts.
export const recoveryRoom=c=>({mode:0,watch:true,players:Array.from({length:c.seats},(_,i)=>({name:'Seat '+i,bot:true,civ:i%4,color:i})),map:c.map,size:c.size,seed:c.seed,peace:true,era:c.era,resources:c.resources,pop:200,victory:'conquest',aiTargets:Array(c.seats).fill(c.aiTarget)})
export function recoveryFixture(World,c){
 const w=new World(recoveryRoom(c),true),p=w.players[0],h=p.hq
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players){q.stock=[200,40,200,100,300];w.footprint(q.hq,j=>w.block[j]=q.hq.id)}
 const sx=h.x>w.n/2?-1:1,sy=h.y>w.n/2?-1:1
 const a=w.node(Math.floor(h.x+sx*29),Math.floor(h.y+sy*4),2)
 const other=w.node(Math.floor(h.x+sx*7),Math.floor(h.y+sy*5),2)
 const spot=w.snap('mine',a.x-sx*3,a.y+sy*3)
 if(!w.site('mine',spot,p.id))throw Error('Prepared depot lot not legal')
 const lost=w.add(0,'mine',spot.x,spot.y)
 const crew=Array.from({length:4},(_,i)=>w.add(0,'worker',a.x-sx*1.5,a.y+sy*i*.6))
 for(const u of crew)w.order(u,a.x,a.y,a)
 for(const q of w.players){
  const x=q.hq.x,y=q.hq.y,dx=x>w.n/2?-1:1,dy=y>w.n/2?-1:1
  for(const [r,count] of [[0,7],[1,5]])for(let i=0;i<count;i++){
   const n=w.node(Math.floor(x+dx*(5+i%3*3)),Math.floor(y+dy*(r===0?9+Math.floor(i/3)*3:-6-Math.floor(i/3)*3)),r)
   const u=w.add(q.id,'worker',n.x-dx*1.5,n.y)
   w.order(u,n.x,n.y,n)
  }
 }
 w.layoutChanged();w.recount()
 return {w,p,a,other,lost,crew}
}
