// QA-only paired current exact civilian field construction receipt proof.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const spec=JSON.parse(process.env.AON_FIELD_SPEC||'{}')
assert.equal(process.version,'v22.17.0');assert.equal(process.env.CIVS,'none')
const engine=resolve(process.env.AON_FIELD_ENGINE),url=name=>pathToFileURL(resolve(engine,name+'.mjs')).href
const {World,cell,price}=await import(url('sim')),{Results}=await import(url('results')),{encode}=await import(url('save')),{buildDistance}=await import(url('construction')),{access}=await import(url('economy'))
const sha=b=>createHash('sha256').update(b).digest('hex')
function decodedDigest(root){const h=createHash('sha256'),seen=new WeakMap();let next=0;const put=(tag,value='')=>{const b=Buffer.isBuffer(value)?value:Buffer.from(String(value));h.update(tag+':'+b.length+':');h.update(b)}
 function visit(v){if(v===null){put('null');return}const t=typeof v;if(t==='undefined'){put('undef');return}if(t==='number'){const b=Buffer.allocUnsafe(8);b.writeDoubleLE(v);put('number',b);return}if(t==='string'||t==='boolean'||t==='bigint'){put(t,String(v));return}assert.equal(t,'object');if(seen.has(v)){put('ref',seen.get(v));return}seen.set(v,next);put('objectId',next++);if(ArrayBuffer.isView(v)){put('view',v.constructor.name);put('bytes',Buffer.from(v.buffer,v.byteOffset,v.byteLength));return}if(v instanceof ArrayBuffer){put('buffer',Buffer.from(v));return}if(v instanceof Date){put('date',v.getTime());return}if(v instanceof Map){put('map',v.size);for(const [k,x] of v){visit(k);visit(x)}return}if(v instanceof Set){put('set',v.size);for(const x of v)visit(x);return}put(Array.isArray(v)?'array':'prototype',Array.isArray(v)?v.length:(Object.getPrototypeOf(v)===null?'null':v.constructor?.name||'Object'));const keys=Object.keys(v);put('keys',keys.length);for(const k of keys){put('key',k);visit(v[k])}}
 visit(root);return {graph:h.digest('hex'),objects:next}
}
function digest(w,label){const a=Buffer.from(encode(w)),b=Buffer.from(encode(w)),g=decodedDigest(deserialize(a)),h=decodedDigest(deserialize(b));assert.deepEqual(g,h);return {label,tick:w.tick,raw:sha(a),repeatRaw:sha(b),...g}}

const room={mode:1,conquest:true,watch:true,players:Array.from({length:spec.seats},(_,i)=>({name:'Seat '+(i+1),civ:i%9,color:i,bot:true,team:0})),map:spec.map,size:1,seed:spec.seed,peace:spec.peace,hard:spec.hard,resources:1,era:0,pop:300,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}
const w=new World(room);w.results=new Results(w)
const plans=[],byId=new Map(),graph=[],samples=[];let witness=null,edge=null
const command=World.prototype.command,work=World.prototype.work
World.prototype.command=function(i,c){
 const track=this===w&&c.kind==='build'&&c.what==='field'
 const before=track?this.owned.length:0,p=track?this.players[i]:null,stock=p?.stock.slice(),spent=p?.record.spent
 const v=command.call(this,i,c)
 if(track)for(const o of this.owned.slice(before))if(o.k==='field'&&o.build&&o.plan&&o.i===i){
  const cost=price(p,'field'),delta=stock.map((x,j)=>x-p.stock[j])
  assert.deepEqual(delta,stock.map((_,j)=>cost[j]||0),'ordinary accepted field debit')
  assert.equal(p.record.spent-spent,cost.reduce((a,b)=>a+b,0))
  const q={id:o.id,seat:i,tick:this.tick,initialLabor:o.build,delta,stockBefore:stock,stockAfter:p.stock.slice(),spentBefore:spent,spentAfter:p.record.spent,builders:c.ids.slice(),firstLabor:null,complete:null}
  plans.push(q);byId.set(o.id,q)
  if(spec.id==='islands77'&&i===0&&this.tick===2867){assert.equal(witness,null);witness=q}
 }
 return v
}
World.prototype.work=function(u,...args){
 const q=this===w&&u.k==='worker'&&u.job==='build'?byId.get(u.target):null,o=q&&this.ids[q.id],before=o?.build
 const v=work.call(this,u,...args)
 if(q&&o&&o.build<before){q.firstLabor??=this.tick;if(!o.build)q.complete??=this.tick}
 return v
}
function capture(){
 const rows=w.players.map(p=>{const own=w.owned.filter(o=>o.i===p.id&&o.hp>0)
  return {seat:p.id,stock:p.stock.slice(),raw:(p.delivered||[0,0,0]).slice(),earned:w.results.rows[p.id].income.slice(),spent:p.record.spent,workers:own.filter(o=>o.k==='worker').length,centers:own.filter(o=>['hq','townCenter'].includes(o.k)&&!o.build).length,fields:own.filter(o=>o.k==='field'&&!o.build).length,pendingFields:own.filter(o=>o.k==='field'&&o.build).length}
 })
 samples.push({tick:w.tick,rows});graph.push(digest(w,'snapshot'))
}
try{
 capture()
 while(w.tick<3600&&w.win===-1){
  w.step();w.results.record(w)
  if(witness&&w.tick===2900){const o=w.ids[witness.id],u=w.owned.find(x=>x.i===witness.seat&&x.k==='worker'&&x.job==='build'&&x.target===witness.id)
   if(o&&u){const f=Object.create(w);f.regions={...(w.regions||{})};edge={tick:w.tick,id:o.id,worker:u.id,build:o.build,plan:!!o.plan,gap:buildDistance(o,u.x,u.y),centerGap:buildDistance(o,Math.floor(u.x)+.5,Math.floor(u.y)+.5),pathLength:u.path?.length??null,routeMatches:u.routeId===o.id,walkable:w.walkable(u,cell(u.x,u.y)),accessible:access(f,u,o,buildDistance)}}
  }
  if(w.tick%600===0||spec.id==='islands77'&&w.tick===2866)capture()
 }
}finally{World.prototype.command=command;World.prototype.work=work}
if(graph.at(-1).tick!==w.tick)capture()
const rows=plans.map(q=>({...q,finalLabor:w.ids[q.id]?.build??null,present:!!(w.ids[q.id]?.hp>0)}))
const observed=witness?rows.find(q=>q.id===witness.id):null
console.log(JSON.stringify({spec,tick:w.tick,win:w.win,graph,samples,fieldPlanCount:rows.length,paidFieldReceiptHash:sha(JSON.stringify(rows)),fieldReceipts:rows,observed,edge}))
