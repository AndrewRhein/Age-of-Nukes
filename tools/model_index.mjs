// Lists every 3D model in the repository, gives each one a stable ID and
// records which game roles use it. Writes data/models.json for the in-game
// Model library. `node tools/bake.mjs` runs this after every bake; run it
// alone with `node tools/model_index.mjs` from the repository root.
//
// IDs come from the folder and the file's number, so they never change when
// other models are added:
//   G-002  vehicle-models/ground-vehicles/02-*.js
//   V-021  vehicle-models/vehicles/21-*.js (aircraft and infantry)
//   B-091  vehicle-models/buildings-us/vehicles/91-*.js
//   S-mill vehicle-models/building-standard/buildings/mill.js (one per registered
//          building, named by its id; construction and wreck states belong to it)
//   N-001  vehicle-models/navies/vehicles/01-*.js (warships and boats of 19 countries)
//   R-001  vehicle-models/projectiles/vehicles/01-*.js (rounds, rockets, missiles, bombs)
//   C-001  vehicle-models/civilians/vehicles/01-*.js (workers, civil vehicles and boats)
//   RU-001 vehicle-models/russia/vehicles/01-*.js (units of one nation)
//   RU-mill vehicle-models/building-standard/russia/mill.js (its buildings)
//   FR-001, FR-mill  the same for France
//   IL-001, IL-mill  the same for Israel
//   IR-001, IR-mill  the same for Iran
//   CN-001, CN-mill  the same for China
//   JP-001, JP-mill  the same for Japan
//   DE-001, DE-mill  the same for Germany
//   GB-001, GB-mill  the same for the United Kingdom
//   X-001  vehicle-models/special/vehicles/01-*.js (units only one or two nations can build)
//   P-001  models built in code, with no model file (table below)
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'

const FOLDERS=[
 {dir:'ground-vehicles',prefix:'G'},
 {dir:'vehicles',prefix:'V'},
 {dir:'buildings-us/vehicles',prefix:'B'},
 {dir:'navies/vehicles',prefix:'N'},
 {dir:'projectiles/vehicles',prefix:'R'},
 {dir:'civilians/vehicles',prefix:'C'},
 {dir:'russia/vehicles',prefix:'RU'},
 {dir:'france/vehicles',prefix:'FR'},
 {dir:'israel/vehicles',prefix:'IL'},
 {dir:'iran/vehicles',prefix:'IR'},
 {dir:'china/vehicles',prefix:'CN'},
 {dir:'japan/vehicles',prefix:'JP'},
 {dir:'germany/vehicles',prefix:'DE'},
 {dir:'united-kingdom/vehicles',prefix:'GB'},
 {dir:'special/vehicles',prefix:'X'},
]

// Models built in code. Keep these numbers when adding to the list.
const PROCEDURAL=[
 // Neutral animals and their den, with several coats or shapes each.
 ['P-025','horse','Wild horse','tools/wildlife.mjs'],
 ['P-026','cow','Wild cow','tools/wildlife.mjs'],
 ['P-027','wolf','Gray wolf','tools/wildlife.mjs'],
 ['P-028','cave','Wolf den','tools/wildlife.mjs'],
 ['P-001','ship','Arleigh Burke-class destroyer','tools/models.js'],
 ['P-002','worker','Civilian worker','tools/models.js'],
 ['P-003','fpv','FPV one-way drone','tools/kit.mjs'],
 // P-004 and P-005 retired. The submarine roles use N-038 and N-004.
 ['P-006','pipe','Pipeline joint and links','tools/kit.mjs'],
 // P-007 and P-008 retired. Freight uses the civilian semi C-030 and ship C-048.
 ['P-009','tank','M1A2 Abrams (legacy)','tools/models.js'],
 ['P-010','bradley','M2 Bradley (legacy)','tools/models.js'],
 ['P-011','arty','M109A7 Paladin (legacy)','tools/models.js'],
 ['P-012','humvee','M1151 Humvee (legacy)','tools/models.js'],
 ['P-013','jet','F-16C Fighting Falcon (legacy)','tools/models.js'],
 ['P-014','apache','AH-64D Apache (legacy)','tools/models.js'],
 ['P-015','rifle','Rifleman, M4A1 (legacy)','tools/models.js'],
 ['P-016','rocket','Javelin team (legacy)','tools/models.js'],
 ['P-017','home','House (legacy)','tools/models.js'],
 ['P-018','farm','Barn (legacy)','tools/models.js'],
 ['P-019','hq','Headquarters (legacy)','tools/models.js'],
 ['P-020','mill','Tank factory (legacy)','tools/models.js'],
 ['P-021','airport','Aircraft hangar (legacy)','tools/models.js'],
 ['P-022','port','Naval yard (legacy)','tools/models.js'],
 ['P-023','lab','Radar station (legacy)','tools/models.js'],
 ['P-024','kit-dog','Scout dog (placeholder)','tools/kit.mjs'],
]

