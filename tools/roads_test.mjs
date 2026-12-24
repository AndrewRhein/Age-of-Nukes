// Road and bridge pieces follow their neighbours. Every neighbour mask must
// show a baked road piece whose arms are exactly that mask, and bridges must
// ramp down where they meet the road or the bank and stay straight.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {World,N,cell} from '../engine/sim.mjs'
import {tileFrame,ROAD_FRAMES} from '../engine/barriers.mjs'

const w=new World({players:[{civ:0},{civ:1}],seed:347,map:0})
function reset(){
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
}
const put=(k,x,y,i=0)=>w.add(i,k,x+.5,y+.5)
const frame=a=>tileFrame(w,a,cell(a.x,a.y),N)
// Arms of a piece as a mask (bit 0 -Z, 1 +X, 2 +Z, 3 -X), turned clockwise
// by the bake's quarter turns, which carry -Z to +X.
const turn=(m,t)=>((m<<t)|(m>>(4-t)))&15
const sprites=JSON.parse(fs.readFileSync('data/building-sprites.json','utf8'))
const ARMS={'road':5,'road-x':10,'road-corner':3,'road-tee':7,'road-cross':15,'road-end':1,'road-stub':0}
const rows=sprites.road.variants.map(v=>turn(ARMS[v.id],v.turn))
assert.equal(rows.length,16,'one baked road piece per neighbour mask')
assert.deepEqual([...ROAD_FRAMES].sort((a,b)=>a-b),[...Array(16).keys()])
const steps=[[0,-1],[1,0],[0,1],[-1,0]]
for(let mask=0;mask<16;mask++){
 reset()
 const centre=put('road',100,100)
 steps.forEach(([dx,dy],i)=>{if(mask&1<<i)put('road',100+dx,100+dy)})
 // Diagonals and other players' roads never count.
 put('road',101,101);put('road',99,99,1)
 const f=frame(centre)
 assert.equal(rows[f],mask,`mask ${mask} shows ${sprites.road.variants[f].id} turned ${sprites.road.variants[f].turn}`)
}
console.log('Pass: a road piece for all 16 neighbour masks, matching the baked rows')

// Bridge rows: span, approach low toward one side, or a lone tile.
const B=sprites.bridge.variants.map(v=>v.id==='bridge'?'span-z':v.id==='bridge-x'?'span-x':v.id==='bridge-end'?'low'+v.turn:'lone'+v.turn)
assert.deepEqual(B,['span-z','span-x','low0','low1','low2','low3','lone0','lone1'])
const water=(x,y)=>{w.land[cell(x+.5,y+.5)]=0}
for(const along of [[1,0],[0,1]]){
 reset()
 const at=t=>[90+along[0]*t,100+along[1]*t]
 const near=put('road',...at(0)),far=put('road',...at(5))
 put('road',...at(-1))
 const deck=[1,2,3,4].map(t=>{water(...at(t));return put('bridge',...at(t))})
 const x=along[0]
 // Approaches ramp down toward the road: -X / +X along X, -Z / +Z along Z.
 assert.deepEqual(deck.map(frame),x?[2+3,1,1,2+1]:[2+0,0,0,2+2])
 // The roads at both ends continue straight onto the bridge.
 assert.equal(frame(near),x?1:0)
 assert.equal(rows[frame(far)],x?8:1,'the far road is a dead end facing the bridge')
 // A road beside the barrier does not join the bridge.
 const side=put('road',...(x?[92,101]:[91,92]))
 assert.equal(rows[frame(side)],0)
}
// A one-tile bridge is a lone hump between two roads, on either axis.
reset()
put('road',100,99);put('road',100,101);water(100,100)
assert.equal(frame(put('bridge',100,100)),6)
reset()
put('road',99,100);put('road',101,100);water(100,100)
assert.equal(frame(put('bridge',100,100)),7)
// A bridge two tiles wide stays straight along its length.
reset()
for(let x=90;x<95;x++)for(const y of [100,101]){water(x,y);put('bridge',x,y)}
for(const y of [100,101])assert.deepEqual([90,91,92,93,94].map(x=>frame(w.ids[w.fields[cell(x+.5,y+.5)]])),[5,1,1,1,3])
console.log('Pass: bridges stay straight, ramp down at both ends to meet the road, and lone tiles hump')
