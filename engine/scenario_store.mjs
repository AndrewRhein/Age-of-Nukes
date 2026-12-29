// Portable scenario files are explicitly imported into the game's own
// cache, by content hash. No arbitrary path supplied by a lobby or file.
import {readFileSync,writeFileSync,lstatSync,mkdirSync,renameSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {canonicalScenario,MAX_BYTES} from './scenario_data.mjs'
const HASH=/^[a-f0-9]{64}$/
export function scenarioStore(home){
 const memory=new Map(),dir=home?join(home,'scenario-cache'):null
 function remember(value){
  memory.delete(value.hash);memory.set(value.hash,value)
  while(memory.size>32)memory.delete(memory.keys().next().value)
  return value
 }
 function get(hash){
  if(typeof hash!=='string'||!HASH.test(hash))return null
  const found=memory.get(hash)
  if(found)return remember(found)
  if(!dir)return null
  try{
   const file=join(dir,hash+'.json')
   if(!lstatSync(dir).isDirectory())return null
   const info=lstatSync(file);if(!info.isFile()||info.size>MAX_BYTES)return null
   const value=canonicalScenario(readFileSync(file,'utf8'))
   return value.hash===hash?remember(value):null
  }catch{return null}
 }
 function put(value){
  // The caller has already checked geometry in the actual World.
  const checked=canonicalScenario(value.canonical)
  if(checked.hash!==value.hash)throw Error('Scenario changed while importing.')
  if(dir&&!get(checked.hash)){
   mkdirSync(dir,{recursive:true})
   if(!lstatSync(dir).isDirectory())throw Error('Scenario cache is not a directory.')
   const file=join(dir,checked.hash+'.json'),temp=join(dir,randomUUID()+'.tmp')
   try{writeFileSync(temp,checked.canonical,{flag:'wx'});renameSync(temp,file)}
   catch(e){try{rmSync(temp,{force:true})}catch{};throw Error('Could not save the imported scenario: '+e.message)}
  }
  return remember(checked)
 }
 return {get,put}
}
