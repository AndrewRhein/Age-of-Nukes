// Actual local desktop bridge, legal paid Town center and ordinary paid
// age queue/cancel/refund. This capability never enters shared/old modes.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {price} from '../engine/roster.mjs'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'government-centers'],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timer=setTimeout(()=>child.kill(),150000)
const base={op:'solo',seed:301,count:2,civ:3,name:'Government progression',map:0,size:0,mode:0,level:0,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,watch:false}
const rules={version:1,governmentCenters:true}
let socket
try{
 ;[socket]=await once(server,'connection');const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Government center bridge timeout');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=data=>socket.write(JSON.stringify(data)+'\n')
 const command=(kind,what,ids=[],x=0,y=0,target=0)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),target,queue:false}})
 const owned=(p,k)=>p.units?.find(u=>u[1]===k&&u[2]===0)
 const open=async extra=>{send({op:'reset'});send({...base,...extra});const init=await read(p=>p.init);send({op:'speed',speed:2,pause:true});const state=await read(p=>p.pause&&p.stock&&owned(p,'hq'));return {init,state}}
 await read(p=>p.token==='government-centers')
 const first=await open({localPlaytestRules:rules});assert.deepEqual(first.init.localPlaytestRules,rules);assert(!first.init.online&&!first.init.watch);assert(!first.state.god)
 const h=owned(first.state,'hq'),crew=first.state.units.filter(u=>u[1]==='worker'&&u[2]===0).map(u=>u[0]);assert(crew.length)
 let lot,request=0
 outer:for(const r of [7,9,11,13,16])for(let a=0;a<12;a++){
  send({op:'check',request:++request,k:'townCenter',x:h[3]+Math.cos(a*Math.PI/6)*r,y:h[4]+Math.sin(a*Math.PI/6)*r})
  const q=await read(p=>p.check==='townCenter'&&p.request===request)
  if(q.valid&&!q.uncertain){lot=q;break outer}
 }
 assert(lot,'Actual visible legal Town center lot')
 command('build','townCenter',crew,lot.x,lot.y)
 // The ordinary placement invoice must be charged before construction
 // advances, while paused. No God mode to shortcut any paid step.
 const staged=await read(p=>p.pause&&owned(p,'townCenter')?.[9]>0),buildCost=price({civ:3,tech:{}},'townCenter')
 assert.deepEqual(staged.stock,first.state.stock.map((v,r)=>v-(buildCost[r]||0)))
 assert(!owned(staged,'townCenter')[17]?.includes('ind'))
 send({op:'speed',speed:2,pause:false})
 const finished=await read(p=>owned(p,'townCenter')&&owned(p,'townCenter')[9]===0),town=owned(finished,'townCenter')
 assert(town[17].includes('ind')&&town[17].includes('worker'))
 send({op:'speed',speed:2,pause:true})
 const paused=await read(p=>p.pause&&owned(p,'townCenter')&&p.stock),before=paused.stock.slice(),eraCost=price({civ:3,tech:{}},'ind')
 command('train','ind',[town[0]])
 let queued=await read(p=>owned(p,'townCenter')?.[18].some(q=>q[0]==='ind')&&p.pause)
 assert.deepEqual(queued.stock,before.map((v,r)=>v-(eraCost[r]||0)));assert.equal(queued.era,0)
 const paidStock=queued.stock.slice()
 command('train','ind',[h[0]])
 // Query another ordinary snapshot to show no duplicate paid HQ research.
 send({op:'speed',speed:2,pause:true})
 queued=await read(p=>p.pause&&p.stock&&owned(p,'townCenter')?.[18].some(q=>q[0]==='ind'))
 assert.deepEqual(queued.stock,paidStock);assert(!owned(queued,'hq')[18].some(q=>q[0]==='ind'))
 const serial=owned(queued,'townCenter')[18].find(q=>q[0]==='ind')[2]
 command('cancel','',[town[0]],0,0,serial)
 const refunded=await read(p=>p.pause&&owned(p,'townCenter')&&owned(p,'townCenter')[18].every(q=>q[0]!=='ind'))
 assert.deepEqual(refunded.stock,before);assert.equal(refunded.era,0)
 command('train','ind',[town[0]]);await read(p=>p.pause&&owned(p,'townCenter')?.[18].some(q=>q[0]==='ind'))
 send({op:'speed',speed:2,pause:false})
 const advanced=await read(p=>p.era===1&&owned(p,'townCenter')&&owned(p,'townCenter')[17].includes('avi'))
 assert(advanced.tech.ind)
 const defaultOpen=await open({});assert(!defaultOpen.init.localPlaytestRules)
 const oldPlanner=await open({localPlaytestRules:{version:1,civilianPlanner:true}});assert.deepEqual(oldPlanner.init.localPlaytestRules,{version:1,civilianPlanner:true})
 for(const extra of [{governmentCenters:true},{localPlaytestRules:{version:1,governmentCenters:'true'}},{localPlaytestRules:{version:2,governmentCenters:true}},{mode:1,localPlaytestRules:rules}]){
  const o=await open(extra);assert(!o.init.localPlaytestRules?.governmentCenters)
 }
 // Watch never confirms this local option (read init directly because its
 // followed seat may not be the opening own HQ in the local helper).
 send({op:'reset'});send({...base,watch:true,localPlaytestRules:rules})
 const watch=await read(p=>p.init&&p.watch);assert(!watch.localPlaytestRules?.governmentCenters)
 const authored={format:'age-of-nukes-scenario',version:2,name:'Civic identity',description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'townCenter',78,87]],units:[],triggers:null}
 send({op:'reset'});send({op:'scenario_play',scenario:authored,seat:0,watch:false,localPlaytestRules:rules,requestId:50})
 const init=await read(p=>p.init&&p.scenarioHash);assert(!init.localPlaytestRules?.governmentCenters)
 const scene=await read(p=>owned(p,'townCenter'));assert(!owned(scene,'townCenter')[17].includes('ind'));assert(owned(scene,'hq')[17].includes('ind'))
 console.log('Pass: actual local native TCP paid Town center, ordinary age quote/queue/cancel/refund/completion, new-match reset, prior planner/default/malformed/Watch/authored exclusion')
}finally{clearTimeout(timer);socket?.destroy();child.kill();server.close()}
