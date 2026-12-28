import assert from 'node:assert/strict'
import {World,types,cell} from '../engine/sim.mjs'
import {objective,scout} from '../engine/recon.mjs'

const start=(extra={})=>new World({players:[{name:'West',civ:0},{name:'East',civ:1}],map:0,seed:921,...extra})
const run=(w,n)=>{while(n-->0)w.step()}
function destroyIndustry(w,seat){
 for(const a of w.owned)if(a.i===seat&&types[a.k].producer)a.hp=0
}
const sites=['fort','hq','townCenter','market','camp','academy','garage','mill','works','airport','heliport','port','shipyard']
assert.deepEqual(Object.keys(types).filter(k=>types[k].producer).sort(),sites.sort())
for(const k of sites.filter(k=>k!=='hq')){
 const w=start(),p=w.players[0]
 if(k==='fort')p.civ=2
 destroyIndustry(w,0)
 const last=w.add(0,k,90.5,80.5)
 const project=w.add(0,'camp',65.5,66.5,true)
 w.add(0,'university',84.5,80.5)
 w.add(0,'silo',60.5,76.5)
 w.recount()
 run(w,3)
 assert(!p.dead&&p.producers===1&&w.win===-1,k)
 last.hp=0
 project.plan=false
 w.step()
 assert(p.dead&&!w.owned.some(o=>o.i===0)&&w.win===1,k)
}
{
 const w=start()
 destroyIndustry(w,0);destroyIndustry(w,1);w.step()
 assert.equal(w.win,-2)
}
for(const mode of ['political','resign']){
 const w=start({conquest:true})
 if(mode==='political')w.deadline={i:0,end:1}
 else w.command(0,{kind:'giveup',ids:[]})
 w.step()
 assert.equal(w.win,1)
 assert(!w.owned.some(o=>o.i===0))
}
{
 const w=start(),p=w.players[0],worker=w.owned.find(o=>o.i===0&&o.k==='worker')
 const old=p.hq,issued={kind:'build',what:'hq',x:old.x*100,y:old.y*100,ids:[worker.id]}
 p.stock.fill(2000)
 w.command(0,{...issued,x:5050,y:6450})
 assert.equal(p.hq,old)
 old.hp=0;w.step()
 assert(!p.dead&&p.producers===1)
 w.command(0,issued)
 const replacement=p.hq
 assert(replacement!==old&&replacement.plan)
 w.command(0,{...issued,x:5050,y:6450})
 assert.deepEqual(p.stock,[2000,1770,1880,2000,2000])
 assert.equal(w.owned.filter(o=>o.i===0&&o.k==='hq').length,1)
 run(w,1240)
 assert(!replacement.build&&p.producers===2)
 const recruits=p.used
 w.command(0,{kind:'train',what:'worker',ids:[replacement.id]})
 run(w,61)
 assert.equal(p.used,recruits+1)
}
{
 // Completion and a last-producer kill on one tick must be evaluated together.
 const w=start(),p=w.players[0],u=w.add(0,'worker',98.5,100.5)
 const site=w.add(0,'camp',100.5,100.5,true)
 site.build=1;site.hp=site.max-1
 w.order(u,site.x,site.y,site)
 w.recount()
 for(const a of w.owned)if(a.i===0&&a!==site&&types[a.k].producer)a.hp=0
 w.step()
 assert.equal(site.build,0)
 assert(!p.dead&&p.producers===1)
}
console.log('Pass: producer classes, unfinished sites, simultaneous defeat, resignation, first use, HQ rebuilding and same-tick survival')
{
 const w=start({peace:true,conquest:true}),p=w.players[1]
 p.bot=true
 const old=p.hq
 old.hp=0
 run(w,2400)
 assert(!p.dead&&p.hq!==old&&p.hq.hp>0&&!p.hq.build&&p.sites.hq===1)
}
{
 const w=start(),p=w.players[0],foe=w.players[1]
 // Observe a forward factory and lose sight of it. A hidden relocation
 // must not move the commander's objective or reveal the replacement.
 const scoutUnit=w.add(0,'rifle',91.5,91.5)
 const factory=w.add(1,'mill',95,94)
 const hidden=w.add(1,'camp',112.5,92.5,true)
 w.recount()
 scout(w,p)
 const j=cell(factory.x,factory.y)
 assert.equal(p.objectives.size,1)
 assert.deepEqual(objective(w,p,p.hq),{x:95,y:94,i:1})
 scoutUnit.x=40.5;factory.hp=0;w.step()
 scout(w,p)
 assert(p.objectives.has(j))
 scoutUnit.x=95.5;scout(w,p)
 assert(!p.objectives.has(j))
 scoutUnit.x=112;scout(w,p)
 assert.equal(p.objectives.size,0)
 hidden.plan=false;scout(w,p)
 assert(p.objectives.has(cell(hidden.x,hidden.y)))
 assert(!p.searched.has(foe.id))
}
console.log('Pass: computer rebuilds HQ, remembers scouted production, ignores unseen losses and unstarted plans')
