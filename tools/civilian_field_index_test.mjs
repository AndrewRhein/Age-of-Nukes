// Exact frozen field-selection semantics across owned-array lifecycle.
import assert from 'node:assert/strict'
import * as sim from '../engine/sim.mjs'
import * as economy from '../engine/economy.mjs'
import {exhaustedField} from '../engine/finite_farms.mjs'
const {access,fieldOwner,sourceFor}=economy
const FIELDS=12
const orderedField=(w,u,f)=>sourceFor(u,f,0)||exhaustedField(w,f)&&f.i===u.i
function oldOpen(w,u,near){
 let best=null,score=FIELDS**2
 for(const f of w.owned){
  if(f.k!=='field'||!sourceFor(u,f,0))continue
  const owner=fieldOwner(w,f)
  if(owner&&owner!==u)continue
  const d=(f.x-near.x)**2+(f.y-near.y)**2
  if(d<=score&&(d<score||!best)&&access(w,u,f)){best=f;score=d}
 }
 return best
}
// Send a crew to farm around one plot. Commit each worker to one field.
// A later field in the same district does not inherit an old order.
function oldPlan(w,units,o){
 const plan=new Map(),crew=units.filter(u=>u.k==='worker')
 if(!crew.length||o?.k!=='field'||!orderedField(w,crew[0],o))return plan
 const members=new Set(crew)
 // A reservation held outside this order is unavailable to every member.
 // Record that fact once instead of looking up the same farmer for every
 // worker. Keep the original owned-array order for equally near plots.
 const fields=w.owned.filter(f=>{
  if(f.k!=='field'||!orderedField(w,crew[0],f)||(f.x-o.x)**2+(f.y-o.y)**2>FIELDS**2)return false
  const owner=fieldOwner(w,f)
  return !owner||members.has(owner)
 })
 // The field that was clicked always goes to the closest worker.
 const holder=fieldOwner(w,o),free=!holder||members.has(holder)
 if(free){
  const near=u=>(o.x-u.x)**2+(o.y-u.y)**2
  const u=[...crew].sort((a,b)=>near(a)-near(b)||a.id-b.id).find(u=>access(w,u,o))
  if(u){
   plan.set(u.id,o)
   const index=fields.findIndex(f=>f.id===o.id)
   if(index!==-1)fields.splice(index,1)
  }
 }
 for(const u of crew){
  // When every eligible plot is assigned, the rest of a large crew waits.
  // Remove claimed candidates in place; unassigned plots keep their order.
  if(!fields.length)break
  if(plan.has(u.id))continue
  let best=-1,score=Infinity
  for(let i=0;i<fields.length;i++){
   const f=fields[i],rank=(f.x-u.x)**2+(f.y-u.y)**2
   if(rank>=score||!access(w,u,f))continue
   best=i;score=rank
  }
  if(best!==-1)plan.set(u.id,fields.splice(best,1)[0])
 }
 return plan
}

function fixture(e,seats,workers,plots){
 const w=new e.sim.World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),size:5,map:0,seed:301,peace:true})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 const crew=[],rows=[]
 for(const p of w.players){
  const X=14+(p.id%3)*145,Y=14+Math.floor(p.id/3)*105
  p.hq.x=X;p.hq.y=Y;w.footprint(p.hq,j=>w.block[j]=p.hq.id);p.stock.fill(50000)
  w.add(p.id,'farm',X+5,Y+5)
 }
 for(let j=0;j<plots;j++){
  const p=w.players[j%seats],k=Math.floor(j/seats),x=24+(p.id%3)*145+(k%20)*4.5,y=24+Math.floor(p.id/3)*105+Math.floor(k/20)*4.5
  const f=w.add(p.id,'field',x,y);rows.push(f)
  if(j%19===0)f.hp=0
  if(j%23===0)f.build=1
  if(j%29===0)f.stock=0
 }
 for(let j=0;j<workers;j++){
  const p=w.players[j%seats],k=Math.floor(j/seats),x=25+(p.id%3)*145+(k%20)*4.5,y=25+Math.floor(p.id/3)*105+Math.floor(k/20)%19*4.5
  const u=w.add(p.id,'worker',x,y);crew.push(u)
  const f=rows[j%rows.length]
  if(u.i===f.i&&j%5===0){u.task={field:f.id};f.farmer=u.id}
 }
 w.layoutChanged();w.recount()
 return {w,crew,rows}
}

function check(f,label){
 const {w,crew,rows}=f
 for(let i=0;i<crew.length;i++){
  const u=crew[i],near=rows[i%rows.length]
  assert.equal(economy.openField(w,u,near),oldOpen(w,u,near),label+' exact live open plot')
 }
 const plot=rows[1],group=crew.filter(u=>u.i===plot.i).slice(0,80)
 assert.deepEqual([...economy.fieldPlan(w,group,plot)],[...oldPlan(w,group,plot)],label+' exact ordered group plan')
}
for(const [seats,n,plots] of [[4,200,80],[4,2000,400],[12,6000,900]]){
 const f=fixture({sim},seats,n,plots)
 check(f,'initial')
 const {w,rows,crew}=f
 const plot=rows[1],group=crew.filter(u=>u.i===plot.i).slice(0,20)
 const plan=oldPlan(w,group,plot);assert(plan.size>0)
 w.command(plot.i,{ids:group.map(u=>u.id),kind:'go',what:'line',target:plot.id,queue:false,x:plot.x*100,y:plot.y*100})
 assert(group.some(u=>u.task?.field),'real field order took effect')
 check(f,'after actual command')
 rows[1].stock=0;rows[1+seats].hp=0;rows[1+2*seats].i=(plot.i+1)%seats
 const next=rows[1+3*seats];next.build=1
 const fresh=w.add(plot.i,'field',plot.x+2.5,plot.y+3.5);rows.push(fresh)
 check(f,'live ownership/stock/build and same-array append')
 w.owned=w.owned.filter(o=>o.hp>0);check(f,'replacement')
 w.tick++;w.layoutChanged();check(f,'tick and layout')
 console.log('Pass: '+seats+' seats '+n+' real civilian workers: exact frozen field search and actual group command, eligibility and invalidation')
}
class CustomWorld extends sim.World{}
const f=fixture({sim:{World:CustomWorld}},4,600,180)
check(f,'custom World')
console.log('Pass: custom World subclass retains live ordinary search')
