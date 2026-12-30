// Civilian AI survey: exact old ordered source/depot/steel semantics.
// No combat, route, timing threshold or production feature flag.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World} from '../engine/sim.mjs'
import {dropFor} from '../engine/economy.mjs'
import {survey} from '../engine/city.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
// Frozen 88ba pre-optimization algorithm; intentionally unoptimized.
function oldSurvey(w,p,m,s){
 if(m.surveyed&&w.tick-m.surveyed<100&&m.surveyedLayout===s.drops)return
 m.surveyed=w.tick;m.surveyedLayout=s.drops
 const drops=[0,1,2].map(r=>s.sites.filter(o=>dropFor({i:p.id,carry:r},o)))
 m.sources=[[],[],[]]
 m.deposits=[]
 for(const a of w.objs){
  if(a.i!==-1||a.r===undefined||a.hp<=0)continue
  let haul=Infinity
  for(const d of drops[a.r])haul=Math.min(haul,(a.x-d.x)**2+(a.y-d.y)**2)
  haul=Math.sqrt(haul)
  if(haul<=45)m.sources[a.r].push({a,haul})
  if(a.r===2)m.deposits.push(a)
 }
}
const snapshot=m=>[m.surveyed,m.surveyedLayout,m.sources,m.deposits]
const options=(seats,size,map,seed)=>({players:Array.from({length:seats},(_,i)=>({name:'Seat '+i,civ:i%4,bot:true,color:i})),map,size,seed,mode:0,era:1,resources:2,peace:true,pop:200,aiTargets:Array(seats).fill(50)})
const state=(w,p)=>{const sites=w.owned.filter(o=>o.i===p.id&&o.b&&o.hp>0);return {sites,drops:sites.filter(o=>!o.build&&(o.k==='hq'||[0,1,2].some(r=>dropFor({i:p.id,carry:r},o)))).length}}
function legalDepots(w,desired,scattered=false){
 const counts=[]
 for(const p of w.players){
  const h=p.hq,actual=[]
  for(const [r,k] of ['farm','lumber','mine'].entries()){
   let n=0
   for(let radius=6;radius<=42&&n<desired;radius+=4){
    for(let d=-radius;d<=radius&&n<desired;d+=4)for(const [dx,dy] of [[d,-radius],[radius,d],[d,radius],[-radius,d]]){
     if(n>=desired)break
     const spot=w.snap(k,h.x+dx,h.y+dy)
     if(!w.site(k,spot,p.id))continue
     w.add(p.id,k,spot.x,spot.y);n++
    }
   }
   actual.push(n)
   if(scattered){
    let extra=0
    for(let y=18;y<w.n-18&&extra<3;y+=24)for(let x=18;x<w.n-18&&extra<3;x+=24){
     const spot=w.snap(k,(x+37*p.id+11*r)%(w.n-36)+18,y)
     if(!w.site(k,spot,p.id))continue
     w.add(p.id,k,spot.x,spot.y);extra++
    }
    actual[r]+=extra
   }
  }
  counts.push(actual)
 }
 w.recount();return counts
}
const compare=(w,p,s,a,b,label)=>{
 oldSurvey(w,p,a,s);survey(w,p,b,s)
 assert.deepEqual(snapshot(b),snapshot(a),label)
}
function explicitEdges(){
 const w=new World(options(2,2,0,101),true),p=w.players[0]
 w.owned=w.players.map(v=>v.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.cliffs=[];w.wild=[]
 p.hq.x=10;p.hq.y=10;w.footprint(p.hq,j=>w.block[j]=p.hq.id)
 const boundary=[]
 for(const [r,k] of ['farm','lumber','mine'].entries()){
  const y=25+r*20
  for(let j=0;j<8;j++)w.add(0,k,12+j*2,y)
  const last=w.add(0,k,30.25,y+.25)
  const dead=w.add(0,k,100,y);dead.hp=0
  w.add(0,k,105,y,true) // unfinished cannot draw resources into a survey
  w.add(1,k,110,y) // enemy depot cannot draw local resources
  const add=(x,yy)=>{const a=w.add(-1,'supply',x,yy);a.r=r;a.stock=a.initialStock=100;return a}
  const inside=add(last.x+45-1e-7,last.y),edge=add(last.x+45,last.y)
  const outside=add(last.x+45+1e-7,last.y),belt=add(last.x+45.75,last.y)
  const far=add(last.x+91,last.y),lost=add(last.x+2,last.y);lost.hp=0
  boundary.push({inside,edge,outside,belt,far,lost})
 }
 w.recount();w.tick=200
 const a={},b={},s=state(w,p)
 compare(w,p,s,a,b,'fractional 45 boundary')
 for(const [r,nodes] of boundary.entries()){
  const found=b.sources[r].map(o=>o.a)
  assert(found.includes(nodes.inside)&&found.includes(nodes.edge))
  assert(!found.includes(nodes.outside)&&!found.includes(nodes.belt)&&!found.includes(nodes.far)&&!found.includes(nodes.lost))
  assert.equal(b.sources[r].find(o=>o.a===nodes.edge).haul,45)
 }
 assert(b.deposits.includes(boundary[2].far)&&b.deposits.includes(boundary[2].outside)&&!b.deposits.includes(boundary[2].lost))
 // Existing cadence remains intact even when a position changes in place.
 const prior=b.sources
 w.tick=299;w.objs[0].x+=.125
 compare(w,p,s,a,b,'99 tick guard');assert.equal(b.sources,prior)
 w.tick=300;compare(w,p,s,a,b,'100 tick exact refresh');assert.notEqual(b.sources,prior)
 // A paid annex adds a resource without adding a building or changing
 // the cadence count. The next due survey must see the new eligible camp.
 const farm=w.owned.find(o=>o.i===0&&o.k==='farm'&&o.x===30.25)
 const extra=w.add(-1,'supply',farm.x+45,farm.y);extra.r=2;extra.stock=extra.initialStock=100
 const previousReview=process.env.AON_TEST_CIVIC_REVIEW
 process.env.AON_TEST_CIVIC_REVIEW='1';p.bot=false;p.stock.fill(5000)
 try{
  const balance=p.stock.slice()
  w.command(0,{kind:'up',what:'annexSteel',ids:[farm.id],x:0,y:0,target:0})
  assert(farm.depotAnnex?.left>0);assert.deepEqual(p.stock,balance.map((v,i)=>v-[0,35,20,0,40][i]))
  while(farm.depotAnnex.left>0)w.stepUnit(farm)
  assert(dropFor({i:0,carry:2},farm))
 }finally{p.bot=true;if(previousReview===undefined)delete process.env.AON_TEST_CIVIC_REVIEW;else process.env.AON_TEST_CIVIC_REVIEW=previousReview}
 compare(w,p,s,a,b,'same count annex guard');assert(!b.sources[2].some(v=>v.a===extra))
 w.tick=400;compare(w,p,s,a,b,'due survey paid annex eligibility')
 assert.equal(b.sources[2].find(v=>v.a===extra)?.haul,45)
 // Live drop eligibility and the original invalidation count still govern.
 const empty={sites:[],drops:0};compare(w,p,empty,a,b,'empty eligible drops')
 assert(b.sources.every(v=>!v.length));assert(b.deposits.includes(boundary[2].far))
 console.log('Pass: exact ordered fractional 45 inclusion, >45 exclusion despite cushion, dead/unfinished/enemy/empty depot eligibility, all steel, existing 99/100 tick and drop-count cadence')
}
const benchCases=[[2,0,0,731,2,false],[4,2,12,731,8,false],[12,5,0,731,16,false],[4,2,12,1937,8,true],[12,5,0,1937,16,true]]
const cpu=c=>{const t=process.cpuUsage(c);return(t.user+t.system)/1000}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return(s[(s.length-1)/2|0]+s[s.length/2|0])/2}
const p95=a=>[...a].sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1]
function measured(){
 for(const [seats,size,map,seed,desired,scattered] of benchCases){
  const w=new World(options(seats,size,map,seed)),actual=legalDepots(w,desired,scattered)
  const states=w.players.map(p=>state(w,p)),m=[w.players.map(()=>({})),w.players.map(()=>({}))],fns=[oldSurvey,survey],times=[[],[]]
  const neutral=w.objs.filter(a=>a.i===-1&&a.r!==undefined&&a.hp>0).length
  for(let n=0;n<36;n++){
   w.tick+=100
   for(const i of n%2?[1,0]:[0,1]){
    const c=process.cpuUsage()
    for(const p of w.players)fns[i](w,p,m[i][p.id],states[p.id])
    const v=cpu(c);if(n>=8)times[i].push(v)
   }
   // Compare exact ordered object references and every native numeric haul.
   for(const p of w.players)assert.deepEqual(snapshot(m[1][p.id]),snapshot(m[0][p.id]))
  }
  console.log(JSON.stringify({seats,size,map,seed,scattered,neutral,actual,exactSeatSurveys:36*seats,groupSurveyCpuP50:times.map(med),groupSurveyCpuP95:times.map(p95),pairedRatio:med(times[1].map((v,i)=>v/times[0][i]))}))
 }
}
const path=process.argv.find(x=>!x.startsWith('--')&&x!==process.argv[0]&&x!==process.argv[1])
const oldPath=path?pathToFileURL(resolve(path)+'/'):null
function localFields(w){
 for(const p of w.players){
  const h=p.hq
  let field
  for(let radius=6;radius<=64&&!field;radius+=3)for(let d=-radius;d<=radius&&!field;d+=3){
   for(const [dx,dy] of [[d,-radius],[radius,d],[d,radius],[-radius,d]]){
    const spot=w.snap('field',h.x+dx,h.y+dy)
    if(w.site('field',spot,p.id)){field=w.add(p.id,'field',spot.x,spot.y);break}
   }
  }
  assert(field&&Number.isFinite(field.stock)&&field.stock>0,'actual opted-in finite field for seat '+p.id)
 }
 w.recount()
}
async function timeline(){
 const local=process.argv.includes('--local-rules')
 const OldWorld=oldPath?(await import(new URL('sim.mjs',oldPath))).World:World
 const oldEncode=oldPath?(await import(new URL('save.mjs',oldPath))).encode:encode
 const graph=(fn,w)=>deserialize(fn(w))
 for(const [seats,size,map,seed] of [[2,0,0,231],[4,2,12,321],[12,5,0,731]]){
  const room=options(seats,size,map,seed)
  if(local){room.players[0].bot=false;room.localPlaytestRulesVersion=1;room.finiteFarmRules=1;room.civilianPlanner=1}
  const a=new OldWorld(room),b=new World(room)
  const desired=seats===12?8:seats===4?6:2
  assert.deepEqual(legalDepots(a,desired,seats===4),legalDepots(b,desired,seats===4))
  if(local){localFields(a);localFields(b)}
  const check=label=>assert(isDeepStrictEqual(graph(oldEncode,a),graph(encode,b)),seats+' seats '+label+' full saved World graph')
  check('initial')
  for(let t=1;t<=160;t++){
   a.step();b.step()
   if(t%20===0)check('tick '+t)
  }
  // Actual ordered civilian survey results were populated by normal AI
  // planning; save/clone and continued peaceful timeline remain identical.
  assert(b.players.filter(p=>p.bot).every(p=>p.mind?.surveyed>0))
  const c=clone(b),d=decode(encode(b))
  for(let t=0;t<40;t++){
   a.step();b.step();c.step();d.step()
   if(t%10===9){check('continued tick '+b.tick);assert(isDeepStrictEqual(graph(encode,b),graph(encode,c)));assert(isDeepStrictEqual(graph(encode,b),graph(encode,d)))}
  }
  console.log('Pass: '+seats+' seats, actual peaceful AI timeline through tick '+b.tick+', exact full saved graphs every 20/10 ticks, save/clone'+(local?', opted-in Standard Solo finite fields and civilian planner':''))
 }
}
if(process.argv.includes('--bench'))measured()
else{
 explicitEdges()
 for(const [seats,size,map,seed,desired,scattered] of benchCases){
  const w=new World(options(seats,size,map,seed))
  legalDepots(w,desired,scattered)
  for(const p of w.players)compare(w,p,state(w,p),{},{},'actual generated and scattered '+seats+' seats')
 }
 console.log('Pass: actual generated 2/4/12 seat civilian surveys, including scattered towns, exact original ordered sources and all steel')
 if(!process.argv.includes('--edges'))await timeline()
}
