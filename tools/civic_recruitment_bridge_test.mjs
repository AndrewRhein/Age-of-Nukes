// Actual paid civilian recruitment from both existing local civic centers.
// No God mode, powers, special mode, public relay or staged bridge state.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {price} from '../engine/roster.mjs'
import {heroModels} from '../engine/heroes.mjs'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'civic-recruitment'],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timer=setTimeout(()=>child.kill(),150000)
const base={op:'solo',seed:301,count:2,civ:0,name:'Civic recruitment',map:0,size:0,mode:0,level:0,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,watch:false}
const local={version:1,heroChoice:true}
const own=(p,k)=>p.units?.filter(u=>u[1]===k&&u[2]===0&&u[7]>0)||[]
const hq=p=>own(p,'hq')[0],town=p=>own(p,'townCenter')[0]
const count=(u,k)=>u?.[18]?.filter(q=>q[0]===k).length||0
const bills=(stock,cost,n=1)=>stock.map((v,i)=>v-cost[i]*n)
const quote=k=>price({civ:0,tech:{}},k)
let socket
try{
 ;[socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Civic recruitment TCP timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const cmd=(kind,what,ids,x=0,y=0,target=0,heroModel)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),target,queue:false,...heroModel===undefined?{}:{heroModel}}})
 const pause=async()=>{send({op:'speed',speed:2,pause:true});return read(p=>p.pause&&p.stock&&hq(p))}
 const resume=()=>send({op:'speed',speed:2,pause:false})
 const open=async extra=>{send({op:'reset'});send({...base,...extra});const init=await read(p=>p.init);return {init,state:await pause()}}
 await read(p=>p.token==='civic-recruitment')
 const first=await open({localPlaytestRules:local})
 assert.deepEqual(first.init.localPlaytestRules,local);assert(!first.state.god)
 assert(hq(first.state)[17].includes('prophet')&&hq(first.state)[17].includes('president'))
 const hero=own(first.state,'president')[0],crew=own(first.state,'worker').map(u=>u[0]),h=hq(first.state)
 assert(hero&&crew.length)
 let lot,request=0
 outer:for(const r of [7,9,11,13,16])for(let a=0;a<12;a++){
  send({op:'check',request:++request,k:'townCenter',x:h[3]+Math.cos(a*Math.PI/6)*r,y:h[4]+Math.sin(a*Math.PI/6)*r})
  const q=await read(p=>p.check==='townCenter'&&p.request===request)
  if(q.valid&&!q.uncertain){lot=q;break outer}
 }
 assert(lot,'Actual visible legal Town center lot')
 cmd('build','townCenter',crew,lot.x,lot.y)
 const staged=await read(p=>p.pause&&town(p)?.[9]>0)
 assert.deepEqual(staged.stock,bills(first.state.stock,quote('townCenter')))
 const t=town(staged);assert(!t[17].includes('prophet')&&!t[17].includes('president'))
 cmd('train','prophet',[t[0]]);cmd('train','president',[t[0]])
 const invalid=await pause();assert.deepEqual(invalid.stock,staged.stock);assert.equal(count(town(invalid),'prophet'),0)
 resume();await read(p=>town(p)&&town(p)[9]===0)
 const before=await pause()
 assert(town(before)[17].includes('prophet')&&town(before)[17].includes('president'))
 const cost=quote('prophet'),hId=h[0],tId=t[0]
 // The ordinary global living hero limit must block both valid producers.
 const original=first.init.players[0].heroModel,selected=heroModels.find(id=>!first.init.players.some(p=>p.heroModel===id))
 cmd('train','president',[hId],0,0,0,selected);cmd('train','president',[tId],0,0,0,selected)
 const noDuplicate=await pause();assert.deepEqual(noDuplicate.stock,before.stock);assert(!count(hq(noDuplicate),'president')&&!count(town(noDuplicate),'president'))
 for(const id of [hId,hId,tId,tId])cmd('train','prophet',[id])
 const queued=await read(p=>p.pause&&count(hq(p),'prophet')===2&&count(town(p),'prophet')===2)
 assert.deepEqual(queued.stock,bills(before.stock,cost,4));assert.equal(queued.pending,before.pending+4)
 for(const u of [hq(queued),town(queued)])cmd('cancel','',[u[0]],0,0,u[18].filter(q=>q[0]==='prophet').at(-1)[2])
 const refunded=await read(p=>p.pause&&count(hq(p),'prophet')===1&&count(town(p),'prophet')===1)
 assert.deepEqual(refunded.stock,bills(before.stock,cost,2));assert.equal(refunded.pending,before.pending+2)
 for(const id of [hId,tId])cmd('train','prophet',[id])
 await read(p=>p.pause&&count(hq(p),'prophet')===2&&count(town(p),'prophet')===2)
 resume();await read(p=>own(p,'prophet').length===4)
 const trained=await pause();assert.equal(own(trained,'prophet').length,4);assert(!count(hq(trained),'prophet')&&!count(town(trained),'prophet'))
 // Ordinary local Delete/dismissal of an own hero, not a synthetic combat or
 // bridge backdoor. Keep the exact receipt and identity until completion.
 cmd('delete','',[hero[0]]);resume()
 await read(p=>!own(p,'president').length&&p.units&&hq(p))
 const lost=await pause();assert.equal(lost.hero.status,'lost');assert.equal(lost.hero.focus,hId);assert.equal(lost.heroChoiceModel,original)
 const hc=quote('president')
 cmd('train','president',[tId],0,0,0,selected)
 const q=await read(p=>p.pause&&count(town(p),'president')===1)
 assert.deepEqual(q.stock,bills(lost.stock,hc));assert.equal(q.heroChoiceModel,original);assert.equal(q.hero.status,'training');assert.equal(q.hero.focus,tId)
 const paid=q.stock.slice()
 cmd('train','president',[hId],0,0,0,selected)
 const duplicate=await pause();assert.deepEqual(duplicate.stock,paid);assert(!count(hq(duplicate),'president'))
 cmd('cancel','',[tId],0,0,town(duplicate)[18].find(v=>v[0]==='president')[2])
 const cancel=await read(p=>p.pause&&!count(town(p),'president')&&p.hero?.status==='lost')
 assert.deepEqual(cancel.stock,lost.stock);assert.equal(cancel.heroChoiceModel,original)
 cmd('train','president',[tId],0,0,0,selected);await read(p=>p.pause&&count(town(p),'president')===1)
 resume();await read(p=>own(p,'president').length===1&&p.heroChoiceModel===selected)
 const replacement=await pause();assert.equal(replacement.hero.status,'field');assert.equal(replacement.heroChoiceModel,selected)
 cmd('delete','',[own(replacement,'president')[0][0]]);resume();await read(p=>p.units&&!own(p,'president').length&&hq(p))
 const again=await pause()
 cmd('train','president',[hId],0,0,0,original)
 const hqueue=await read(p=>p.pause&&count(hq(p),'president')===1)
 assert.deepEqual(hqueue.stock,bills(again.stock,hc));assert.equal(hqueue.hero.focus,hId)
 cmd('cancel','',[hId],0,0,hq(hqueue)[18].find(v=>v[0]==='president')[2])
 const hrefund=await read(p=>p.pause&&!count(hq(p),'president'))
 assert.deepEqual(hrefund.stock,again.stock)
 const ordinary=await open({});assert(!ordinary.init.heroChoice&&!ordinary.init.localPlaytestRules);assert(hq(ordinary.state)[17].includes('prophet'))
 const watch=await open({watch:true,localPlaytestRules:local})
 assert(!watch.init.heroChoice&&!watch.init.localPlaytestRules);assert(!hq(watch.state)[17].includes('prophet'))
}finally{clearTimeout(timer);if(socket)socket.destroy();child.kill();server.close()}
console.log('Pass: actual local TCP paid Town center placement, both exact paid Prophet queues/four completions/cancel refunds, living/queued hero global limit, chosen TC replacement and HQ cancel refund, portrait/identity until completion, ordinary and Watch guards')

