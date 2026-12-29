// Original local editor starting documents. Their portable meaning is defined
// only by the existing scenario versions, not by this convenience catalog.
// No script, file, relay, profile or World mutation is performed here.
import {canonicalScenario,FORMAT,BUILTIN_KEYS,scenarioHumans} from './scenario_data.mjs'
const base=(version,name,description,tags,{map='heartland',size='small',seed=42,count=2,humans=count,kind='blank',opening='minimal',fairStarts=false,pop=200,victory='conquest',era=2}={})=>{
 const v2=version>=2
 return {format:FORMAT,version,name,template:{map,size,seed,...v2?{kind,opening,fairStarts}:{}},
  rules:{level:0,resources:1,era,pop,victory,minutes:30,reveal:2,speed:1},
  seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:0,color:i,bot:i>=humans,stock:null,era:null,...v2?{start:null}:{}})),
  terrain:[],resources:[],...v2?{description,tags,removals:[],sites:[],units:[],triggers:null}:{},...version===4?{berths:[]}:{}}
}
const fixed=(s,points)=>{s.seats.forEach((p,i)=>{p.start=points[i].slice()});return s}
const two=[[40,40],[140,140]],four=[[40,40],[184,40],[40,184],[184,184]],twelve=Array.from({length:12},(_,i)=>[[40,160,280,400][i%4],[50,220,390][Math.floor(i/4)]])
function settlement(s,i,{homes=true,workers=true}={}){
 const [x,y]=s.seats[i].start
 s.resources.push([x+8,y+8,'food',180],[x-8,y+8,'timber',300],[x+8,y,'steel',500])
 if(homes)s.sites.push([i,'home',x-6,y-4,...s.version===4?[0]:[]])
 if(workers)for(const dx of [2,3])s.units.push([i,'worker',x+dx,y+5,...s.version>=3?[null]:[]])
}
const allSettlements=s=>{for(let i=0;i<s.seats.length;i++)settlement(s,i);return s}
const definitions=[
 {id:'river-valley-classic',category:'generated',description:'A familiar seeded River Valley with ordinary starting kit. Begin with a living map, then paint or add resources.',make:()=>base(1,'River Valley classic','','',{map:'river-valley',size:'medium',seed:7319,kind:'generated',opening:'standard',pop:300})},
 {id:'blank-city-canvas',category:'canvas',description:'A completely blank, flat city canvas with just the required headquarters and oil reserve per seat. Lay out your own world from scratch.',make:()=>fixed(base(2,'Blank city canvas','A fresh city canvas with no authored or scattered assets.',['blank','city'],{size:'medium',seed:1847,pop:500}),[[40,40],[184,184]])},
 {id:'balanced-two-townships',category:'balanced',description:'Two hand-placed townships with equal accessible deposits, a home and two workers each. A symmetric, easy starting point for custom rules.',make:()=>allSettlements(fixed(base(2,'Balanced two townships','Two equivalent small civilian beginnings.',['balanced','towns'],{seed:1021,fairStarts:true}),two))},
 {id:'four-river-crossings',category:'terrain',description:'Four settlements on a divided river map with two wide land crossings. Edit the river, crossings or settlement layout before playing.',make:()=>{
  const s=allSettlements(fixed(base(3,'Four river crossings','Four custom townships separated by a river with generous walkable crossings.',['balanced','river','terrain'],{size:'medium',seed:2849,count:4,fairStarts:true,pop:300}),four))
  // Two broad recurring land corridors; no bridge or movement behavior is
  // changed. Sparse paint is ordinary scenario data.
  for(let y=1;y<223;y++)if(!(y>=60&&y<80)&&!(y>=146&&y<166))s.terrain.push([102,y,20,'water'])
  return s
 }},
 {id:'twelve-boroughs',category:'balanced',description:'Twelve spacious hand-placed boroughs on a Colossal canvas with equal nearby resources, homes and workers. Room for a city-building marathon.',make:()=>allSettlements(fixed(base(3,'Twelve boroughs','Twelve balanced civilian openings on a spacious Colossal map.',['balanced','colossal','city'],{size:'colossal',seed:9137,count:12,fairStarts:true,pop:750}),twelve))},
 {id:'community-prosperity',category:'tutorial',description:'Two partners build homes and retain timber together, with clear objective messages and a shared authored victory. An editable example of declarative triggers.',make:()=>{
  const s=allSettlements(fixed(base(2,'Community prosperity','Cooperative city tutorial with shared milestones and a passive third settlement.',['cooperative','economy','objectives'],{size:'medium',seed:3142,count:3,humans:2,fairStarts:true,victory:'prosperity'}),[[40,40],[184,184],[40,184]]))
  s.seats[0].team=1;s.seats[1].team=1;s.seats[2].team=2
  for(const p of s.seats)p.stock=[250,250,250,250,250]
  s.triggers={format:'age-of-nukes-scenario-triggers',version:2,objectives:[
   {id:'homes',audience:'all',title:'Room for new residents',description:'Each cooperative seat needs two completed homes.'},
   {id:'timber',audience:'all',title:'A shared supply reserve',description:'Both cooperative seats retain at least 300 timber after the housing milestone.'}
  ],triggers:[
   {id:'welcome',name:'Welcome to the valley',when:[{kind:'start'}],effects:[{kind:'message',audience:'all',title:'City partnership',text:'Work together: each partner builds a second home, then keeps 300 timber in reserve. Follow the shared objectives.'}]},
   {id:'homes-ready',name:'Housing milestone',when:[{kind:'completedSite',seat:0,site:'home',atLeast:2},{kind:'completedSite',seat:1,site:'home',atLeast:2}],effects:[{kind:'complete',objective:'homes'},{kind:'message',audience:'all',title:'Homes ready',text:'Both townships now have room to grow. Maintain the shared timber reserve next.'}]},
   {id:'reserve-ready',name:'Timber milestone',when:[{kind:'objectiveComplete',objective:'homes'},{kind:'stock',seat:0,resource:'timber',atLeast:300},{kind:'stock',seat:1,resource:'timber',atLeast:300}],effects:[{kind:'complete',objective:'timber'},{kind:'message',audience:'all',title:'Community established',text:'Both townships completed their shared civic milestones.'},{kind:'victory',seat:0}]}
  ]}
  return s
 }},
 {id:'coastal-logistics',category:'logistics',description:'A hand-painted harbor with an existing port, rotated airport, ordinary ready transport berths and a coastal vessel. Expand the civilian supply network.',make:()=>{
  const s=allSettlements(fixed(base(4,'Coastal logistics','An authored coastal logistics terminal and two balanced townships.',['coast','logistics','transport'],{seed:6771,fairStarts:true,pop:300}),two))
  for(let y=70;y<110;y++)s.terrain.push([70,y,5,'water'],[75,y,35,'deep-water'])
  s.sites.push([0,'port',69,75,0],[0,'airport',60,46,1],[0,'heliport',60,60,0])
  s.units.push([0,'cargo',90,90,null])
  s.berths.push([0,'airlift',60,46],[0,'lift',60,60])
  return s
 }}
]
// Canonical validation of a small reviewed allowlist only. Never accept a
// client path, name, arbitrary arguments, or externally supplied template.
const catalog=()=>definitions.map(d=>{
 const s=canonicalScenario(d.make()).scenario
 return {id:d.id,name:s.name,description:d.description,category:d.category,version:s.version,map:s.template.map,size:s.template.size,seed:s.template.seed,kind:s.template.kind??'generated',opening:s.template.opening??'standard',seatCount:s.seats.length,humanCount:scenarioHumans(s),fairStarts:s.template.fairStarts??null}
})
export function scenarioTemplates(){return catalog()}
export function scenarioTemplate(id){
 if(typeof id!=='string'||id.length>40)throw Error('Choose a listed scenario template.')
 const d=definitions.find(t=>t.id===id)
 if(!d)throw Error('Unknown scenario template. Choose a listed template.')
 return canonicalScenario(d.make())
}
