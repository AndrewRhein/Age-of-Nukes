// Custom civs: the built-in game is untouched without any, every civ in civs/ is
// complete and correct, and rules, room codes and packaged copies agree.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'civs-'))
// A copy of the engine with these civs beside it, asked one question.
let n=0
function ask(civs,question,packed=false){
 const home=path.join(temp,'game'+n++),run=path.join(home,'ask.mjs')
 fs.cpSync(path.join(root,'engine'),path.join(home,'engine'),{recursive:true,filter:f=>!/node\.exe$/.test(f)})
 for(const [key,text] of Object.entries(civs)){
  const file=packed?path.join(home,'fetched',key+'.json'):path.join(home,'civs',key,'civ.mjs')
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,packed?JSON.stringify(Function('return '+text)()):'export default '+text)
 }
 fs.writeFileSync(run,`import {World,types,nations,builtIn,price} from './engine/sim.mjs'
import {encode as save,decode as restore} from './engine/save.mjs'
import {spec,offered,banned,doctrine,label} from './engine/doctrine.mjs'
import {civs,mark} from './engine/civs.mjs'
import {encode,parse} from './engine/lobby.mjs'
console.log(JSON.stringify(${question}))`)
 const r=spawnSync(process.execPath,[run],{encoding:'utf8',env:{...process.env,CIVS:'',AGE_OF_NUKES_CIVS:packed?path.join(home,'fetched'):''}})
 assert.equal(r.status,0,r.stderr)
 return JSON.parse(r.stdout)
}
const seats="[{civ:0,team:0,color:0,bot:false},{civ:8,team:0,color:1,bot:true}]"
const plain="{count:nations.length,builtIn,mark,code:encode({map:0,size:1,mode:0,seats:"+seats+"}),all:Array.from({length:9},(_,c)=>Object.keys(types).map(k=>[price({civ:c},k),spec({civ:c},k).hp,spec({civ:c},k).speed,offered(c,k)]))}"
const pirates=`{name:'Pirates',title:'Plunder',bonuses:[{who:'infantry',speed:10,cost:-20},{who:['ship','tank'],health:-50}],perks:{income:10},specialUnits:['superTank'],without:['silo'],names:{rifle:'Buccaneer'}}`
const none=ask({},plain),two=ask({pirates,robots:`{name:'Robots'}`},plain)
assert.equal(none.count,none.builtIn);assert.equal(none.mark,'')
assert.equal(two.count,none.count+2);assert.match(two.mark,/^[0-9a-f]{4}$/)
assert.deepEqual(two.all,none.all,'a custom civ changed a built-in nation')
assert.equal(two.code,none.code,'a custom civ changed the room codes of the built-in nations')

const p="{civ:9}"
const own=ask({pirates},`{name:nations[9][0],speed:spec(${p},'rifle').speed/types.rifle.speed,tank:spec(${p},'tank').hp/types.tank.hp,ship:spec(${p},'ship').hp/types.ship.hp,plane:spec(${p},'jet').hp/types.jet.hp,
 cost:price(${p},'rifle'),base:price({civ:1},'rifle'),special:offered(9,'superTank'),other:offered(1,'superTank'),silo:banned(9,'silo')&&!banned(1,'silo'),label:label(9,'rifle'),text:doctrine(9).text,mark}`)
