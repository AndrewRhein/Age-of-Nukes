// The shared order timeline of an online match.
//
// Every client runs the whole match and only orders travel. The relay
// stamps each order with its own clock as it arrives; the order then takes
// effect a short lead after that stamp, the same tick on every client. A
// client that has heard from the relay up to clock C has every order that
// can take effect before tick(C) + lead, so it may simulate up to there
// without guessing. Between replies it keeps time with its own clock,
// pinned to the relay's, so the battle moves at an even pace instead of in
// bursts, and a late reply only shows up as a brief hold, never a rewind.
//
// The lead follows the slowest connection in the room. Each client reports
// what it needs in a 'lag' order; the room uses the largest recent report.
// A longer lead applies at once. A shorter one waits out the old lead, so
// no order can ever land before a tick some client already played.
export const LEAD_MS=300,MIN_LEAD=200,MAX_LEAD=800,REPORT_TTL=60000

export class Timeline{
 constructor(start,pace){
  this.start=start;this.pace=pace
  this.orders=[];this.next=0;this.seen=new Set()
  // A match read back from disk starts at this tick: orders before it are
  // already in it, and arrive again only to be counted.
  this.base=0
  this.clock=-Infinity;this.offset=null;this.rtt=150;this.heardAt=0;this.samples=[]
  this.leads=[{from:-Infinity,ms:LEAD_MS}];this.needs=new Map()
 }
 leadAt(stamp){
  let ms=LEAD_MS
  for(const l of this.leads)if(l.from<=stamp)ms=l.ms
  return ms
 }
 get lead(){return Math.ceil(this.leadAt(this.clock)/this.pace)}
 // The tick an order stamped by the relay takes effect.
 tickOf(stamp){return Math.max(0,Math.floor((stamp-this.start)/this.pace))+Math.ceil(this.leadAt(stamp)/this.pace)}
 // A lag report: what one seat needs. Changes the lead for later stamps.
 report(seat,stamp,ms){
  this.needs.set(seat,{ms,stamp})
  let want=MIN_LEAD
  for(const n of this.needs.values())if(stamp-n.stamp<=REPORT_TTL)want=Math.max(want,n.ms)
  want=Math.min(MAX_LEAD,Math.ceil(want/50)*50)
  const now=this.leadAt(stamp)
  if(want!==now)this.leads.push({from:want>now?stamp:stamp+now,ms:want})
 }
 // Add one relayed order. Returns its tick, -1 for a repeat or -2 for a
 // lag report, which only steers the timeline. Orders are kept sorted by
 // tick and then by the relay's sequence number, so a rebuilt match
 // applies them in exactly the same order as before.
 add(item,c){
  const id=item.seat+'#'+item.nonce
  if(this.seen.has(id))return -1
  this.seen.add(id)
  if(c?.kind==='lag'){
   const ms=Number(c.what)
   if(Number.isFinite(ms))this.report(item.seat,item.stamp,Math.max(0,Math.min(5000,ms)))
   return -2
  }
  const o={at:this.tickOf(item.stamp),seq:item.seq,seat:item.seat,c,stamp:item.stamp,lead:this.leadAt(item.stamp)}
  let i=this.orders.length
  while(i>0&&(this.orders[i-1].at>o.at||this.orders[i-1].at===o.at&&this.orders[i-1].seq>o.seq))i--
  this.orders.splice(i,0,o)
  if(i<this.next||o.at<this.base)this.next++
  return o.at
 }
 // The match turns out to run at another speed: place every order again,
 // each with the lead it had. Only for a match about to start over.
 repace(pace){
  if(pace===this.pace)return
  this.pace=pace
  for(const o of this.orders)o.at=Math.max(0,Math.floor((o.stamp-this.start)/pace))+Math.ceil(o.lead/pace)
  this.orders.sort((a,b)=>a.at-b.at||a.seq-b.seq)
 }
 // Orders due before the step from this tick, in timeline order.
 *due(tick){while(this.next<this.orders.length&&this.orders[this.next].at<=tick)yield this.orders[this.next++]}
 // What the orders before a tick add up to: a saved match records it, and
 // a match read back checks that the relay gave the same ones again.
 tally(tick){
  let h=2166136261>>>0,n=0
  for(const o of this.orders){
   if(o.at>=tick)break
   n++
   h=Math.imul(h^(o.seq*31+o.at),16777619)>>>0
  }
  return n+':'+h.toString(16)
 }
 // Start applying again from a tick, for a world restored to that tick.
 rewind(tick=0){
  let i=0
  while(i<this.orders.length&&this.orders[i].at<tick)i++
  this.next=i
 }
 // A reply: the relay's clock when it answered, and when we asked and heard.
 heard(clock,asked,now){
  const rtt=now-asked
  this.rtt=this.rtt*.85+rtt*.15
  this.samples.push(rtt);if(this.samples.length>60)this.samples.shift()
  if(clock>this.clock)this.clock=clock
  // The relay's time now, as best we can tell. Keep the most generous
  // estimate of recent replies: a slow reply only ever looks late.
  const offset=clock+Math.min(rtt,this.rtt)/2-now
  this.offset=this.offset===null?offset:Math.max(offset,this.offset-2)
  this.heardAt=now
 }
 // What this client needs: a poll and a slow round trip. One in ten replies
 // may still be slower; a lost request is a hold, not a reason for every
 // player's orders to wait longer.
 need(wait){
  const s=[...this.samples].sort((a,b)=>a-b)
  return Math.round(wait+(s.length?s[Math.floor(s.length*.9)]:this.rtt)+40)
 }
 // Furthest tick that every order which could take effect is known for.
 // An order stamped after the last clock heard takes effect no sooner than
 // the lead then in force allows, nor sooner than any shorter lead already
 // announced for later stamps allows.
 safe(){
  if(this.clock===-Infinity)return 0
  const at=(stamp,ms)=>Math.floor((stamp-this.start)/this.pace)+Math.ceil(ms/this.pace)
  let tick=at(this.clock,this.leadAt(this.clock))
  for(const l of this.leads)if(l.from>this.clock)tick=Math.min(tick,at(l.from,l.ms))
  return Math.max(0,tick)
 }
 // The tick the match should be at now in real time.
 live(now){return this.offset===null?0:Math.max(0,Math.floor((now+this.offset-this.start)/this.pace))}
 goal(now){return Math.min(this.safe(),this.live(now))}
}
