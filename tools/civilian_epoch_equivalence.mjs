import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
// Compare with the exact unchanged engine directory, not opaque V8 bytes:
// number representations can vary without changing any decoded values.
// The recursive check includes collection order and reference identity.
const baseline=process.argv[2]
if(!baseline)throw Error('Usage: node tools/civilian_epoch_equivalence.mjs /path/to/unchanged/engine')
const current=new URL('../engine/',import.meta.url)
const old=pathToFileURL(resolve(baseline)+'/')
const players=n=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:i%4,bot:true,color:i}))
const standard=(n,era,map,size,seed)=>({map,size,seed,mode:0,watch:true,peace:true,players:players(n),era,resources:2,pop:200,aiTargets:Array(n).fill(100),victory:'conquest'})
const rooms=[
 {room:standard(2,0,0,0,41),ticks:1600,name:'ordinary 100-seat-target / 2 players'},
 {room:standard(4,1,12,1,123),ticks:1600,name:'ordinary 100-seat-target / 4 players'},
 {room:standard(12,1,13,1,321),ticks:1000,name:'ordinary 100-seat-target / 12 players'},
 // This exact earlier source tree predates scenario transport wiring.
 // Its actual World can preserve the authored-context scope marker;
 // this is not a claim to validate the later editor or room schema.
 {room:{...standard(2,0,0,0,41),aiTargets:[50,50],scenario:{name:'Authored scope marker'}},ticks:1000,name:'authored-context scope marker'},
]
function compare(a,b,forward=new WeakMap(),reverse=new WeakMap(),path='root'){
 if(a===null||typeof a!=='object'){assert(Object.is(a,b),path);return}
 assert(b!==null&&typeof b==='object',path)
 if(forward.has(a)||reverse.has(b)){assert(forward.get(a)===b&&reverse.get(b)===a,'alias '+path);return}
 forward.set(a,b);reverse.set(b,a)
 assert.equal(a.constructor,b.constructor,path)
 if(ArrayBuffer.isView(a)){assert.deepEqual(a,b,path);return}
 const walk=(a,b,key)=>compare(a,b,forward,reverse,path+'.'+key)
 if(a instanceof Map){assert.equal(a.size,b.size,path);const x=[...a],y=[...b];for(let i=0;i<x.length;i++){walk(x[i][0],y[i][0],i+'key');walk(x[i][1],y[i][1],i+'val')}return}
 if(a instanceof Set){assert.equal(a.size,b.size,path);const x=[...a],y=[...b];for(let i=0;i<x.length;i++)walk(x[i],y[i],i);return}
 assert.deepEqual(Object.keys(a),Object.keys(b),path)
 for(const key of Object.keys(a))walk(a[key],b[key],key)
}
const versions=await Promise.all([old,current].map(async url=>({World:(await import(new URL('sim.mjs',url))).World,encode:(await import(new URL('save.mjs',url))).encode})))
for(const {room,ticks,name} of rooms){
 const snapshots=[]
 for(const v of versions){const game=new v.World(structuredClone(room),true);for(let t=0;t<ticks;t++)game.step();snapshots.push(deserialize(v.encode(game)))}
 compare(...snapshots);console.log('Exact decoded simulation values, key order and alias topology',name,ticks)
}
console.log('Pass: ordinary 100+ local and authored-context scope marker preserve exact decoded key/value/alias graph')
