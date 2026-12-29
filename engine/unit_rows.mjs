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
