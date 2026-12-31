import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {price} from '../engine/roster.mjs'

const work=mkdtempSync(join(tmpdir(),'aon-research-availability-'))
const fixture=join(work,'snapshot.json')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'research-availability-diagnostic'],{stdio:'inherit'})
const kill=setTimeout(()=>child.kill(),90000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const read=async test=>{
  for(;;){
   const q=await it.next()
   if(q.done)throw Error('Bridge disconnected')
   const p=JSON.parse(q.value)
   if(p.error&&!p.scenario_result)throw Error(p.error)
   if(test(p))return p
  }
 }
 await read(p=>p.token==='research-availability-diagnostic')
 const civ=3,firstCost=price({civ,tech:{}},'agricultureII'),nextCost=price({civ,tech:{}},'agricultureIII')
 const openingStock=Array.from({length:5},(_,i)=>firstCost[i]||0)
 const scenario={
  format:'age-of-nukes-scenario',version:2,name:'Civilian research availability diagnostic',description:'',tags:[],
  template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[
   {civ:'builtin:united-kingdom',team:0,color:0,bot:false,stock:openingStock,era:2,start:[40,40]},
   {civ:'builtin:france',team:0,color:1,bot:true,stock:[5000,5000,5000,5000,5000],era:2,start:[140,140]}
  ],
  terrain:[],resources:[],removals:[],sites:[[0,'farm',82,82]],units:[],triggers:null
 }
 send({op:'scenario_preview',scenario,requestId:1})
 const validated=await read(p=>p.scenario_result&&p.requestId===1)
 assert(validated.ok,validated.error)
 send({op:'scenario_play',scenario:validated.canonical,watch:false,seat:0,name:'Civilian QA',requestId:2})
 const init=await read(p=>p.init)
 const row=(p,k)=>p.units?.find(u=>u[1]===k&&u[2]===0)
 await read(p=>row(p,'hq')&&row(p,'farm'))
 send({op:'speed',speed:1,pause:true})
 const before=await read(p=>p.pause&&row(p,'farm'))
 const farm=row(before,'farm')
 assert.equal(before.era,2);assert.equal(init.players[0].civ,civ)
 assert.deepEqual(before.stock,openingStock)
 assert.match(before.locks.agricultureIII,/Research Crop rotation/)
 const cmd=k=>({op:'command',data:{kind:'train',what:k,ids:[farm[0]],x:0,y:0,target:0}})
 // Actual prerequisite refuses next tech, no packet can buy it early.
 send(cmd('agricultureIII'))
 const locked=await read(p=>row(p,'farm')&&p.note?.includes('Research Crop rotation'))
 assert.deepEqual(locked.stock,before.stock);assert.equal(row(locked,'farm')[18].length,0)
 send(cmd('agricultureII'))
 const queued=await read(p=>row(p,'farm')?.[18]?.some(q=>q[0]==='agricultureII'))
 assert.deepEqual(queued.stock,[0,0,0,0,0]);assert.equal(row(queued,'farm')[18].length,1)
 assert.match(queued.locks.agricultureIII,/Research Crop rotation/)
 send({op:'speed',speed:2,pause:false})
 const completed=await read(p=>p.tech?.agricultureII&&row(p,'farm')&&row(p,'farm')[18].length===0)
 assert(!completed.locks.agricultureIII);assert.equal(completed.era,2)
 send({op:'speed',speed:1,pause:true})
 const after=await read(p=>p.pause&&p.tech?.agricultureII&&row(p,'farm'))
 assert(!after.locks.agricultureIII&&row(after,'farm')[17].includes('agricultureIII'))
 assert(nextCost.some((v,i)=>v>after.stock[i]))
 send(cmd('agricultureIII'))
 const denied=await read(p=>row(p,'farm')&&p.note==='Insufficient supplies')
 assert.deepEqual(denied.stock,after.stock)
 assert.equal(row(denied,'farm')[18].length,0)
 assert.deepEqual(before.gathering.ticks,[480,480,480]);assert.deepEqual(queued.gathering.ticks,[480,480,480]);assert.deepEqual(after.gathering.ticks,[384,480,480]);assert.equal(before.gathering.load,17.5);assert.equal(after.gathering.load,17.5)
 const short=nextCost.map((v,i)=>Math.max(0,v-after.stock[i]))
 const opts={op:'solo',map:11,size:1,count:2,civ:0,name:'Labor pace',seed:19,resources:2,level:0,era:0,gatherPace:200}
 send(opts);send({op:'speed',speed:1,pause:true})
 const fastInit=await read(p=>p.init&&p.gatherPace===200)
 const fast=await read(p=>p.stock&&p.pause&&p.gathering?.pace===200)
 assert.deepEqual(fast.gathering.ticks,[240,240,240]);assert.equal(fast.gathering.load,17.5)
 writeFileSync(process.env.AON_GATHER_TOOLTIP_FIXTURE||fixture,JSON.stringify({init,before,queued,after,fastInit,fast,firstCost,farm:farm[0]}))
 console.log('Pass: actual paid Crop rotation changes bridge Food labor',before.gathering.ticks[0], 'to',after.gathering.ticks[0],'ticks; actual local 200% pace',fast.gathering.ticks,'unchanged capacity',fast.gathering.load)
 console.log('Pass: actual Modern Day scenario prior prerequisite rejection, paid Crop rotation',firstCost,'stock',before.stock,'→',queued.stock,'completed, Precision farming unlocked but actual current stock',after.stock,'quote',nextCost,'short',short,'and denied no debit')
 socket.end()
 clearTimeout(kill);child.kill()
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/gather_tooltip_test.gd'],{
  stdio:'inherit',timeout:60000,env:{...process.env,AON_GATHER_TOOLTIP_FIXTURE:process.env.AON_GATHER_TOOLTIP_FIXTURE||fixture}
 })
 assert.equal(native.error,undefined);assert.equal(native.status,0)
 console.log('Pass: actual paid gathering research, current labor HUD and exact F2 navigation')
}finally{
 clearTimeout(kill)
 child.kill()
 server.close()
 rmSync(work,{recursive:true,force:true})
}
