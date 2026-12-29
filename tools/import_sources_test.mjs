import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {importSidecars} from './import_sources.mjs'
const root=fs.mkdtempSync(path.join(os.tmpdir(),'aon-import-'))
try{
 for(const name of ['art/nested','civs/demo','.scenario-qa/guest1','.godot/imported','node_modules/demo','art/.temp'])fs.mkdirSync(path.join(root,name),{recursive:true})
 for(const name of ['art/test.png.import','art/nested/sound.wav.import','civs/demo/icon.png.import','.scenario-qa/guest1/bad.png.import','.godot/imported/cache.import','node_modules/demo/ignore.import','art/.temp/ignore.import','art/not-an-import.png'])fs.writeFileSync(path.join(root,name),'')
 const visits=[]
 const read=(dir,options)=>{
  visits.push(path.relative(root,dir))
  // Simulate the real transient QA tree being removed while import runs.
  if(dir===root){const rows=fs.readdirSync(dir,options);fs.rmSync(path.join(root,'.scenario-qa'),{recursive:true});return rows}
  return fs.readdirSync(dir,options)
 }
 assert.deepEqual([...importSidecars(root,read)].sort(),['art/nested/sound.wav.import','art/test.png.import','civs/demo/icon.png.import'])
 assert(visits.every(p=>!p.split(path.sep).some(x=>x.startsWith('.')||x==='node_modules')))
 console.log('Pass: visible import sources scanned while transient QA and cache directories are pruned')
}finally{fs.rmSync(root,{recursive:true,force:true})}
