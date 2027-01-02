// Existing bridge explored/light byte transport only. Fresh current sight
// uses byte 0 or 255. Keep the exact old scalar behavior for arbitrary
// bytes and views as well; no visibility/source decisions here.
function scalar(vis,explored,god,start=0,end=vis.length){
 for(let j=start;j<end;j++){
  if(vis[j]){if(!god)explored[j]=108}
  else vis[j]=explored[j]
 }
}

export function mergeExplored(vis,explored,god){
 // The bridge's current buffers are independent Uint8Array instances.
 // Other layouts retain precisely the old sequential byte semantics.
 if(!(vis instanceof Uint8Array)||!(explored instanceof Uint8Array)||
    !(vis.buffer instanceof ArrayBuffer)||!(explored.buffer instanceof ArrayBuffer)||
    vis.buffer===explored.buffer||vis.length!==explored.length||
    (vis.byteOffset&3)||(explored.byteOffset&3)||(vis.length&3)){
  scalar(vis,explored,god);return
 }
 const live=new Uint32Array(vis.buffer,vis.byteOffset,vis.length/4)
 const known=new Uint32Array(explored.buffer,explored.byteOffset,explored.length/4)
 for(let i=0;i<live.length;i++){
  const raw=live[i]
  // A word with only 0/255 bytes has each low byte bit replicated to
  // all eight bits. Keep the scalar operation for any noncanonical word.
  if((((raw&0x01010101)*255)>>>0)!==raw){
   scalar(vis,explored,god,4*i,4*i+4);continue
  }
  let memory=known[i]
  // Replace (not OR into) currently seen memory bytes, even if old
  // hidden memory contains a noncanonical value. God does not explore.
  if(!god){
   memory=(memory&~raw)|(raw&0x6c6c6c6c)
   known[i]=memory
  }
  live[i]=raw|memory
 }
}

// Expand already-filtered light bytes to the existing two-channel fog
// image. Every output word is initialized; channel zero remains zero.
// Pair lookup uses native byte order and avoids a branch for each tile.
const shadeLittleEndian=new Uint8Array(new Uint16Array([1]).buffer)[0]===1
const alpha=v=>v===255?0:v?112:222
const shadePairs=Uint32Array.from({length:65536},(_,i)=>shadeLittleEndian
 ? (alpha(i&255)<<8)|(alpha(i>>>8)<<24)
 : (alpha(i>>>8)<<16)|alpha(i&255))
export function fogShade(vis){
 // The bridge uses aligned, even-sized Uint8Array map buffers. Keep
 // original scalar output for irregular/unmatched inputs.
 if((vis.byteOffset&1)||(vis.length&1)){
  const shade=Buffer.alloc(vis.length*2)
  for(let j=0;j<vis.length;j++)shade[2*j+1]=alpha(vis[j])
  return shade
 }
 const shade=Buffer.allocUnsafe(vis.length*2)
 const words=new Uint32Array(shade.buffer,shade.byteOffset,vis.length/2)
 const pixels=new Uint16Array(vis.buffer,vis.byteOffset,vis.length/2)
 for(let j=0;j<pixels.length;j++)words[j]=shadePairs[pixels[j]]
 return shade
}
