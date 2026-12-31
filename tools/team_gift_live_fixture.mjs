import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
import {brief} from '../engine/dispatch.mjs'
import {opened,cleanup,last,until,wait,closeHarness} from './shared_rules_peer_test.mjs'
const seats=[{civ:0,color:0,team:1,bot:false},{civ:1,color:1,team:1,bot:false},{civ:2,color:2,team:2,bot:true}]
const command=(kind,what='')=>({op:'command',data:{kind,what,ids:[],x:0,y:0,target:0}})
const hasUnits=v=>Array.isArray(v.units)
try{
 const p=await opened(0,0,'',0,null,{seats,resources:3})
 try{
  let elapsed=6000;p.relay.advance(elapsed)
  const [hi,gi]=await Promise.all([p.host.find(v=>v.init,'host init'),p.guest.find(v=>v.init,'guest init')])
  const [h,g]=await Promise.all([p.host.find(hasUnits,'host initial'),p.guest.find(hasUnits,'guest initial')])
  assert.equal(hi.seat,0);assert.equal(gi.seat,1);assert.equal(hi.allies[0],hi.allies[1]);assert.notEqual(hi.allies[0],hi.allies[2])
  assert(h.statusRows[1].length>1&&h.statusRows[1][0]===false);assert.deepEqual(h.statusRows[2],[false])
  async function send(client,data,label,predicate){
   const from=client.messages.length,orders=p.relay.scene.orders.length
   client.send(data);await until(()=>p.relay.scene.orders.length>orders,label+' relayed')
   p.relay.advance(elapsed+=1000);try{return await client.find(v=>hasUnits(v)&&predicate(v),label,from,8000)}catch(e){console.log('Gift receipt diagnostic',label,client.messages.slice(from).filter(hasUnits).slice(-8).map(v=>[v.tick,v.stock,v.note,v.statusRows]));throw e}
  }
  const h100=await send(p.host,command('chat','/give 1 1 100'),'paid 100 Timber',v=>v.stock[1]===h.stock[1]-100&&v.note.includes('Sent 100'))
  const g100=await p.guest.find(v=>hasUnits(v)&&v.stock[1]===g.stock[1]+100,'guest receives 100')
  const h500=await send(p.host,command('chat','/give 1 1 500'),'paid 500 Timber',v=>v.stock[1]===h100.stock[1]-500&&v.note.includes('Sent 500'))
  const g500=await p.guest.find(v=>hasUnits(v)&&v.stock[1]===g100.stock[1]+500,'guest receives 500')
  assert.equal(h500.stock[1],h.stock[1]-600);assert.equal(g500.stock[1],g.stock[1]+600)
  const badEnemy=await send(p.host,command('chat','/give 2 1 100'),'opponent refused',v=>v.note==='Choose a living ally.')
  assert.equal(badEnemy.stock[1],h500.stock[1])
  let shortResource=h500.stock.findIndex(v=>v<500),beforeShort=h500
  if(shortResource<0){
   shortResource=1
   while(beforeShort.stock[1]>=500)beforeShort=await send(p.host,command('chat','/give 1 1 500'),'ordinary 500 transfer to exhaust stock',v=>v.stock[1]===beforeShort.stock[1]-500&&v.note.includes('Sent 500'))
  }
  assert(beforeShort.stock[shortResource]<500)
  const short=await send(p.host,command('chat','/give 1 '+shortResource+' 500'),'insufficient gift refused',v=>v.note.startsWith('Need '))
  assert.equal(short.stock[shortResource],beforeShort.stock[shortResource]);assert.equal(short.note.split(' ')[1],String(500-beforeShort.stock[shortResource]))
  const low=await send(p.host,command('chat','/give 1 '+shortResource+' 100'),'actual lower affordable gift',v=>v.stock[shortResource]===beforeShort.stock[shortResource]-100&&v.note.includes('Sent 100'))
  assert(beforeShort.stock[shortResource]>=100&&low.stock[shortResource]<100,'current 120 supports100 not500; actual lower gift now insufficient')
  const active=last(p.host,hasUnits);assert(active.statusRows[1][0]===false&&active.win===-1)
  // Recipient's own authorized game resignation, not an injected death.
  const hostFrom=p.host.messages.length,orderCount=p.relay.scene.orders.length
  p.guest.send(command('giveup'));await until(()=>p.relay.scene.orders.length>orderCount,'guest resignation relayed')
  p.relay.advance(elapsed+=1000)
  const dead=await p.host.find(v=>hasUnits(v)&&v.statusRows[1][0]===true,'host sees resigned teammate',hostFrom)
  assert.equal(dead.win,-1);assert.equal(dead.statusRows[2][0],false)
  const rejected=await send(p.host,command('chat','/give 1 0 100'),'resigned recipient refused',v=>v.note==='Choose a living ally.')
  assert.equal(rejected.stock[0],dead.stock[0]);assert.equal(rejected.stock[1],dead.stock[1])
  writeFileSync(process.env.AON_TEAM_GIFT_FIXTURE||'team-gift-live.json',JSON.stringify({init:hi,initial:h,active,dead,shortResource,beforeShort,short,low,rejected}))
  console.log('Actual team gifts',JSON.stringify({hostTimber:[h.stock[1],h100.stock[1],h500.stock[1]],guestTimber:[g.stock[1],g100.stock[1],g500.stock[1]],shortResource,shortStock:beforeShort.stock[shortResource],shortNote:short.note,lowerPaid:low.stock[shortResource],deadSeat:1,matchActive:dead.win===-1,rejectedNoDebit:true}))
 }finally{await cleanup(p)}
}finally{await closeHarness()}
// Hidden recipient God remains authoritative engine-only; the native
// donor has no such row field and must not attempt to infer or reveal it.
const w=new World({seed:301,map:0,code:'GIFT-CONTROL',players:seats.map((s,i)=>({...s,name:'Seat '+i}))}),[payer,recipient]=w.players
const before=[payer.stock.slice(),recipient.stock.slice()]
for(const [dg,rg] of [[true,false],[false,true]]){
 payer.god=dg;recipient.god=rg;w.command(0,command('chat','/give 1 1 100').data)
 assert.deepEqual(payer.stock,before[0]);assert.deepEqual(recipient.stock,before[1]);assert.deepEqual(brief(w,0).statusRows[1],[recipient.dead,recipient.used,recipient.cap,recipient.producers])
}
console.log('Pass: actual engine donor/recipient God rejection with no debit; status row never reveals recipient God')
