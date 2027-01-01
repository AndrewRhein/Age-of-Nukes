import assert from 'node:assert/strict'
import {encode,decode,parse,merge,fold,change,normalize,roster,POPS,MINUTES,VICTORIES,roomCodeInfo} from '../engine/lobby.mjs'
import {biomes,sizes,MAX_SEATS} from '../engine/maps.mjs'
import {World,nations,rng} from '../engine/sim.mjs'

// Valid rooms from before workers resumed gathering after Shift builds.
// Even a shared PC protocol cannot mix these simulation rules.
{
 const optionsAndColors=['0Pvgm000000','9BNF4aWPqCF']
 const full={map:7,size:3,mode:1,level:2,resources:3,era:2,pop:2000,victory:'time',minutes:90,
  reveal:2,speed:2,seats:Array.from({length:12},(_,j)=>({civ:7,team:6,color:11-j}))}
 const rooms=[{seats:[{civ:0},{civ:1}]},full]
 for(const [i,o] of rooms.entries()){
  const code=encode(o)
  assert.equal(code[0],'A')
  assert.equal(code.slice(1,12),optionsAndColors[i])
  assert.equal(decode('0'+code.slice(1)),null,'old worker rules accepted')
  assert.equal(decode('1'+code.slice(1)),null,'cardinal-only wall rules accepted')
  assert.equal(decode('2'+code.slice(1)),null,'unknown build rules accepted')
  assert.equal(decode('3'+code.slice(1)),null,'pre-Heartland build rules accepted')
  assert.equal(decode('4'+code.slice(1)),null,'pre-Prosperity build rules accepted')
  for(const digit of ['5','6','7','8','9'])assert.equal(decode(digit+code.slice(1)),null,'old or unknown expanded rule accepted')
  assert.equal(decode('5'+code.slice(2)),null,'old five-digit option header accepted')
  assert.equal(decode(code.slice(0,7)+'zzzzz'+code.slice(12)),null,'invalid colour order accepted')
  assert.equal(decode(code).humans,o.seats.length)
 }
}

