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
