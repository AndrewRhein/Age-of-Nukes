// QA-only reader for an actively publishing two-file checkpoint. The strict
// readCheckpoint used for restore/corruption assertions remains unchanged.
// A complete binary is renamed before match.json is written, so an observer
// can see missing/empty metadata or a newer binary during publication.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {deserialize} from 'node:v8'

export function completedCheckpointReader(client,prior,read=readFileSync){
 const metaPath=join(client.home,'match.json'),binPath=join(client.home,'match.bin')
 let sawComplete=false,lastTick=-1
 const pending=state=>({state,checkpoint:null})
 const parse=raw=>{
  const meta=JSON.parse(raw.toString('utf8')) // Nonempty malformed JSON is corruption, not pending.
  assert(meta&&Number.isSafeInteger(meta.tick)&&meta.tick>=0,'Invalid checkpoint metadata tick')
  for(const key of ['code','start','seat','scenarioHash'])assert.equal(meta[key],prior[key],'Checkpoint metadata identity '+key)
  return meta
 }
 const worldFor=bytes=>{
  const world=deserialize(bytes) // The binary is published atomically; decode errors are real failures.
  assert(world&&Number.isSafeInteger(world.tick)&&world.tick>=0,'Invalid saved World tick')
  for(const key of ['code','start','scenarioHash'])assert.equal(world.room?.[key],prior[key],'Saved World identity '+key)
  return world
 }
 return minimum=>{
  let first
  try{first=read(metaPath)}catch(e){
   if(e.code!=='ENOENT'||sawComplete)throw e
   // Initial publication may not have installed either file yet. If the
   // complete binary is already present, validate it before waiting.
   let bytes
   try{bytes=read(binPath)}catch(error){
    if(error.code==='ENOENT')return pending('initial checkpoint files absent')
    throw error
   }
   const world=worldFor(bytes)
   return pending('initial metadata absent; binary tick '+world.tick)
  }
  if(!first.length){
   const world=worldFor(read(binPath))
   return pending('metadata empty during publication; binary tick '+world.tick)
  }
  const meta=parse(first),bytes=read(binPath),world=worldFor(bytes)
  const second=read(metaPath)
  if(!second.length)return pending('metadata became empty while reading; binary tick '+world.tick)
  const after=parse(second)
  if(!first.equals(second)){
   assert(after.tick>=meta.tick,'Checkpoint metadata tick regressed during publication')
   return pending('metadata changed '+meta.tick+' -> '+after.tick+'; binary tick '+world.tick)
  }
  // Binary publication precedes metadata. A newer complete binary is a
  // possible in-progress pair; an older one is not a normal publication.
  assert(world.tick>=meta.tick,'Saved World tick predates checkpoint metadata')
  if(world.tick!==meta.tick)return pending('metadata tick '+meta.tick+'; newer binary tick '+world.tick)
  assert(!sawComplete||meta.tick>=lastTick,'Completed checkpoint tick regressed')
  sawComplete=true;lastTick=meta.tick
  if(meta.tick<minimum)return pending('complete checkpoint tick '+meta.tick+' below '+minimum)
  return {state:'complete checkpoint tick '+meta.tick,checkpoint:{meta,bytes}}
 }
}

export async function waitForCompletedCheckpoints(clients,priors,minimum,waitFor,label,timeout=30000){
 const readers=clients.map((client,i)=>completedCheckpointReader(client,priors[i]))
 let last=[]
 try{
  return await waitFor(()=>{
   const states=readers.map(reader=>reader(minimum))
   last=states.map((state,i)=>'peer '+i+': '+state.state)
   if(states.some(state=>!state.checkpoint))return false
   // These are the captured, verified pairs, not a second racy read.
   return states.map(state=>state.checkpoint)
  },label,timeout)
 }catch(e){
  if(e.message==='Timed out: '+label)throw Error(e.message+'; last '+last.join(' | '),{cause:e})
  throw e
 }
}
