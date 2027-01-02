import assert from 'node:assert/strict'
import {byteBase64} from '../engine/byte_encoding.mjs'
const old=a=>Buffer.from(a).toString('base64')
for(const kind of [Uint8Array,Buffer,Int8Array,Uint16Array,Uint8ClampedArray]){
 for(const start of [0,1,2,3,7])for(const len of [0,1,2,3,4,16,255,256,200704]){
  const raw=kind===Buffer?Buffer.alloc(start+len+5):new kind(start+len+5)
  for(let i=0;i<raw.length;i++)raw[i]=i*31+17
  const a=raw.subarray(start,start+len)
  const expected=old(a),got=byteBase64(a)
  assert.equal(got,expected)
  a.fill(0)
  assert.equal(got,expected,'returned string cannot alias mutable source')
 }
}
for(const a of ['', 'ordinary string', [],[0,255,256,-1],new Uint8Array(new SharedArrayBuffer(13))]){
 assert.equal(byteBase64(a),old(a))
}
// A pooled Buffer slice must not expose bytes before or after its view.
const pool=Buffer.allocUnsafe(32);pool.fill(0x91);pool.subarray(3,7).fill(0)
assert.equal(byteBase64(pool.subarray(3,7)),'AAAAAA==')
console.log('Pass exact base64 for sliced/offset/empty bytes, fallback types, shared buffer and returned string independence')
