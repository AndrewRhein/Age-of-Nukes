// Every nation's own units and what only they can do (engine/national_units.mjs).
import assert from 'node:assert/strict'
import {World,types,nations,N,price,sight} from '../engine/sim.mjs'
import {NATIONAL,owner} from '../engine/national_units.mjs'
import {offered,spec} from '../engine/doctrine.mjs'
import {requirement,setEpoch} from '../engine/rules.mjs'
import {hidden} from '../engine/specialties.mjs'
import {detected} from '../engine/naval.mjs'
import {accepts} from '../engine/transport.mjs'
import {dps} from '../engine/counters.mjs'
const at=name=>nations.findIndex(n=>n[0]===name),UK=at('United Kingdom')
const match=(a,b='United Kingdom')=>{
 const w=new World({players:[{name:'A',civ:at(a)},{name:'B',civ:at(b)}],map:0,seed:7,pop:500})
 for(const p of w.players){p.stock=[1e6,1e6,1e6,1e6,1e6];setEpoch(p,2)}
 for(const o of w.objs)if(o.i<0)o.hp=0
 w.objs=w.objs.filter(o=>o.i>=0);w.block.fill(0);w.fields.fill(0);w.reserves.clear();w.oilLand.fill(0)
 for(const u of w.owned)if(u.k!=='hq'){u.hp=0;delete w.ids[u.id]}
 w.owned=w.owned.filter(u=>u.hp>0);w.objs=w.owned.slice();w.wild=[];w.caves=[]
 w.land.fill(1);w.terrain.fill(8)
 for(const u of w.owned){u.x=u.y=u.i?N-8.5:8.5;w.footprint(u,j=>w.block[j]=u.id)}
 w.layoutChanged();w.recount();return w
}
const sea=(a,b)=>{const w=match(a,b);for(let j=0;j<N*N;j++){const x=j%N,y=j/N|0;if(x>25&&x<N-25&&y>25&&y<N-25){w.land[j]=0;w.terrain[j]=-9}}w.layoutChanged();return w}
const put=(w,i,k,x,y)=>{const u=w.add(i,k,x,y);w.recount();return u}
const run=(w,n)=>{for(let i=0;i<n;i++)w.step()}
const attack=(w,u,t)=>w.command(u.i,{kind:'go',ids:[u.id],what:'line',x:t.x*100,y:t.y*100,attack:true,target:t.id})
const calm=(...list)=>list.forEach(u=>u.stance='passive')
const M=N/2

// ---- Ownership: 3 to 5 each, offered to one nation, trained somewhere, described.
for(const [name,list] of Object.entries(NATIONAL)){
 const own=spec({civ:at(name)},'hq')&&[...list,...{'United States':['heavyBomber'],'Germany':['superTank','superArty'],'Israel':['heavyBomber'],'Iran':['shahed','kamikaze']}[name]||[]]
 assert(own.length>=3&&own.length<=5,name+' has '+own.length)
 for(const k of list){
  const d=types[k];assert(d,k);assert.equal(owner(k),name)
  assert(types[d.facility].train.includes(k),k+' has no producer');assert(d.desc.length>30)
  nations.slice(0,9).forEach((n,civ)=>assert.equal(offered(civ,k),n[0]===name,k+' '+n[0]))
  assert.equal(requirement({civ:at(name),era:2,tech:{},sites:{},limits:{}},d,types),'',k+' is locked')
  assert(price({civ:at(name)},k).some(Boolean))
 }
}
console.log('Pass: 33 units, each with one owner, a producer and a price')