// Pieces whose catalog entry names only the first model. Mirrors the
// variants in vehicle-models/building-standard/bake/bake.cjs.
const S='building-standard/'
const EXTRA_PIECES={
 wall:[[S+'wall-corner','corner piece']],
 reinforced:[[S+'reinforced-corner','corner piece']],
 gate:[[S+'wall-gate-open','gate in a wall, open'],[S+'gate','gate in a reinforced wall'],[S+'gate-open','gate in a reinforced wall, open']],
 road:[[S+'road-x','road across']],
 bridge:[[S+'bridge-x','bridge across']],
 silo:[['icbm-minuteman','launched missile']],
}

const field=(head,key)=>{
 const m=head.match(new RegExp('\\b'+key+'\\s*:\\s*([\'"`])((?:\\\\.|(?!\\1).)*)\\1'))
 return m?m[2].replace(/\\(.)/g,'$1'):''
}

// Buildings of one nation: folder in building-standard, id prefix.
const NATIONS=[{dir:'russia',ids:'ru-',prefix:'RU'},{dir:'france',ids:'fr-',prefix:'FR'},{dir:'israel',ids:'il-',prefix:'IL'},{dir:'iran',ids:'ir-',prefix:'IR'},{dir:'china',ids:'cn-',prefix:'CN'},{dir:'japan',ids:'jp-',prefix:'JP'},{dir:'germany',ids:'de-',prefix:'DE'},{dir:'uk',ids:'gb-',prefix:'GB'}]

// Unique units of single nations (engine/national_units.mjs) sit outside the number ranges.
const UNIQUE={Aircraft:/us-(growler|ac130)|gb-harrier|jp-us2|fr-super-etendard|il-harop/,Ship:/type212a|gb-type45|railgun-ship|fr-mistral|ru-ekranoplan|cn-militia/,Infantry:/gb-gurkha|legion-pioneer/}
function category(prefix,num,slug){
 for(const [kind,test] of Object.entries(UNIQUE))if(test.test(slug))return kind
 if(num>90&&['CN','JP','RU','FR','IL','IR'].includes(prefix)||prefix==='DE'||prefix==='GB')return 'Ground vehicle'
 if(prefix==='X')return num===1?'Aircraft':'Ground vehicle'
 if(prefix==='CN'||prefix==='JP')return num<20?'Ground vehicle':num<40?'Aircraft':num<60||num===66||num===67?'Ship':num<65?'Civilian':num<70?'Ground vehicle':'Infantry'
 if(['RU','FR','IL','IR'].includes(prefix))return num<20?({18:'Ship',19:'Ship'}[num]||'Ground vehicle'):num<40?'Aircraft':num<60?'Ship':num<80?'Infantry':'Civilian'
 if(prefix==='G')return num>=32?'Artillery':num>=24?'Ship':'Ground vehicle'
 if(prefix==='V'&&slug.startsWith('leader-'))return 'World leader'
 if(prefix==='V')return num>=71?'Infantry':'Aircraft'
 if(prefix==='N')return 'Ship'
 if(prefix==='R')return 'Projectile'
 if(prefix==='C')return 'Civilian'
 return slug.startsWith('icbm-')?'Missile':'Building'
}

