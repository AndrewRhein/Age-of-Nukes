// Permanent local civilian progression. These are ordinary game research
// orders, not a combat/weapon upgrade, additional income or temporary power.
export const MUNICIPAL=Object.freeze(['sitePlanning','prefabrication','buildingCare'])
const SITE_KINDS=new Set(['home','flats','office','farm','field','lumber','mine','market','university'])
export const municipalSite=k=>SITE_KINDS.has(k)
export const municipalRoom=r=>!!r&&!r.code&&!r.city&&!r.front&&!r.stress&&!r.deathMatch&&!r.conquest&&!r.regicide&&!r.authored&&!r.scenario&&
 (r.mode==null||r.mode===0)&&['conquest','hq','time','prosperity'].includes(r.victory??'conquest')
export function addMunicipal(types){
 const list=[
  ['sitePlanning','Site Planning',1,18,[160,120,60,0,80],null,'+15% civilian construction labor','Workers advance eligible civilian home, apartment, office, farm, field, lumberyard, mine, market and University plans by 1.15 labor per tick. Temporary boosts use the larger value, not a product.'],
  ['prefabrication','Prefabrication',2,24,[220,160,110,0,140],'sitePlanning','+30% civilian construction labor','Replaces Site Planning: eligible civilian plans advance 1.30 labor per worker tick. No faster armed construction or added repair, cargo, tax or resources.'],
  ['buildingCare','Building Care',2,18,[120,90,90,0,100],'sitePlanning','+25% civilian repair labor','Workers repair damaged completed eligible civilian sites at 5 HP per labor tick instead of 4. Does not advance plans, restore demolished sites or affect armed facilities.']
 ]
 for(const [k,name,age,time,cost,study,effect,desc] of list){
  types[k]={k,name,tech:true,municipal:true,facility:'university',age,time,cost,...study?{study}:{},...k==='sitePlanning'?{steps:['sitePlanning','prefabrication']}:{},effect,desc}
  types.university.train.push(k)
 }
}
export const municipalLabor=(w,p,u,o)=>u.k==='worker'&&municipalSite(o.k)&&(p.tech.prefabrication||p.tech.sitePlanning)&&municipalRoom(w.room)?p.tech.prefabrication?1.3:1.15:1
export const municipalRepair=(w,p,u,o)=>u.k==='worker'&&municipalSite(o.k)&&!o.build&&!o.plan&&p.tech.buildingCare&&municipalRoom(w.room)?5:4
