import {supplyBase} from './oil.mjs'
import {setEpoch} from './rules.mjs'

// The same production, army and economy for every seat. Reserve the opening
// before wild resources are scattered. All sites still use placement checks.
export function deploy(w,p){
 const a=Math.floor(p.hq.x),b=Math.floor(p.hq.y)
 p.stock=[5500,3800,3800,2200,2600]
 setEpoch(p,1)
 supplyBase(w,p)
 for(const [k,dx,dy] of [
  ['camp',-4,-10],['mill',3,-11],['works',10,-9],['armory',-10,-8],
  ['flats',-10,0],['flats',-11,-5],['office',-9,6],
  ['home',-6,10],['home',-2,11],['home',2,11],['home',6,10],
  ['power',11,6]
 ]){
  let placed=false
  for(let r=0;r<12&&!placed;r++)for(let y=-r;y<=r&&!placed;y++)for(let x=-r;x<=r;x++){
   if(Math.max(Math.abs(x),Math.abs(y))!==r)continue
   const s=w.snap(k,a+dx+x,b+dy+y)
   if(!w.site(k,s))continue
   w.add(p.id,k,s.x,s.y)
   placed=true;break
  }
  if(!placed)throw Error('No opening site for '+k)
 }
 // Use the same spawn positions and occupancy rules as normal production.
 const facilities=w.owned.filter(u=>u.i===p.id&&u.b)
 for(const [site,units] of [['camp',['rifle','rifle','rifle','rifle','rocket','mg']],
  ['mill',['lightTank','lightTank','tank']],['works',['arty']]]){
  const producers=facilities.filter(a=>a.k===site)
  units.forEach((k,i)=>w.spawn(producers[i%producers.length],k))
 }
}

export function mobilize(w,p,mine,train){
 const has=k=>mine.find(u=>u.k===k&&!u.build)
 const ready=p.era===2&&has('armory')
 for(const facility of mine){
  if(facility.build||facility.q.length)continue
  const k=facility.k
  if(k==='camp'){
   if(ready&&!p.tech.rifleTier3&&p.stock[4]>500)train(facility,'rifleTier3')
   else train(facility,w.random()<.22?'rocket':'rifle')
  }
  if(k==='mill'&&p.stock[3]>100){
   if(ready&&!p.tech.tankTier3&&p.stock[4]>500)train(facility,'tankTier3')
   else train(facility,w.random()<.32?'lightTank':'tank')
  }
  if(k==='works'&&p.stock[3]>180&&w.tick%80===0)train(facility,'arty')
 }
 if(w.room.peace||w.tick<p.next||w.tick<(w.room.hard?230:400))return
 const target=w.near(p.hq,a=>a.i!==p.id&&a.k==='hq')
 if(!target)return
 const army=mine.filter(a=>!a.b&&!['worker','boat'].includes(a.k)&&a.job==='idle')
 if(army.length<5)return
 w.command(p.id,{kind:'go',what:'box',attack:true,ids:army.map(u=>u.id),
  x:target.x*100,y:target.y*100})
 p.next=w.tick+(w.room.hard?310:510)
}
