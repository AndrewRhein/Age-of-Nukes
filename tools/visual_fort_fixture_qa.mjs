import assert from 'node:assert/strict'
import fs from 'node:fs'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
const s={format:'age-of-nukes-scenario',version:3,name:'Fortress art QA',description:'Native visual review fixture',tags:['qa'],
 template:{map:'heartland',size:'small',seed:731,kind:'generated',opening:'standard',fairStarts:false},
 rules:{level:0,resources:1,era:3,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:['united-states','france'].map((name,i)=>({civ:'builtin:'+name,team:i+1,color:i,bot:false,stock:null,era:null,start:null})),
 terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
const w=new World(scenarioRoom(s,{watch:false}))
const occupied=new Set();for(const o of [...w.wild,...w.owned.filter(o=>!o.b)])for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)occupied.add(Math.floor(o.x)+dx+(Math.floor(o.y)+dy)*w.n)
for(let i=0;i<2;i++){
 const [bx,by]=w.bases[i]
 for(const kind of ['fort','home']){
  let found=false
  for(let radius=9;radius<=25&&!found;radius+=2)for(let angle=0;angle<16&&!found;angle++){
   const x=Math.floor(bx+Math.cos(angle*Math.PI/8)*radius),y=Math.floor(by+Math.sin(angle*Math.PI/8)*radius)
   if(x<5||y<5||x>=w.n-5||y>=w.n-5)continue
   const spot=w.snap(kind,x+.5,y+.5)
   if(!w.site(kind,spot,i))continue
   let touched=false;w.footprint(spot,j=>{if(occupied.has(j))touched=true});if(touched)continue
   w.add(i,kind,spot.x,spot.y,false,spot);s.sites.push([i,kind,x,y]);found=true
  }
  assert(found,kind+' legal fixture')
 }
}
const {canonical}=canonicalScenario(s),verify=new World(scenarioRoom(s,{watch:false}))
assert.equal(verify.owned.filter(o=>o.k==='fort').length,2)
if(process.argv[2])fs.writeFileSync(process.argv[2],canonical)
console.log('VISUAL_FORT_FIXTURE',verify.n,JSON.stringify(verify.owned.filter(o=>o.k==='fort').map(o=>[o.i,o.x,o.y])))
