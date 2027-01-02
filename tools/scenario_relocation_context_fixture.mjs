import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'
function authored(count,size,workers,reveal=2){
 const s={format:'age-of-nukes-scenario',version:2,name:'Civilian overview benchmark',description:'Generated city overview fixture',tags:['qa'],
  template:{map:'heartland',size,seed:42,kind:'generated',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal,speed:1},
  seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:i%2+1,color:i,bot:i>1,stock:null,era:null,start:null})),
  terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
 const w=new World(scenarioRoom(s,{watch:true})),occupied=new Set(w.wild.map(o=>Math.floor(o.x)+Math.floor(o.y)*w.n))
 for(const [i,p] of w.players.entries()){
  const [bx,by]=w.bases[i],targets=Math.floor(workers/count)+(i<workers%count?1:0)
  const homes=Math.max(0,Math.ceil((targets-p.cap)/8))
  let found=0
  for(let y=Math.floor(by)-32;y<=by+32&&found<homes;y+=2)for(let x=Math.floor(bx)-32;x<=bx+32&&found<homes;x+=2){
   if(x<2||y<2||x>=w.n-2||y>=w.n-2)continue
   const spot=w.snap('home',x+.5,y+.5)
   if(!w.site('home',spot,i))continue
   let touched=false;w.footprint(spot,j=>{if(occupied.has(j))touched=true})
   if(touched)continue
   w.add(i,'home',spot.x,spot.y,false,spot);s.sites.push([i,'home',x,y]);found++
  }
  assert.equal(found,homes,'legal homes')
 }
 w.recount()
 for(const [i,p] of w.players.entries()){
  const [bx,by]=w.bases[i],targets=Math.floor(workers/count)+(i<workers%count?1:0)
  let found=0
  for(let y=Math.floor(by)-32;y<=by+32&&found<targets;y++)for(let x=Math.floor(bx)-32;x<=bx+32&&found<targets;x++){
   const j=x+y*w.n;if(x<2||y<2||x>=w.n-2||y>=w.n-2||occupied.has(j)||!w.walkable({k:'worker',i},j))continue
   occupied.add(j);s.units.push([i,'worker',x,y]);found++
  }
  assert.equal(found,targets,'legal workers')
 }
 s.version=7;s.berths=[];s.surfaces=[];s.sites=s.sites.map(r=>[...r,0]);s.units=s.units.map(r=>[...r,null,0]);const {canonical,scenario,hash}=canonicalScenario(s),check=new World(scenarioRoom(scenario,{watch:true}))
 assert.equal(check.owned.filter(x=>x.k==='worker').length,workers)
 return {scenario,canonical,hash,preview:scenarioPreview(check,true),palette:scenarioPalette(7,scenario.seats[0].civ,0)}
}

const cases={}
for(const [name,count,size,workers] of [['small',2,'small',30],['large',12,'colossal',4096]]){
 const row=authored(count,size,workers)
 const p=row.palette
 row.catalog=[...p.sites.filter(r=>['home','field','farm','market','lumber','mine','townCenter','road','bridge','hospital','office','flats','university','port'].includes(r.id)).map(r=>({...r,layer:'site'})),...p.units.filter(r=>r.id==='worker').map(r=>({...r,layer:'unit'}))]
 row.limitations=p.limitations
 delete row.palette
 cases[name]=row
 console.log(name,row.preview.n,row.scenario.sites.length,row.scenario.units.length,row.hash,row.catalog.length)
}

for(const version of [2,6]){
 const doc=structuredClone(cases.small.scenario);doc.version=version
 doc.units=doc.units.map(row=>version===2?row.slice(0,4):row.slice(0,5))
 if(version===2){doc.sites=doc.sites.map(row=>row.slice(0,4));delete doc.berths;delete doc.surfaces}
 const q=canonicalScenario(doc),w=new World(scenarioRoom(q.scenario,{watch:true}))
 const p=scenarioPalette(version,q.scenario.seats[0].civ,0)
 const catalog=[...p.sites.filter(r=>['home','field','farm','market','lumber','mine','townCenter','road','bridge','hospital','office','flats','university','port'].includes(r.id)).map(r=>({...r,layer:'site'})),...p.units.filter(r=>r.id==='worker').map(r=>({...r,layer:'unit'}))]
 cases['v'+version]={scenario:q.scenario,canonical:q.canonical,hash:q.hash,preview:scenarioPreview(w,true),catalog,limitations:p.limitations}
}
writeFileSync(process.argv[2]||'.scenario-relocation.json',JSON.stringify(cases))
