// How units carry themselves: hands on the job, no potshots at roads, bridges
// and markets, ships that sail smoothly, and the last starting era.
import assert from 'node:assert/strict'
import {World,N,cell,types} from '../engine/sim.mjs'

function arena(room={}){
 const w=new World({players:[{civ:0},{civ:1}],seed:347,map:0,...room})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000)
 w.recount()
 return w
}
const run=(w,n)=>{while(n--)w.step()}
const go=(w,u,o)=>w.command(0,{ids:[u].flat().map(a=>a.id),kind:'go',target:o.id||0,x:o.x*100,y:o.y*100})
{
 for(const [k,x,y] of [['road',105,101],['bridge',105,101],['market',108,100]]){
  const w=arena(),site=w.add(1,k,x,y),tank=w.add(0,'tank',100.5,100.5),gun=w.add(0,'guard',100,104)
  w.recount();run(w,80)
  assert.equal(site.hp,site.max,'shot at a '+k+' without an order')
  assert(Math.hypot(tank.x-100.5,tank.y-100.5)<.1&&gun.hp>0)
  go(w,tank,site);run(w,80)
  assert(site.hp<site.max,'refused an order to attack a '+k)
 }
 // Anything else in sight is still fair game.
 const w=arena(),site=w.add(1,'home',105,101)
 w.add(0,'tank',100.5,100.5);w.recount();run(w,80)
 assert(site.hp<site.max)
}
console.log('Pass: roads, bridges and markets come under fire only on a direct order')
{
 assert(types.worker.range<1)
 const w=arena(),tree=w.node(106,100,1),u=w.add(0,'worker',99.5,100.5)
 w.add(0,'lumber',98,103)
 go(w,u,tree)
 let near=0
 for(let t=0;t<140;t++){w.step();if(u.job==='gather'&&u.busy){near++;assert(w.gap(u,tree)<.45,'chops from '+w.gap(u,tree).toFixed(2)+' tiles away')}}
 assert(near>40)
 // A builder stands against the wall it puts up.
 const site=w.add(0,'home',112,110,true),b=w.add(0,'worker',107.5,110.5)
 go(w,b,site)
 for(let t=0;t<360;t++){w.step();if(b.job==="build"&&b.busy>3)assert(w.gap(b,site)<.45)}
 assert(!site.build)
}
{
 // A farmer works the whole plot, along the rows.
 const w=arena(),f=w.add(0,'field',104,104),u=w.add(0,'worker',101.5,103.5),rows=new Set(),along=new Set()
 w.add(0,'farm',98.5,104.5)
 go(w,u,f)
 for(let t=0;t<3600;t++){w.step();if(u.job==='gather'&&!u.move&&w.gap(u,f)===0){rows.add(Math.round((u.x-f.x)*2));along.add(Math.round((u.y-f.y)*2))}}
 assert(rows.size>=4&&along.size>=5,'the farmer stands still: '+rows.size+' rows')
 assert(w.players[0].stock[0]>5000)
}
console.log('Pass: workers touch what they work on, and farmers walk their rows')
{
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 for(const k of ['cargo','frigate','boat','carrier']){
  const w=arena();w.land.fill(0);w.terrain.fill(-9);w.layoutChanged()
  for(let y=80;y<112;y++)w.land[cell(100,y)]=1
  w.layoutChanged()
  const fleet=Array.from({length:4},(_,i)=>w.add(0,k,86+i%2*4,90+(i>>1)*4))
  w.recount();go(w,fleet,{x:122.5,y:92.5})
  const last=fleet.map(u=>({x:u.x,y:u.y,vx:0,vy:0,a:u.angle,t:0})),top=types[k].speed/10
  for(let t=0;t<500;t++){
   w.step()
   fleet.forEach((u,i)=>{
    const p=last[i],vx=u.x-p.x,vy=u.y-p.y,turn=wrap(u.angle-p.a)
    assert(Math.hypot(vx-p.vx,vy-p.vy)<top*.16+.1,k+' lurched by '+Math.hypot(vx-p.vx,vy-p.vy).toFixed(3)+' at tick '+t+' moving '+Math.hypot(vx,vy).toFixed(3)+' job '+u.job)
    assert(Math.abs(turn-p.t)<.02,k+' twitched')
    assert(!w.land[cell(u.x,u.y)])
    Object.assign(p,{x:u.x,y:u.y,vx,vy,a:u.angle,t:turn})
   })
  }
  assert(fleet.every(u=>u.x>101||k==='cargo'),k+' never got round the headland')
 }
}
console.log('Pass: ships gather way, turn and stop smoothly')
{
 const w=new World({players:[{civ:0},{civ:2}],seed:5,map:0,era:3},true)
 for(const p of w.players){
  assert.equal(p.era,2)
  for(const a of w.owned.filter(a=>a.i===p.id&&a.b))assert(!w.orders(a).some(k=>types[k].tech),'something is left to research')
 }
}
console.log('Pass: Post Modern Day starts with everything researched')
