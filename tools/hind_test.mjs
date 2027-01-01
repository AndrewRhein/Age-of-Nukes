// The Hind's own model and weapons: turning parts at their hubs, launch points,
// and a reload that really alternates rockets and gun.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {types} from '../engine/sim.mjs'
import {round} from '../engine/ballistics.mjs'
import {space} from '../engine/airfields.mjs'
import {mesher} from './mesher.mjs'
const d=types.hind,fired=Array.from({length:8},(_,i)=>round('hind',false,100+i*d.delay))
assert(fired.every((r,i)=>!i||r!==fired[i-1]),'one weapon for good: '+fired)
assert.deepEqual([...new Set(fired)].sort(),['agm','autocannon'])
assert.equal(round('hind',true,5),'aam')
assert(space('hind')>=space('apache'))
console.log('Pass: the Hind alternates rockets and cannon, and fires missiles at aircraft')
const write=fs.writeFileSync;fs.writeFileSync=()=>{}
const {bakeOne}=await import('./kit.mjs'),{encode}=mesher(),catalog={},meshes=[]
for(const k of ['apache','hind'])bakeOne(k,types,catalog,m=>{if(k==='hind')meshes.push(m);return encode(m)})
fs.writeFileSync=write
const h=catalog.hind,[,rotor,tail]=h.frames[0]
assert.deepEqual(h.keys,['body','rotor','tail'])
assert(Math.max(...h.footprint)>Math.max(...catalog.apache.footprint),'larger than the Apache')
// A rotor that is not centred on its hub would wobble when the game turns it.
const reach=(m,a,b)=>{const r=[0,0];for(const i of m.indices){const x=m.vertices[3*i+a],y=m.vertices[3*i+b];r[0]=Math.max(r[0],Math.hypot(x,y));r[1]+=x/m.indices.length}return r}
const [span,drift]=reach(meshes[1],0,1),[small,wobble]=reach(meshes[2],0,2)
assert(span>2&&Math.abs(drift)<.1,'main rotor '+[span,drift]);assert(small>.4&&small<.7&&Math.abs(wobble)<.06,'tail rotor '+[small,wobble])
assert(rotor[2]>tail[2]-.1&&tail[1]<-2)
assert(h.tip[0]>1.8&&h.racks.ground.length===4&&h.racks.air.length===2)
console.log('Pass: the Hind has its own model with centred rotors, a chin gun and rocket pods')
