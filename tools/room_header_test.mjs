import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {spawn,spawnSync} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
import {encode,parse,decode,roomTitle,readRoomTitle,roomToken,roomCodeInfo,ROOM_TITLE_LIMIT} from '../engine/lobby.mjs'
import {nations} from '../engine/roster.mjs'
import {biomes,sizes} from '../engine/maps.mjs'
const root=path.resolve(import.meta.dirname,'..')
const BUILD=fs.readFileSync(path.join(root,'engine/bridge.mjs'),'utf8').match(/^const protocol='(AoN[0-9]{10})'$/m)?.[1]
assert(BUILD,'Bridge must retain a canonical build identifier')
const fixture='AoN2026122925',otherBuild=BUILD==='AoN2026122924'?'AoN2026122925':'AoN2026122924'
const options=(n,first=0)=>({map:biomes.length-1,size:sizes.length-1,mode:0,level:2,resources:3,era:3,pop:2000,victory:'prosperity',minutes:90,reveal:2,speed:2,cheats:true,
 seats:Array.from({length:12},(_,i)=>({civ:first+i%(n-first),team:i%7,color:11-i,bot:i>2}))})
assert.equal(roomCodeInfo.headerDigits,7)
assert.equal(roomCodeInfo.ruleDigit,10)
assert.equal(roomCodeInfo.optionCapacity,62**6)
assert(roomCodeInfo.optionCount<=roomCodeInfo.optionCapacity)
assert(roomCodeInfo.maxMapsWithCurrentRules>=19)
assert.equal(biomes.length,18)
assert.equal(roomCodeInfo.optionCount,20065812480)
assert.equal(roomToken(fixture),'AoNx2D7P81')
assert.equal(roomToken(fixture,'cafe'),'AoNx2D7P81cafe')
assert.notEqual(roomToken(otherBuild),roomToken(BUILD))
assert.notEqual(roomToken(BUILD,'cafe'),roomToken(BUILD,'face'))
assert.throws(()=>roomToken('AoN44'),/Invalid/)
assert.throws(()=>roomToken(BUILD,'xyz'),/Invalid/)
const full=options(nations.length)
assert.deepEqual(parse(encode(full)),full)
const raw=roomTitle(BUILD,'',{...full,title:'都市🚀王国abcdefghij'})
assert(raw.length<=ROOM_TITLE_LIMIT&&raw.isWellFormed())
assert.deepEqual(parse(readRoomTitle(raw,BUILD).code),full)
assert.equal(raw.split(' ')[0],roomToken(BUILD))
assert.equal(readRoomTitle(raw,BUILD,'cafe'),null)
assert.equal(readRoomTitle(raw,otherBuild),null)
assert.equal(readRoomTitle(raw.replace(roomToken(BUILD),BUILD),BUILD),null)
assert.equal(readRoomTitle(roomToken(BUILD)+' '+encode(full),BUILD),null)
assert.equal(readRoomTitle(raw+'a'.repeat(48),BUILD),null)
assert.equal(readRoomTitle(roomToken(BUILD)+' '+encode(full)+' \ud800',BUILD),null)
assert.equal(readRoomTitle(roomToken(BUILD)+' '+encode(full)+' \nInvalid',BUILD),null)

// A formerly reserved but unavailable nation and a noncanonical unused
// paint permutation cannot masquerade as another valid short room.
const small=encode({seats:[{civ:0},{civ:0}]})
if(nations.length<12)assert.equal(parse(small.slice(0,-1)+'B'),null)
assert.equal(parse(small.slice(0,11)+'1'+small.slice(12)),null)
for(const digit of ['0','1','2','3','4','5','6','7','8','9','z'])assert.equal(decode(digit+small.slice(1)),null)
assert.equal(parse('5'+small.slice(2)),null)
const allHumans=encode({...full,seats:full.seats.map(s=>({...s,bot:false}))})
assert.equal(parse(allHumans.slice(0,-1)),null)

