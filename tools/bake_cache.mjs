// Reuses finished art. tools/bake.mjs bakes in units: the shared set and one per
// nation. Each unit keeps its finished files in .bake/<unit>/ with a list of
// everything it looked at while baking: every file and folder it read, every
// tool script it loaded, and every number it took from the unit types. When all
// of that is the same as last time the files are copied back instead of baked.
//
// The list is recorded, not written by hand, so nothing can be forgotten: a new
// model, a new script or a type's changed size all bake again on their own.
//
//   BAKE_FRESH=1 node tools/bake.mjs    ignore what was kept and bake it all
//
// Slow steps inside a unit (drawing a soldier's sheet, thinning a mesh) are kept
// one by one as well, so a changed tank does not draw every soldier again.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {registerHooks,syncBuiltinESMExports} from 'node:module'

// Leave space for each worker's meshes and image buffers. A container
// limit may be below host RAM. Node reports zero when no limit is known.
export function bakeWorkers(cores=os.availableParallelism(),ram=os.totalmem(),limit=process.constrainedMemory()){
 const memory=Math.min(ram,limit||Infinity)
 return Math.max(1,Math.min(cores+1,Math.floor(memory/3.5e9)))
}

const FORMAT=1,root=process.cwd(),STORE=path.join(root,'.bake')
// The real file functions. Node's own call each other through the shared object
// that is watched below, so those inner calls are let through.
let inner=0
const disk=Object.fromEntries(Object.entries(fs).filter(([,f])=>typeof f==='function').map(([name,f])=>[name,(...a)=>{inner++;try{return f(...a)}finally{inner--}}]))
const real={...fs}
export const sha=(...parts)=>{const h=createHash('sha256');for(const p of parts)h.update(p);return h.digest('hex')}
const fileSha=p=>{try{return sha(disk.readFileSync(path.join(root,p)))}catch(e){if(e.code==='ENOENT')return null;throw e}}
const listing=p=>{try{return sha(disk.readdirSync(path.join(root,p)).sort().join('\n'))}catch(e){if(e.code==='ENOENT')return null;throw e}}
// A path inside the repository, or null: installed packages are covered by the lock file.
const inside=p=>{
 if(p instanceof URL)p=fileURLToPath(p)
 if(typeof p!=='string')return null
 const r=path.relative(root,path.resolve(p))
 return r.startsWith('..')||path.isAbsolute(r)||r.split(path.sep).some(d=>d==='node_modules'||d==='.bake'||d==='.git')?null:r
}
// What a bake depends on besides the repository. Models with lettering are drawn
// with the machine's fonts.
function machine(){
 const fonts=[]
 for(const dir of ['/usr/share/fonts','/usr/local/share/fonts',path.join(os.homedir(),'.fonts'),path.join(os.homedir(),'.local/share/fonts')])
  if(disk.existsSync(dir))for(const f of disk.readdirSync(dir,{recursive:true,withFileTypes:true}))if(f.isFile())fonts.push(f.name+' '+disk.statSync(path.join(f.parentPath,f.name)).size)
 return sha(JSON.stringify([FORMAT,process.version,process.platform,process.arch,fonts.sort(),fileSha('vehicle-models/tools/package-lock.json')]))
}
const ABSENT='absent'
const value=v=>JSON.stringify(v)??String(v)
// Notes which types and which of their fields are read.
function watched(types,seen){
 return new Proxy(types,{
  get(all,k){
   const d=all[k]
   if(typeof k==='symbol')return d
   seen[k]??={}
   if(d===undefined){seen[k]=ABSENT;return d}
   if(typeof d!=='object')throw Error('A type is not a record: '+k)
   return new Proxy(d,{
    get(d,f){if(typeof f!=='symbol')seen[k][f]=value(d[f]);return d[f]},
    has(d,f){if(typeof f!=='symbol')seen[k][f]=value(d[f]);return f in d},
    ownKeys(d){for(const f in d)seen[k][f]=value(d[f]);seen[k]['*']=value(Object.keys(d));return Reflect.ownKeys(d)},
   })
  },
  has(all,k){if(typeof k!=='symbol'&&!(k in all))seen[k]=ABSENT;else seen[k]??={};return k in all},
  ownKeys(all){seen['*']=value(Object.keys(all));return Reflect.ownKeys(all)},
 })
}
// The first thing that differs from when the unit was kept, or null.
function changed(kept,types){
 if(kept.machine!==machine())return 'the bake machine or its packages'
 for(const [p,h] of Object.entries(kept.files))if(fileSha(p)!==h)return p
 for(const [p,h] of Object.entries(kept.folders))if(listing(p)!==h)return p+'/'
 for(const [p,was] of Object.entries(kept.exists))if(disk.existsSync(path.join(root,p))!==was)return p
 for(const [k,fields] of Object.entries(kept.types)){
  if(k==='*'){if(value(Object.keys(types))!==fields)return 'the list of types';continue}
  if(fields===ABSENT||!types[k]){if(fields===ABSENT&&!types[k])continue;return 'type '+k}
  for(const [f,v] of Object.entries(fields))if((f==='*'?value(Object.keys(types[k])):value(types[k][f]))!==v)return k+'.'+f
 }
 for(const [i,[,h]] of kept.outputs.entries())if(!disk.existsSync(path.join(STORE,kept.unit,'files',String(i)))||sha(disk.readFileSync(path.join(STORE,kept.unit,'files',String(i))))!==h)return 'a kept file was damaged'
 return null
}
let memory=null
// Keeps the result of one slow, pure step under the hash of all its inputs.
// `scripts` do the work: another version of one works anew.
export function remember(kind,scripts,inputs,work){
 if(!memory)return work()
 const key=kind+'-'+sha(...[...scripts.map(fileSha),machineKey??=machine(),...inputs].flatMap(x=>{const b=typeof x==='string'?Buffer.from(x):Buffer.from(x.buffer,x.byteOffset,x.byteLength);return [b.length+':',b]}))
 const at=path.join(memory.dir,key)
 memory.used.add(key)
 if(!memory.fresh&&disk.existsSync(at)){memory.hits++;return disk.readFileSync(at)}
 const out=work()
 memory.made++
 disk.writeFileSync(at,out)
 return out
}
let machineKey
// Runs `make(types)` for a unit, or puts back what it made last time.
export async function cached(unit,types,make){
 const dir=path.join(STORE,unit),list=path.join(dir,'kept.json'),fresh=!!process.env.BAKE_FRESH
 if(!fresh&&disk.existsSync(list)){
  const kept=JSON.parse(disk.readFileSync(list,'utf8')),why=changed(kept,types)
  if(!why){
   for(const [i,[p]] of kept.outputs.entries()){
    disk.mkdirSync(path.dirname(path.join(root,p)),{recursive:true})
    disk.copyFileSync(path.join(dir,'files',String(i)),path.join(root,p))
   }
   console.log('Reused '+unit+': '+kept.outputs.length+' files, nothing behind them changed')
   return
  }
  console.log('Baking '+unit+': '+why+' changed')
 }else console.log('Baking '+unit+(fresh?': fresh bake':': nothing kept yet'))
 const kept={unit,machine:machine(),files:{},folders:{},exists:{},types:{},outputs:[]},made=new Set()
 const file=p=>{if(!made.has(p))kept.files[p]??=fileSha(p)}
 for(const p of [fileURLToPath(import.meta.url),process.argv[1]])file(inside(p))
 // Tool scripts loaded from here on count as inputs. The game's own engine does
 // not: a bake takes its numbers through `types`. If a script reads the engine
 // itself after all, every engine script counts.
 const isEngine=url=>url?.startsWith('file:')&&inside(new URL(url))?.startsWith('engine'+path.sep)
 const hooks=registerHooks({
  resolve(name,context,next){
   const found=next(name,context)
   if(isEngine(found.url)&&!isEngine(context.parentURL))for(const f of disk.readdirSync(path.join(root,'engine')))if(f.endsWith('.mjs'))file(path.join('engine',f))
   return found
  },
  load(url,context,next){
   if(url.startsWith('file:')&&!isEngine(url)){const p=inside(new URL(url));if(p)file(p)}
   inner++
   try{return next(url,context)}finally{inner--}
  },
 })
 fs.readFileSync=(p,...rest)=>{const r=!inner&&inside(p);if(r)file(r);return disk.readFileSync(p,...rest)}
 fs.readdirSync=(p,...rest)=>{const r=inside(p);if(r)kept.folders[r]??=listing(r);return disk.readdirSync(p,...rest)}
 fs.existsSync=p=>{const r=inside(p);if(r&&!made.has(r))kept.exists[r]??=disk.existsSync(p);return disk.existsSync(p)}
 fs.writeFileSync=(p,...rest)=>{const r=inside(p);if(r)made.add(r);return disk.writeFileSync(p,...rest)}
 const others=['openSync','createReadStream','createWriteStream','readFile','readdir','copyFileSync','renameSync','appendFileSync','writeFile','opendirSync','cpSync']
 const patched=['readFileSync','readdirSync','existsSync','writeFileSync',...others]
 // Any other way to touch the repository would go unrecorded.
 for(const name of others)
  fs[name]=(p,...rest)=>{if(!inner&&inside(p))throw Error('bake_cache.mjs does not record fs.'+name);return real[name](p,...rest)}
 syncBuiltinESMExports()
 disk.mkdirSync(path.join(dir,'steps'),{recursive:true})
 disk.rmSync(list,{force:true})
 memory={dir:path.join(dir,'steps'),used:new Set(),fresh,hits:0,made:0}
 try{await make(watched(types,kept.types))}
 finally{for(const name of patched)fs[name]=real[name];syncBuiltinESMExports();hooks.deregister()}
 disk.rmSync(path.join(dir,'files'),{recursive:true,force:true})
 disk.mkdirSync(path.join(dir,'files'))
 for(const p of made){
  disk.copyFileSync(path.join(root,p),path.join(dir,'files',String(kept.outputs.length)))
  kept.outputs.push([p,fileSha(p)])
 }
 for(const f of disk.readdirSync(memory.dir))if(!memory.used.has(f))disk.rmSync(path.join(memory.dir,f))
 disk.writeFileSync(list,JSON.stringify(kept))
 console.log('Kept '+unit+': '+kept.outputs.length+' files; slow steps '+memory.made+' done, '+memory.hits+' reused')
 memory=null
}
