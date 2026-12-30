import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {common} from '../engine/formations.mjs'

function fixture(){
 const w=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.wild=[]
 for(const o of w.objs)if(o.i<0)o.hp=0
 const sq=w.newSquad()
 const m=Array.from({length:15},(_,j)=>Object.assign(w.add(0,'rifle',40+(j%3-1)*.76,100+((j/3|0)-2)*.76),{sq,stance:'passive'}))
 const other=w.newSquad(),foreign=Object.assign(w.add(1,'rifle',100,120),{sq:other,stance:'passive'})
 const unit=w.add(0,'worker',41,107)
 w.recount()
 return {w,sq,m,foreign,unit}
}
const cmd=(sq,x,y,queue=false)=>({kind:'go',what:'line',ids:[-sq],x:x*100,y:y*100,queue})
const copy=(w)=>decode(encode(w))
{
 const {w,sq,m,foreign,unit}=fixture()
 const ids=[-sq,unit.id,-foreign.sq,-sq,m[4].id]
 assert.deepEqual(w.selection(0,{kind:'go',ids}),[...m,unit])
 assert.equal(w.selection(0,{kind:'delete',ids:[-sq]}).length,0,'a squad token must never delete everyone')
 assert.equal(w.selection(0,{kind:'go',ids:[-foreign.sq,-999999]}).length,0)
 assert.deepEqual(w.selection(0,{ids:[m[4].id]}),[m[4],...m.filter(u=>u!==m[4])],'legacy selection still works')
 for(const u of m)u.formation='box'
 assert.equal(common([...m,{id:901,i:0,formation:'line'},{id:902,i:0,formation:'line'}]),'line','one formation vote per entity')
 assert.equal(w.markers(0,cmd(sq,80,100)).length,15)
 const detailed=w.markers(0,{...cmd(sq,80,100),ids:[-sq,unit.id]},true)
 assert.equal(detailed.slots.length,1)
 assert.equal(detailed.squads.length,1);assert.equal(detailed.squads[0].length,15)

 const timeline=new Timeline(1000,100)
 timeline.add({seat:0,nonce:'stable',stamp:1000,seq:1},cmd(sq,80,100))
 m[0].hp=0; m[1].hp=0; w.recount()
 // Command was issued before its first selected soldiers disappeared.
 while(w.tick<=4){for(const o of timeline.due(w.tick))w.command(o.seat,o.c);w.step()}
 assert(m.slice(2).every(u=>u.job==='move'),'late command lost its squad when the anchor fell')
 assert.equal(foreign.job,'idle')
 for(const u of m.slice(3))u.hp=0
 w.recount()
 const last=w.markers(0,{...cmd(sq,90,130),ids:[-sq,unit.id]},true)
 assert.equal(last.squads.length,1);assert.equal(last.squads[0].length,1)
 assert.equal(last.slots.length,1,'last survivor merged into a different formation entity')

 console.log('Pass: stable squad token, mixed entity order, owner check, actor deletion, formation votes and delayed order after casualties')
}
{
 const {w,sq,m}=fixture()
 w.command(0,cmd(sq,85,100))
 // Model a leader who arrives significantly before the remainder.
 const first=m[0];first.x=first.dest.x;first.y=first.dest.y;w.idle(first)
 const next=cmd(sq,85,135,true)
 const slots=w.markers(0,next)
 assert.equal(slots.length,15)
 w.command(0,next)
 assert(m.every(u=>u.route.length===1),'Shift must enqueue even on the early arrival')
 assert(m.every(u=>u.route[0].squadLeg===first.route[0].squadLeg),'all files share one next leg')
 for(let t=0;t<3;t++)w.step()
 assert.equal(first.job,'idle','early file started the next leg alone')
 const clone=copy(w)
 assert(clone.ids[m[0].id].route[0].squadLeg===clone.ids[m[1].id].route[0].squadLeg)
 // Remove the straggler and finish; no barrier may retain a casualty.
 m[1].hp=0;clone.ids[m[1].id].hp=0
 let released=false
 for(let t=0;t<420;t++){
  w.step();clone.step()
  const live=m.filter(u=>u.hp>0)
  for(const u of live){const v=clone.ids[u.id];assert.deepEqual([u.x,u.y,u.job,u.route.length],[v.x,v.y,v.job,v.route.length])}
  const departed=live.filter(u=>!u.route.length).length
  assert(departed===0||departed===live.length,'squad moved to its next waypoint in separate ticks')
  if(departed===live.length)released=true
 }
 assert(released&&m.filter(u=>u.hp>0).every(u=>Math.hypot(u.x-85,u.y-135)<3))
 console.log('Pass: whole-squad queued turn waits, releases together, drops casualties and survives save/reload')
}
{
 const {w,sq,m,unit}=fixture()
 w.command(0,cmd(sq,75,100))
 m[0].route=Array.from({length:20},()=>({x:70,y:100}))
 const c={...cmd(sq,80,120,true),ids:[-sq,unit.id]}
 assert.equal(w.markers(0,c).length,1,'preview must omit full squad as a whole')
 w.command(0,c)
 assert.equal(m[0].route.length,20)
 assert(m.slice(1).every(u=>u.route.length===0),'partial squad queue accepted')
 assert.equal(unit.job,'move','unrelated unit should still receive order')
 console.log('Pass: queue capacity is atomic per squad; independent units unaffected')
}

