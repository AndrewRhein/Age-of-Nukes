// Real local bridge opening of three existing groups for selection-art QA.
// No orders, combat, targeting, movement mechanics or weapon tests.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const file=resolve(process.argv[2]||'.squad-perimeter-fixture.json')
const scenario={format:'age-of-nukes-scenario',version:3,name:'Selection perimeter preview',description:'Isolated static groups for client selection display',tags:['qa'],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:[30,30]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[150,150]}],terrain:[],resources:[],removals:[],sites:[[0,'home',33,30],[0,'home',33,33],[1,'home',145,145]],units:[],triggers:null}
for(const [seat,x,y,group] of [[0,45,42,1],[0,54,42,2],[1,125,125,1]])for(let j=0;j<15;j++)scenario.units.push([seat,'rifle',x+j%5,y+(j/5|0),group])
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'squad-ui-opening'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge closed');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 await read(p=>p.token==='squad-ui-opening')
 socket.write(JSON.stringify({op:'scenario_play',scenario,watch:false,seat:0,name:'Selection display QA',requestId:1})+'\n')
 const init=await read(p=>p.init),news=await read(p=>p.units)
 const groups=new Map()
 for(const u of news.units.filter(u=>u[1]==='rifle')){
  const key=u[2]+':'+u[36]
  groups.set(key,(groups.get(key)||0)+1)
 }
 assert.equal(groups.size,3);assert.deepEqual([...groups.values()],[15,15,15])
 writeFileSync(file,JSON.stringify({init,news}))
 console.log('Actual local bridge opening:',init.n,'tiles',init.players.length,'seats',groups.size,'display groups',news.units.length,'rows')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
