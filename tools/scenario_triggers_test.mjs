import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {readFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
import {FORMAT,VERSION,LIMITS,canonicalTriggers,install,advance,report} from '../engine/scenario_triggers.mjs'
import {Results} from '../engine/results.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {Timeline} from '../engine/timeline.mjs'
const doc=(objectives=[],triggers=[])=>({format:FORMAT,version:VERSION,objectives,triggers})
const json=o=>JSON.stringify(o)
const objective=(id,audience='all',title=id)=>({id,audience,title})
const trigger=(id,when,effects)=>({id,name:id,when,effects})
const start={kind:'start'},timer=ticks=>({kind:'timer',ticks}),done=objective=>({kind:'objectiveComplete',objective})
const complete=objective=>({kind:'complete',objective}),grant=(seat,resource,amount)=>({kind:'grant',seat,resource,amount}),victory=seat=>({kind:'victory',seat})
const message=(audience,title,text)=>({kind:'message',audience,title,text})
const stock=(seat,resource,atLeast)=>({kind:'stock',seat,resource,atLeast}),site=(seat,site,atLeast)=>({kind:'completedSite',seat,site,atLeast})
const simple=doc([objective('a')],[trigger('first',[start],[complete('a')])])
const validate=o=>canonicalTriggers(json(o),2)
const valid=validate(simple)
assert.equal(canonicalTriggers(readFileSync(new URL("scenario_triggers_example.json",import.meta.url),"utf8"),2).document.triggers.length,3)
assert.equal(valid.hash.length,64);assert.equal(valid.document.objectives[0].description,'')
assert.deepEqual(canonicalTriggers(valid.canonical,2),valid)
const reordered={triggers:simple.triggers.map(t=>({effects:t.effects,when:t.when,name:t.name,id:t.id})),objectives:simple.objectives,version:VERSION,format:FORMAT}
assert.equal(validate(reordered).hash,valid.hash)
for(const input of ['not JSON','{}','[]',' '.repeat(LIMITS.bytes+1)])assert.throws(()=>canonicalTriggers(input,2))
for(const invalid of [
 {...simple,version:1},{...simple,script:'return 1'},
 doc([objective('a'),objective('a')],[trigger('one',[start],[complete('a')])]),
 doc([objective('__proto__')],[trigger('one',[start],[complete('__proto__')])]),
 doc([objective('x',2)],[trigger('one',[start],[complete('x')])]),
 doc([objective('x','all','bad\ntext')],[trigger('one',[start],[complete('x')])]),
 doc([objective('a')],[trigger('one',[start],[complete('missing')])]),
 doc([],[trigger('one',[{kind:'eval',code:'1+1'}],[grant(0,'food',1)])]),
 doc([],[trigger('one',[start,timer(3)],[grant(0,'food',1)])]),
 doc([],[trigger('one',[timer(0)],[grant(0,'food',1)])]),
 doc([],[trigger('one',[timer(LIMITS.ticks+1)],[grant(0,'food',1)])]),
 doc([],[trigger('one',[stock(2,'food',1)],[grant(0,'food',1)])]),
 doc([],[trigger('one',[stock(0,'dragon',1)],[grant(0,'food',1)])]),
 doc([],[trigger('one',[site(0,'unknown_site',1)],[grant(0,'food',1)])]),
 doc([],[trigger('one',[start],[grant(0,'oil',0)])]),
 doc([],[trigger('one',[start],[grant(0,'steel',1001)])]),
 doc([],[trigger('one',[start],[{...grant(0,'steel',10),script:'no'}])]),
 doc([],[trigger('one',[start],[{kind:'spawn',what:'worker'}])]),
 doc([],[trigger('one',[start],[victory(-1)])]),
 doc([objective('a')],[trigger('loop',[done('a')],[complete('a')])]),
 doc([objective('a'),objective('b')],[trigger('ab',[done('a')],[complete('b')]),trigger('ba',[done('b')],[complete('a')])]),
 doc([],[trigger('one',[start],[message('all','x','a'.repeat(161))])]),
 doc([],Array.from({length:33},(_,i)=>trigger('t'+i,[start],[grant(0,'food',1)]))),
 doc([],Array.from({length:17},(_,i)=>trigger('t'+i,[start],Array.from({length:4},()=>message('all','x','y'))))),
 doc([],Array.from({length:6},(_,i)=>trigger('t'+i,[start],[grant(0,'food',1000)])))
])assert.throws(()=>validate(invalid),JSON.stringify(invalid).slice(0,100))
console.log('Pass: canonical V2 JSON/hash, strict bounds/fields/kinds/seats, dangling IDs, duplicate IDs, grant budget, no arbitrary code, acyclic objective references')

const setup={map:0,size:0,seed:301,peace:true,mode:0,victory:'prosperity',minutes:90,players:[{civ:0,name:'A'},{civ:2,name:'B'}]}
function arena(flags={}){
 const w=new World({...setup,...flags},true),p=w.players[0],h=p.hq
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 const u=w.add(0,'worker',h.x+5,h.y+1);p.stock=[0,500,500,200,300]
 w.layoutChanged();w.recount();w.results=new Results(w)
 return {w,p,h,u}
}
const step=w=>{w.step();w.results.record(w)}
const story=doc([objective('opening','all','Arrival'),objective('private','all','Supply secured'),objective('homes',0,'Secret township'),objective('finish','all','Settlement fulfilled')],[
 trigger('intro',[start],[message('all','Arrival','/god is only plain story text'),grant(0,'food',100),complete('opening')]),
 trigger('supply',[stock(0,'food',100),done('opening')],[message(0,'Private','Secret supplies arrived'),complete('private')]),
 trigger('timer',[timer(3)],[message(1,'Other','Rival-only reminder'),grant(1,'money',75)]),
 trigger('home_done',[site(0,'home',1)],[complete('homes')]),
 trigger('end',[done('homes'),done('private')],[complete('finish'),victory(0)])
])
const test=arena(),{w,p,h,u}=test
assert.equal(report(w,0),null);assert(!Object.hasOwn(w,'scenarioTriggers'));assert.throws(()=>install(w,'{}'));assert(!Object.hasOwn(w,'scenarioTriggers'))
assert.equal(install(w,json(story)),canonicalTriggers(json(story),2).hash);assert.throws(()=>install(w,json(story)))
assert.equal(report(w,0).objectives.find(o=>o.id==='opening').completedAt,null)
step(w)
assert.deepEqual(w.scenarioTriggers.fired,[{id:'intro',tick:1}]);assert.equal(p.stock[0],100);assert.equal(w.results.rows[0].income[0],0);assert.equal(w.prosperity.earned[0],0);assert.equal(p.heroXp,undefined);assert.equal(p.influence,undefined);assert(!p.god)
assert.equal(report(w,0).objectives.find(o=>o.id==='opening').completedAt,1)
assert.equal(report(w,0).objectives.find(o=>o.id==='private').completedAt,null)
advance(w);assert.equal(report(w,0).objectives.find(o=>o.id==='private').completedAt,null,'same-tick second call cannot cascade')
step(w);assert.equal(report(w,0).objectives.find(o=>o.id==='private').completedAt,2)
assert.deepEqual(report(w,0).authoredGrants,[100,0,0,0,0]);assert.equal(report(w,1).messages.length,1)
const before=w.players[1].stock[4];step(w);assert.equal(w.players[1].stock[4],before+75)
assert(report(w,0).messages.some(m=>m.text==='Secret supplies arrived'));assert(!JSON.stringify(report(w,1)).includes('Secret'));assert(!JSON.stringify(report(w,0)).includes('Rival-only'))
assert(!report(w,1).objectives.some(o=>o.id==='homes'));assert.deepEqual(report(w,1).authoredGrants,[0,0,0,0,75]);assert.equal(report(w,9),null)
const detached=report(w,0);detached.authoredGrants[0]=999;detached.messages[0].text='tampered';assert.equal(report(w,0).authoredGrants[0],100);assert.notEqual(report(w,0).messages[0].text,'tampered')
// A genuine paid home plan is not a completed site. Actual normal worker
// construction must finish, then the dependent trigger waits until next tick.
const command={kind:'build',what:'home',ids:[u.id],x:(h.x+7)*100,y:(h.y+1)*100,target:0}
w.command(0,command);const home=w.owned.at(-1);assert.equal(home.k,'home');assert(home.plan&&home.build>0)
step(w);assert.equal(report(w,0).objectives.find(o=>o.id==='homes').completedAt,null)
const copied=clone(w),saved=decode(Buffer.from(encode(w)))
for(let j=0;j<400&&w.win===-1;j++)for(const game of [w,copied,saved])step(game)
assert.equal(w.win,0);assert.equal(w.scenarioTriggers.fired.length,5)
const completeTick=report(w,0).objectives.find(o=>o.id==='homes').completedAt,endTick=report(w,0).objectives.find(o=>o.id==='finish').completedAt
assert(completeTick>3);assert.equal(endTick,completeTick+1);assert.equal(w.results.rows[0].end,endTick)
for(const game of [copied,saved]){assert.deepEqual(report(game,0),report(w,0));assert.deepEqual(report(game,1),report(w,1));assert.deepEqual(deserialize(encode(game)),deserialize(encode(w)))}
const all=w.scenarioTriggers.fired.length;step(w);assert.equal(w.scenarioTriggers.fired.length,all);assert.throws(()=>install(w,json(story)))
console.log('Pass: actual start/timer/stock/paid completed-site objective, next-tick chain, separate grants/Results/Prosperity, report visibility, victory, exact save and clone')

// Replayed actual construction using shared order timestamps, including an
// arriving-late order. Fresh immutable saved bytes avoid V8 view aliasing.
const replayStory=doc([objective('home',0)],[trigger('house_complete',[site(0,'home',1)],[complete('home'),grant(0,'timber',25)])])
{
 const a=arena({victory:'conquest',code:'deterministic_fixture'}),b=arena({victory:'conquest',code:'deterministic_fixture'})
 assert.equal(install(a.w,json(replayStory)),install(b.w,json(replayStory)))
 const timeline=new Timeline(0,100),cmd={kind:'build',what:'home',ids:[a.u.id],x:(a.h.x+7)*100,y:(a.h.y+1)*100,target:0}
 assert.equal(a.u.id,b.u.id)
 const play=(game,end)=>{while(game.tick<end){for(const o of timeline.due(game.tick))game.command(o.seat,o.c);step(game)}}
 play(a.w,3);const checkpoint=Buffer.from(encode(a.w)),immutable=Buffer.from(checkpoint)
 play(a.w,350);assert.equal(report(a.w,0).objectives[0].completedAt,null)
 assert.equal(timeline.add({seat:0,seq:1,stamp:100,nonce:'late-home'},cmd),4)
 assert.equal(timeline.add({seat:0,seq:1,stamp:100,nonce:'late-home'},cmd),-1)
 const corrected=decode(Buffer.from(checkpoint));timeline.rewind(3);play(corrected,350)
 timeline.rewind();play(b.w,350)
 assert.deepEqual(checkpoint,immutable);assert.deepEqual(deserialize(encode(corrected)),deserialize(encode(b.w)));assert.equal(report(corrected,0).authoredGrants[1],25);assert(report(corrected,0).objectives[0].completedAt>4)
}
// Normal victory wins precedence over authored timer; simultaneous different
// declared sides draw, same side chooses lowest surviving allied seat.
{
 const a=arena({victory:'conquest'});install(a.w,json(doc([],[trigger('late',[start],[grant(0,'food',100),victory(1)])])))
 a.w.command(1,{kind:'giveup',what:'',ids:[],x:0,y:0,target:0});step(a.w);assert.equal(a.w.win,0);assert.equal(a.w.scenarioTriggers.fired.length,0);assert.equal(report(a.w,0).outcome,null)
 const b=arena({victory:'conquest'});install(b.w,json(doc([],[trigger('a',[start],[victory(0)]),trigger('b',[start],[victory(1)])])))
 step(b.w);assert.equal(b.w.win,-2);assert.equal(report(b.w,0).outcome.winner,-2);assert.equal(b.w.results.rows[1].end,1)
 const team=new World({...setup,victory:'conquest',players:[{civ:0,team:1},{civ:1,team:1},{civ:2,team:2}]})
 team.results=new Results(team);install(team,json(doc([],[trigger('a',[start],[victory(1)]),trigger('b',[start],[victory(0)])])))
 step(team);assert.equal(team.win,0);assert.equal(report(team,1).outcome.winner,0)
}
// Disabled (God) target is not granted, does not satisfy stock/site or claim
// authored victory, and the one-shot is not queued for later retries.
{
 const a=arena({victory:'conquest'});install(a.w,json(doc([],[trigger('grant',[start],[grant(0,'food',100),victory(0)]),trigger('stock',[stock(0,'food',1)],[victory(0)])])))
 a.w.command(0,{kind:'chat',what:'/god',ids:[]});step(a.w);assert(a.p.god);assert.equal(report(a.w,0).authoredGrants[0],0);assert.equal(a.w.win,-1);assert.equal(a.w.scenarioTriggers.fired.length,1)
 a.w.command(0,{kind:'chat',what:'/god',ids:[]});a.p.stock[0]=0;step(a.w);assert.equal(report(a.w,0).authoredGrants[0],0);assert.equal(a.w.scenarioTriggers.fired.length,1)
}
for(const flag of [{city:true},{stress:true},{conquest:true},{mode:6},{front:true},{victory:'hill'}]){const fixed=new World({...setup,...flag});assert.throws(()=>install(fixed,json(simple)));assert(!Object.hasOwn(fixed,'scenarioTriggers'))}
const untouched=arena(),twin=arena();for(let i=0;i<30;i++){step(untouched.w);step(twin.w)}assert.deepEqual(deserialize(encode(untouched.w)),deserialize(encode(twin.w)));assert(!Object.hasOwn(untouched.w,'scenarioTriggers'))
console.log('Pass: late Timeline same document twin Worlds with deterministic coded room fixtures, normal victory precedence, simultaneous draws/allied ties, God/fixed exclusion and absent default state')