{
 const {w,sq,m,unit}=fixture()
 const go={...cmd(sq,62,100),what:'unit@90'}
 const before=encode(w)
 const points=w.markers(0,go,true).squads[0]
 assert.deepEqual(encode(w),before,'preview changed the match')
 assert.equal(new Set(points.map(p=>p[0])).size,5)
 assert.equal(new Set(points.map(p=>p[1])).size,3)
 const sorted=pts=>pts.map(p=>p.map(x=>x.toFixed(4)).join(',')).sort()
 w.command(0,go)
 assert.deepEqual(sorted(m.map(u=>[u.dest.x,u.dest.y])),sorted(points))
 assert(m.every(u=>u.facing===Math.PI/2&&u.convoy&&u.job==='move'))
 const turn={...cmd(sq,62,123,true),what:'unit@315'}
 const next=w.markers(0,turn,true).squads[0]
 w.command(0,turn)
 assert.deepEqual(sorted(m.map(u=>[u.route[0].x,u.route[0].y])),sorted(next))
 assert(m.every(u=>u.route[0].facing===-Math.PI/4))
 for(let i=0;i<25;i++)w.step()
 const replay=copy(w)
 for(let i=0;i<270;i++){w.step();replay.step()}
 for(const u of m){
  const v=replay.ids[u.id]
  assert.deepEqual([u.x,u.y,u.angle,u.job],[v.x,v.y,v.angle,v.job])
  assert.equal(u.job,'idle')
  assert.equal(u.angle,-Math.PI/4)
  assert(Math.hypot(u.x-62,u.y-123)<2)
 }
 const normal={...cmd(sq,80,123),what:'unit '}
 for(const what of ['unit@360','unit@-1','unit@1.5','unit@0900','unit@NaN','unit@90 patrol'])
  assert.deepEqual(w.markers(0,{...normal,what}),w.markers(0,normal))
 for(const extra of [{ids:[-sq,unit.id]},{ids:[m[0].id]},{attack:true}])
  assert.deepEqual(w.markers(0,{...go,...extra}),w.markers(0,{...go,...extra,what:'unit '}))
 console.log('Pass: squad facing preview, queue, reload, final heading and ordinary order fallbacks')
}
{
 const {w,sq,m}=fixture()
 for(const u of m.slice(1))u.hp=0
 w.recount()
 w.command(0,{...cmd(sq,40,120),what:'unit@0'})
 for(let i=0;i<140;i++)w.step()
 assert.equal(m[0].job,'idle')
 assert.equal(m[0].angle,0,'last survivor ignored explicit east facing')
 console.log('Pass: surviving squad member faces east after moving south')
}
{
 const {w,sq,m}=fixture()
 const go={...cmd(sq,80,100),what:'unit@90'}
 const open=w.markers(0,go)
 const wall=Array.from({length:7},(_,j)=>w.add(1,'reinforced',81.5,97.5+j))
 assert.deepEqual(w.markers(0,go),open,'rotation exposed a foreign wall')
 for(const b of wall)b.i=0
 const shifted=w.markers(0,go)
 assert.notDeepEqual(shifted,open)
 assert(shifted.every(([x])=>x<81),'outside file inside friendly wall')
 w.command(0,go)
 assert(m.every(u=>u.facing===Math.PI/2&&u.dest.x<81))
 for(const degrees of [0,1,45,90,135,180,225,270,315,359]){
  const c={...cmd(sq,1,1),what:'unit@'+degrees}
  const preview=w.markers(0,c)
  w.command(0,c)
  assert(preview.every(([x,y])=>x>=1&&y>=1))
  for(const u of m){
   assert(preview.some(([x,y])=>Math.hypot(x-u.dest.x,y-u.dest.y)<.001))
   assert(Math.cos(u.facing-degrees*Math.PI/180)>.999999)
  }
 }
 console.log('Pass: rotated squad fits map edges and friendly walls without previewing hidden walls')
}
