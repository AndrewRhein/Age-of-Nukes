import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World,types,cell} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {KEY,RADIUS,DOME,WARMUP,WAVE,REACTION,DAMAGE,COOLDOWN,publicEvents} from '../engine/dome_surge.mjs'
// Controlled fictional game fixture: actual four 15-member enemy squads,
// a real Prophet, normal game health, and the normal match clock.
const setup={players:[{civ:1,bot:false},{civ:1,bot:false}],map:0,size:0,seed:198,mode:0,peace:true,reveal:2,resources:2,era:1}
function arena(extra={}){
 const w=new World({...setup,...extra},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const caster=w.add(0,'prophet',100,100)
 caster.stance='passive'
 const men=[]
 for(let k=0;k<4;k++){
  const theta=k*Math.PI/2,dx=Math.cos(theta),dy=Math.sin(theta),sq=w.newSquad()
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){
   const x=100+dx*(8.6+(row-1)*.82)-dy*(col-2)*.78
   const y=100+dy*(8.6+(row-1)*.82)+dx*(col-2)*.78
   const u=w.add(1,'rifle',x,y)
   u.sq=sq;u.stance='passive';u.angle=Math.atan2(100-y,100-x);u.turret=u.angle
   men.push(u)
  }
 }
 const friendly=w.add(0,'rifle',105,100);friendly.stance='passive'
 const far=w.add(1,'rifle',122,100);far.stance='passive'
 w.recount()
 return {w,caster,men,friendly,far}
}
const command=(w,u,key=KEY)=>w.command(u.i,{kind:'up',what:key,ids:[u.id],x:0,y:0,target:0,queue:false,attack:false})
const snapshot=(w,subjects)=>({tick:w.tick,events:publicEvents(w,w.players[0]),units:subjects.map(u=>({id:u.id,k:u.k,seat:u.i,x:u.x,y:u.y,angle:u.angle,hp:u.hp,max:u.max,sq:u.sq||0,reaction:u.surgeReaction?{start:u.surgeReaction.start,end:u.surgeReaction.end}:null}))})
const {w,caster,men,friendly,far}=arena(),subjects=[caster,...men],start=subjects.map(u=>({id:u.id,x:u.x,y:u.y,hp:u.hp,sq:u.sq||0}))
assert.equal(men.length,60);assert.equal(new Set(men.map(u=>u.sq)).size,4)
assert(command(w,caster))
assert.equal(publicEvents(w,w.players[0]).length,1)
assert.equal(men.filter(u=>u.hp<u.max).length,0)
const trace=[snapshot(w,subjects)]
let duplicate
for(let i=1;i<=67;i++){
 w.step()
 trace.push(snapshot(w,subjects))
 if(i===5)duplicate=decode(encode(w))
 if(i===WARMUP-1)assert.equal(men.filter(u=>u.hp<u.max).length,0,"Charging must not deal damage")
 if(i===WARMUP+WAVE-1){
  assert.equal(men.filter(u=>u.hp===u.max-DAMAGE).length,60,"Every member of the four squads takes one exact hit")
  assert.equal(men.filter(u=>u.surgeReaction).length,60,"Every surviving rifleman gets a timed reaction")
 }
 if(duplicate){
  if(i>5)duplicate.step()
  const rows=subjects.map(u=>duplicate.ids[u.id])
  assert.deepEqual(snapshot(duplicate,rows),snapshot(w,subjects),"Saved mid-charge world must preserve the exact visual/game sequence")
 }
}
assert.equal(friendly.hp,friendly.max);assert.equal(far.hp,far.max)
for(const [j,u] of men.entries()){
 assert.equal(u.sq,start[j+1].sq,"Squad membership preserved")
 assert(!u.surgeReaction,"Rifleman recovered")
 assert.equal(u.hp,u.max-DAMAGE)
 const before=Math.hypot(start[j+1].x-100,start[j+1].y-100),after=Math.hypot(u.x-100,u.y-100)
 assert(after>before+1.0,"Affected unit moved outward on open game ground")
}
assert.equal(caster.surgeReady,WARMUP+COOLDOWN)
assert(!command(w,caster),"Cooldown blocks another surge")
assert(!w.surgeEvents,"Event expires")
const endClone=clone(w);assert.equal(endClone.ids[caster.id].surgeReady,caster.surgeReady)
// An already dressed squad must keep the displacement while closing
// ranks around its new center. Reusing its expired pre-cast halt positions
// leaves a permanent ragged formation (or silently undoes the displacement).
{
 const {w,caster,men}=arena()
 const ranks=men.filter(u=>u.sq===men[0].sq)
 const center=()=>({x:ranks.reduce((sum,u)=>sum+u.x,0)/ranks.length,y:ranks.reduce((sum,u)=>sum+u.y,0)/ranks.length})
 for(let t=0;t<35;t++)w.step()
 assert(ranks.every(u=>u.halt),'The real idle formation must already have assigned slots')
 const before=center(),old=ranks.map(u=>u.halt)
 command(w,caster)
 for(let t=0;t<WARMUP+WAVE+REACTION+38;t++)w.step()
 const after=center()
 assert(after.x>before.x+2,'The squad must remain pushed away from the caster')
 assert(ranks.every((u,i)=>u.halt&&u.halt!==old[i]),'Squad retained obsolete pre-displacement slots')
 assert(ranks.every(u=>Math.hypot(u.x-u.halt.x,u.y-u.halt.y)<.08),'Recovered squad did not close ranks')
 const settled=ranks.map(u=>[u.x,u.y])
 for(let t=0;t<24;t++)w.step()
 assert.deepEqual(ranks.map(u=>[u.x,u.y]),settled,'Recovered formation jitters or drifts')
 console.log('Pass: displaced squad reforms around its new center, retains outward displacement and settles without jitter')
}
{
 const {w,caster,men}=arena()
 // One enemy is staged adjacent to a blocking cell: fantasy displacement
 // must not cross normal game terrain/structure bounds.
 for(const u of men.slice(1))u.hp=0
 const u=men[0];u.x=108.1;u.y=100
 w.land[cell(109.1,100)]=0
 command(w,caster);for(let t=0;t<WARMUP+WAVE+REACTION+4;t++)w.step()
 assert(u.x<109.,"Surge displacement must stop before blocked ground")
}
for(const extra of [{watch:true},{code:'TEST'},{mode:1}]){
 const {w,caster}=arena(extra)
 assert(!command(w,caster));assert(!w.surgeEvents)
}
{
 const {w,caster,men}=arena()
 command(w,caster);w.step()
 w.command(0,{kind:'stop',ids:[caster.id],x:0,y:0,target:0,queue:false})
 for(let t=0;t<WARMUP+WAVE+5;t++)w.step()
 assert(men.every(u=>u.hp===u.max),"Interrupted charge must not damage game units")
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({radius:RADIUS,dome:DOME,warmup:WARMUP,wave:WAVE,reaction:REACTION,damage:DAMAGE,subjects:start,frames:trace}))
console.log("Pass: actual four 15-member rifle squads hit once, outward displacement, recovery, ordinary terrain, allied/range/local/cooldown/cancel guards, mid-charge save determinism")
