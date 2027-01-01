// Offline integration tests. Run with node tools/check.mjs from project root.
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const server=createServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,[resolve(process.argv[2]||'engine/bridge.mjs'),server.address().port,'test'],{stdio:'inherit'})
// The real-time gathering segment alone advances 960 ticks; leave headroom
// for the later 2,000-unit stress and objective assertions on slower runners.
const timeout=setTimeout(()=>{child.kill();throw Error("Timed out")},400000)
try{
 const [socket]=await once(server,'connection')
 const iter=createInterface({input:socket})[Symbol.asyncIterator]()
 let lastFog='',lastShade='',receivedFog=false,compact=0,mixedPackets=0
 async function next(test=()=>true){
  while(true){
   const m=await iter.next()
   assert(!m.done)
   const obj=JSON.parse(m.value)
   assert(!obj.error,obj.error)
   if(obj.init)lastFog=lastShade=''
   if(obj.tick!==undefined){
    compact=0
    if(obj.unitWidth){
     let extended=false
     for(const [i,row] of obj.units.entries()){
      if(row.length===obj.unitWidth)continue
      if(row.length>obj.unitWidth){
       // A full civilian plan may append the own-seat priority boolean.
       // Its extension is real data, not a compact template reference.
       assert.equal(obj.unitWidth,37)
       assert.equal(row.length,38)
       assert.equal(typeof row[37],'boolean')
       extended=true
       continue
      }
      const index=row.pop()
      assert(Number.isInteger(index)&&index>=0&&index<i)
      const source=obj.units[index]
      assert.equal(source.length,obj.unitWidth)
      assert.equal(source[1],row[1])
      assert.equal(source[2],row[2])
      row.push(...source.slice(row.length))
      assert.equal(row.length,obj.unitWidth)
      compact++
     }
     if(extended){assert(compact>0);mixedPackets++}
    }
    receivedFog=!!obj.fog
    assert.equal(receivedFog,!!obj.shade,'Fog and minimap shade must arrive together')
    if(receivedFog){
     lastFog=obj.fog
     lastShade=obj.shade
    }
    assert(lastFog,'A match must start with a complete fog frame')
    obj.fog=lastFog
    obj.shade=lastShade
   }
   if(test(obj))return obj
  }
 }
 function send(m){socket.write(JSON.stringify(m)+'\n')}
 function command(kind,what,ids,x=0,y=0,target=0){send({op:'command',data:{kind,what,ids,x:x*100,y:y*100,target}})}
 assert.equal((await next()).token,'test')
 // Clients that have not opted in still get complete repeated frames.
 const fullMap={op:'solo',count:2,civ:0,name:'Viewer',map:0,level:0,reveal:2,size:0}
 send(fullMap)
 await next(v=>v.init)
 send({op:'speed',speed:1,pause:true})
 const original=await next(v=>v.pause)
 send({op:'speed',speed:1,pause:true})
 const legacy=await next()
 assert(receivedFog&&legacy.fog===original.fog&&legacy.shade===original.shade)
 assert.equal(legacy.unitWidth,undefined)
 // Paused frames must replace the shared route even on the same tick.
 {
  const guards=original.units.filter(u=>u[2]===0&&u[36])
  const ids=[guards[0][0]],sq=guards[0][36]
  let queued=0
  for(const [x,y,queue] of [[40,40,false],[50,70,true],[74,45,true]]){
   send({op:'command',data:{kind:'go',what:'line',ids,x:x*100,y:y*100,queue}})
   const frame=await next(v=>v.pause)
   if(!queue){assert.equal(frame.squadRoutes,undefined);continue}
   const rows=frame.units.filter(u=>u[2]===0&&u[36]===sq)
   assert(rows.length>1)
   assert.deepEqual(Object.keys(frame.squadRoutes),[String(sq)])
   const route=frame.squadRoutes[sq]
   queued++
   assert(route.via&&route.turns.length===queued)
   for(const [i,turn] of route.turns.entries()){
    assert.deepEqual(turn,[0,1].map(axis=>rows.reduce((sum,u)=>sum+u[30][i][axis],0)/rows.length))
   }
  }
  command('stop','',ids)
  assert.equal((await next(v=>v.pause)).squadRoutes,undefined)
 }
 // Send the same diagonal drag through the desktop preview and command
 // paths. Require actual oriented rows for both wall joints and gate posts.
 const worker=original.units.find(u=>u[2]===0&&u[1]==='worker')
 const n=Math.sqrt(Buffer.from(original.fog,'base64').length)
 for(const [k,slope] of [['reinforced',1],['gate',-1]]){
  let placed=false
  for(let x=30;x<95;x+=4){
   const y=k==='gate'?66:45,start=x+n*y
   const endX=x+slope*5+.5,endY=y+5.5
   send({op:'check',k,start,x:endX,y:endY})
   const preview=await next(v=>v.check===k)
   if(!preview.valid||preview.route.length!==6||preview.route[0]!==start)continue
   assert.deepEqual(preview.route,Array.from({length:6},(_,t)=>start+(n+slope)*t))
   command('build',k,[worker[0]],endX,endY,start)
   const state=await next(v=>v.pause)
   const rows=state.units.filter(u=>u[1]===k&&u[9]>0&&u[2]===0)
   if(k==='gate')assert.equal(rows[0][14],9)
   else assert.equal(rows.filter(u=>u[14]>=16).length,6)
   placed=true
   break
  }
  assert(placed,'No valid diagonal '+k+' preview')
 }
 console.log('Diagonal wall and gate previews match the desktop command stream')
 send({op:'reuse-fog',unitTails:true})
 // Reopen an identical, fully visible map, then change its dimensions.
 // Every match needs its own first pair even for identical visibility.
 for(const size of [0,0,1,2,3]){
  send({...fullMap,size,watch:size===3})
  const init=await next(v=>v.init)
  const cells=Buffer.from(init.terrain,'base64').length
  const first=await next(v=>v.tick!==undefined)
  assert(receivedFog)
  assert.deepEqual(Buffer.from(first.fog,'base64'),Buffer.alloc(cells,255))
  assert.deepEqual(Buffer.from(first.shade,'base64'),Buffer.alloc(2*cells))
  send({op:'speed',speed:1,pause:true})
  await next(v=>v.pause)
  assert(!receivedFog,'An unchanged full map should be reused')
  if(init.watch){
   send({op:'follow',seat:1})
   const followed=await next()
   assert(!receivedFog&&followed.fog===first.fog&&followed.shade===first.shade)
   assert(followed.units.some(u=>u[2]===1&&u[1]==='hq'&&u[17].length))
  }
 }
 send({op:'reset'})
 for(let civ=0;civ<4;civ++){
  send({op:'solo',count:4,civ,name:'Test',level:1,map:civ%3,city:true,stress:false})
  const world=await next(v=>v.init)
  assert.equal(world.players[0].civ,civ)
  assert.equal(Buffer.from(world.terrain,'base64').length,world.n*208)
  send({op:'speed',speed:2,pause:true})
  let start=await next(v=>v.pause===true)
  const fog=Buffer.from(start.fog,'base64')
  assert.deepEqual(start.chat,[])
  send({op:'speed',speed:2,pause:true})
  const same=await next()
  assert.equal(receivedFog,false,'Unchanged sight was transmitted a second time')
  assert.equal(same.fog,start.fog)
  assert.equal(same.shade,start.shade)
  command('chat','/god',[])
  const revealed=await next()
  assert(receivedFog,'Full vision must replace the previous fog frame')
  assert(revealed.god&&revealed.stock.every(n=>n===999999))
  assert(Buffer.from(revealed.fog,'base64').every(v=>v===255))
  command('chat','god mode',[])
  const restored=await next()
  assert(receivedFog,'Restoring normal vision must update the fog frame')
  assert(!restored.god)
  assert.equal(restored.fog,start.fog)
  assert.equal(restored.shade,start.shade)
  assert.deepEqual(restored.stock,start.stock)
  assert.deepEqual(restored.units,start.units)
  assert.deepEqual(restored.deposits,start.deposits)
  const unseen=revealed.deposits.find(([x,y])=>fog[Math.floor(x)+world.n*Math.floor(y)]!==255)
  assert(unseen,'Need an out-of-sight oil field')
  send({op:'inspect',id:-Math.floor(unseen[0])-world.n*Math.floor(unseen[1])})
  assert.deepEqual((await next()).inspection,[])
  assert.deepEqual(restored.chat,[])
  const lit=a=>fog[Math.floor(a[1])+Math.floor(a[2])*208]===255
  const steel=world.nodes.find(a=>a[5]===2&&lit(a))
  assert(steel)
  send({op:'inspect',id:steel[0]})
  const surveyed=await next()
  assert.deepEqual(surveyed.inspection,[steel[0],2,4400,4400,steel[1],steel[2]])
  const visible=world.nodes.filter(a=>a[5]===2&&lit(a)&&Math.hypot(a[1]-steel[1],a[2]-steel[2])<=5)
  assert.deepEqual(surveyed.surveyPatch,{radius:5,stock:4400*visible.length,
   ids:visible.sort((a,b)=>a[2]-b[2]||a[1]-b[1]).map(a=>a[0])})
  send({op:'inspect',id:0})
  send({op:'speed',speed:2,pause:true})
  const closed=await next()
  assert.deepEqual(closed.inspection,[])
  assert.equal(closed.surveyPatch,undefined)
  send({op:'inspect',id:world.nodes.find(a=>!lit(a))[0]})
  const hidden=await next()
  assert.deepEqual(hidden.inspection,[])
  assert.equal(hidden.surveyPatch,undefined)
  if(start.deposits.length){
   const [x,y,amount,capacity]=start.deposits[0],id=-Math.floor(x)-world.n*Math.floor(y)
   assert.equal(capacity,7200)
   send({op:'inspect',id})
   assert.deepEqual((await next()).inspection,[id,3,amount,7200,x,y])
  }
  const own=k=>start.units.filter(a=>a[2]===0&&a[1]===k)
  const hq=own('hq')[0],factory=own('mill')[0],tank=own('tank')[0]
  assert(hq&&factory&&tank)
  assert(start.scores.length===2&&start.scores.every(v=>Number.isInteger(v)&&v>0))
  assert(own('market').some(a=>a[17].includes('trade')))
  assert(own('port').some(a=>a[17].includes('cargo')&&a[17].includes('fishing')))
  assert(own('worker').length>=8&&own('worker').every(u=>u[15]==='idle'))
  assert.deepEqual(start.delivered,[0,0,0])
  assert.deepEqual(start.gathering,{ticks:[480,480,480],oil:4,load:25})
  assert(own('farm').some(u=>u[17].includes('agricultureII')))
  assert.match(start.locks.agricultureIII,/Crop rotation/)
  assert(own('operator').some(u=>!u[34].active))
  assert.equal(own('silo').length,civ===2?0:1)
  assert(own('academy').some(u=>u[17].includes('operator')))
  command('train','tank',[factory[0]])
  let st=await next()
  assert.equal(st.units.find(a=>a[0]===factory[0])[18][0][0],'tank')
  assert.deepEqual(st.scores,start.scores,'queued units must not score')
  command('cancel','',[factory[0]])
  st=await next()
  assert.equal(st.units.find(a=>a[0]===factory[0])[18].length,0)
  assert.deepEqual(st.stock,start.stock)
  if(civ===1){
   let x=60,y=58
   for(;x<80;x++){
    send({op:'check',request:100+x,k:'home',x,y})
    const info=await next()
    assert.equal(info.request,100+x)
    if(info.valid)break
   }
   assert(x<80)
   // Two plates of road on the even grid, wherever there is room for them.
   let road
   for(let px=x&~1;px<96;px+=2){
    send({op:'check',k:'road',start:px+world.n*(y&~1),x:px+3,y:(y&~1)+1})
    road=await next(v=>v.check==='road')
    if(road.valid&&road.route.length===2)break
   }
   assert.equal(road.route[1]-road.route[0],2)
   assert(road.route.every(j=>j%world.n%2===1&&Math.floor(j/world.n)%2===1))
   assert.deepEqual(road.cost,[0,14,8])
   command('build','home',own('worker').slice(0,3).map(a=>a[0]),x,y)
   st=await next()
   assert(st.units.some(u=>u[1]==='home'&&u[9]>0))
   assert.deepEqual(st.scores,start.scores,'plans must not score')
   command('go','',[tank[0]],tank[3]+5,tank[4]+4)
   command('train','worker',[hq[0]])
   send({op:'speed',speed:2,pause:false})
   st=await next(v=>v.tick>start.tick+64)
   const t=st.units.find(a=>a[0]===tank[0])
   assert(Math.hypot(t[3]-tank[3],t[4]-tank[4])>.5)
   assert(st.units.filter(a=>a[1]==='worker'&&a[2]===0).length>own('worker').length)
   assert(st.scores[0]>start.scores[0])
   assert(mixedPackets>0,'Expected compact snapshots to preserve full civilian priority rows')
 console.log('placement, construction, movement, recruitment OK')
   // Workers gather at a quarter of the old pace, so allow four times as long.
   await next(v=>v.tick>start.tick+960)
   // On this seeded map the other cities have begun harvesting beyond
   // our explored area. Toggling sight while paused must be reversible.
   send({op:'speed',speed:2,pause:true})
   const paused=await next(s=>s.pause)
   const light=Buffer.from(paused.fog,'base64')
   const unknown=new Set(world.nodes.filter(([,x,y])=>!light[Math.floor(x)+world.n*Math.floor(y)]).map(a=>a[0]))
   command('chat','/god',[])
   const full=await next(s=>s.god)
   const changed=full.drain.filter(([id])=>unknown.has(id))
   const gone=full.lost.filter(id=>unknown.has(id))
   assert(changed.length+gone.length>0,'Expected a remote harvest')
   command('chat','/god',[])
   const normal=await next(s=>!s.god)
   const mask=Buffer.from(paused.shade,'base64')
   assert.equal(mask.length,light.length*2)
   for(let j=0;j<light.length;j++){
    assert.equal(mask[2*j],0)
    assert.equal(mask[2*j+1],light[j]===255?0:light[j]?112:222)
   }
   assert.equal(normal.fog,paused.fog)
   assert.deepEqual(normal.drain.filter(([id])=>unknown.has(id)),changed.map(([id])=>[id,0]))
   assert.deepEqual((normal.correction?.restored||[]).filter(id=>unknown.has(id)),gone)
   console.log('Temporary full vision leaves distant harvests hidden')
  }
  send({op:'reset'})
  console.log('nation',civ,'city, queue and refund OK')
 }
 send({op:'solo',count:4,civ:3,name:'Test',level:1,map:0,conquest:true})
 const land=await next(v=>v.init)
 assert(land.conquest)
 const game=await next(v=>v.stock)
 assert.equal(game.stock.length,5)
 assert.equal(game.finances.rate,450)
 assert.equal(game.era,1)
 assert(game.locks.rifleTier3)
 assert.equal(game.units.filter(u=>!u[2]&&u[1]==='camp').length,2)
 const openingLightTank=game.units.find(u=>u[2]===0&&u[1]==='lightTank')
 assert(openingLightTank,'Own opening vehicle must be present in the ordinary bridge unit rows')
 assert.equal(openingLightTank[32],1)
 // Era 1 is the base-game tier. Preserve an independent expectation
 // for the rebalance of the former 38 attack points (+40%, one decimal).
 assert.equal(openingLightTank[33],Math.round(38*1.4*10)/10)
 // Remove one section in the local Conquest fixture. The repair estimate
 // must recover exactly the interrupted flow and spend nothing on hover.
 const pipe=game.units.find(u=>u[1]==='pipe'&&u[2]===0&&u[34]?.linked)
 assert(pipe&&game.flow>0)
 const j=Math.floor(pipe[3])+land.n*Math.floor(pipe[4])
 command('delete','',[pipe[0]])
 await next(s=>s.breaks?.some(g=>g.includes(j)))
 send({op:'speed',speed:1,pause:true})
 const cut=await next(s=>s.pause)
 send({op:'check',k:'pipe',x:pipe[3],y:pipe[4],start:j})
 const repair=await next(s=>s.check==='pipe')
 assert.deepEqual(repair.route,[j])
 assert.deepEqual(repair.pipeline,{linked:true,pumps:1,gain:game.flow-cut.flow})
 send({op:'speed',speed:1,pause:true})
 const after=await next(s=>s.pause)
 assert.deepEqual(after.stock,cut.stock)
 assert.equal(after.flow,cut.flow)
 console.log('Conquest repair preview matched interrupted flow without spending supplies')
 send({op:'reset'})
 send({op:'reuse-fog'})
 send({op:'solo',count:4,civ:1,name:'Test',level:1,map:0,city:false,stress:true})
 let st=await next(m=>m.pause&&m.army===2000)
 assert.equal(st.units.filter(u=>u[1]==='tank').length,248)
 // Fog-only clients still get full rows. Repack the very same paused
 // frame and compare every public and seat-specific field in ID order.
 assert.equal(st.unitWidth,undefined)
 send({op:'reuse-fog',unitTails:true})
 send({op:'speed',pause:true,speed:1})
 const packed=await next()
 assert(compact>1800,'Expected shared unit tails in the four-army fixture')
 assert.deepEqual(packed.units,st.units)
 send({op:'speed',pause:false,speed:1})
 let shots=0,moving=0
 while(st.tick<15){
  st=await next()
  shots+=st.fx.length
  moving+=st.units.filter(u=>u[1]==='tank'&&u[11]&&u[16]===st.tick).length
 }
 console.log('stress at tick',st.tick,'army',st.army,'effects',shots,'tank shots on move',moving)
 assert(shots>0&&moving>0)
 // The desktop requests changed rows after its handshake. Exercise the
 // same stream contract without relying on a full map for every tick.
 send({op:'reset'})
 send({op:'changes'})
 send({op:'solo',count:4,civ:1,name:'Delta test',level:0,map:0,conquest:true})
 await next(v=>v.init)
 const initial=await next(v=>v.tick!==undefined)
 assert.equal(initial.full,true)
 assert(initial.units.some(a=>a[1]==='hq'))
 const tracked=new Map()
 function apply(state){
  if(state.full)tracked.clear()
  for(const u of state.units)tracked.set(u[0],u)
  for(const id of state.gone)tracked.delete(id)
 }
 apply(initial)
 send({op:'speed',pause:true,speed:1})
 while(true){
  const state=await next(v=>v.tick!==undefined)
  apply(state)
  if(state.pause)break
 }
 const steady=new Map(tracked)
 send({op:'speed',pause:true,speed:1})
 const unchanged=await next(v=>v.pause)
 assert(!unchanged.full&&unchanged.units.length===0&&unchanged.gone.length===0)
 command('chat','/god',[])
 const god=await next(v=>v.god)
 apply(god)
 const revealed=[...tracked.keys()].filter(id=>!steady.has(id))
 assert(revealed.length>0,'temporary full vision should reveal distant units')
 command('chat','/god',[])
 const hidden=await next(v=>v.god===false)
 if(!hidden.full)assert(revealed.every(id=>hidden.gone.includes(id)))
 apply(hidden)
 assert.deepEqual(tracked,steady,'leaving full vision must remove rows now out of sight')
 send({op:'reset'})
 send({op:'solo',count:4,civ:0,name:'New match',level:0,map:1,stress:true})
 await next(v=>v.init)
 const fresh=await next(v=>v.pause)
 assert(fresh.full&&fresh.army===2000&&fresh.units.length>=2000,'new match begins with a full frame')
 console.log('Desktop delta snapshots preserve rows, remove hidden contacts and reset across matches')
 // Command markers obey the same fog filter as units, even when the
 // tank itself is unchanged and omitted from a delta packet.
 const opts={op:'solo',count:2,civ:0,name:'Player',level:0,map:0}
 send({...opts,mode:5})
 assert.equal((await next(v=>v.init)).victory,'regicide')
 const open=await next(v=>v.full)
 assert.deepEqual(open.commandTanks,[open.commandFocus])
 assert(open.units.some(u=>u[0]===open.commandFocus&&u[1]==='tank'&&u[2]===0))
 send({op:'speed',pause:true,speed:1})
 await next(v=>v.pause)
 send({op:'speed',pause:true,speed:1})
 const parked=await next()
 assert.equal(parked.units.length,0)
 assert.deepEqual(parked.commandTanks,open.commandTanks)
 command('chat','/god',[])
 const both=await next(v=>v.god)
 assert.equal(both.commandTanks.length,2)
 command('chat','/god',[])
 assert.deepEqual((await next(v=>!v.god)).commandTanks,open.commandTanks)
 send({...opts,mode:6,watch:true,era:0,resources:0,victory:'hq'})
 const deathMatch=await next(v=>v.init)
 assert(deathMatch.conquest)
 assert.equal(deathMatch.victory,'hq')
 const battle=await next(v=>v.full)
 assert.equal(battle.commandTanks,undefined)
 assert.deepEqual(battle.stock,Array(5).fill(50000))
 assert.equal(battle.era,2)
 send({...opts,mode:7,watch:true,map:4,size:0})
 const lake=await next(v=>v.init)
 assert.equal(lake.victory,'hill')
 const hill=await next(v=>v.full)
 assert.equal(hill.hill.x,lake.n/2)
 assert(hill.hill.radius>15*lake.n/208)
 assert.equal(hill.hill.held,0)
 assert(!hill.commandTanks)
 for(const mode of [8,9]){
  send({...opts,mode,watch:mode===9,era:3})
  assert.equal((await next(v=>v.init)).victory,mode===8?'wonder':'defend')
  const initial=await next(v=>v.full)
  assert.equal(initial.wonder.hold,mode===8?0:3000)
  assert.equal(initial.hill,undefined)
  assert.deepEqual(initial.wonder.sites,[])
 }
 console.log('Regicide visibility, watched Death Match, hill and Wonder objectives OK')
 socket.end()
}finally{
 child.kill()
 clearTimeout(timeout)
 server.close()
}
