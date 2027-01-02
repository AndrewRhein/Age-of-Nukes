import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {begin} from '../engine/construction.mjs'
const records=new WeakMap(),step=World.prototype.step
World.prototype.step=function(...args){
 const result=step.apply(this,args)
 if(!records.has(this)){
  const p=this.players[0],worker=this.owned.find(u=>u.i===0&&u.k==='worker')||this.add(0,'worker',42.5,45.5)
  if(!p)return result
  for(const seat of this.players)seat.bot=false
  const old=this.last
  let spot
  for(let y=50;y<85&&!spot;y++)for(let x=50;x<85&&!spot;x++){const s=this.snap('market',x,y);if(this.site('market',s,0))spot=s}
  assert(spot)
  this.command(0,{kind:'build',what:'market',ids:[worker.id],x:spot.x*100,y:spot.y*100,target:0,queue:false})
  const site=this.ids[this.last];assert(this.last>old&&site.plan&&site.k==='market')
  worker.x=site.x-site.size/2-.24;worker.y=site.y+.25
  assert(begin(this,worker,site));assert(!site.plan&&site.build>0)
  const full=site.build
  this.idle(worker);const observer=this.add(2,"worker",site.x+3,site.y+3);this.idle(observer);this.recount()
  records.set(this,{worker,site,observer,full,first:this.tick})
 }else{
  const {worker,site,observer,full,first}=records.get(this)
  if(this.tick===first+25){
   worker.x=site.x-site.size/2-.24;worker.y=site.y+.25
   worker.job='build';worker.target=site.id;worker.dest={x:site.x,y:site.y}
   this.recount()
  }
  if(this.tick<first+25)assert.equal(site.build,full)
  if(this.tick===first+55){observer.x=140.5;observer.y=140.5;this.recount()}
  if(this.tick===first+65){this.command(0,{kind:'delete',what:'',ids:[site.id],x:0,y:0,target:0});this.recount()}
  if(this.tick===first+85){observer.x=site.x+3;observer.y=site.y+3;this.recount()}
 }
 return result
}
