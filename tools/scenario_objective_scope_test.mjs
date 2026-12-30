import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'scenario-objective-scope'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const trigger={format:'age-of-nukes-scenario-triggers',version:2,objectives:[
  {id:'private0',audience:0,title:'Own objective zero'},
  {id:'private1',audience:1,title:'Own objective one'},
  {id:'public',audience:'all',title:'Shared task'}],triggers:[
  {id:'first',name:'First',when:[{kind:'start'}],effects:[{kind:'grant',seat:0,resource:'food',amount:50},{kind:'complete',objective:'private0'},{kind:'message',audience:0,title:'First only',text:'Private zero'}]},
  {id:'second',name:'Second',when:[{kind:'start'}],effects:[{kind:'grant',seat:1,resource:'timber',amount:70},{kind:'complete',objective:'private1'},{kind:'message',audience:1,title:'Second only',text:'Private one'}]},
  {id:'shared',name:'Shared',when:[{kind:'start'}],effects:[{kind:'message',audience:'all',title:'Shared',text:'Everyone sees this'}]}]}
 const s={format:'age-of-nukes-scenario',version:2,name:'Objective scope',description:'Minimal civilian opening',tags:['test'],template:{map:'sapphire-coast',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[],units:[],triggers:trigger}
 const verify=(p,i)=>{
  assert.equal(p.scenarioObjectiveSeat,i)
  const r=p.scenarioObjectives
  assert.deepEqual(r.objectives.map(o=>o.id),[i?'private1':'private0','public'])
  assert.deepEqual(r.messages.map(m=>m.title),[i?'Second only':'First only','Shared'])
  assert.deepEqual(r.authoredGrants,i?[0,70,0,0,0]:[50,0,0,0,0])
  assert.equal(r.objectives[0].completedAt,1)
  assert.equal(r.objectives[1].completedAt,null)
  assert.equal(r.outcome,null)
 }
 await read(p=>p.token==='scenario-objective-scope')
 send({op:'scenario_play',scenario:s,watch:false,seat:1,name:'Author',requestId:1})
 const active=await read(p=>p.init);assert.equal(active.seat,1);assert(!active.watch)
 const initial=await read(p=>p.tick>=1&&p.scenarioObjectives?.authoredGrants?.[1]===70)
 verify(initial,1)
 assert(!Object.hasOwn(initial,'researchSeat'),'Own-seat report must remain unchanged')
 send({op:'reset'})
 send({op:'scenario_play',scenario:s,watch:true,seat:0,requestId:2})
 const watching=await read(p=>p.init);assert(watching.watch)
 const scoped=await read(p=>p.tick>=1&&p.scenarioObjectiveSeat===0&&p.scenarioObjectives?.authoredGrants?.[0]===50)
 verify(scoped,0)
 assert.equal(scoped.researchSeat,0)
 send({op:'follow',seat:1})
 // Prior packets may already have been queued; scope must remain attached
 // to those exact bytes. The UI never infers ownership from arrival time.
 for(;;){const p=await read(p=>p.scenarioObjectives);verify(p,p.scenarioObjectiveSeat);assert.equal(p.researchSeat,p.scenarioObjectiveSeat);if(p.scenarioObjectiveSeat===1)break}
 send({op:'follow',seat:0})
 for(;;){const p=await read(p=>p.scenarioObjectives);verify(p,p.scenarioObjectiveSeat);assert.equal(p.researchSeat,p.scenarioObjectiveSeat);if(p.scenarioObjectiveSeat===0)break}
 send({op:'reset'})
 send({op:'scenario_play',scenario:{...s,triggers:null},watch:true,seat:0,requestId:3})
 await read(p=>p.init)
 const noReport=await read(p=>p.units)
 assert(!Object.hasOwn(noReport,'scenarioObjectives')&&!Object.hasOwn(noReport,'scenarioObjectiveSeat'))
 assert.equal(noReport.researchSeat,0,'Old/non-trigger scenarios keep research scope but no scenario-only fields')
 // Standard Watch has no scenario objective tag. Pause before follow so
 // the research report must switch identity even at the identical tick.
 const standard={op:'solo',name:'Research scope',map:0,size:0,count:2,civ:0,mode:0,level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:0,speed:1,seed:711,seats:[{civ:0,color:0,team:0},{civ:1,color:1,team:0}]}
 send({op:'reset'})
 send({...standard,watch:true})
 await read(p=>p.init&&p.watch&&!p.scenarioHash)
 send({op:'speed',speed:1,pause:true})
 const paused=await read(p=>p.pause&&p.researchSeat===0&&p.units)
 const checkResearch=p=>{
  assert([0,1].includes(p.researchSeat))
  assert(!Object.hasOwn(p,'scenarioObjectiveSeat')&&!p.results&&!p.report)
  assert(p.units.every(u=>u[2]===p.researchSeat||!u[18].length&&!u[30].length),'Queue and route details escaped the followed seat')
 }
 checkResearch(paused)
 send({op:'follow',seat:1})
 send({op:'command',data:{kind:'giveup',ids:[]}})
 for(;;){
  const p=await read(p=>p.pause&&p.units)
  checkResearch(p);assert.equal(p.tick,paused.tick)
  assert.equal(p.win,-1);assert(!p.dead)
  if(p.researchSeat===1)break
 }
 send({op:'follow',seat:0})
 for(;;){
  const p=await read(p=>p.pause&&p.units)
  checkResearch(p);assert.equal(p.tick,paused.tick)
  if(p.researchSeat===0)break
 }
 // Normal player packets remain byte-shape compatible: no new identity
 // field and no detailed board or other player's research report.
 send({op:'reset'})
 send({...standard,watch:false})
 await read(p=>p.init&&!p.watch)
 const checkPlayer=p=>{
  assert(!Object.hasOwn(p,'researchSeat')&&!p.board&&!p.results&&!p.report)
  assert(p.statusRows.slice(1).every(row=>row.length===1))
 }
 checkPlayer(await read(p=>p.units&&p.tick>=1))
 send({op:'follow',seat:1})
 checkPlayer(await read(p=>p.units&&p.tick>=3))
 console.log('Pass: actual local selected-seat and Watch follow scope, private objectives/messages/grants, same-tick paused Standard follow, ordinary player privacy, and no scenario-only report/tag for non-trigger scenario')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
