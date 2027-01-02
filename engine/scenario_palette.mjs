// Authoritative existing-game placement palette. It exposes names, legal
// footprint, grouping and population/era metadata only, not weapon stats,
// orders, targeting, equipment modifications or simulation behavior.
import {VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7,CIVILIAN_SITES,CIVILIAN_UNITS,ROSTER_SITES,ROSTER_UNITS,V4_SITES,V4_UNITS,BERTH_UNITS,civIndex} from './scenario_data.mjs'
import {types} from './roster.mjs'
import {label,offered,spec} from './doctrine.mjs'
import {nationLimits,unavailable} from './rules.mjs'
import {fixed,capacity} from './airfields.mjs'

export function scenarioPalette(version,civ,era){
 if(![VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7].includes(version))throw Error('Unsupported scenario palette version.')
 const id=civIndex(civ)
 if(id<0)throw Error('Choose an installed civilization for the palette.')
 if(!Number.isInteger(era)||era<0||era>3)throw Error('Palette era must be 0–3.')
 const p={civ:id,era:Math.min(era,2),limits:nationLimits(id),tech:{},sites:{}}
 const common=k=>{
  const d=types[k],own=spec(p,k)
  const reason=!offered(id,k)||unavailable(p,d)?'Unavailable to this nation':(d.age||0)>p.era?'Requires a later starting era':null
  return {id:k,name:label(id,k),category:d.category,age:d.age||0,limit:own.limit||null,available:!reason,reason,
   requiresSite:d.requires?label(id,d.requires):null,requiresResearch:d.study?label(id,d.study):null}
 }
 const sites=(version>=VERSION4?V4_SITES:version===VERSION3?ROSTER_SITES:CIVILIAN_SITES).map(k=>{
  const d=types[k]
  if(!d?.b||d.tech)throw Error('Invalid existing site palette entry.')
  return {...common(k),footprint:[d.span||d.size,d.size],surface:!!d.surface,
   terrain:k==='oil'?'oil-field':k==='bridge'?'water-crossing':d.shore?'shore':'land',...version>=VERSION4?{turnAllowed:k==='airport'}:{}}
 })
 const units=(version>=VERSION4?V4_UNITS:version===VERSION3?ROSTER_UNITS:CIVILIAN_UNITS).filter(k=>!types[k].retired).map(k=>{
  const d=types[k]
  if(!d||d.b||d.tech||d.air||d.transient)throw Error('Invalid existing unit palette entry.')
  return {...common(k),pop:d.pop||1,squadSize:d.squad||0,requiresGroup:!!d.squad,terrain:d.sea?(version>=VERSION4?'deep-water':'water'):'land',
   spacing:d.sea?version>=VERSION4?(d.large?6:5):4:d.armor?3:1}
 })
 const result={version,sites,units,limitations:version>=VERSION3?
  [version>=VERSION4?'Only the listed existing roster IDs may be authored.':'Only the listed ordinary ground roster and existing civilian transport units may be authored.',
   version>=VERSION4?'Ordinary naval units require deep-water clearance; listed aircraft start ready inside an owned airport or at their owned transport helipad. Strategic, transient, special deployment objects and complex gate/pipe/runway layouts are excluded.':'Aircraft, most naval units, strategic/transient/special deployment assets, heroes and complex gate/airfield/pipe/runway layouts are not supported.',
   'Squad members share one explicit group ID and must start together on reachable tiles; no weapon stats or orders can be authored.']:
  ['Version 2 places civilian opening assets only.']}
 if(version>=VERSION4)result.berths=BERTH_UNITS.map(k=>{
  const d=types[k],facility=d.facility
  if(!d?.air||!(facility==='airport'&&fixed(k)||facility==='heliport'&&k==='lift'))throw Error('Invalid ordinary berth palette entry.')
  return {...common(k),facility,capacity:facility==='airport'?capacity(facility):1,pop:d.pop||1,state:facility==='airport'?'inside-ready':'at-helipad'}
 })
 return result
}