// Test the actual codec with a 16th map in an isolated schema-only copy.
// No game terrain is invented: just extend the option array in this fixture.
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'room-header-'))
try{
 const future=path.join(scratch,'future')
 fs.mkdirSync(future)
 fs.cpSync(path.join(root,'engine'),path.join(future,'engine'),{recursive:true,filter:f=>!/node\.exe$/.test(f)})
 const maps=path.join(future,'engine/maps.mjs')
 fs.writeFileSync(maps,fs.readFileSync(maps,'utf8')+'\nbiomes.push(...Array(Math.max(0,19-biomes.length)).fill("temperate"))\n')
 const probe=path.join(future,'probe.mjs')
 fs.writeFileSync(probe,`import assert from 'node:assert/strict'
import {encode,parse,decode,roomCodeInfo} from './engine/lobby.mjs'
import {biomes,sizes} from './engine/maps.mjs'
const o={map:18,size:sizes.length-1,mode:9,level:2,resources:3,era:3,pop:2000,victory:'prosperity',minutes:90,reveal:2,speed:2,cheats:true,seats:Array.from({length:12},(_,i)=>({civ:i%9,team:6,color:11-i,bot:false}))}
assert(biomes.length>=19)
const code=encode(o)
assert(roomCodeInfo.optionCount>62**5)
assert.equal(code[0],'A')
assert.deepEqual(parse(code),o)
assert.equal(decode(code).victory,'defend')
assert.equal(decode(code).map,18)
console.log('expanded map fits')`)
 const futureRun=spawnSync(process.execPath,[probe],{encoding:'utf8',env:{...process.env,CIVS:'none',AGE_OF_NUKES_CIVS:''}})
 assert.equal(futureRun.status,0,futureRun.stderr)
 assert.match(futureRun.stdout,/expanded map fits/)

 // Put a real 25-custom-civilization pack in the bridge's installed-pack
 // location. The fake relay uses the existing hard 48-character title cap,
 // exact echo, room list, peek/join and conversation updates. No HTTP calls.
 const makePack=(folder,count)=>{
  fs.mkdirSync(folder)
  const names=Array.from({length:count},(_,i)=>'Test nation '+i)
  for(let i=0;i<count;i++)fs.writeFileSync(path.join(folder,'civ-'+String(i).padStart(3,'0')+'.json'),JSON.stringify({name:names[i]}))
  return createHash('sha256').update(JSON.stringify(names.map(name=>[name,undefined,undefined,undefined,undefined,undefined]))).digest('hex').slice(0,4)
 }
 const pack=path.join(scratch,'custom'),mark=makePack(pack,25)
 const huge=path.join(scratch,'too-many');makePack(huge,120)
 const mock=`
 const {parse,encode,roomToken}=await import(${JSON.stringify(pathToFileURL(path.join(root,'engine/lobby.mjs')).href)})
 let title,chat=[],serial=0,leaves=0
 function bad(which){
  const [version,code]=title.split(' '),digest=version.slice(10)
  if(which==='legacy-main')return roomToken('AoN2026123071',digest)+' '+encode({...parse(code),map:13})+' Legacy'
  if(which==='old')return 'AoN2026122925'+digest+' '+code+' Old'
  if(which==='version')return 'AoNx000000'+digest+' '+code+' Old'
  if(which==='digest')return version.slice(0,10)+(digest==='0000'?'ffff':'0000')+' '+code+' Other'
  if(which==='rule')return version+' 7'+code.slice(1)+' Old'
  if(which==='short')return version+' '+code
  if(which==='long')return title+'x'
  if(which==='paint')return version+' '+code.slice(0,7)+'zzzzz'+code.slice(12)+' Bad'
  return title
 }
 const room=(name=title,code='LOCAL'+serial)=>({name,code,chat:chat.slice(),wireTitle:name})
 globalThis.fetch=async(_,req)=>{
  const {op,code,title:incoming,msg,map,cap}=JSON.parse(req.body);let v
  if(op==='create'){
   if(incoming.length>48||!incoming.isWellFormed()||map!==0||cap<2||cap>12)throw Error('Bad relay title')
   title=incoming.slice(0,48);chat=[];serial++
   if(title.endsWith(' Cut')){
    const [version,code]=title.split(' '),setup=parse(code)
    // A hostile/truncating relay can return another individually valid
    // shorter room. The host must reject its changed seat setup too.
    title=version+' '+encode({...setup,seats:setup.seats.slice(0,11)})+' Cut'
   }
   v={room:room(),seat:0}
  }else if(op==='list'){
   v={rooms:[room(),...['old','legacy-main','version','digest','rule','short','long','paint'].map(k=>room(bad(k),k))],fixtureLeaves:leaves}
  }else if(op==='peek')v={room:room(bad(code),code)}
  else if(op==='join'){
   if(code!=='LOCAL'+serial)throw Error('Attempted join to incompatible room')
   v={room:room(),seat:0}
  }else if(op==='chat'){
   if(msg.length>90)throw Error('Change line too large')
   chat.push('Host: '+msg);v={room:room(),seat:0}
  }else if(op==='poll')v={room:room(),seat:0}
  else if(op==='leave'){if(code!=='LOCAL'+serial)throw Error('Left the wrong fixture room');leaves++;v={}}
  else throw Error('Unexpected local relay call')
  return {ok:true,json:async()=>v}
 }`
 async function relay(folder,run,source=mock){
  const server=createServer().listen(0,'127.0.0.1')
  await once(server,'listening')
  const child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(source),'engine/bridge.mjs',server.address().port,'room-header'],{cwd:root,env:{...process.env,CIVS:'',AGE_OF_NUKES_CIVS:folder},stdio:'inherit'})
  const timer=setTimeout(()=>{child.kill();},20000)
  try{
   const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
   const read=async()=>{const v=await it.next();if(v.done)throw Error('Local relay closed');return JSON.parse(v.value)}
   const request=(action,args={})=>{socket.write(JSON.stringify({op:'room',name:'Host',action,args,civ:0})+'\n');return read()}
   assert.equal((await read()).token,'room-header')
   // The advertised fake room belongs to another simulated installation after reset.
   // Verify that the bridge really left its old membership before admitting anew.
   const leaveLobby=async()=>{
    const before=await request('list');assert(!before.error,before.error)
    socket.write(JSON.stringify({op:'reset'})+'\n')
    const after=await request('list');assert(!after.error,after.error)
    assert.equal(after.lobby.fixtureLeaves,before.lobby.fixtureLeaves+1)
   }
   await run(request,leaveLobby)
   socket.destroy()
  }finally{clearTimeout(timer);child.kill();server.close()}
 }
 const actualCountPack=path.join(scratch,'twenty-eight'),actualMark=makePack(actualCountPack,19)
 const actualOptions=options(28,9)
 actualOptions.seats[11].civ=27
 await relay(actualCountPack,async(request,leaveLobby)=>{
  const opened=await request('create',{...actualOptions,title:'Ancient Gaul'})
  assert(!opened.error,opened.error)
  const room=opened.lobby.room
  assert.equal(room.setup[0],'A')
  assert.equal(room.options.map,17)
  assert.equal(room.wireTitle.split(' ')[0],roomToken(BUILD,actualMark))
  assert(room.wireTitle.length<=48)
  assert.deepEqual(room.options,actualOptions)
  assert.deepEqual(room.seats,actualOptions.seats)
  await leaveLobby()
  const joined=await request('join',{code:room.code})
  assert.deepEqual(joined.lobby.room.options,actualOptions)
 })
 const packOptions=options(34,9)
 packOptions.seats[11].civ=33
 await relay(pack,async(request,leaveLobby)=>{
  assert.match((await request('create',{...packOptions,title:'Cut'})).error,/lobby service changed the room setup/)
  const opened=await request('create',{...packOptions,title:'都市🚀王国🌱'})
  assert(!opened.error,opened.error)
  const room=opened.lobby.room
  assert.equal(room.name,'都市🚀')
  assert.equal(room.wireTitle.length,48)
  assert.equal(room.wireTitle.split(' ')[0],roomToken(BUILD,mark))
  assert.equal(room.setup.length,28);assert.equal(room.setup[0],'A')
  assert.deepEqual(room.options,packOptions)
  assert.deepEqual(room.seats,packOptions.seats)
  assert.equal(room.humans,3);assert.equal(room.cheats,false)
  assert.equal(room.victory,'prosperity')
  const listed=await request('list')
  assert.equal(listed.lobby.rooms.length,1,'Old, damaged or different-pack rooms were listed')
  await leaveLobby()
  for(const code of ['old','legacy-main','version','digest','rule','short','long','paint'])assert.match((await request('join',{code})).error,/version/)
  const joined=await request('join',{code:room.code})
  assert.deepEqual(joined.lobby.room.options,packOptions)
  const changed=structuredClone(packOptions)
  changed.map=0;changed.seats[11].civ=32;changed.seats[11].team=2
  const edit=await request('set',{options:changed,base:packOptions})
  assert.deepEqual(edit.lobby.room.options,changed)
  assert.equal(edit.lobby.room.name,'都市🚀')
  // A single grapheme too wide for the remaining title budget falls back
  // to readable ASCII rather than splitting an emoji family.
  await leaveLobby()
  const fallback=await request('create',{...packOptions,title:'👨‍👩‍👧‍👦 family'})
  assert.equal(fallback.lobby.room.name,'Game')
  assert.equal(fallback.lobby.room.wireTitle.length,48)
  assert.deepEqual(fallback.lobby.room.options,packOptions)
  const shared={...packOptions,sharedRules:15}
  await leaveLobby()
  const enabled=await request('create',{...shared,title:'都市🚀王国🌱'})
  assert.equal(enabled.lobby.room.wireTitle.length,48);assert.equal(enabled.lobby.room.setup.length,28)
  assert.deepEqual(enabled.lobby.room.options,shared);assert.equal(enabled.lobby.room.sharedRulesVersion,2)
 })
 await relay(huge,async request=>{
  const reply=await request('create',{...options(129,9),title:'Overlarge pack'})
  assert.match(reply.error,/too large for the 48-character lobby title/)
 },'globalThis.fetch=async()=>{throw Error("The overlarge pack must fail before relay access")}')
 console.log('Pass: expanded option header (19th-map fixture), canonical format/paint/nation validation, strict old build and civ token rejection, Unicode-safe 48-char local relay title with 19/25 custom nations (28/34 total) and twelve seats, live changes, oversized pack rejected before relay access')
}finally{fs.rmSync(scratch,{recursive:true,force:true})}