// The new map must fit the same short room header at every extreme.
{
 const o={map:biomes.length-1,size:sizes.length-1,mode:9,level:2,resources:3,era:3,pop:2000,victory:'time',minutes:90,reveal:2,speed:2,cheats:true,seats:Array.from({length:12},(_,i)=>({civ:i%4,team:6,color:11-i,bot:false}))}
 const code=encode(o),d=parse(code)
 assert.equal(code.length,12+roomCodeInfo.seatWidths[12])
 assert.deepEqual(d,o)
 assert.equal(decode('3'+code.slice(1)),null)
}
// Any setup survives the trip through a room title.
const rand=rng(7),pick=n=>Math.floor(rand()*n)
let fixedGeoCases=0
for(let t=0;t<400;t++){
 const count=2+pick(MAX_SEATS-1),colors=Array.from({length:12},(_,i)=>i).sort(()=>rand()-.5),humans=1+pick(count)
 const o={map:pick(biomes.length),size:pick(sizes.length),mode:[0,1,5,6,7,8,9][pick(7)],level:pick(3),resources:pick(4),era:pick(4),
  pop:POPS[pick(POPS.length)],victory:VICTORIES[pick(VICTORIES.length)],minutes:MINUTES[pick(MINUTES.length)],reveal:pick(3),speed:1+pick(2),cheats:!pick(2),
  seats:Array.from({length:count},(_,i)=>({civ:pick(nations.length),team:pick(7),color:colors[i],bot:i>=humans}))}
 const code=encode(o),d=decode(code)
 assert(/^[0-9A-Za-z]+$/.test(code)&&code.length===12+roomCodeInfo.seatWidths[count],'a title stays short')
 // Geographic maps always use the fixed 448-tile Colossal layout.
 // All earlier maps must still preserve the requested size exactly.
 const geographic=o.map>=15&&o.map<=17
 const expected={...o,size:geographic?5:o.size}
 if(geographic&&o.size!==5)fixedGeoCases++
 for(const k of ['map','size','level','pop','minutes','reveal','speed'])assert.equal(d[k],expected[k],k)
 assert.deepEqual(parse(code),expected)
 assert.equal(d.resources,o.mode===6?1:o.resources)
 assert.equal(d.era,o.mode===6?3:o.era)
 assert.equal(d.victory,o.mode===5?'regicide':o.mode===7?'hill':o.mode===8?'wonder':o.mode===9?'defend':o.victory)
 assert.equal(d.cheats,d.victory==='prosperity'?false:o.cheats)
 assert.equal(!!d.regicide,o.mode===5)
 assert.equal(!!d.deathMatch,o.mode===6)
 assert.equal(d.conquest,o.mode===1||o.mode===6);assert.equal(d.humans,humans)
 assert.deepEqual(d.seats,o.seats)
}
assert(fixedGeoCases>0,'random room cases must exercise geographic size normalization')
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
// People change the settings of an open room. Each change says what its
// author saw and what they wanted, so changes made at the same moment add up.
{
 const seats=(bots=0)=>Array.from({length:12},(_,i)=>({civ:0,team:0,color:i,bot:i>=12-bots}))
 const start=encode({map:0,size:2,mode:0,seats:seats()}),first=parse(start)
 assert.equal(first.cheats,false,'cheats start off')
 const edit=(o,f)=>{const v=structuredClone(o);f(v);return encode(v)}
 const map=edit(first,v=>{v.map=4}),cheats=edit(first,v=>{v.cheats=true}),team=edit(first,v=>{v.seats[1].team=2})
 const both=fold(start,['Ann: '+change(start,map),'Bob: hello','Cy: set: x: '+change(start,cheats),'Ann: '+change(start,team)])
 const o=parse(both.setup)
 assert.deepEqual([o.map,o.cheats,o.seats[1].team,o.size],[4,true,2,2],'a change was lost')
 assert.deepEqual(both.log,[{who:'Ann',set:{map:4},seats:false},'Bob: hello',{who:'Cy: set: x',set:{cheats:true},seats:false},{who:'Ann',set:{},seats:true}])
 assert(both.sync,'the host repeats settings that no single change shows')
 // With that line in, any end of the conversation gives the same settings.
 const chat=['Ann: '+change(start,map),'Cy: '+change(start,cheats),'Ann: '+change(start,team),'Host: '+both.sync]
 assert.equal(fold(start,chat).sync,'','the host repeats itself')
 for(let i=0;i<chat.length;i++)assert.equal(parse(fold(start,chat.slice(i)).setup).cheats,true)
 assert.equal(fold(start,chat.slice(3)).setup!==start,true)
 // Talk pushes every change out of the list: a player who was there knows.
 const talk=Array.from({length:9},()=>'Bob: gg')
 assert.equal(fold(start,talk,both).setup,both.setup)
 assert.equal(fold(start,[...chat,...talk]).sync,'sync '+both.setup+' '+both.setup)
 // The service keeps six lines. Whoever reads along misses nothing, the
 // host's word brings a newcomer up to date, and a change made just before
 // the host spoke still counts.
 {
  const said=['Ann: '+change(start,map),'Cy: '+change(start,cheats),'Ann: '+change(start,team),...talk]
  let host=null,all=[]
  for(const line of said){all.push(line);host=fold(start,all.slice(-6),host)}
  assert.equal(host.setup,both.setup,'a change scrolled out of the list')
  assert.equal(host.sync,'sync '+start+' '+both.setup)
  const late=edit(parse(both.setup),v=>{v.pop=300})
  all.push('Ann: '+change(both.setup,late),'Host: '+host.sync)
  const guest=fold(start,all.slice(-6))
  host=fold(start,all.slice(-6),host)
  assert.equal(host.setup,late);assert.equal(guest.setup,late,'the newcomer sees other settings')
 }
 assert.equal(fold(start,talk).setup,start)
 // Lines that only look like a change are talk.
 for(const line of ['Ann: set 1 2','Ann: set '+start+' nonsense','set '+start+' '+map,7,{a:1}])assert.deepEqual(fold(start,[line]),{setup:start,lines:[line],log:[line],sync:''})
 // Two people each add a computer, and one takes a computer out.
 const add=(o,civ)=>edit(o,v=>{const s=v.seats.filter(s=>!s.bot);s.pop();v.seats=[...s,...v.seats.filter(s=>s.bot),{civ,team:0,color:11,bot:true}]})
 let two=merge(merge(first,first,parse(add(first,3))),first,parse(add(first,5)))
 assert.deepEqual(two.seats.filter(s=>s.bot).map(s=>s.civ),[3,5])
 assert.equal(new Set(two.seats.map(s=>s.color)).size,12);assert.equal(two.seats.length,12)
 const less=structuredClone(two);less.seats=[...less.seats.slice(0,10),{civ:0,team:0,color:9,bot:false},less.seats[11]]
 assert.deepEqual(merge(two,two,parse(encode(less))).seats.filter(s=>s.bot).map(s=>s.civ),[5],'the wrong computer left')
 // Everybody who comes gets a seat: computers make room, first ones first.
 const full=decode(encode({seats:seats(11)})),crowd=Array.from({length:3},(_,i)=>({name:'P'+i,civ:1}))
 const all=roster(full,crowd,nations)
 assert.equal(all.length,12);assert.deepEqual(all.slice(0,4).map(p=>!!p.bot),[false,false,false,true])
 assert.equal(roster(decode(encode({seats:seats(2)})),crowd,nations).length,5,'empty seats are left out')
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
console.log('Pass: room codes for every option, live changes by several people, seat order, twelve-seat rooms with computer players on all maps')
