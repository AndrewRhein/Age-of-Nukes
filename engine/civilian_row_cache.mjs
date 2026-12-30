import {types as utilTypes} from 'node:util'

// Internal civilian worker transport text reuse. Top-level rows are
// literal arrays owned by the one internal snapshot/report caller.
// Shared nested state is never retained: signature captures primitives
// or an empty-array sentinel, with no live row/array pointers.
const EMPTY=Symbol('empty array')
const MIN_ROWS=512,MAX_RECORDS=4096,MAX_FIELDS=64
const plainArray=v=>!utilTypes.isProxy(v)&&Array.isArray(v)&&Object.getPrototypeOf(v)===Array.prototype&&!Object.hasOwn(v,'toJSON')
const plainEmpty=v=>typeof v==='object'&&v!==null&&plainArray(v)&&v.length===0
const safePrimitive=v=>v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)
function signature(row){
 const d=new Array(row.length)
 for(let j=0;j<row.length;j++){
  const v=row[j]
  if(safePrimitive(v))d[j]=v
  else if(plainEmpty(v))d[j]=EMPTY
  else return null
 }
 return d
}
function matches(row,prior){
 if(row.length!==prior.length)return false
 for(let j=0;j<prior.length;j++){
  if(prior[j]===EMPTY){if(!plainEmpty(row[j]))return false}
  else if(row[j]!==prior[j])return false // -0 and +0 serialize identically
 }
 return true
}
const textOf=x=>typeof x==='string'||x===undefined?x:x.text
export function encodeCivilianDelta(told,news,units){
 const now=new Map(),rows=[],gone=[]
 news.full=!told.size
 let retained=0
 const enabled=units.length>=MIN_ROWS&&!Object.hasOwn(Array.prototype,'toJSON')&&!Object.hasOwn(Object.prototype,'toJSON')
 const hadRecords=enabled&&told.size>0&&Boolean(told.signatureCount)
 for(const u of units){
  if(!hadRecords){
   // Original read/stringify/insert order when the last map contains
   // no reusable signatures (startup, cleared map, or changed burst).
   const row=JSON.stringify(u)
   const key=u[0]
   now.set(key,row)
   const prev=told.get(u[0]),old=textOf(prev)
   if(enabled&&retained<MAX_RECORDS&&prev!==undefined&&old===row&&plainArray(u)&&u[1]==='worker'&&u.length<=MAX_FIELDS){
    const sig=signature(u)
    if(sig){now.set(key,{text:row,signature:sig});retained++}
   }
   if(old!==row)rows.push(row)
   continue
  }
  // Other unit types and nonplain/special row values stay in the old
  // stringify/Map path. The actual internal row constructor is literal.
  if(!enabled||!plainArray(u)||u[1]!=='worker'||u.length>MAX_FIELDS){
   const row=JSON.stringify(u)
   now.set(u[0],row)
   if(textOf(told.get(u[0]))!==row)rows.push(row)
   continue
  }
  const id=u[0],prev=told.get(id)
  if(retained<MAX_RECORDS&&prev&&typeof prev!=='string'&&matches(u,prev.signature)){
   now.set(id,prev);retained++;continue
  }
  const row=JSON.stringify(u),old=textOf(prev)
  let entry=row
  // Promote only after the same serialized row has actually appeared
  // twice. On a true change, downgrade to the original text-only entry.
  if(retained<MAX_RECORDS&&prev!==undefined&&old===row){
   const sig=signature(u)
   if(sig){entry={text:row,signature:sig};retained++}
  }
  now.set(id,entry)
  if(old!==row)rows.push(row)
 }
 for(const id of told.keys())if(!now.has(id))gone.push(id)
 if(retained)now.signatureCount=retained // transient metadata on this Map only
 told=now;news.gone=gone
 return {told,news,rows,gone}
}
