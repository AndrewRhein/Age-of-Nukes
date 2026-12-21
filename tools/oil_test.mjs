import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {quote,plan} from '../engine/oil.mjs'
const start=(conquest=true,map=0)=>new World({players:[{civ:0},{civ:1}],map,seed:77,conquest})
const run=(w,n)=>{while(n--)w.step()}
const at=(w,k)=>w.owned.filter(o=>o.i===0&&o.k===k)
const link=(w,start,end)=>w.command(0,{ids:[at(w,'worker')[0].id],kind:'build',what:'pipe',target:start,x:end.x*100,y:end.y*100})
const key=o=>cell(o.x,o.y)
for(let map=0;map<3;map++){
 const w=start(true,map),p=w.players[0],pad=p.pad
 assert(w.reserves.size>6)
 assert(!w.objs.some(a=>a.r===3))
 const initial=p.stock[3]
 assert.equal(p.flow,4)
 run(w,10)
 assert.equal(p.stock[3],initial+4)
 assert.equal(pad.stock,4796)
 const line=at(w,'pipe'),cut=line[1]
 assert.equal(cut.mask,5)
 cut.hp=0
 run(w,10)
 assert.equal(p.flow,0)
 assert.equal(pad.stock,4796)
 assert(p.cuts.has(key(cut)))
 const refinery=at(w,'refinery')[0]
 const q=quote(w,0,key(pad),key(refinery))
 assert.deepEqual(q.route,[key(cut)])
 assert.deepEqual(plan(w,1,key(pad),key(refinery)),[])
 assert.deepEqual(plan(w,0,-1,key(refinery)),[])
 assert.deepEqual(plan(w,0,key(pad),key(p.hq)),[])
 const steel=p.stock[2]
 p.stock[2]=1
 const cash=p.stock.slice()
 link(w,key(pad),refinery)
 assert.deepEqual(p.stock,cash)
 assert(!w.fields[key(cut)])
 p.stock[2]=steel
 link(w,key(pad),refinery)
 assert.equal(p.stock[2],steel-4)
 assert.equal(p.cuts.size,0)
 assert.equal(p.flow,0)
 run(w,160)
 assert.equal(p.flow,4)
 // Parallel branch. Two working paths, still just one pump.
 const a={x:line[0].x,y:line[0].y+1}
 link(w,key(a),{x:line.at(-1).x,y:a.y})
 run(w,120)
 assert.equal(at(w,'pipe').length,line.length*2)
 assert(at(w,'pipe').every(o=>o.linked))
 assert.equal(p.flow,4)
 w.ids[w.fields[key(cut)]].hp=0
 run(w,10)
 assert.equal(p.flow,4)
 refinery.hp=0
 run(w,10)
 assert.equal(p.flow,0)
 const remaining=pad.stock
 at(w,'oil')[0].hp=0
 run(w,10)
 assert.equal(pad.stock,remaining)
 assert(w.site('oil',pad))
}
{
 const w=start(),p=w.players[0],before=p.stock[3]
 p.pad.stock=6
 run(w,50)
 assert.equal(p.stock[3],before+6)
 assert.equal(p.flow,0)
 assert.equal(p.pad.stock,0)
}
{
 const w=start(false),p=w.players[0]
 assert(!w.site('home',w.snap('home',p.pad.x,p.pad.y)))
 assert(!w.site('oil',w.snap('oil',p.pad.x+1,p.pad.y)))
 assert(w.site('oil',p.pad))
 assert(!w.site('pipe',w.snap('pipe',p.pad.x,p.pad.y)))
 assert.equal(p.flow,0)
}
{
 const w=start(),p=w.players[0]
 p.bot=true
 at(w,'pipe')[1].hp=0
 run(w,200)
 assert.equal(p.flow,4)
}
console.log('Pass: finite fields, routing, paid construction, no cross-faction links, cuts, repairs, bypass, refinery loss, exhaustion and AI reconnection')