{ // Precision and siege fire
 assert(dps('himars','guard')>1.5*dps('himars','tank'));assert(dps('tyulpan','fort')>dps('arty','fort')*2)
 const w=match('Russia'),u=put(w,0,'iskander',M-20,M),t=put(w,1,'guard',M+20,M);calm(t);t.q=[]
 const before=t.hp;attack(w,u,t);run(w,60);assert(before-t.hp>1000,'Iskander hit for '+(before-t.hp))
 const after=t.hp;run(w,300);assert.equal(t.hp,after,'and reloads for 90 seconds')
}
{ // Point defense: Iron Beam stops howitzers, but not a ballistic missile. The Type 45 stops both.
 const hit=(k,guard,civ)=>{
  const w=match(civ,k==='iskander'?'Russia':'France'),t=put(w,0,'guard',M,M),u=put(w,1,k,M+14,M)
  if(guard)calm(put(w,0,guard,M-3,M));t.cd=1e6
  const b=t.hp;attack(w,u,t);for(let i=0;i<60;i++){t.cd=1e6;w.step()};return b-t.hp
 }
 assert(hit('arty',null,'Israel')>0);assert.equal(hit('arty','ironBeam','Israel'),0);assert(hit('iskander','ironBeam','Israel')>0)
 const w=sea('United Kingdom','Russia'),s=put(w,0,'daring',M,M),v=put(w,0,'boat',M+3,M),u=put(w,1,'iskander',10,M);calm(s,v)
 attack(w,u,v);run(w,60);assert.equal(v.hp,v.max,'Sea Viper stopped the missile')
}
{ // Jamming
 const w=match('United States','Israel'),g=put(w,1,'sam',M,M),t=put(w,0,'growler',M+4,M)
 t.fuel=1e5;run(w,6);assert(g.jamUntil>w.tick||Math.hypot(g.x-t.x,g.y-t.y)>10)
 const r=match('Russia','United States'),j=put(r,0,'krasukha',M,M),d=put(r,1,'drone',M+6,M),e=put(r,1,'radar',M+18,M)
 const far=sight(e,r.players[1]);run(r,10);assert(sight(e,r.players[1])<far*.6);run(r,25);assert(d.hp<=0,'the drone came down')
 j.hp=0;run(r,12);assert.equal(sight(e,r.players[1]),far,'radar recovers')
}
{ // Stealth: unseen from afar, seen up close and after firing
 const w=match('United Kingdom','France'),u=put(w,0,'jackal',M,M),g=put(w,1,'tank',M+10,M);calm(u,g);run(w,6)
 assert(hidden(w,u,1)&&!w.can(g,u));g.x=M+5;w.recount();run(w,6);assert(!hidden(w,u,1)&&w.can(g,u))
 g.x=M+12;w.recount();run(w,6);assert(hidden(w,u,1));u.fired=w.tick;assert(!hidden(w,u,1))
}
{ // Swarm of six, brought down by nothing here
 const w=match('China'),u=put(w,0,'swarmTruck',M,M),t=put(w,1,'tank',M+12,M);calm(t)
 attack(w,u,t);let most=0;for(let i=0;i<70;i++){w.step();most=Math.max(most,w.owned.filter(o=>o.k==='fpv').length)}
 assert.equal(most,6);assert(t.max-t.hp>200)
}
{ // Rate of fire: command post and swarm boats
 const shots=(civ,k,extra,n)=>{const w=civ==='Iran'?sea(civ):match(civ),u=put(w,0,k,M,M),t=put(w,1,civ==='Iran'?'battleship':'fort',M+6,M)
  t.max=t.hp=1e7;t.stance='passive';for(let i=0;i<n;i++)put(w,0,extra,M-1.5,M-2+i*1.4).stance='passive'
  let c=0;attack(w,u,t);for(let i=0;i<200;i++){t.cd=1e6;w.step();if(u.fired===w.tick)c++}return c}
 assert(shots('France','tank','commandPost',1)>shots('France','tank','commandPost',0))
 assert(shots('Iran','swarmBoat','swarmBoat',3)>shots('Iran','swarmBoat','swarmBoat',0))
}
{ // Healing
 const w=match('Japan'),s=put(w,0,'rifle',M,M),p=put(w,0,'seaplane',M,M);s.hp=10;calm(s);run(w,80);assert(s.hp>20)
 const f=match('France'),b=put(f,0,'home',M,M),a=put(f,0,'pioneer',M+2,M);calm(a);b.hp=100;run(f,60);assert(b.hp>140)
 const e=put(f,1,'home',M+8,M);attack(f,a,e);run(f,160);assert(e.max-e.hp>300,'axes on a building')
}
{ // Ambush, knife range, slowing, fuel cells, helicopters with tankettes
 const w=match('Iran'),u=put(w,0,'rpgBike',M,M),t=put(w,1,'heavyTank',M+4,M);t.hp=t.max=1e5;calm(t);run(w,80)
 const first=t.max-t.hp;attack(w,u,t);run(w,8);const one=t.max-t.hp-first,b=t.hp;run(w,90);assert(one>0||first>0);assert((b-t.hp)>0)
 const g=match('United Kingdom','France'),k=put(g,0,'gurkha',M,M),v=put(g,1,'rifle',M+1,M);calm(v);v.max=v.hp=1e5
 attack(g,k,v);run(g,4);assert(v.max-v.hp>=18,'kukri '+(v.max-v.hp))
 const c=sea('China','France'),m=put(c,0,'militia',M,M),s=put(c,1,'ship',M+2,M);calm(s);s.cd=1e6;attack(c,m,s);for(let i=0;i<30;i++){s.cd=1e6;c.step()}
 assert(s.slowUntil>c.tick-10)
 c.command(0,{kind:'up',ids:[m.id],what:'fish',x:0,y:0});assert.equal(m.job,'fish')
 const q=sea('Germany','Russia'),h=put(q,0,'fuelCellSub',M,M),n=put(q,1,'frigate',M+9,M);calm(h,n)
 q.command(0,{kind:'up',ids:[h.id],what:'dive',x:0,y:0});run(q,400);assert.equal(h.depth,'submerged');assert(!detected(q,h,1));h.x=n.x-2;assert(detected(q,h,1))
 const l=match('Germany'),x=put(l,0,'lift',M,M),y=put(l,0,'wiesel',M+2,M),z=put(l,0,'tank',M+4,M);assert(accepts(x,y)&&!accepts(x,z))
}
{ // One missile per sortie, then home. The gunship circles and keeps firing.
 const w=sea('France'),b=put(w,0,'airport',12,M),u=put(w,0,'etendard',M-14,M),t=put(w,1,'cruiser',M,M);calm(t);t.max=t.hp=1e5
 attack(w,u,t);let c=0;for(let i=0;i<120;i++){t.cd=1e6;w.step();if(u.fired===w.tick)c++}
 assert.equal(c,1);assert.equal(u.bombs,0);assert.equal(u.job,'fuel')
 const g=match('United States'),f=put(g,0,'airport',12,M),a=put(g,0,'gunship',M-12,M),v=put(g,1,'fort',M,M);v.max=v.hp=1e6
 attack(g,a,v);let n=0;for(let i=0;i<300;i++){v.cd=1e6;g.step();if(a.fired===g.tick)n++}
 assert(n>25,'gunship fired '+n);assert(Math.hypot(a.x-v.x,a.y-v.y)<11)
}
{ // Harop finds a launcher by itself
 const w=match('Israel','Russia'),u=put(w,0,'harop',M,M),t=put(w,1,'sam',M+9,M);calm(t)
 for(let i=0;i<120&&t.hp>0;i++){t.cd=1e6;w.step()}
 assert(u.hp<=0&&t.hp<t.max,'harop');
}
console.log('Pass: every specialty does what its card says')
