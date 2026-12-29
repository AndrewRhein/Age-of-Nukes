// Optional bounded parameters for original starter documents. The default
// catalog and canonical template bytes are untouched. Only actual portable
// scenario data is generated here; the bridge validates the resulting World.
import {scenarioTemplate} from './scenario_templates.mjs'
import {canonicalScenario,noDuplicateKeys,MAP_KEYS,SIZE_KEYS,BUILTIN_KEYS,scenarioHumans} from './scenario_data.mjs'
import {mapEdge,MAX_SEATS} from './maps.mjs'
const MAX_PARAMETERS_BYTES=2048
const stockLevels=Object.freeze({sparse:[90,150,250],standard:[180,300,500],rich:[360,600,1000]})
const workerChoices=[0,2,4,6,8,12]
const plain=o=>o!==null&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)
const fail=message=>{throw Error(message)}
const title=s=>s.split('-').map(v=>v[0].toUpperCase()+v.slice(1)).join(' ')
const kind=id=>id==='river-valley-classic'?'generated':id==='blank-city-canvas'?'blank':id==='four-river-crossings'?'river':id==='balanced-two-townships'||id==='twelve-boroughs'?'balanced':'fixed'
const choice=(key,label,values)=>({key,label,kind:'choice',values:[...values]})
const int=(key,label,min,max,extra={})=>({key,label,kind:'integer',min,max,...extra})
function descriptor(id,s){
 const k=kind(id)
 if(k==='fixed')return {id,configurable:false,defaults:{},fields:[],note:'Curated geometry and objectives stay fixed. Load this starter and edit its actual scenario document.'}
 const fields=[
  choice('size','Map size',SIZE_KEYS),int('seatCount','Seats',2,MAX_SEATS),
  int('humanCount','Human slots',1,MAX_SEATS,{maxFrom:'seatCount'}),
  int('seed','Map seed',0,0x7ffffffe)
 ]
 const defaults={size:s.template.size,seatCount:s.seats.length,humanCount:scenarioHumans(s),seed:s.template.seed}
 if(k==='generated'){fields.unshift(choice('map','Generated map',MAP_KEYS));defaults.map=s.template.map}
 if(k==='blank'||k==='balanced'){fields.push(choice('layout','Start layout',['auto','grid','ring']));defaults.layout='auto'}
 if(k==='river'||k==='balanced'){
  fields.push(choice('resourceStock','Authored deposit stock',Object.keys(stockLevels)),choice('startWorkers','Workers per start',workerChoices))
  defaults.resourceStock='standard';defaults.startWorkers=2
 }
 return {id,configurable:true,defaults,fields,note:k==='generated'?'Existing generated map and normal starter kit.':k==='river'?'Hand-painted river scales to the map with two wide dry crossings and balanced bank starts.':k==='blank'?'Blank land with mandatory HQ and starting oil only.':'Equal authored deposits, one home and selected worker count per start.'}
}
export function scenarioTemplateOptions(id){return descriptor(id,scenarioTemplate(id).scenario)}
function parse(input){
 let values
 if(typeof input==='string'){
  if(Buffer.byteLength(input,'utf8')>MAX_PARAMETERS_BYTES)fail('Template parameters exceed 2 KiB.')
  try{values=JSON.parse(input)}catch{fail('Invalid template parameter JSON.')}
  noDuplicateKeys(input)
 }else{
  if(!plain(input))fail('Template parameters must be a JSON object.')
  // Only scalar data properties are a valid parameter object. In particular
  // do not invoke an object's toJSON or accessor as part of the byte bound.
  for(const key of Reflect.ownKeys(input)){
   const d=Object.getOwnPropertyDescriptor(input,key)
   if(typeof key!=='string'||!Object.hasOwn(d,'value')||!d.enumerable||!['string','number'].includes(typeof d.value))fail('Template parameters must contain plain scalar strings or numbers.')
  }
  const encoded=JSON.stringify(input)
  if(Buffer.byteLength(encoded,'utf8')>MAX_PARAMETERS_BYTES)fail('Template parameters exceed 2 KiB or are not JSON.')
  values=input
 }
 if(!plain(values))fail('Template parameters must be a JSON object.')
 return values
}
function resolved(options,raw){
 const fields=new Map(options.fields.map(f=>[f.key,f])),p={...options.defaults}
 for(const [key,value] of Object.entries(raw)){
  const field=fields.get(key);if(!field)fail('Parameter '+key.slice(0,60)+' is unavailable for this template.')
  if(field.kind==='choice'?!field.values.includes(value):!Number.isInteger(value)||value<field.min||value>field.max)fail('Invalid '+field.label+'.')
  p[key]=value
 }
 if(!options.configurable)return p
 // A changed seat count with omitted human slots follows the original
 // all-human customizable starters. Explicit human count is never clamped.
 if(Object.hasOwn(raw,'seatCount')&&!Object.hasOwn(raw,'humanCount'))p.humanCount=p.seatCount
 if(p.humanCount>p.seatCount)fail('Human slots cannot exceed the configured seat count.')
 return p
}
const gridRows={2:[1,1],3:[2,1],4:[2,2],5:[2,1,2],6:[3,3],7:[2,3,2],8:[3,2,3],9:[3,3,3],10:[3,4,3],11:[4,3,4],12:[4,4,4]}
const axis=(n,count,i,margin=32)=>count===1?Math.round((n-1)/2):Math.round(margin+(n-1-2*margin)*i/(count-1))
function gridStarts(n,count){
 if(count===2)return [[32,32],[n-33,n-33]]
 const rows=gridRows[count],points=[]
 for(const [row,k] of rows.entries())for(let col=0;col<k;col++)points.push([axis(n,k,col),axis(n,rows.length,row)])
 return points
}
function ringStarts(n,count){
 const center=(n-1)/2,radius=center-24
 // Fixed orientation, quantize to integer tiles with a small tie margin to
 // keep near-half values stable. Exact canonical bytes are subsequently hashed.
 return Array.from({length:count},(_,i)=>{
  const angle=-Math.PI/2+2*Math.PI*i/count
  return [Math.round(center+radius*Math.cos(angle)+1e-8),Math.round(center+radius*Math.sin(angle)+1e-8)]
 })
}
function riverShape(n,count){
 const width=2*Math.round(n*10/224),x=Math.floor((n-width)/2),outer=32,inner=x-20
 const left=bank(Math.ceil(count/2)),right=bank(Math.floor(count/2)).map(([x,y])=>[n-1-x,y])
 function bank(k){
  const rows=k<=3?Array(k).fill(1):k===4?[2,2]:k===5?[2,1,2]:[2,2,2],out=[]
  for(const [j,columns] of rows.entries())for(let col=0;col<columns;col++)out.push([columns===1?outer:col===0?outer:inner,axis(n,rows.length,j)])
  return out
 }
 const starts=[]
 for(let i=0;i<Math.max(left.length,right.length);i++){if(left[i])starts.push(left[i]);if(right[i])starts.push(right[i])}
 const terrain=[],a=Math.round(n*60/224),b=Math.round(n*80/224),c=Math.round(n*146/224),d=Math.round(n*166/224)
 for(let y=1;y<n-1;y++)if(!(y>=a&&y<b)&&!(y>=c&&y<d))terrain.push([x,y,width,'water'])
 return {starts,terrain}
}
function legalStarts(starts,n){
 for(const [i,[x,y]] of starts.entries()){
  if(x<18||x>n-19||y<18||y>n-19)fail('Configured start is too close to the map boundary. Choose a larger size.')
  for(let j=0;j<i;j++)if(Math.hypot(x-starts[j][0],y-starts[j][1])<32)fail('Configured starts need 32 tiles of separation. Choose a larger size or a different layout.')
 }
}
function layCivilianStarts(s,p){
 s.resources=[];s.sites=[];s.units=[]
 const amounts=stockLevels[p.resourceStock]
 for(const [seat,v] of s.seats.entries()){
  const [x,y]=v.start
  s.resources.push([x+8,y+8,'food',amounts[0]],[x-8,y+8,'timber',amounts[1]],[x+8,y,'steel',amounts[2]])
  s.sites.push([seat,'home',x-6,y-4])
  for(let j=0;j<p.startWorkers;j++)s.units.push([seat,'worker',x+2+j%4,y+5+Math.floor(j/4),...s.version>=3?[null]:[]])
 }
}
export function configureScenarioTemplate(id,input){
 const base=scenarioTemplate(id),options=descriptor(id,base.scenario),p=resolved(options,parse(input))
 if(Object.keys(options.defaults).every(k=>p[k]===options.defaults[k]))return {...base,parameters:p,baseTemplateHash:base.hash}
 const s=structuredClone(base.scenario),k=kind(id),old=s.seats,geometryChanged=p.size!==options.defaults.size||p.seatCount!==options.defaults.seatCount
 s.template.size=p.size;s.template.seed=p.seed
 if(k==='generated'){
  if(p.map!==s.template.map)s.name='Generated '+title(p.map)
  s.template.map=p.map
 }
 s.seats=Array.from({length:p.seatCount},(_,i)=>{
  const seat=old[i]??{civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:0,color:i,bot:false,stock:null,era:null,...s.version>=2?{start:null}:{}}
  return {...seat,bot:i>=p.humanCount}
 })
 const n=mapEdge({map:MAP_KEYS.indexOf(s.template.map),size:SIZE_KEYS.indexOf(s.template.size),players:s.seats})
 if(k!=='generated'){
  const remake=geometryChanged||p.layout&&p.layout!=='auto'
  if(remake){
   let starts
   if(k==='river'){const shape=riverShape(n,p.seatCount);starts=shape.starts;s.terrain=shape.terrain}
   else starts=p.layout==='ring'?ringStarts(n,p.seatCount):gridStarts(n,p.seatCount)
   legalStarts(starts,n)
   s.seats.forEach((seat,i)=>{seat.start=starts[i]})
  }
  if(k==='balanced'||k==='river'){
   // Existing default row anchors and bytes remain the same if only human
   // count or seed changes. Rebuild authored assets if layout/stock/workers
   // actually changed, using exact portable approved civilian row shapes.
   if(remake||p.resourceStock!==options.defaults.resourceStock||p.startWorkers!==options.defaults.startWorkers)layCivilianStarts(s,p)
   if(geometryChanged){
    if(id==='four-river-crossings'){if(p.seatCount!==options.defaults.seatCount)s.name='River crossings for '+p.seatCount;s.description=p.seatCount+' townships on a '+title(p.size)+' river map with broad land crossings.'}
    else if(id==='twelve-boroughs'){if(p.seatCount!==options.defaults.seatCount)s.name=p.seatCount+' balanced boroughs';s.description=p.seatCount+' balanced civilian openings on a '+title(p.size)+' map.'}
    else {if(p.seatCount!==options.defaults.seatCount)s.name='Balanced '+p.seatCount+' townships';s.description=p.seatCount+' equivalent civilian beginnings on a '+title(p.size)+' map.'}
   }
  }
 }
 return {...canonicalScenario(s),parameters:p,baseTemplateHash:base.hash}
}
