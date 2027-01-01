// Nine computer nations, one long war: what each trained of its own.
//   node tools/national_ai_probe.mjs '{"seconds":70,"minutes":20,"conquest":true}'
import {World,types,nations} from '../engine/sim.mjs'
import {trait} from '../engine/doctrine.mjs'
export const shared=['raider','breacher']
export function probe({seconds=60,ticks=12000,seed=5,map=0,size=2,conquest=false,era=2,resources=2,civs=[0,1,2,3,4,5,6,7,8],done}={}){
 const players=civs.map(civ=>({name:nations[civ][0],civ,bot:true}))
 const w=new World({players,map,seed,size,conquest,era,resources,hard:true})
 const made=players.map(()=>({})),kills=players.map(()=>({})),seen=new Set(),last=new Map(),begun=performance.now()
 while(w.tick<ticks&&w.win===-1&&performance.now()-begun<seconds*1000){
  w.step()
  if(w.tick%10)continue
  for(const u of w.active)if(!u.b&&u.i>=0&&types[u.k].damage){
   if(!seen.has(u.id)){seen.add(u.id);made[u.i][u.k]=(made[u.i][u.k]||0)+1}
   if(u.kills>(last.get(u.id)||0)){kills[u.i][u.k]=(kills[u.i][u.k]||0)+u.kills-(last.get(u.id)||0);last.set(u.id,u.kills)}
  }
  if(done?.(w,made))break
 }
 return {w,made,kills,ms:performance.now()-begun}
}
export const own=p=>(trait(p,'units')||[]).filter(k=>types[k]&&!types[k].transient&&!types[k].surface)
if(process.argv[1]?.endsWith('national_ai_probe.mjs')){
 const o=JSON.parse(process.argv[2]||'{}'),{w,made,kills,ms}=probe({...o,ticks:(o.minutes||20)*600})
 console.log('minutes',(w.tick/600).toFixed(1),'wall s',(ms/1000).toFixed(0),'win',w.win)
 for(const p of w.players){
  const row=k=>`${k} ${made[p.id][k]||0}/${kills[p.id][k]||0}`
  console.log(nations[p.civ][0],p.dead?'(dead)':'','era',p.era,'pop',p.used,'|',[...own(p),...shared].map(row).join(', '),'| other',Object.entries(made[p.id]).filter(([k])=>!own(p).includes(k)&&!shared.includes(k)&&k!=='worker').map(([k,n])=>k+' '+n).join(' '))
 }
}
