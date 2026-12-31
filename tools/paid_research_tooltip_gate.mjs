import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {price} from '../engine/roster.mjs'

const work=mkdtempSync(join(tmpdir(),'aon-research-tooltip-'))
const fixture=join(work,'snapshot.json')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'research-tooltip-audit'],{stdio:'inherit'})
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
 await read(p=>p.token==='research-tooltip-audit')
 const solo={op:'solo',name:'Research tooltip audit',civ:0,count:2,map:0,size:0,seed:198,resources:1,era:0,level:0,reveal:2,speed:1,watch:false}
 send(solo);const init=await read(p=>p.init)
 const row=(p,k)=>p.units?.find(u=>u[1]===k&&u[2]===0)
 await read(p=>row(p,'hq')&&row(p,'farm'))
 send({op:'speed',speed:1,pause:true})
 const before=await read(p=>p.pause&&row(p,'hq')&&row(p,'farm'))
 const hq=row(before,'hq'),farm=row(before,'farm')
 assert(hq[17].includes('ind'),'Real HQ age research offered')
 assert(farm[17].includes('agricultureII'),'Real Farm age-blocked research offered')
 const quote=price({civ:0,tech:{}},'ind')
 assert(quote.every((v,i)=>before.stock[i]>=v),'Initial stock can pay real research')
 send({op:'command',data:{kind:'train',what:'ind',ids:[hq[0]],x:0,y:0,target:0}})
 const queued=await read(p=>row(p,'hq')?.[18]?.some(q=>q[0]==='ind'))
 const receipt=row(queued,'hq')[18].find(q=>q[0]==='ind')
 const expected=before.stock.map((v,i)=>v-(quote[i]||0))
 assert.deepEqual(queued.stock,expected,'Actual paid research exact stock debit')
 assert(quote.some((v,i)=>queued.stock[i]<v),'Current stock lower than already-paid quote')
 assert(receipt[2]>0,'Unique queued research receipt')
 send({op:'command',data:{kind:'train',what:'ind',ids:[hq[0]],x:0,y:0,target:0}})
 // A duplicate rejected request should not alter paid receipt or stock.
 // The next actual authoritative packet may be triggered by the explicit
 // pause command; no local synthesized price/queue is substituted.
 send({op:'speed',speed:1,pause:true})
 const duplicate=await read(p=>p.pause&&row(p,'hq')?.[18]?.some(q=>q[0]==='ind'))
 assert.equal(row(duplicate,'hq')[18].filter(q=>q[0]==='ind').length,1)
 assert.deepEqual(duplicate.stock,queued.stock)
 send({op:'command',data:{kind:'train',what:'agricultureII',ids:[farm[0]],x:0,y:0,target:0}})
 send({op:'speed',speed:1,pause:true})
 const blocked=await read(p=>p.pause&&row(p,'farm')&&row(p,'hq'))
 assert.equal(row(blocked,'farm')[18].length,0)
 assert.deepEqual(blocked.stock,queued.stock)
 // Actual exact serial cancellation and restored accrued resources.
 send({op:'command',data:{kind:'cancel',what:'',ids:[hq[0]],x:0,y:0,target:receipt[2]}})
 const canceled=await read(p=>row(p,'hq')&&row(p,'hq')[18].length===0)
 assert.deepEqual(canceled.stock,before.stock,'Actual paid research exact refund')
 send({op:'command',data:{kind:'train',what:'ind',ids:[hq[0]],x:0,y:0,target:0}})
 const requeued=await read(p=>row(p,'hq')?.[18]?.some(q=>q[0]==='ind'))
 assert.deepEqual(requeued.stock,queued.stock,'Reopened research exact paid debit')
 send({op:'speed',speed:2,pause:false})
 const complete=await read(p=>p.era===1&&row(p,'hq')&&row(p,'hq')[18].length===0&&row(p,'hq')[17].includes('avi'))
 assert(!row(complete,'hq')[17].includes('ind'),'Completed age research no longer offered')
 writeFileSync(process.env.AON_RESEARCH_TOOLTIP_FIXTURE||fixture,JSON.stringify({init,before,queued,canceled,blocked,complete,quote,hq:hq[0],farm:farm[0],receipt}))
 console.log('Pass: actual reopened research completes and next age research is offered',complete.era)
 console.log('Pass: actual Standard Solo TCP paid research once, quote',quote,'before',before.stock,'after',queued.stock,'cancel restored',canceled.stock,'serial',receipt[2],'; prerequisite denied without payment')
 socket.end()
 clearTimeout(kill)
 child.kill()
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/paid_research_tooltip_native_test.gd'],{stdio:'inherit',timeout:60000,env:{...process.env,AON_RESEARCH_TOOLTIP_FIXTURE:process.env.AON_RESEARCH_TOOLTIP_FIXTURE||fixture}})
 assert.equal(native.error,undefined)
 assert.equal(native.status,0,'Native queued research tooltip verification')
}finally{
 clearTimeout(kill)
 child.kill()
 server.close()
 rmSync(work,{recursive:true,force:true})
}
