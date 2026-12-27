// The online order timeline: orders land on the same tick everywhere, in
// the same order, and never on a tick a client may already have played.
import assert from 'node:assert/strict'
import {Timeline,LEAD_MS,MIN_LEAD,MAX_LEAD} from '../engine/timeline.mjs'

const pace=100,start=10000
// Sorted by tick, then by the relay's order, however they arrive.
{
 const t=new Timeline(start,pace)
 t.add({seq:2,nonce:2,seat:1,stamp:start+500},{kind:'go'})
 t.add({seq:1,nonce:1,seat:0,stamp:start+500},{kind:'go'})
 t.add({seq:3,nonce:3,seat:0,stamp:start+100},{kind:'stop'})
 assert.equal(t.add({seq:3,nonce:3,seat:0,stamp:start+100},{kind:'stop'}),-1,'A repeat is dropped')
 assert.deepEqual(t.orders.map(o=>[o.at,o.seq]),[[1+LEAD_MS/pace,3],[5+LEAD_MS/pace,1],[5+LEAD_MS/pace,2]])
 assert.deepEqual([...t.due(4+LEAD_MS/pace)].map(o=>o.seq),[3])
}
// Lag reports raise the lead at once, lower it only after the old lead,
// and the safe horizon holds against every order the relay could still send.
let checks=0
for(let trial=0;trial<300;trial++){
 const t=new Timeline(start,pace)
 let stamp=start,seq=0
 const sent=[]
 for(let i=0;i<120;i++){
  stamp+=Math.floor(Math.random()*120)
  const lag=Math.random()<.25
  const c=lag?{kind:'lag',what:String(Math.floor(Math.random()*1200))}:{kind:'go'}
  sent.push({item:{seq:++seq,nonce:seq,seat:seq%4,stamp},c})
 }
 // A client hears the relay up to each order in turn, with every order up
 // to that clock known. Everything after must land at or beyond safe().
 const exec=[]
 const all=new Timeline(start,pace)
 for(const {item,c} of sent)exec.push(all.add(item,c))
 for(let k=0;k<sent.length;k++){
  t.add(sent[k].item,sent[k].c)
  t.heard(sent[k].item.stamp,0,0)
  const safe=t.safe()
  for(let j=k+1;j<sent.length;j++)if(exec[j]>=0){assert(exec[j]>=safe,`order ${j} at ${exec[j]} before safe ${safe}`);checks++}
 }
 for(const l of all.leads)assert(l.ms===LEAD_MS||l.ms>=MIN_LEAD&&l.ms<=MAX_LEAD)
}
console.log(`Pass: timeline order, repeats, lead changes and ${checks} safe-horizon checks`)
