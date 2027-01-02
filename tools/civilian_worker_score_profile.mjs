import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=process.argv[2];assert(root)
const current=new URL('../engine/',import.meta.url),prior=pathToFileURL(resolve(root)+'/')
const load=async r=>({sim:await import(new URL('sim.mjs',r)),invest:await import(new URL('investment.mjs',r)),save:await import(new URL('save.mjs',r))})
const [a,b]=await Promise.all([load(prior),load(current)])
function make(e,seats,n){
 const w=new e.sim.World({players:Array.from({length:seats},(_,i)=>({name:'Seat '+i,civ:i%9,bot:false,team:i%2+1})),map:0,size:5,seed:301,peace:true,mode:0,pop:10000})
 for(let i=0;i<n;i++){
  const seat=i%seats,x=15+(seat%3)*140+(Math.floor(i/seats)%20)*2,y=15+Math.floor(seat/3)*100+(Math.floor(i/seats/20)%25)*2
  const u=w.add(seat,'worker',x,y)
  // Ordinary live, dead, unfinished/inside and old save extra metadata.
  if(i%151===0)u.hp=0
  if(i%157===0)u.build=1
  if(i%163===0)u.inside=999999999
  if(i%167===0){u.district={kind:'districtHousing',left:0};u.depotAnnex={kind:'annexTimber',left:0,paid:[1]};u.sanctuaryCharter={left:0,paid:[4]};u.sanctuaryArchive={left:0,paid:[5]}}
 }
 for(const p of w.players){
  let x=20+(p.id%3)*140, y=25+Math.floor(p.id/3)*100
  const t=w.add(p.id,'townCenter',x,y);t.district={kind:'districtHousing',left:0}
  const barn=w.add(p.id,'farm',x+10,y);barn.depotAnnex={kind:'annexTimber',left:0,paid:[0,35,20,0,40]}
  const uni=w.add(p.id,'university',x+20,y);uni.sanctuaryCharter={left:0,paid:[0,1,2,3,4]}
  uni.sanctuaryArchive={left:0,paid:[5,6,7,8,9]}
 }
 return w
}
const stat=xs=>{const s=[...xs].sort((a,b)=>a-b);return {p50:+s[Math.floor(s.length/2)].toFixed(4),p95:+s[Math.ceil(s.length*.95)-1].toFixed(4)}}
for(const [seats,n] of [[4,200],[4,2000],[12,2000],[12,6000]]){
 const wa=make(a,seats,n),wb=make(b,seats,n)
 const startA=Buffer.from(a.save.encode(wa)),startB=Buffer.from(b.save.encode(wb));assert(startA.equals(startB),'exact actual initial saved state')
 const expected=a.invest.standings(wa);assert.deepEqual(b.invest.standings(wb),expected)
 for(const p of wa.players){assert.deepEqual(a.invest.scores(wa,p.id),b.invest.scores(wb,p.id))}
 for(let i=0;i<wa.owned.length;i++){
  const pa=[17,11],pb=[17,11];const ca=a.invest.credit(wa,wa.owned[i],pa),cb=b.invest.credit(wb,wb.owned[i],pb);
  assert.equal(ca?.k,cb?.k);assert.deepEqual(pb,pa)
 }
 const times=[[],[]],worlds=[wa,wb],engines=[a,b],reps=n>1000?150:400
 for(let run=0;run<25;run++){
  for(const k of run%2?[1,0]:[0,1]){
   const e=engines[k],w=worlds[k],t=process.cpuUsage()
   for(let j=0;j<reps;j++)e.invest.standings(w)
   const d=process.cpuUsage(t);if(run>=5)times[k].push((d.user+d.system)/reps/1000)
  }
  assert.deepEqual(b.invest.standings(wb),expected)
 }
 assert(Buffer.from(a.save.encode(wa)).equals(startA));assert(Buffer.from(b.save.encode(wb)).equals(startB))
 console.log(JSON.stringify({seats,workers:n,rows:wa.owned.length,exact:true,cpuMsPerScan:times.map(stat),samples:times[0].length}))
}
