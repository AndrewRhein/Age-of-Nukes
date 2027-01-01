// Fictional game formation geometry only: no combat orders or weapon rules.
import assert from 'node:assert/strict'
import {World,useSize} from '../engine/sim.mjs'
import {types} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {formationEnvelope} from '../engine/formations.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
function setup(){
 const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],seed:87,map:0,era:2,pop:300},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.wild=[];w.carcasses=[];w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players){p.hq.x=p.id===0?15:w.n-15;p.hq.y=15}
 const tokens=[],actors=[]
 for(const [idx,k] of ['rifle','mg','mortar','mg'].entries()){
  const sq=w.newSquad(),n=types[k].squad||1
  for(let j=0;j<n;j++){
   const u=w.add(0,k,75+idx*6+j%3,85+Math.floor(j/3))
   u.sq=sq;u.squadCapacity=n;u.stance='passive';actors.push(u)
  }
  tokens.push(-sq)
 }
 for(const [j,k] of ['dog','arty'].entries()){
  const u=w.add(0,k,78+j*5,94);u.stance='passive';tokens.push(u.id);actors.push(u)
 }
 const foreign=w.add(1,'worker',w.n-20,20)
 w.recount()
 return {w,tokens,actors,foreign}
}
const token=u=>u.sq?-u.sq:u.id
const r=x=>Math.round(x*10000)/10000
const eq=(a,b)=>Math.abs(a-b)<.015
const sorted=xs=>xs.map(p=>[r(p[0]),r(p[1])].join(',')).sort()
const cmd=(tokens,deg,cols,x=110,y=105,queue=false)=>({kind:'go',what:'unit@'+deg+':'+cols,ids:tokens,x:x*100,y:y*100,target:0,queue,attack:false})
function inspect(f,c){
 const {w,tokens,actors}=f,group=w.selection(0,c).filter(u=>!u.b),before=encode(w)
 const plan=w.positions(group,c,c.x/100,c.y/100),reply=w.markers(0,c,true,true)
 assert.deepEqual(encode(w),before,'Preview mutated actual game World')
 const parsed=formationEnvelope(c);assert(parsed)
 assert.equal(reply.entities.length,tokens.length)
 assert.equal(reply.squads.length,4);assert.equal(reply.slots.length,2)
 assert(w.markers(0,c,true).entities===undefined,'Legacy detailed reply changed')
 const by=new Map()
 for(const slot of plan){const id=token(slot.unit);if(!by.has(id))by.set(id,[]);by.get(id).push(slot)}
 for(const e of reply.entities){
  const m=by.get(e.token);assert(m&&m.length===e.count);assert.equal(e.kind,m[0].unit.k)
  const center=[0,1].map(axis=>r(m.reduce((t,s)=>t+r(axis?s.y:s.x),0)/m.length))
  assert.deepEqual(e.point,center,'Identity is not the actual planned centroid')
 }
 const flat=reply.slots.concat(...reply.squads)
 assert.deepEqual(sorted(flat),sorted(plan.map(s=>[s.x,s.y])))
 const front=e=>e.point[0]*Math.cos(parsed.heading)+e.point[1]*Math.sin(parsed.heading)
 const range=e=>spec(w.players[0],e.kind).range||0
 const ordered=[...reply.entities].sort((a,b)=>front(b)-front(a)||a.token-b.token)
 const cols=Math.min(parsed.columns,tokens.length)
 const rows=[]
 for(let j=0;j<ordered.length;j+=cols)rows.push(ordered.slice(j,j+cols))
 for(const row of rows)assert(row.every(e=>eq(front(e),front(row[0]))),'Requested game entity columns did not group into a row')
 for(let j=1;j<rows.length;j++){
  assert(front(rows[j-1][0])>front(rows[j][0]))
  assert(Math.max(...rows[j-1].map(range))<=Math.min(...rows[j].map(range)),'Existing abstract game display role ordering changed')
 }
 if(cols===1){
  const expected=[...reply.entities].sort((a,b)=>range(a)-range(b)||a.token-b.token)
  assert.deepEqual(ordered.map(x=>x.token),expected.map(x=>x.token),'Stable game entity tie order changed')
 }
 return {plan,reply}
}
{
 const f=setup(),{w,tokens,actors}=f
 for(const [deg,cols] of [[90,1],[90,tokens.length],[0,2],[315,3]])inspect(f,cmd(tokens.slice().reverse(),deg,cols))
 const c=cmd(tokens,90,2)
 const p=inspect(f,c)
 w.command(0,c)
 for(const s of p.plan){assert(eq(s.unit.dest.x,s.x)&&eq(s.unit.dest.y,s.y));assert(eq(s.unit.facing,Math.PI/2))}
 const queued=cmd(tokens,315,1,125,112,true),next=inspect(f,queued)
 w.command(0,queued)
 for(const s of next.plan){const leg=s.unit.route.at(-1);assert(leg&&eq(leg.x,s.x)&&eq(leg.y,s.y));assert(eq(leg.facing,-Math.PI/4))}
 const saved=decode(encode(w)),copied=clone(w);useSize(saved.n)
 const moveState=world=>actors.map(old=>{const u=world.ids[old.id];return [u.id,u.sq,u.x,u.y,u.angle,u.job,u.facing,u.dest,u.route.map(v=>[v.x,v.y,v.facing])]})
 for(let i=0;i<450;i++){w.step();saved.step();copied.step()}
 assert.deepEqual(moveState(saved),moveState(w),'Saved game movement envelope diverged')
 assert.deepEqual(moveState(copied),moveState(w),'Cloned game movement envelope diverged')
 assert(actors.every(u=>!u.sq||tokens.includes(-u.sq)),'Game formation identity was lost')
 console.log('Pass: exact mixed game envelope rows/columns/facing, stable role ties, native-local marker identity, actual dispatch/queue and clone/save')
}
{
 const f=setup(),{w,tokens,foreign}=f
 const normal={...cmd(tokens,90,2),what:'unit '}
 for(const what of ['unit@360:2','unit@90:0','unit@90:9999','unit@090:2','unit@90:02','unit@90:2 extra']){
  assert.equal(formationEnvelope({...normal,what}),null)
  assert.deepEqual(w.markers(0,{...normal,what}),w.markers(0,normal))
 }
 assert.equal(formationEnvelope({...cmd(tokens,90,2),ids:[tokens[0],tokens[0]]}),null)
 assert.equal(formationEnvelope({...cmd(tokens,90,2),target:foreign.id}),null)
 const c=cmd([...tokens,foreign.id,999999],90,2)
 const marked=w.markers(0,c,true,true)
 assert(marked.entities.every(e=>tokens.includes(e.token)),'Foreign or missing game entity leaked through local marker identity')
 assert.deepEqual(w.markers(0,{...normal,what:'unit@90'}),w.markers(0,normal),'Old mixed unit@ fallback changed')
 console.log('Pass: malformed/legacy formats and foreign/stale entity filtering')
}
{
 const {w}=setup(),ids=[]
 for(let i=0;i<500;i++)ids.push(w.add(0,'worker',70+i%20,60+Math.floor(i/20)).id)
 w.recount()
 const c=cmd(ids,90,20,104,104),p=w.markers(0,c,true,true)
 assert.equal(p.slots.length,500);assert.equal(p.entities.length,500);assert.equal(p.squads.length,0)
 assert.equal(new Set(p.entities.map(e=>e.token)).size,500)
 assert.equal(new Set(p.slots.map(e=>e.join(','))).size,500)
 console.log('Pass: 500 independent fictional game movement slots retain distinct identities and positions')
}