assert.equal(own.name,'Pirates');assert.equal(own.label,'Buccaneer')
assert(Math.abs(own.speed-1.1)<1e-6);assert(Math.abs(own.tank-.5)<.01);assert(Math.abs(own.ship-.5)<.01);assert.equal(own.plane,1)
const sum=c=>Object.values(c).reduce((a,b)=>a+b,0)
assert(sum(own.cost)<sum(own.base));assert(own.special===true&&!own.other&&own.silo,JSON.stringify(own))
assert(own.text.some(t=>t.includes('Buccaneer')||t.includes('10% faster')))
// The copy the installed game fetches is the same civ, and any other rule is another fingerprint.
assert.equal(ask({pirates},'mark',true),own.mark)
assert.notEqual(ask({pirates:pirates.replace('speed:10','speed:11')},'mark'),own.mark)
// Timers from real custom civ percentages aren't necessarily whole ticks.
// A worker must finish the site on the first labor tick at or beyond its
// advertised duration, including a save made partway through that timer.
const builders=`{name:'Builders',bonuses:[{who:'farm',buildTime:-8},{who:'home',buildTime:7}]}`
const construction=`(()=>{
 const outcomes=[]
 for(const [civ,k] of [[9,'farm'],[9,'home'],[3,'home']]){
  let w=new World({players:[{civ},{civ:3}],seed:301,map:0})
  w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
  w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
  w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
  w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000);w.recount()
  const worker=w.add(0,'worker',94.5,100.5)
  w.recount();w.command(0,{kind:'build',what:k,ids:[worker.id],x:10000,y:10000,target:0})
  let site=w.owned.at(-1),id=site.id,initial=site.build,labor=0,resumed=false
  for(let tick=0;tick<600&&site.build;tick++){
   const before=site.build;w.step()
   if(site.build<before)labor++
   if(!resumed&&labor>=100){
    w=restore(save(w));site=w.ids[id];resumed=true
   }
  }
  w.recount()
  outcomes.push({civ,k,initial,labor,resumed,remaining:site.build,full:site.hp===site.max,
   finished:!site.plan&&w.players[0].sites[k]===1,
   reports:w.players[0].dispatch.filter(a=>a.kind==='built'&&a.k===k).length})
 }
 return outcomes
})()`
const completed=ask({builders},construction)
assert(!Number.isInteger(completed[0].initial)&&!Number.isInteger(completed[1].initial))
for(const site of completed){
 assert.equal(site.remaining,0,JSON.stringify(site))
 assert.equal(site.labor,Math.ceil(site.initial),JSON.stringify(site))
 assert(site.resumed&&site.full&&site.finished&&site.reports===1,JSON.stringify(site))
}
assert.deepEqual(ask({builders},construction,true),completed,'installed civ construction diverged')

// More nations than one letter of the old codes could hold still fit a room title.
const many=Object.fromEntries(Array.from({length:14},(_,i)=>['civ'+String.fromCharCode(97+i),`{name:'Civ ${i}'}`]))
const crowd=ask(many,`(()=>{const o={map:0,size:1,mode:0,seats:Array.from({length:12},(_,i)=>({civ:(i*7+11)%nations.length,team:i%7,color:i,bot:i>2}))},c=encode(o);return {n:nations.length,before:o.seats.map(s=>s.civ),after:parse(c).seats.map(s=>s.civ),long:c.length}})()`)
assert.equal(crowd.n,23);assert.deepEqual(crowd.after,crowd.before);assert(crowd.long<=30)

// Every civ in the repository passes the check its author runs.
process.chdir(root)
const keys=fs.readdirSync('civs').filter(k=>/^[a-z]/.test(k)&&fs.existsSync('civs/'+k+'/civ.mjs'))
if(keys.length){
 const r=spawnSync(process.execPath,['tools/civ.mjs','check'],{encoding:'utf8'})
 assert.equal(r.status,0,r.stdout+r.stderr)
}
// The checker names mistakes instead of failing later.
{
 const {planOf}=await import('./civ_plan.mjs'),{types}=await import('../engine/sim.mjs')
 const bad=planOf({key:'pirates',name:'Pirate',bonuses:[{who:'infantery',speed:10}],soldiers:{rifle:{hat:'cowboi',shirt:'red'}},names:{tnak:'x'}},types,{pictured:['hq'],modelled:['tank'],people:['rifle']},['France']).wrong.join('\n')
 for(const s of ['needs the folder "pirate"','Did you mean "infantry"','Did you mean "cowboy"','"red" is not a colour','Did you mean "tank"'])assert(bad.includes(s),s+' is missing from:\n'+bad)
}
fs.rmSync(temp,{recursive:true})
console.log('Custom civs verified:',keys.join(', ')||'none here')
