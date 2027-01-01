import assert from 'node:assert/strict'
import {World,N} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import mudType from '../engine/ground/mud.mjs'
const MUD_PACE=mudType.foot
// Mud patches: placed from the room seed on dry ground away from every base,
// the same in each quarter, kept in saves, shown to the client, and crossed at
// a slower share of the usual pace by ground units.
const make=seed=>new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed,mud:true},true)
const w=make(9),mid=N/2
assert(w.ground,'a standard map has mud')
const tiles=[...w.ground.keys()].filter(j=>w.ground[j])
assert(tiles.length>=40,'several patches: '+tiles.length)
assert.deepEqual([...make(9).ground],[...w.ground],'the same seed lays the same mud')
assert.notDeepEqual([...make(10).ground],[...w.ground],'another seed lays other mud')
for(const j of tiles){
 const x=j%N+.5,y=(j/N|0)+.5
 assert(w.terrain[j]>=1.5,'mud only on dry ground')
 for(const [bx,by] of w.bases)assert(Math.hypot(x-bx,y-by)>=21,'no mud near a base')
}
// Each quarter has the same amount of mud.
const quarter=[0,0,0,0]
for(const j of tiles){const x=j%N+.5-mid,y=(j/N|0)+.5-mid;quarter[(x>=0?0:1)+(y>=0?0:2)]++}
assert(Math.max(...quarter)-Math.min(...quarter)<=tiles.length*.15,'mud is shared fairly: '+quarter)
assert(decode(encode(w)).ground?.length===N*N,'a save keeps the mud')
// A soldier crossing mud takes longer than one on firm ground.
const cross=muddy=>{
 const f=make(9);f.land.fill(1);f.fields.fill(0);f.block.fill(0);for(const o of f.objs)if(o.i<0)o.hp=0
 f.ground=new Uint8Array(N*N);if(muddy)for(let y=95;y<106;y++)for(let x=45;x<76;x++)f.ground[x+y*N]=1
 const u=f.add(0,'rifle',42.5,100.5);f.recount()
 f.command(0,{kind:'go',ids:[u.id],x:7850,y:10050})
 let t=0;while(t<600&&Math.hypot(u.x-78.5,u.y-100.5)>.6){f.step();t++}
 return t
}
const firm=cross(false),soft=cross(true)
assert(soft>firm*1.25,'mud slows a soldier: '+firm+' vs '+soft+' ticks')
assert(soft<firm/MUD_PACE*1.15,'but no more than mud should: '+firm+' vs '+soft)
// Islands, scenarios and blank maps keep their own ground.
assert.equal(new World({players:[{civ:0},{civ:1}],map:6,seed:9,mud:true},true).ground??null,null)
assert.equal(new World({players:[{civ:0},{civ:1}],map:0,seed:9},true).ground??null,null,'mud is off unless the room asks for it')
console.log('Pass: seeded fair mud patches that slow ground units, kept in saves')

// The Mud patches switch in the new-match setup turns mud on for a local
// match, and only there: a relay room can't set it through raw extras.
{
 const {localMatchOptions,mudEnabled}=await import('../engine/match_options.mjs')
 const opts=localMatchOptions({op:'solo',mode:0,matchOptions:{version:1,enableMud:true}},0,false)
 assert.deepEqual(opts,{matchOptionsVersion:1,enableMud:true})
 assert(mudEnabled({mode:0,...opts}))
 assert(!mudEnabled({mode:0}),'mud stays off by default')
 assert(!mudEnabled({mode:0,code:'ROOM',matchOptionsVersion:1,enableMud:true}),'an online room cannot switch mud on by itself')
 const w=new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:5,mode:0,...opts},true)
 assert(w.ground&&w.ground.some(Boolean),'the switch places mud')
 assert.equal(new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:5,mode:0},true).ground??null,null)
}
console.log('Pass: the Mud patches setup switch')
