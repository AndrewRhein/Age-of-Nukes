// Godot's import of the art, redoing only the pictures and sounds that changed.
// Godot keeps its converted files in .godot/imported. This keeps a list of what
// each was made from: the source file, its .import settings, project.godot and
// the Godot version. Before the import it deletes every converted file whose
// list entry no longer matches, so Godot has to make it again, and everything
// else in .godot, so nothing but the converted art outlives a build.
//
//   node tools/import_art.mjs            BAKE_FRESH=1 imports everything
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync} from 'node:child_process'
const HOME='.godot',IMPORTED=HOME+'/imported',LIST=HOME+'/kept-imports.json'
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const base=createHash('sha256').update(execFileSync('godot',['--headless','--version'])).update(fs.readFileSync('project.godot')).digest('hex')
// Every file with import settings: what it is made from and what it becomes.
function sources(){
 const out={}
 for(const f of fs.readdirSync('.',{recursive:true})){
  if(!f.endsWith('.import')||f.split(path.sep).some(d=>d.startsWith('.')||d==='node_modules'))continue
  const text=fs.readFileSync(f,'utf8'),source=f.slice(0,-7),made=text.match(/^dest_files=(\[.*\])$/m)
  if(!fs.existsSync(source)||!made)continue
  out[source]={from:sha(source)+' '+sha(f),to:JSON.parse(made[1]).map(p=>p.replace('res://',''))}
 }
 return out
}
const now=sources()
let kept={}
try{const list=JSON.parse(fs.readFileSync(LIST,'utf8'));if(list.base===base&&!process.env.BAKE_FRESH)kept=list.art}catch{}
const keep=new Set(),whole=s=>s.to.length&&s.to.every((p,i)=>fs.existsSync(p)&&sha(p)===kept[s.name].made[i])
let same=0
for(const [name,s] of Object.entries(now)){
 if(kept[name]?.from!==s.from||kept[name].to.join()!==s.to.join()||!whole({...s,name}))continue
 same++
 for(const p of s.to){keep.add(p);keep.add(p.replace(/-([0-9a-f]{32})\..*$/,'-$1.md5'))}
}
if(fs.existsSync(HOME))for(const f of fs.readdirSync(HOME))if(f!=='imported')fs.rmSync(HOME+'/'+f,{recursive:true})
if(fs.existsSync(IMPORTED))for(const f of fs.readdirSync(IMPORTED))if(!keep.has(IMPORTED+'/'+f))fs.rmSync(IMPORTED+'/'+f)
console.log('Art to import: '+(Object.keys(now).length-same)+' changed, '+same+' kept')
const run=spawnSync('godot',['--headless','--import'],{stdio:'inherit'})
if(run.status)process.exit(run.status||1)
const after=sources(),art={}
for(const [name,s] of Object.entries(after)){
 for(const p of s.to)if(!fs.existsSync(p)){console.error('Not imported: '+name);process.exit(1)}
 art[name]={...s,made:s.to.map(sha)}
}
fs.writeFileSync(LIST,JSON.stringify({base,art}))
