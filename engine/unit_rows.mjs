// Compress only filtered rows in this one local packet. Group by kind,
// owner, cooldown (slot 23) and squad (slot 36) for longer matches in combat. Send the
// first row in full. A short row ends with its template index. Never infer
// orders, contacts or inventory from a different seat or an earlier tick.
export function packUnits(packet){
 const rows=packet.units,templates=new Map()
 if(!rows?.length)return
 // A private optional extension (e.g. civilian construction priority)
 // can make an otherwise full row longer than its peers. The packet
 // width is the minimum, never implicitly the first row's length. Only
 // equal-width rows may become templates or be shortened. Full longer
 // rows must retain every field, even if their common prefix matches.
 let width=rows[0].length
 for(const row of rows)width=Math.min(width,row.length)
 for(let i=0;i<rows.length;i++){
  const row=rows[i]
  if(row.length!==width)continue
  const key=row[1]+':'+row[2]+':'+row[23]+':'+row[36],index=templates.get(key)
  if(index===undefined){templates.set(key,i);continue}
  const base=rows[index]
  let end=width
  while(end>3){
   const a=row[end-1],b=base[end-1]
   if(a!==b&&!(Array.isArray(a)&&!a.length&&Array.isArray(b)&&!b.length))break
   end--
  }
  // Avoid an extra slice on the client for a handful of fields.
  if(width-end<16)continue
  row.length=end
  row.push(index)
  packet.unitWidth=width
 }
}

// The local HUD gets one route per owned squad, never another side's
// destinations. A common march (or small mixed convoy) identifies a turn
// even when each soldier has a different slot. No simulation state changes.
export function squadRoutes(active,seat){
 const squads=new Map(),routes={}
 for(const u of active){
  if(!u.sq||u.i!==seat||u.inside||u.hp<=0)continue
  let members=squads.get(u.sq)
  if(!members)squads.set(u.sq,members=[])
  members.push(u)
 }
 for(const [sq,members] of squads){
  if(members.length<2)continue
  // The front can start the next leg early. Private regroup orders
  // also enter at the front, so align the shared queue from its end.
  const turns=[]
  for(let i=1;i<=members[0].route.length;i++){
   const orders=members.map(u=>u.route.at(-i))
   const leg=orders[0].march||orders[0].convoy
   if(!leg||!orders.every(o=>o&&!o.id&&(o.march||o.convoy)===leg))break
   turns.push(center(orders))
  }
  if(!turns.length)continue
  const moving=members[0].march||members[0].convoy
  const together=moving&&members.every(u=>u.route.length===turns.length&&
   (u.job==='move'||u.job==='advance')&&u.dest&&(u.march||u.convoy)===moving)
  routes[sq]={via:together?center(members.map(u=>u.dest)):null,turns:turns.reverse()}
 }
 return routes
}

function center(slots){
 let x=0,y=0
 for(const o of slots){x+=o.x;y+=o.y}
 return [x/slots.length,y/slots.length]
}
