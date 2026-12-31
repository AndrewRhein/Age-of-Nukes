import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {World} from '../engine/sim.mjs'
import {view} from '../engine/market.mjs'

const work=mkdtempSync(join(tmpdir(),'aon-market-sell-audit-'))
const fixture=join(work,'snapshot.json')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'market-sell-diagnostic'],{stdio:'inherit'})
const kill=setTimeout(()=>child.kill(),45000)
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
 await read(p=>p.token==='market-sell-diagnostic')
 const scenario={
  format:'age-of-nukes-scenario',version:2,name:'Civilian standing sell diagnostic',description:'',tags:[],
  template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[
   {civ:'builtin:france',team:0,color:0,bot:false,stock:[550,1000,1000,1000,1000],era:0,start:[40,40]},
   {civ:'builtin:united-states',team:0,color:1,bot:true,stock:[5000,5000,5000,5000,5000],era:0,start:[140,140]}
  ],
  terrain:[],resources:[],removals:[],sites:[[0,'market',82,82]],units:[],triggers:null
 }
 send({op:'scenario_preview',scenario,requestId:1})
 const validated=await read(p=>p.scenario_result&&p.requestId===1)
 assert(validated.ok,validated.error)
 send({op:'scenario_play',scenario:validated.canonical,watch:false,seat:0,name:'Civilian QA',requestId:2})
 const init=await read(p=>p.init)
 const row=(p,k)=>p.units?.find(u=>u[1]===k&&u[2]===0)
 await read(p=>row(p,'hq')&&row(p,'market'))
 send({op:'speed',speed:1,pause:true})
 const before=await read(p=>p.pause&&row(p,'hq')&&row(p,'market'))
 const market=row(before,'market')
 assert(market&&market[9]===0);assert.equal(before.stock[0],550)
 const command=what=>send({op:'command',data:{kind:'up',what,ids:[market[0]],x:0,y:0,target:0,queue:false}})
 command('reserve0')
 const waiting=await read(p=>p.market?.reserve?.[0]===500)
 assert.deepEqual(waiting.stock,before.stock)
 const advance=async target=>{
  send({op:'speed',speed:2,pause:false})
  await read(p=>p.tick>=target)
  send({op:'speed',speed:2,pause:true})
  return await read(p=>p.pause&&p.tick>=target)
 }
 const noSale=await advance(50)
 assert.equal(noSale.stock[0],550);assert.equal(noSale.market.sell[0],waiting.market.sell[0]);assert.equal(noSale.market.buy[0],waiting.market.buy[0])
 command('buy0')
 const ready=await read(p=>p.stock?.[0]===650&&p.market?.reserve?.[0]===500)
 assert.equal(noSale.stock[4]-ready.stock[4],noSale.market.buy[0])
 const sold=await advance(100)
 assert.equal(sold.stock[0],550);assert(sold.market.buy[0]<ready.market.buy[0]);assert(sold.stock[4]>ready.stock[4])
 const w=new World({players:[{civ:3},{civ:3}],seed:41,map:0,victory:'conquest',minutes:90},true)
 const p=w.players[0];w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]));w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const m=w.add(0,'market',80,80);p.stock=[650,1000,1000,1000,1000];p.taxCarry=0;w.recount()
 w.command(0,{kind:'up',ids:[m.id],what:'reserve0',x:0,y:0,target:0,queue:false})
 assert.equal(view(w.market,p).reserve[0],500)
 w.godMode(p,true);const godStock=p.stock[0],godSold=w.market.sold[0]
 for(let t=0;t<50;t++)w.step()
 assert.equal(p.stock[0],godStock);assert.equal(w.market.sold[0],godSold);assert(p.god)
 console.log('Pass: exact actual World skips active auto-sale in God mode, stock',godStock,'reserve',view(w.market,p).reserve[0],'tick',w.tick)
 writeFileSync(process.env.AON_MARKET_SELL_FIXTURE||fixture,JSON.stringify({init,before,waiting,noSale,ready,sold,id:market[0],god:{...ready,god:true,stock:p.stock,market:view(w.market,p)}}))
 console.log('Pass: actual TCP Food reserve500, stock550 no sale at tick',noSale.tick,'manual paid buy',noSale.market.buy[0],'Money adds 100, next automatic full-lot sale at tick',sold.tick,'returns stock550; observed Money gain',sold.stock[4]-ready.stock[4])
 socket.end()
 clearTimeout(kill);child.kill()
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/market_sell_status_test.gd'],{
  stdio:'inherit',timeout:60000,env:{...process.env,AON_MARKET_SELL_FIXTURE:process.env.AON_MARKET_SELL_FIXTURE||fixture}
 })
 assert.equal(native.error,undefined);assert.equal(native.status,0)
 console.log('Pass: actual paid Market sale and full-lot/God native status')
}finally{
 clearTimeout(kill)
 child.kill()
 server.close()
 rmSync(work,{recursive:true,force:true})
}
