import assert from 'node:assert/strict'
import {World,types,cell} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {visibleReactions,STEADY} from '../engine/dome_surge.mjs'
import {tier,strength} from '../engine/knockback.mjs'
// Explosions move the soldiers who live, throw the ones who die, respect
// walls, water and cliffs, and cannot pin a man down for ever.
const field=()=>{
 const w=new World({players:[{civ:1,bot:false},{civ:1,bot:false}],map:0,size:0,seed:5,mode:0,peace:true,reveal:2,resources:2,era:1},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 return w
}
const man=(w,x,y,hp=5000)=>{const u=w.add(1,'rifle',x,y);u.stance='passive';u.hp=u.max=hp;return u}
const shell=(w,k,x,y,extra={})=>w.shells.push({x,y,from:0,i:0,k,power:40,splash:types[k].splash,due:w.tick+1,...extra})
const run=(w,n)=>{while(n--)w.step()}
const far=k=>{
 const w=field(),u=man(w,100.6,100);w.recount();shell(w,k,100,100);w.step()
 const row=visibleReactions(w,[[u.id]])[0]
 assert(row&&row.length===4&&row[2]>row[1],k+' gives a visible reaction with its power')
 run(w,40);assert(!u.surgeReaction,k+' ends');assert(visibleReactions(w,[[u.id]]).length===0)
 return {far:Math.hypot(u.x-100.6,u.y-100),power:row[3]}
}
const mortar=far('mortar'),arty=far('arty'),big=far('superArty')
assert(mortar.far>1&&mortar.far<2.2,'a mortar knocks a man flat: '+mortar.far)
assert(arty.far>2&&big.far>arty.far&&big.far<4.2,'a heavy shell throws him: '+arty.far+' '+big.far)
assert(big.power>arty.power&&arty.power>mortar.power)
assert.equal(tier(.2).power,0);assert(tier(.2).duration===10)
for(const k of ['tyulpan','dongfeng','heavyBomber','shahed','battleship','heavyTank','fpv','mlrs'])assert(strength(k)>0,k)
for(const block of ['water','wall']){
 const w=field(),u=man(w,100.6,100.5)
 w.land[cell(102.5,100.5)]=0
 if(block==='wall'){w.land[cell(102.5,100.5)]=1;w.block[cell(102.5,100.5)]=w.players[1].hq.id}
 w.recount();shell(w,'superArty',100,100.5);run(w,30)
 assert(u.x>100.9&&u.x<102.001,'stopped before the '+block+': '+u.x)
}
{
 // Fire without pause: the man is up and steady between falls.
 const w=field(),u=man(w,100.5,100,1e6);w.recount()
 let down=0,starts=new Set()
 for(let t=0;t<240;t++){shell(w,'arty',u.x-.5,u.y);w.step();if(u.surgeReaction){down++;starts.add(u.surgeReaction.start)}}
 const s=[...starts]
 assert(s.length>2,'he falls again later');assert(down<130,'down '+down+' of 240 ticks')
 for(let j=1;j<s.length;j++)assert(s[j]-s[j-1]>=STEADY+18)
}
{
 const w=field(),u=man(w,101,100,1);w.recount();shell(w,'arty',100,100);w.step()
 const f=w.fx.find(f=>f.boom&&f.from===u.id)
 assert(f?.throw?.length===3&&f.throw[0]>1&&Math.abs(f.throw[1])<.01&&f.throw[2]>0,'the dead are thrown away from the burst')
 const v=man(w,120,100,1);w.ids[v.id].hp=0;w.step()
 assert(!('throw' in w.fx.find(f=>f.boom&&f.from===v.id)),'other deaths carry no throw')
}
{
 // A heavy tank shoulders aside the men beside its tracks.
 const w=field(),t=w.add(0,'heavyTank',90,100),u=man(w,100,100+(t.radius||.5)+.4);t.stance='passive';w.recount()
 w.command(0,{kind:'go',ids:[t.id],x:11000,y:10000})
 let hit=false;for(let i=0;i<150&&!hit;i++){w.step();hit=!!u.surgeReaction}
 assert(hit&&u.hp>0,'shoved and alive')
}
{
 // Two worlds and a save taken mid-flight play out the same.
 const make=()=>{
  const w=field()
  for(let s=0;s<4;s++){const sq=w.newSquad();for(let n=0;n<15;n++){const u=man(w,100+s*6+n%5*.8,100+Math.floor(n/5)*.8,300);u.sq=sq}}
  w.recount();return w
 }
 const fire=(w,t)=>{if(t%4===0)shell(w,t%8?'arty':'mortar',100+t*7%24,100+t%3)}
 const mark=w=>JSON.stringify([w.objs.map(u=>[u.id,u.x,u.y,u.hp,u.steady,u.surgeReaction]),w.fx.map(f=>f.throw)])
 const a=make(),b=make();let c
 for(let t=0;t<160;t++){
  for(const w of c?[a,b,c]:[a,b]){fire(w,t);w.step()}
  if(t===22){assert(a.army.some(u=>u.surgeReaction?.steps>0));c=decode(encode(a))}
  assert.equal(mark(a),mark(b));if(c)assert.equal(mark(c),mark(a))
 }
 run(a,120)
 for(const sq of new Set(a.army.filter(u=>u.sq).map(u=>u.sq))){
  const m=a.army.filter(u=>u.sq===sq),cx=m.reduce((n,u)=>n+u.x,0)/m.length,cy=m.reduce((n,u)=>n+u.y,0)/m.length
  assert(m.every(u=>Math.hypot(u.x-cx,u.y-cy)<4.5),'the squad closes up again')
 }
}
console.log('Pass: blasts stagger, flatten and throw soldiers by weapon and distance, stop at water and walls, leave a steady spell, throw the dead, shove beside heavy tracks, and replay and save exactly; squads close up again')
