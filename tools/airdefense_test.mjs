// Airports: planes are sturdier, heal in the hangar, stand down on command,
// and anti-air is measured against bombers flying through its reach.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import * as air from '../engine/airfields.mjs'

const world=()=>new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:3,size:3},true)
const field=w=>{const b=w.add(0,'airport',60,250);b.build=0;w.recount();return b}
const based=(w,b,k,x,y)=>{const u=w.add(0,k,x,y);u.home=b.id;(b.berths??=new Set()).add(u.id);u.angle=0;return u}

// Twice the health, kamikaze planes included.
assert.equal(types.bomber.hp,620)
assert.equal(types.kamikaze.hp,260)
assert.equal(types.apache.facility==='airport',false)

// Four bombers in a loose line cross one anti-air unit on their way past.
function pass(gun,lane){
 const w=world(),b=field(w),g=w.add(1,gun,150,150);g.build=0
 const planes=[0,1,2,3].map(i=>based(w,b,'bomber',90+i*1.3,150+lane+i*1.3))
 w.recount();w.command(0,{kind:'go',ids:planes.map(u=>u.id),x:23000,y:15000+lane*100})
 for(let t=0;t<400&&!planes.every(u=>u.hp<=0||u.x>215);t++)w.step()
 return planes.filter(u=>u.hp<=0).length
}
const downed=gun=>[-1.5,-.5,.5,1.5].map(l=>pass(gun,l)).reduce((a,b)=>a+b)/4
for(const [gun,lo,hi] of [['sam',1.5,2.5],['samSite',1.5,2.5],['aa',.5,1.5],['flak',.5,1.5]]){
 const n=downed(gun);assert(n>=lo&&n<=hi,gun+' brought down '+n+' of 4 bombers in a pass')
}

// A damaged plane waiting in the hangar is repaired.
{
 const w=world(),b=field(w),u=air.commission(w,b,'fighter');w.recount()
 for(let t=0;t<200&&u.flight!=='ready';t++)w.step()
 assert.equal(u.inside,b.id);u.hp=u.max/4
 for(let t=0;t<60;t++)w.step()
 assert.equal(u.hp,u.max,'repaired in the hangar');assert.equal(u.flight,'ready')
}

// Stand down: planes in the air come home and stay, nothing new leaves.
{
 const w=world(),b=field(w)
 const planes=[0,1,2].map(i=>based(w,b,'fighter',80+i,200))
 w.recount();w.command(0,{kind:'go',ids:[b.id],what:'line sortie',x:20000,y:15000})
 for(let t=0;t<30;t++)w.step()
 w.command(0,{kind:'up',ids:[b.id],what:'standDown'})
 for(let t=0;t<900;t++)w.step()
 for(const u of planes)assert(u.inside===b.id&&u.flight==='ready'&&!u.resumeFlight,'came home and stayed')
 for(let t=0;t<300;t++)w.step()
 assert(planes.every(u=>u.inside===b.id),'nobody leaves again')
}

// One-way planes fly: they keep moving forward even with nowhere to go.
for(const k of ['kamikaze','shahed']){
 const w=world(),u=w.add(0,k,100,100);w.recount()
 const seen=new Set()
 for(let t=0;t<80;t++){w.step();if(t>40)seen.add(Math.round(u.x*10)+','+Math.round(u.y*10))}
 assert(seen.size>30,k+' circles instead of hanging still')
}
console.log('air defense ok')
