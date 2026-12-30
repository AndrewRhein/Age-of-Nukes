import assert from 'node:assert/strict'
import {lineQuote} from '../engine/barriers.mjs'
// Read-only placement quote geometry; no world, commands or combat.
const n=16,tile=(x,y)=>y*n+x
const w={ids:{},block:new Int32Array(n*n),fields:new Int32Array(n*n),land:new Uint8Array(n*n).fill(1),oilLand:new Uint8Array(n*n),players:[{stock:[1e6,1e6,1e6,1e6,1e6]}],army:[]}
const route=[tile(4,4),tile(5,5),tile(6,6),tile(7,6),tile(8,6)]
const q=lineQuote(w,0,'reinforced',route[0],route.at(-1),n)
assert(q.valid);assert.deepEqual(q.route,route)
w.ids[17]={id:17,k:'reinforced',i:0,hp:100,build:0};w.block[route[2]]=17
const gap=lineQuote(w,0,'reinforced',route[0],route.at(-1),n)
assert(gap.valid);assert.deepEqual(gap.route,[route[0],route[1],route[3],route[4]])
w.block[route[2]]=0
for(const [sx,sy,dx,dy] of [[4,4,1,1],[10,4,-1,1],[4,4,1,0],[4,4,0,1]]){
 const cells=Array.from({length:6},(_,i)=>tile(sx+dx*i,sy+dy*i))
 const g=lineQuote(w,0,'gate',cells[0],cells.at(-1),n)
 assert(g.valid);assert.deepEqual(g.route,cells)
}
console.log('Pass: actual quote returns mixed diagonal/cardinal centers, omits existing cells and emits six authoritative gate cells in both diagonal and cardinal orientations')
