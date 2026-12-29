// Enumerate only visible project import sidecars. Prune hidden folders
// before descending: scenario QA creates/deletes .scenario-* directories,
// and .godot and node_modules are never source assets.
import fs from 'node:fs'
import path from 'node:path'
export function* importSidecars(root='.',read=fs.readdirSync){
 function* walk(dir,relative){
  for(const entry of read(dir,{withFileTypes:true})){
   if(entry.name.startsWith('.')||entry.name==='node_modules')continue
   const next=path.join(relative,entry.name)
   if(entry.isDirectory())yield* walk(path.join(dir,entry.name),next)
   else if(entry.isFile()&&entry.name.endsWith('.import'))yield next
  }
 }
 yield* walk(root,'')
}
