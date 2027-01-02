// Preserve exact public score credit, spectator counts and save state for
// ordinary civilian workers. Optional stale old-save fields do not turn a
// worker into an installed building service.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {types,members} from '../engine/roster.mjs'
import {stranded} from '../engine/transport.mjs'
import {value as districtValue} from '../engine/districts.mjs'
import {value as annexValue} from '../engine/depot_annex.mjs'
import {charterValue} from '../engine/invocation.mjs'
import {scale,credit,standing,standings,scores,points} from '../engine/investment.mjs'
import {encode} from '../engine/save.mjs'

const weights=new Map(Object.values(types).map(d=>[d.k,{
 side:['Civil','Economy'].includes(d.category)?0:1,
 value:(d.cost||[]).reduce((a,b)=>a+b,0)*(scale/members(d.k))
}]))
// Frozen scalar pre-optimization calculation, including original order.
function original(w,u,pair){
 const d=types[u.k]
 if(u.build||u.hp<=0||d.transient||stranded(w,u))return
 const weight=weights.get(u.k)
 pair[weight.side]+=weight.value+(districtValue(u)+annexValue(u)+charterValue(u))*scale
 return d
}
for(const [seats,n] of [[2,200],[4,2000],[12,6000]]){
 const w=new World({players:Array.from({length:seats},(_,i)=>({name:'Seat '+i,civ:i%9,bot:false,team:i%2+1})),map:0,size:5,seed:301,peace:true,mode:0,pop:10000})
 const outer=w.players.map(p=>w.add(p.id,'cargo',p.hq.x+3,p.hq.y))
 for(let i=0;i<n;i++){
  const seat=i%seats,x=15+(seat%3)*140+(Math.floor(i/seats)%20)*2,y=15+Math.floor(seat/3)*100+(Math.floor(i/seats/20)%25)*2
  const u=w.add(seat,'worker',x,y)
  if(i%151===0)u.hp=0
  if(i%157===0)u.build=1
  if(i%163===0)u.inside=999999999 // missing old-save carrier
  else if(i%173===0)u.inside=outer[seat].id // surviving own outer carrier
  else if(i%179===0)u.inside=outer[(seat+1)%seats].id // wrong owner
  if(i%167===0){u.district={kind:'districtHousing',left:0};u.depotAnnex={kind:'annexTimber',left:0,paid:[1]};u.sanctuaryCharter={left:0,paid:[4]};u.sanctuaryArchive={left:0,paid:[5]}}
 }
 for(const p of w.players){
  let x=20+(p.id%3)*140, y=25+Math.floor(p.id/3)*100
  const t=w.add(p.id,'townCenter',x,y);t.district={kind:'districtHousing',left:0}
  const barn=w.add(p.id,'farm',x+10,y);barn.depotAnnex={kind:'annexTimber',left:0,paid:[0,35,20,0,40]}
  const uni=w.add(p.id,'university',x+20,y);uni.sanctuaryCharter={left:0,paid:[0,1,2,3,4]}
  uni.sanctuaryArchive={left:0,paid:[5,6,7,8,9]}
 }
 const before=Buffer.from(encode(w)),expected=w.players.map(()=>[0,0])
 for(const u of w.owned){
  original(w,u,expected[u.i])
  const a=[17,11],b=[17,11]
  assert.equal(credit(w,u,b),original(w,u,a),'returned exact roster row')
  assert.deepEqual(b,a,'exact cost-weighted score row')
 }
 assert.deepEqual(standings(w),expected)
 for(const p of w.players){
  assert.deepEqual(standing(w,p.id),expected[p.id])
  assert.deepEqual(scores(w,p.id),points(expected[p.id]))
 }
 assert(Buffer.from(encode(w)).equals(before),'score reports must not mutate any saved state')
 console.log('Pass: actual '+seats+'-seat '+n+' civilian workers, mixed structures, live/stranded/legacy score credits and complete save state')
}
