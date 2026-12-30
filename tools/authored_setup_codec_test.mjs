// Frozen authored V1–V5 setup metadata is not an ordinary lobby code.
// Witness hashes were generated against actual previous de57e318 (authored)
// and exact 38dd7d4 before this change (ordinary), with CIVS=none.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import * as scenario from '../engine/scenario_data.mjs'
import * as lobby from '../engine/lobby.mjs'
const prior=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2],'scenario_data.mjs')).href):null
const oldLobby=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2],'lobby.mjs')).href):null
function fixture(version,map,size,count){
 const v2=version>=2,k=version+map+size+count
 return {format:scenario.FORMAT,version,name:'Authored codec fixture',...v2?{description:'',tags:[]}: {},template:{map:scenario.MAP_KEYS[map],size:scenario.SIZE_KEYS[size],seed:42,...v2?{kind:'generated',opening:'minimal',fairStarts:false}:{}},
  rules:{level:k%3,resources:k%4,era:(k+1)%4,pop:lobby.POPS[k%lobby.POPS.length],victory:lobby.VICTORIES[k%lobby.VICTORIES.length],minutes:lobby.MINUTES[k%lobby.MINUTES.length],reveal:k%3,speed:1+k%2},
  seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+scenario.BUILTIN_KEYS[(i+k)%scenario.BUILTIN_KEYS.length],team:(i+k)%7,color:(i*5+k)%12,bot:i>=Math.min(count,1+k%count),stock:null,era:null,...v2?{start:null}:{}})),
  terrain:[],resources:[],...v2?{removals:[],sites:[],units:[],triggers:null}:{},...version>=4?{berths:[]}:{}}
}
assert.equal(scenario.MAP_KEYS.length,14);assert.equal(scenario.SIZE_KEYS.length,6)
const authored=createHash('sha256');let count=0
for(let version=1;version<=5;version++)for(let map=0;map<14;map++)for(let size=0;size<6;size++)for(let seats=2;seats<=12;seats++){
 const doc=fixture(version,map,size,seats),room=scenario.scenarioRoom(doc,{watch:true}),options=scenario.scenarioOptions(room.scenario)
 assert.equal(room.setup[0],'8');assert.equal(room.setup,lobby.encodeAuthoredSetup(options));assert.equal(lobby.parse(room.setup),null);assert.equal(lobby.decode(room.setup),null)
 if(prior){const old=prior.scenarioRoom(doc,{watch:true});assert.deepEqual(room,old);assert.equal(oldLobby.encode(options),room.setup);assert.equal(oldLobby.encode(oldLobby.parse(room.setup)),room.setup)}
 authored.update(room.setup+'\n'+room.scenarioHash+'\n');count++
}
assert.equal(count,4620);assert.equal(authored.digest('hex'),'42f60476b3973c765756dc738db8cde89b652c634175d8af7e46f807578629d5')
const ordinary=createHash('sha256');let n=0
for(let map=0;map<15;map++)for(let size=0;size<6;size++)for(let seats=2;seats<=12;seats++)for(let mask=0;mask<16;mask++){
 const doc=fixture(1,map===14?13:map,size,seats),o={...scenario.scenarioOptions(scenario.canonicalScenario(doc).scenario),map,sharedRules:mask}
 const code=lobby.encode(o);assert.equal(code[0],'A');assert.equal(lobby.encode(lobby.parse(code)),code)
 ordinary.update(code+'\n');n++
}
assert.equal(n,15840);assert.equal(ordinary.digest('hex'),'8f786da2608380f157cef7073b6907c7fdba32be8f38bdda8db4f6f85f6f0301')
const options=scenario.scenarioOptions(scenario.canonicalScenario(fixture(1,0,0,2)).scenario)
for(const bad of [{sharedRules:1},{sharedRules:false},{map:14},{size:6},{mode:1}])assert.throws(()=>lobby.encodeAuthoredSetup({...options,...bad}),/authored/)
console.log('Pass: 4,620 authored V1–V5 metadata/hash witnesses exact prior format8, 15,840 ordinary current formatA bytes unchanged, ordinary decoder rejects authored code, strict no shared/unknown map')
