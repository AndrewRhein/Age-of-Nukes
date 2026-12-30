// Actual standard desktop bridge, training real local caster units, accepting
// and canceling pending orders, then releasing only after actual movement.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'ability-approach-bridge'],{stdio:'inherit'})
let phase='connect',last
const timer=setTimeout(()=>{child.kill();throw Error(`Ability bridge timed out at ${phase} tick ${last?.tick}: ${JSON.stringify(last?.units?.filter(u=>u[2]===0&&['president','prophet','invoker','worker'].includes(u[1])).map(u=>[u[0],u[1],u[3],u[4],u[15],u[34]]))}`)},105000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const v=JSON.parse(m.value);assert(!v.error,v.error);if(v.units)last=v;if(check(v))return v}}
 const cmd=(kind,what,id,x=0,y=0,extra={})=>send({op:'command',data:{kind,what,ids:id?[id]:[],x:Math.round(x*100),y:Math.round(y*100),target:0,queue:false,...extra}})
 const pause=async value=>{send({op:'speed',speed:2,pause:value});return read(v=>v.pause===value&&v.units)}
 const own=k=>last.units.filter(u=>u[2]===0&&u[1]===k),row=id=>last.units.find(u=>u[0]===id),get=(v,id)=>v.units?.find(u=>u[0]===id),distance=(a,b)=>Math.hypot(a[3]-b.x,a[4]-b.y)
 await read(v=>v.token==='ability-approach-bridge')
 let init
 async function open(){send({op:'solo',count:2,civ:0,name:'Approach bridge',map:0,seed:198,level:0,size:0,reveal:2,god:true,era:1,resources:2});init=await read(v=>v.init);assert(init.invoker);await pause(true)}
 async function candidate(k,from,min,max,avoid=()=>true){for(let r=min;r<=max;r+=2)for(let j=0;j<16;j++){const x=from[3]+Math.cos(j*Math.PI/8)*r,y=from[4]+Math.sin(j*Math.PI/8)*r;if(x<5||y<5||x>=init.n-5||y>=init.n-5||!avoid({x,y}))continue;send({op:'check',k,x,y});const q=await read(v=>v.check===k);if(q.valid)return {x:q.x,y:q.y}}throw Error('No legal point for '+k)}
 async function trainTown(){const hq=own('hq')[0],worker=own('worker')[0];let s;outer:for(let r=6;r<=18;r+=2)for(let dx=-r;dx<=r;dx+=2)for(const dy of [-r,r]){const x=hq[3]+dx,y=hq[4]+dy;send({op:'check',k:'townCenter',x,y});if((await read(v=>v.check==='townCenter')).valid){s={x,y};break outer}}assert(s);cmd('build','townCenter',worker[0],s.x,s.y);await pause(false);await read(v=>v.units?.some(u=>u[2]===0&&u[1]==='townCenter'&&!u[9]));cmd('train','prophet',own('townCenter')[0][0]);await read(v=>v.units?.some(u=>u[2]===0&&u[1]==='prophet'));await pause(true)}
 async function ordinary(){cmd('chat','/god');await read(v=>v.pause&&!v.god&&v.units)}
 await open();phase='Town Center';await trainTown();await ordinary()
 const hero=own('president')[0],prophet=own('prophet')[0]
 phase='hero pending Stop'
 const aim=await candidate('home',hero,Math.ceil(hero[27])+6,Math.ceil(hero[27])+12);assert(distance(hero,aim)>hero[27])
 cmd('up','airstrike',hero[0],aim.x,aim.y);await read(v=>get(v,hero[0])?.[34]?.abilityOrder);assert.equal(last.hero.cd,0);assert(!own('heavyBomber').length)
 cmd('stop','',hero[0]);await read(v=>v.pause&&get(v,hero[0])?.[15]==='idle'&&!get(v,hero[0])?.[34]?.abilityOrder)
 cmd('up','airstrike',hero[0],aim.x,aim.y);await read(v=>get(v,hero[0])?.[34]?.abilityOrder);await pause(false);phase='hero actual release';await read(v=>v.hero?.cd>0&&v.units);assert(distance(row(hero[0]),aim)<=hero[27]+.3&&!row(hero[0])[34]?.abilityOrder);assert(last.hero.cd>1150);await pause(true);console.log('Actual hero approach passed')
 phase='Prophet approach';const point=await candidate('home',row(prophet[0]),17,23);cmd('up','testVfx_fireball',prophet[0],point.x,point.y);await read(v=>get(v,prophet[0])?.[34]?.abilityOrder);assert.equal(row(prophet[0])[34].surge.cooldown,0);assert(!last.prophetEvents?.length);await pause(false);await read(v=>v.prophetEvents?.some(e=>e.kind==='fireball')&&v.units);assert(distance(row(prophet[0]),point)<=12.3&&row(prophet[0])[34].surge.cooldown>140&&!row(prophet[0])[34]?.abilityOrder);await pause(true);console.log('Actual Prophet approach passed')
 // Fresh proven University fixture avoids crossing the previous test TC.
 await open();phase='University';const hq=own('hq')[0],worker=own('worker')[0];let s;outer:for(let r=9;r<=18;r+=2)for(let dx=-r;dx<=r;dx+=2)for(const dy of [-r,r]){const x=hq[3]+dx,y=hq[4]+dy;send({op:'check',k:'university',x,y});if((await read(v=>v.check==='university')).valid){s={x,y};break outer}}assert(s);cmd('build','university',worker[0],s.x,s.y);await pause(false);await read(v=>v.units?.some(u=>u[2]===0&&u[1]==='university'&&!u[9]));const university=own('university')[0];cmd('up','sanctuaryCharter',university[0]);await read(v=>get(v,university[0])?.[34]?.sanctuary?.active);cmd('train','invoker',university[0]);await read(v=>v.units?.some(u=>u[2]===0&&u[1]==='invoker'));await pause(true);const inv=own('invoker')[0];await ordinary()
 phase='Invoker worker destination';const point2=await candidate('home',row(inv[0]),13,20,pt=>Math.hypot(pt.x-university[3],pt.y-university[4])>11);const target=own('worker').sort((a,b)=>distance(a,point2)-distance(b,point2))[0];cmd('go','line',target[0],point2.x,point2.y);await pause(false);await read(v=>get(v,target[0])&&distance(get(v,target[0]),point2)<1&&get(v,inv[0])?.[34]?.invocation?.faith>=45);await pause(true);assert(distance(row(inv[0]),point2)>8)
 phase='Invoker approach';cmd('up','invokerHush',inv[0],point2.x,point2.y);await read(v=>get(v,inv[0])?.[34]?.abilityOrder);assert(!row(inv[0])[34].invocation.cast);await pause(false);await read(v=>get(v,inv[0])?.[34]?.invocation?.cast);assert(distance(row(inv[0]),point2)<=8.3&&!row(inv[0])[34]?.abilityOrder);await read(v=>v.invocationEvents?.some(e=>e.kind==='invokerHush')&&get(v,target[0])?.[34]?.hush>0);assert(last.units.filter(u=>u[2]!==0).every(u=>!u[34]?.abilityOrder));socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: actual desktop hero, Prophet and Invoker approach, pending/cancel status, real range release, ordinary cooldown/concentration and owner-only metadata')
