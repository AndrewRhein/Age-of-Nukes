// Optional civilian economy race. Track genuine production in integer
// thousandths, independent of the local results recorder and stockpile.
export const GOALS=[5000,10000,20000,40000,80000]
const PRESETS=[15,30,45,60,90],PRECISION=1000
export const goalFor=minutes=>GOALS[PRESETS.indexOf(Number(minutes??30))]??GOALS[1]
export function create(minutes,alliances){
 return {goal:goalFor(minutes),earned:alliances.map(()=>0),decided:false,winner:-1,tied:false}
}
export function earn(w,id,amount){
 if(!w.prosperity||w.players[id]?.god||w.players[id]?.dead||!Number.isFinite(amount)||amount<=0)return
 w.prosperity.earned[id]+=Math.round(amount*PRECISION)
}
// Each starting team seat adds its full quota, even after elimination.
// Historical contributions persist while an ally is alive.
export function standings(w){
 const race=w.prosperity,bySide=new Map()
 for(const p of w.players){
  const key=w.alliance[p.id]
  let side=bySide.get(key)
  if(!side){side={key,earned:0,goal:0,members:0,seat:-1};bySide.set(key,side)}
  side.earned+=race.earned[p.id];side.goal+=race.goal*PRECISION;side.members++
  if(!p.dead&&!p.forfeit&&(side.seat<0||p.id<side.seat))side.seat=p.id
 }
 return [...bySide.values()]
}
// Compare income per original team member using integer cross-products.
const compare=(a,b)=>Math.sign(a.earned*b.members-b.earned*a.members)
export function settle(w){
 const race=w.prosperity
 if(!race||race.decided||w.win!==-1)return
 const live=standings(w).filter(s=>s.seat>=0)
 if(live.length<2)return
 const reached=live.filter(s=>s.earned>=s.goal)
 if(!reached.length)return
 const best=reached.reduce((a,b)=>compare(b,a)>0||compare(b,a)===0&&b.seat<a.seat?b:a)
 race.decided=true;race.winner=best.seat
 race.tied=reached.some(s=>s!==best&&compare(s,best)===0)
 w.win=best.seat
}
export function report(w){
 const race=w.prosperity,sides=standings(w)
 const live=sides.filter(s=>s.seat>=0)
 const leader=live.reduce((a,b)=>!a||compare(b,a)>0||compare(b,a)===0&&b.seat<a.seat?b:a,null)
 const each=sides.map(s=>({...s,earned:s.earned/PRECISION,goal:s.goal/PRECISION,percent:Math.floor(100*s.earned/s.goal)}))
 return {goal:race.goal,earned:race.earned.map(v=>v/PRECISION),decided:race.decided,winner:race.winner,tied:race.tied,
  sides:each,leader:leader?.seat??-1,leaderPercent:leader?Math.floor(100*leader.earned/leader.goal):0}
}
