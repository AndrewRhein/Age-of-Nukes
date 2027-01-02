// Pinned Node22.17 actual game regression. Separate exact engine directories.
// BASE=/.../engine CAND=/.../engine CIVS=none MODE=pair SIZE=5 SEATS=12 MAP=11 SEED=77 node site_world_pair.mjs
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const mode=process.env.MODE||'pair',BASE=process.env.BASE,CAND=process.env.CAND
const load=async(d)=>{assert(d);const u=name=>pathToFileURL(resolve(d,name)).href;return {World:(await import(u('sim.mjs'))).World,encode:(await import(u('save.mjs'))).encode,decode:(await import(u('save.mjs'))).decode,access:(await import(u('economy.mjs'))).access,buildDistance:(await import(u('construction.mjs'))).buildDistance}}
const room=(n,map,size,seed,{peace=true,conquest=true,watch=true,era=0,resources=1,pop=500}={})=>({mode:1,conquest,watch,players:Array.from({length:n},(_,i)=>({name:'Seat '+(i+1),civ:i%9,color:i,bot:watch||i!==0,team:0})),map,size,seed,peace,hard:true,resources,era,pop,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})
const n=Number(process.env.SEATS||12),map=Number(process.env.MAP||11),size=Number(process.env.SIZE||5),seed=Number(process.env.SEED||77),limit=Number(process.env.TICKS||1800),peace=process.env.PEACE!=='0',conquest=process.env.CONQUEST!=='0',pop=Number(process.env.POP||500)
const bytes=(api,w)=>Buffer.from(api.encode(w)),sha=x=>createHash('sha256').update(x).digest('hex')
function decodedDigest(root){
 const h=createHash('sha256'),seen=new WeakMap();let next=0
 const put=(tag,value='')=>{const b=Buffer.isBuffer(value)?value:Buffer.from(String(value));h.update(tag+':'+b.length+':');h.update(b)}
 function visit(v){
  if(v===null){put('null');return}
  const t=typeof v;if(t==='undefined'){put('undef');return}
  if(t==='number'){const b=Buffer.allocUnsafe(8);b.writeDoubleLE(v);put('number',b);return}
  if(t==='string'||t==='boolean'||t==='bigint'){put(t,String(v));return}
  if(t!=='object')throw Error('unexpected decoded type '+t)
  if(seen.has(v)){put('ref',seen.get(v));return}
  seen.set(v,next);put('objectId',next++);
  if(ArrayBuffer.isView(v)){put('view',v.constructor.name);put('bytes',Buffer.from(v.buffer,v.byteOffset,v.byteLength));return}
  if(v instanceof ArrayBuffer){put('buffer',Buffer.from(v));return}
  if(v instanceof Date){put('date',v.getTime());return}
  if(v instanceof Map){put('map',v.size);for(const [k,x] of v){visit(k);visit(x)}return}
  if(v instanceof Set){put('set',v.size);for(const x of v)visit(x);return}
  if(Array.isArray(v))put('array',v.length);else put('prototype',Object.getPrototypeOf(v)===null?'null':v.constructor?.name||'Object')
  const keys=Object.keys(v);put('keys',keys.length);for(const k of keys){put('key',k);visit(v[k])}
 }
 visit(root);return h.digest('hex')
}
if(mode==='independent'){
 const api=await load(process.env.SIDE==='candidate'?CAND:BASE),w=new api.World(room(n,map,size,seed,{peace,conquest,pop}))
 function state(x,label){const a=bytes(api,x),b=bytes(api,x),ga=decodedDigest(deserialize(a)),gb=decodedDigest(deserialize(b));assert.equal(ga,gb);console.log(JSON.stringify({label,tick:x.tick,first:sha(a),repeat:sha(b),repeatSame:a.equals(b),graph:ga,owned:x.owned.length,spent:x.players.reduce((s,p)=>s+(p.record?.spent||0),0)}))}
 state(w,'opening');while(w.tick<limit&&w.win===-1){w.step();if(w.tick%300===0)state(w,'checkpoint')}
 const restored=api.decode(bytes(api,w));for(let t=0;t<60&&restored.win===-1;t++)restored.step();state(restored,'saved continuation')
}else{
 const a=await load(BASE),b=await load(CAND)
 function same(x,y,label){const p=bytes(a,x),q=bytes(b,y);if(!p.equals(q)){const pp=bytes(a,x),qq=bytes(b,y),g=decodedDigest(deserialize(p)),h=decodedDigest(deserialize(q));console.log(JSON.stringify({byteDifference:label,old:sha(p),candidate:sha(q),oldRepeat:sha(pp),candidateRepeat:sha(qq),oldGraph:g,candidateGraph:h}));assert.equal(g,h,'complete ordered decoded graph');assert.fail(label+' raw byte difference despite exact decoded graph')}return sha(p)}
 const pct=(v,q)=>{const x=[...v].sort((a,b)=>a-b);return x[Math.min(x.length-1,Math.floor(q*x.length))]||0}
 function pair(f){const [n,map,size,seed,ticks,peace,conquest]=f,x=new a.World(room(n,map,size,seed,{peace,conquest,pop})),y=new b.World(room(n,map,size,seed,{peace,conquest,pop})),old=[],next=[]
  same(x,y,'opening')
  while(x.tick<ticks&&x.win===-1&&y.win===-1){let p,q;if(x.tick%2===0){let t=performance.now();x.step();p=performance.now()-t;t=performance.now();y.step();q=performance.now()-t}else{let t=performance.now();y.step();q=performance.now()-t;t=performance.now();x.step();p=performance.now()-t}if(x.tick>=600){old.push(p);next.push(q)}if(x.tick%300===0)same(x,y,'checkpoint '+x.tick)}
  assert.equal(x.tick,y.tick);assert.equal(x.win,y.win);const final=same(x,y,'final'),sx=a.decode(bytes(a,x)),sy=b.decode(bytes(b,y));for(let i=0;i<60&&sx.win===-1&&sy.win===-1;i++){sx.step();sy.step()}
  const saved=same(sx,sy,'saved continuation');assert.deepEqual(x.players.map(p=>[p.stock,p.record?.spent]),y.players.map(p=>[p.stock,p.record?.spent]))
  console.log(JSON.stringify({fixture:f,edge:x.n,tick:x.tick,owned:x.owned.length,spent:x.players.reduce((s,p)=>s+(p.record?.spent||0),0),final,saved,step:{oldP50:pct(old,.5),oldP95:pct(old,.95),candidateP50:pct(next,.5),candidateP95:pct(next,.95),pairedMedian:pct(next.map((v,i)=>v-old[i]),.5),oldTotal:old.reduce((p,v)=>p+v,0),candidateTotal:next.reduce((p,v)=>p+v,0)}}))
 }
 function advance(x,y,ticks,label){for(let j=0;j<ticks&&x.win===-1&&y.win===-1;j++){x.step();y.step();if(x.tick%150===0)same(x,y,label+' tick '+x.tick)}assert.equal(x.tick,y.tick);assert.equal(x.win,y.win)}
 function pick(w,api,k,workers,wet=false){const h=w.players[0].hq,spots=[],seen=new Set()
  for(let j=0;j<w.land.length;j++){if(wet?!!w.land[j]:!w.land[j])continue;const x=j%w.n+.5,y=Math.floor(j/w.n)+.5,r=(x-h.x)**2+(y-h.y)**2;if(!wet&&r>35*35)continue;spots.push({x,y,r})}
  spots.sort((a,b)=>a.r-b.r)
  for(const q of spots){const spot=w.snap(k,q.x,q.y),key=spot.x+':'+spot.y;if(seen.has(key))continue;seen.add(key);if(!w.site(k,spot,0))continue;const worker=[...workers].sort((u,v)=>(u.x-spot.x)**2+(u.y-spot.y)**2-(v.x-spot.x)**2-(v.y-spot.y)**2).find(u=>api.access(w,u,spot,api.buildDistance));if(worker)return {spot,worker}}
  assert.fail('no actual reachable legal '+k+' footprint')
 }
 function issue(x,y,k,spot,worker,paid){const p=x.players[0],q=y.players[0],before=p.stock.slice(),beforeOther=q.stock.slice(),count=x.owned.length,otherCount=y.owned.length
  assert.equal(x.site(k,spot,0),paid);assert.equal(y.site(k,spot,0),paid)
  const c={kind:'build',what:k,ids:[worker.id],x:Math.round(spot.x*100),y:Math.round(spot.y*100),queue:false};x.command(0,c);y.command(0,c)
  const cost=before.map((v,r)=>v-p.stock[r]);assert.deepEqual(cost,beforeOther.map((v,r)=>v-q.stock[r]))
  if(!paid){assert(cost.every(v=>v===0));assert.equal(x.owned.length,count);assert.equal(y.owned.length,otherCount);console.log(JSON.stringify({blocked:k,cost,sha:same(x,y,'blocked')}));return null}
  assert(cost.some(v=>v>0));assert.equal(x.owned.length,count+1);assert.equal(y.owned.length,otherCount+1);const u=x.owned.at(-1),v=y.owned.at(-1);assert.equal(u.id,v.id);assert.equal(u.k,k);assert.equal(v.k,k);console.log(JSON.stringify({paid:k,cost,plan:u.id,sha:same(x,y,'paid '+k)}));return u.id
 }
 if(mode==='paid'){
  const f=[8,12,4,123],opts={peace:true,conquest:true,watch:false,era:2,resources:2},x=new a.World(room(...f,opts)),y=new b.World(room(...f,opts));same(x,y,'paid opening');advance(x,y,300,'preparation')
  const workers=w=>w.owned.filter(u=>u.i===0&&u.k==='worker'&&!u.inside&&u.hp>0);assert(workers(x).length>=2&&x.army.length>=128)
  issue(x,y,'field',x.snap('field',x.players[0].hq.x,x.players[0].hq.y),workers(x)[0],false)
  const bridge=pick(x,a,'bridge',workers(x),true),otherBridge=pick(y,b,'bridge',workers(y),true);assert.deepEqual(bridge.spot,otherBridge.spot);assert.equal(bridge.worker.id,otherBridge.worker.id);const id=issue(x,y,'bridge',bridge.spot,bridge.worker,true)
  const field=pick(x,a,'field',workers(x).filter(u=>u.id!==bridge.worker.id)),otherField=pick(y,b,'field',workers(y).filter(u=>u.id!==otherBridge.worker.id));assert.deepEqual(field.spot,otherField.spot);assert.equal(field.worker.id,otherField.worker.id);const fieldId=issue(x,y,'field',field.spot,field.worker,true)
  const done={};while(x.tick<6300&&x.win===-1&&y.win===-1){x.step();y.step();for(const [key,planId] of [['bridge',id],['field',fieldId]]){const p=x.ids[planId],q=y.ids[planId];assert.equal(!!p,!!q);if(p&&q){assert.equal(!!p.build,!!q.build);assert.equal(!!p.plan,!!q.plan);if(p.hp>0&&!p.build&&!p.plan&&!done[key])done[key]=x.tick}}if(x.tick%150===0)same(x,y,'paid lifecycle '+x.tick);if(done.bridge&&done.field)break}
  assert(done.bridge&&done.field,'ordinary paid bridge and field must complete');console.log(JSON.stringify({completed:done,tick:x.tick,sha:same(x,y,'paid completion')}))
 }else if(mode==='sequence'){pair([12,11,5,77,1800,true,true]);pair([8,12,4,123,600,true,true])}
 else pair([n,map,size,seed,limit,peace,conquest])
}
