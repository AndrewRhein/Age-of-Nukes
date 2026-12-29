// Optional local civilian freight research. A route's actual Steel load is
// still acquired only at a genuine partner-terminal pickup and delivered
// only on its ordinary return. No movement, weapon, port docking or market
// transaction rules change.
import {municipalRoom} from './municipal.mjs'
export const FREIGHT_STUDIES=Object.freeze(['roadFreight','oceanManifests'])
export const freightResearchRoom=municipalRoom
export const freightStudyKind=k=>k==='roadFreight'?'trade':k==='oceanManifests'?'cargo':null
export const freightBonus=(w,p,kind)=>freightResearchRoom(w.room)&&(kind==='trade'&&p.tech.roadFreight||kind==='cargo'&&p.tech.oceanManifests)?0.15:0
export function addFreightResearch(types){
 for(const [k,name,facility,age,time,cost,medium] of [
  ['roadFreight','Road Freight Standards','market',1,18,[120,100,80,0,100],'trade trucks'],
  ['oceanManifests','Ocean Manifests','port',2,22,[150,140,100,0,120],'container vessels']
 ]){
  types[k]={k,name,tech:true,freightResearch:true,facility,age,time,cost,effect:'+15% of base freight value',desc:'New successful pickups by civilian '+medium+' add 15% of the base route value, rounded to whole Steel. National trade bonus is additive, not multiplied. Already loaded cargo is unchanged; only a completed return delivers Steel. No movement, market price or fishing change.'}
  types[facility].train.push(k)
 }
}
