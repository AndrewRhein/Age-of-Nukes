// Baseline-independent byte parity for the generic fog image encoder.
import assert from 'node:assert/strict'
import {fogShade} from '../engine/fog_transport.mjs'
for(const offset of [0,1,2,3])for(const len of [0,1,7,255,256,257,65536]){
 const vis=Uint8Array.from({length:offset+len},(_,i)=>i&255).subarray(offset)
 const old=Buffer.alloc(len*2)
 for(let i=0;i<len;i++)old[i*2+1]=vis[i]===255?0:vis[i]?112:222
 assert.deepEqual(fogShade(vis),old)
}
const allPairs=new Uint8Array(65536*2)
for(let i=0;i<65536;i++){allPairs[i*2]=i&255;allPairs[i*2+1]=i>>>8}
const allShade=fogShade(allPairs)
for(let i=0;i<allPairs.length;i++){assert.equal(allShade[i*2],0);assert.equal(allShade[i*2+1],allPairs[i]===255?0:allPairs[i]?112:222)}
console.log('Pass all adjacent byte-value pairs and byte alpha values, empty and odd lengths, unaligned inputs; first channel remains zero')
