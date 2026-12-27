import assert from 'node:assert/strict'
import {encode,decode,normalize,roster,POPS,MINUTES,VICTORIES} from '../engine/lobby.mjs'
import {biomes,sizes,MAX_SEATS} from '../engine/maps.mjs'
import {World,nations,rng} from '../engine/sim.mjs'

// Valid rooms from before workers resumed gathering after Shift builds.
// Even a shared PC protocol cannot mix these simulation rules.
{
 const optionsAndColors=['JT2en00000','S4wBjWPqCF']
 const full={map:7,size:3,mode:1,level:2,resources:3,era:2,pop:2000,victory:'time',minutes:90,
  reveal:2,speed:2,seats:Array.from({length:12},(_,j)=>({civ:7,team:6,color:11-j}))}
 const rooms=[{seats:[{civ:0},{civ:1}]},full]
 for(const [i,o] of rooms.entries()){
  const code=encode(o)
  assert.equal(code[0],'1')
  assert.equal(code.slice(1,11),optionsAndColors[i])
  assert.equal(decode('0'+code.slice(1)),null,'old worker rules accepted')
  assert.equal(decode('2'+code.slice(1)),null,'unknown worker rules accepted')
  assert.equal(decode(code.slice(0,6)+'zzzzz'+code.slice(11)),null,'invalid colour order accepted')
  assert.equal(decode(code).humans,o.seats.length)
 }
}

// Any setup survives the trip through a room title.
const rand=rng(7),pick=n=>Math.floor(rand()*n)
for(let t=0;t<400;t++){
 const count=2+pick(MAX_SEATS-1),colors=Array.from({length:12},(_,i)=>i).sort(()=>rand()-.5),humans=1+pick(count)
 const o={map:pick(biomes.length),size:pick(sizes.length),mode:[0,1,5,6,7,8,9][pick(7)],level:pick(3),resources:pick(4),era:pick(4),
  pop:POPS[pick(POPS.length)],victory:VICTORIES[pick(3)],minutes:MINUTES[pick(MINUTES.length)],reveal:pick(3),speed:1+pick(2),
  seats:Array.from({length:count},(_,i)=>({civ:pick(nations.length),team:pick(7),color:colors[i],bot:i>=humans}))}
 const code=encode(o),d=decode(code)
 assert(/^[0-9A-Za-z]+$/.test(code)&&code.length===12+count,'a title stays short')
 for(const k of ['map','size','level','pop','minutes','reveal','speed'])assert.equal(d[k],o[k],k)
 assert.equal(d.resources,o.mode===6?1:o.resources)
 assert.equal(d.era,o.mode===6?3:o.era)
 assert.equal(d.victory,o.mode===5?'regicide':o.mode===7?'hill':o.mode===8?'wonder':o.mode===9?'defend':o.victory)
 assert.equal(!!d.regicide,o.mode===5)
 assert.equal(!!d.deathMatch,o.mode===6)
 assert.equal(d.conquest,o.mode===1||o.mode===6);assert.equal(d.humans,humans)
 assert.deepEqual(d.seats,o.seats)
}
// People take the first seats whatever order the host chose, and a repeated
// colour or a value from a newer version falls back to something playable.
{
 const v=normalize({map:99,size:-1,pop:7,seats:[{bot:true,color:3},{bot:true,color:3,civ:2},{color:3,team:9},{bot:true}]})
 assert.deepEqual(v.seats.map(s=>s.bot),[false,false,true,true])
 assert.equal(new Set(v.seats.map(s=>s.color)).size,4)
 assert.deepEqual([v.map,v.size,POPS[v.pop],v.seats[1].team],[0,2,2000,0])
 // A valid two-seat AoN44 code from before the new game modes.
 assert.equal(decode('00BZrd00000000'),null)
 assert.equal(decode('07Arsf00000000'),null,'five-mode rooms cannot join seven-mode rooms')
 for(const bad of ['','C','zzzzzzzzzzzzzz','S.1122','0000000000000 '])assert.equal(decode(bad),null)
}
// Twelve seats in one room: two people and ten computer players, on every map.
// Both machines build the same battlefield and it stays the same as it runs.
for(let map=0;map<biomes.length;map++){
 const setup=decode(encode({map,size:map%4,mode:map%2,level:2,resources:2,era:1,pop:300,victory:'hq',seats:Array.from({length:12},(_,i)=>({civ:i%4,team:i%3+1,color:11-i,bot:i>1}))}))
 const room=()=>({code:'ABCDEF',seed:91,start:1,...setup,players:roster(setup,[{name:'A',civ:1},{name:'B',civ:2}],nations)})
 const a=new World(room()),b=new World(room())
 assert.equal(a.players.length,12)
 assert.equal(a.players.filter(p=>p.bot).length,10)
 assert.deepEqual(a.players.map(p=>p.color),Array.from({length:12},(_,i)=>11-i))
 assert.equal(a.pop,300);assert.equal(a.victory,'hq');assert(a.players.every(p=>p.era>=1))
 for(let t=0;t<60;t++){a.step();b.step()}
 const sum=w=>w.owned.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.job].join()).join('|')
 assert.equal(sum(a),sum(b))
 assert(a.owned.some(u=>a.players[u.i].bot&&u.job!=='idle'),'computer players act in an online room')
}
console.log('Pass: room codes for every option, seat order, twelve-seat rooms with computer players on all maps')