// Building-standard files register one or more buildings by id, each with
// optional `<id>--<stage>` states that are part of the same model.
function scanStandard(root,own){
 const out=[],dir='vehicle-models/building-standard/'+(own?.dir||'buildings')
 if(!fs.existsSync(root+dir))return out
 for(const file of fs.readdirSync(root+dir).filter(f=>f.endsWith('.js')).sort()){
  const src=fs.readFileSync(root+dir+'/'+file,'utf8')
  for(const at of [...src.matchAll(/registerBuilding\(\{/g)].map(m=>m.index)){
   const head=src.slice(at,at+600),id=field(head,'id')
   if(!id)continue
   out.push({id:own?own.prefix+'-'+id.slice(own.ids.length):'S-'+id,slug:S+id,modelId:S+id,name:field(head,'name')||id,nation:'',role:field(head,'role')||(own?'Building':''),
    category:'Building',file:dir+'/'+file,procedural:false,uses:[]})
  }
 }
 return out
}

function scan(root){
 const out=[]
 for(const {dir,prefix} of FOLDERS){
  const path=root+'vehicle-models/'+dir
  if(!fs.existsSync(path))continue
  for(const file of fs.readdirSync(path).filter(f=>/^\d+-.*\.js$/.test(f))){
   const num=parseInt(file)
   const src=fs.readFileSync(path+'/'+file,'utf8')
   const start=src.indexOf('registerVehicle(')
   const head=start<0?'':src.slice(start,src.indexOf('build',start)>0?src.indexOf('build',start):start+600)
   const slug=file.replace(/^\d+-/,'').slice(0,-3)
   out.push({id:prefix+'-'+String(num).padStart(3,'0'),slug,
    modelId:field(head,'id'),name:field(head,'name')||field(src,'name')||file.slice(0,-3),nation:field(head,'nation'),
    role:field(head,'role')||field(src,'role'),category:category(prefix,num,slug),file:'vehicle-models/'+dir+'/'+file,procedural:false,uses:[]})
  }
 }
 return out
}

export function buildModelIndex(atlas,root=''){
 const {catalog,types}=atlas
 const models=[...scan(root),...scanStandard(root),...NATIONS.flatMap(n=>scanStandard(root,n))]
 for(const [id,key,name,file] of PROCEDURAL)
  models.push({id,slug:key,modelId:key,name,nation:'',role:'Built in code',category:'Procedural',file,procedural:true,uses:[]})
 // A file is found by its file name or by the id inside it.
 const byName=new Map()
 for(const m of models)if(!m.procedural)for(const n of [m.slug,m.modelId,m.file.split('/')[1]+'/'+m.slug])if(n&&!byName.has(n))byName.set(n,m)
 const procedural=new Map(models.filter(m=>m.procedural).map(m=>[m.slug,m]))
 const label=k=>types[k]?.name||k
 // Uses by one nation name it and the portrait sheet they read.
 let own={}
 const use=(m,k,as,skin=-1,portrait=-1)=>{
  if(!m||m.uses.some(u=>u.key===k&&u.as===as&&u.nation===own.nation))return
  m.uses.push({key:k,name:label(k),as,skin,portrait,...own})
 }
 const unmatched=[]
 const roles=(catalog,prefix='')=>{
 for(const [k,entry] of Object.entries(catalog)){
  let found=false
  if(entry.skins){
   entry.skins.forEach((s,i)=>{
    const m=s.neutral?procedural.get(k):byName.get(s.source)
    if(m){use(m,k,'style '+(i+1)+' of '+entry.skins.length,i,s.portrait??-1);found=true}
    else unmatched.push(k+': '+s.source)
   })
  }else if(entry.source==='kit'||!entry.kit){
   const m=procedural.get(k)
   if(m){use(m,k,'model',-1,entry.portrait??-1);found=true}
  }else{
   const m=byName.get(entry.source)||procedural.get(entry.source)
   if(m){use(m,k,'model',-1,entry.portrait??-1);found=true}
  }
  for(const [slug,as] of EXTRA_PIECES[k]||[])use(byName.get(slug.startsWith(S)?S+prefix+slug.slice(S.length):prefix?'':slug),k,as,-1,entry.portrait??-1)
  if(!found&&!entry.skins)unmatched.push(k+': '+(entry.source||'no source'))
 }
 // Workers show several civilian trades. Rounds in flight have no game type.
 for(const [i,look] of (catalog.worker?.looks||[]).entries())if(i)use(byName.get(look.source),'worker','trade '+(i+1)+' of '+catalog.worker.looks.length,-1,-1)
 }
 roles(catalog)
 for(const n of atlas.nations||[]){
  own={nation:n.nation,shared:'shared-'+n.key}
  roles(n.catalog,NATIONS.find(x=>x.dir===n.key)?.ids||'')
 }
 own={}
 for(const [k,round] of Object.entries(atlas.rounds||{})){
  const m=models.find(x=>x.file===round.file)
  if(m)m.uses.push({key:'round:'+k,name:'Round in flight',as:'model',skin:-1,portrait:-1})
  else unmatched.push('round '+k)
 }
 // Types without a model of their own borrow another type's model.
 for(const [k,d] of Object.entries(types)){
  if(d.tech||catalog[k]||!catalog[d.art])continue
  for(const m of models)if(m.uses.some(u=>u.key===d.art&&u.skin<1))use(m,k,'shares the '+label(d.art)+' model')
 }
 const ids=new Set()
 for(const m of models){
  if(ids.has(m.id))throw Error('Duplicate model ID '+m.id+' ('+m.file+')')
  ids.add(m.id)
 }
 const order={G:0,V:1,N:2,C:3,R:4,B:5,S:6,P:7,RU:8,FR:9,IL:10,IR:11,CN:12,JP:13,X:14},rank=m=>order[m.id.split('-')[0]]
 models.sort((a,b)=>rank(a)-rank(b)||a.id.localeCompare(b.id))
 const used=models.filter(m=>m.uses.length).length
 return {note:'Generated by tools/model_index.mjs. Do not edit by hand.',
  total:models.length,used,unused:models.length-used,unmatched,
  models:models.map(({slug,modelId,procedural,...m})=>({...m,used:m.uses.length>0,
   uses:m.uses.map(({category,...u})=>u)}))}
}

export function writeModelIndex(atlas,root=''){
 const index=buildModelIndex(atlas,root)
 // One model per line keeps diffs readable.
 const {models,...head}=index
 fs.writeFileSync(root+'data/models.json',JSON.stringify(head).slice(0,-1)+',"models":[\n'+
  models.map(m=>JSON.stringify(m)).join(',\n')+'\n]}\n')
 if(index.unmatched.length)console.warn('Model index: no file found for',index.unmatched.join(', '))
 console.log('Model index:',index.total,'models,',index.used,'used,',index.unused,'unused')
 return index
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const nations=fs.readdirSync('data').filter(f=>/^atlas-.*\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync('data/'+f,'utf8')))
 writeModelIndex({...JSON.parse(fs.readFileSync('data/atlas.json','utf8')),nations})
}
