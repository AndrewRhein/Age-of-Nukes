// Native UI fixtures backed by actual World civilian research purchases,
// cancellation receipts, completion, locks, and replay/save restoration.
// Only the display row fields used by the command panel are extracted;
// the real protocol and all research logic remain unchanged.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World,types} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {requirement} from '../engine/rules.mjs'
import {report,eligible} from '../engine/depot_annex.mjs'
import {civicReview} from '../engine/civic_review.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const pairs={farm:['agricultureII','agricultureIII'],lumber:['forestryII','forestryIII'],mine:['miningII','miningIII'],refinery:['extractionII','extractionIII']}
const room={players:[{civ:3,bot:false,color:0},{civ:3,bot:false,color:1}],seed:301,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:1,victory:'conquest'}
const order=(w,a,k,kind='train',target=0)=>w.command(a.i,{kind,what:k,ids:[a.id],x:0,y:0,target,queue:false})
function frame(w,a,annex){
 const p=w.players[a.i],keys=pairs[a.k],locks={},researchPrices={}
 for(const k of keys){const why=requirement(p,types[k],types);if(why)locks[k]=why;researchPrices[k]=a.q.find(q=>q.k===k)?.paid||price(p,k)}
 const u=[a.id,a.k,a.i,a.x,a.y,0,0,Math.ceil(a.hp),a.max,a.build||0,0,0,false,false,0,'idle',0,w.orders(a),a.q.map(q=>[q.k,q.left,q.serial]),[],0,0,-1,0,[],0,-1,13,'',[],[],'',-1,0,annex&&eligible(a.k)?{annex:report(p,a)}:null,'',0,false]
 return {row:u,state:{stock:p.stock.map(Math.floor),tick:w.tick,tech:p.tech,locks,researchPrices,era:p.era,used:p.used,cap:p.cap,pending:p.pending,dead:false,win:-1,pause:false,speed:1},annex:annex&&eligible(a.k)}
}
function snapshot(w,a,annex){return structuredClone(frame(w,a,annex))}
// The normal current bridge does not send retired annex controls. Retain
// the old service-shaped row as a stale-packet negative native test only.
assert(!civicReview(),"Run the normal, not developer-only civic review scope")
const fixtures={}
for(const [site,[first,next]] of Object.entries(pairs)){
 const w=new World(structuredClone(room),true),p=w.players[0];p.stock.fill(5000)
 const a=w.add(0,site,70,70),other=w.add(0,site,100,100);w.recount()
 const base=p.stock.slice(),spent=p.record.spent,annex=eligible(site)
 const early=new World({...room,era:0},true),earlySite=early.add(0,site,70,70);early.players[0].stock.fill(5000);early.recount()
 assert(requirement(early.players[0],types[first],types))
 const f={initial:snapshot(w,a,annex),early:snapshot(early,earlySite,annex)}
 assert.deepEqual(w.orders(a),[first,next]);assert(requirement(p,types[next],types));assert(!requirement(p,types[first],types))
 order(w,a,next);assert(!a.q.length);assert.deepEqual(p.stock,base)
 order(w,a,first);assert(a.q[0]?.k===first);assert.deepEqual(a.q[0].paid,price(p,first));assert.deepEqual(p.stock,base.map((v,i)=>v-a.q[0].paid[i]));f.pending=snapshot(w,a,annex);f.pendingOther=snapshot(w,other,annex)
 const checkpoint=clone(w)
 order(w,a,'','cancel',a.q[0].serial);assert(!a.q.length&&p.record.spent===spent);assert.deepEqual(p.stock,base);f.canceled=snapshot(w,a,annex)
 order(w,a,first);for(let i=0;i<types[first].time*10;i++)w.stepUnit(a);assert(p.tech[first]&&!a.q.length);assert.deepEqual(w.orders(a),[next]);assert(requirement(p,types[next],types));f.nextLocked=snapshot(w,a,annex)
 // Existing local Modern start is real state, not a simulated change in UI.
 // Advance the fixture by the native paid HQ age research (not an invented tech flag).
 const h=p.hq;p.stock.fill(10000);order(w,h,'avi');assert(h.q[0]?.k==='avi');for(let i=0;i<types.avi.time*10;i++)w.stepUnit(h);assert(p.era===2&&!h.q.length);assert(!requirement(p,types[next],types));f.nextReady=snapshot(w,a,annex)
 const enough=p.stock.slice();p.stock[1]=0;f.nextShort=snapshot(w,a,annex);p.stock=enough
 order(w,a,next);assert(a.q[0]?.k===next);f.nextPending=snapshot(w,a,annex)
 for(let i=0;i<types[next].time*10;i++)w.stepUnit(a);assert(p.tech[next]&&!a.q.length);assert.deepEqual(w.orders(a),[]);f.done=snapshot(w,a,annex)
 const rewind=decode(encode(checkpoint)),restored=rewind.ids[a.id];assert(restored.q[0]?.k===first&&!rewind.players[0].tech[first]);f.rewind=snapshot(rewind,restored,annex)
 fixtures[site]=f
}
const auxiliary={}
{
 const w=new World({...room,era:2},true),p=w.players[0];p.stock.fill(10000)
 for(const site of ['university','market','hq']){const a=site==='hq'?p.hq:w.add(0,site,70,70);w.recount();auxiliary[site]=w.orders(a).filter(k=>['sitePlanning','prefabrication','buildingCare','roadFreight','worker','ind','avi'].includes(k))}
}
assert(auxiliary.university.includes('sitePlanning')&&auxiliary.university.includes('prefabrication')&&auxiliary.university.includes('buildingCare'));assert(auxiliary.market.includes('roadFreight'))
const result={fixtures,auxiliary}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result));else console.log(JSON.stringify(result))
console.error('Pass: four real resource chains, paid predecessor/successor, cancel refund, age lock/actual HQ advance, final completion, genuine saved checkpoint rollback and unrelated branching offers')
