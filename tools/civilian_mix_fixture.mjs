// Prepared civilian economy with a severe Food/Timber shortage and excess
// Steel crew. The workers extract their first actual cargo through the
// normal World before the computer planner takes control. No cargo,
// extraction progress or stock is injected once simulation starts.
export const mixRoom=c=>({mode:0,watch:true,players:Array.from({length:c.seats},(_,i)=>({name:'Seat '+i,bot:true,civ:i%4,color:i})),map:c.map,size:c.size,seed:c.seed,peace:true,era:c.era,resources:c.resources,pop:200,victory:'conquest',aiTargets:Array(c.seats).fill(c.aiTarget)})
export function mixFixture(World,c){
 const room=mixRoom(c),w=new World({...room,players:room.players.map(p=>({...p,bot:false}))},true),p=w.players[0],h=p.hq
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players){q.stock=[40,40,2000,100,300];w.footprint(q.hq,j=>w.block[j]=q.hq.id)}
 const sx=h.x>w.n/2?-1:1,sy=h.y>w.n/2?-1:1
 const near=w.snap('mine',h.x+sx*6,h.y+sy*3),mine=w.add(0,'mine',near.x,near.y)
 const ore=[w.node(Math.floor(mine.x+sx*3),Math.floor(mine.y+sy*2),2),w.node(Math.floor(mine.x+sx*2),Math.floor(mine.y-sy*3),2)]
 const crew=[]
 for(let j=0;j<2;j++)for(let i=0;i<6;i++){
  const a=ore[j],u=w.add(0,'worker',a.x-sx*1.5,a.y+sy*(i%3)*.2)
  crew.push(u);w.order(u,a.x,a.y,a)
 }
 for(let r=0;r<2;r++)for(let i=0;i<9;i++)w.node(Math.floor(h.x+sx*(5+i%3*3)),Math.floor(h.y+sy*(r===0?9+Math.floor(i/3)*3:-6-Math.floor(i/3)*3)),r)
 w.layoutChanged();w.recount()
 const loaded=()=>crew.filter(u=>u.job==='return'&&u.cargo>0).length
 const available=()=>crew.filter(u=>u.job==='gather'&&!u.busy&&!u.cargo&&!u.route.length).length
 let t=0
 while(t++<900&&loaded()<2)w.step()
 if(loaded()<2)throw Error('Prepared actual loaded civilian worker window did not occur')
 const ready=loaded(),immediateBefore=available(),begin=w.tick
 for(const q of w.players)q.bot=true
 return {w,p,crew,ready,immediateBefore,begin}
}
