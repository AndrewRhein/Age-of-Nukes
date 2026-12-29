import {spec,label,banned,doctrine,trait,structures} from './doctrine.mjs'
// Pure match rules. Stats are shared by class and epoch, independent of model choice.
// Later countries can lower a line's ceiling without copying a roster.
export const epochs=['1970s','2000s','Modern Day']
export const resources=['Food','Timber','Steel','Oil','Money']
export const MONEY=4
// The first available epoch for each equipment family. Base roster values
// correspond to the 2000s. Branches can be capped individually by country.
export const starts={
 rifle:0,mg:0,scout:0,rocket:0,mortar:0,manpad:1,sniper:1,
 lightTank:0,tank:0,heavyTank:1,destroyer:1,arty:0,mlrs:1,aa:0,
 humvee:1,lav:1,apc:1,boat:0,corvette:1,frigate:1,ship:1,
 fighter:1,jet:1,cas:1,bomber:1,apache:1
}
export const lines=Object.keys(starts)
// The armory took in the military research center and its requirements.
const requires={heavyTank:'armory',special:'armory',mlrs:'armory',sam:'armory',
 strikeDrone:'armory',awacs:'armory',missileSub:'armory',carrier:'airport',
 shipyard:'port',academy:'camp'}
const studies={missileSub:'sensors',strikeDrone:'sensors',sam:'sensors',special:'guns',battleship:'armorTech'}
export const tierKey=(k,i)=>k+'Tier'+(i+1)
export function tier(p,k){
 return p.tech[tierKey(k,2)]?2:p.tech[tierKey(k,1)]?1:starts[k]??0
}
export function setEpoch(p,i){
 p.era=i
 if(i>=1)p.tech.ind=true
 if(i>=2)p.tech.avi=true
 for(const k of lines)for(let n=starts[k]+1;n<=Math.min(i,p.limits[k]??2);n++)p.tech[tierKey(k,n)]=true
}
export function configureRoster(types){
 for(const [k,f] of Object.entries(requires))types[k].requires=f
 for(const [k,t] of Object.entries(studies))types[k].study=t
 for(const k of ['airport','heliport','lift','airlift'])types[k].age=1
 for(const k of lines){
  const d=types[k]
  d.age=starts[k]
  d.tiers=[.82,1,1.18].map(f=>({hp:Math.round(d.hp*f),damage:Math.round(d.damage*f*10)/10}))
  for(let n=d.age+1;n<3;n++){
   const key=tierKey(k,n),prev=d.tiers[n-1],v=d.tiers[n]
   types[key]={k:key,tech:true,line:k,tier:n,age:n,facility:d.facility,
    name:d.name+' · '+epochs[n],time:10+n*4,
    requires:n===2?'armory':null,
    desc:'All '+d.name.toLowerCase()+' units gain '+(v.hp-prev.hp)+' HP and '+(v.damage-prev.damage)+' attack.',
    cost:d.category==='Infantry'?[100*n,0,0,0,80*n]:[0,0,110*n,35*n,90*n]}
   types[d.facility].train.push(key)
  }
 }
}
// Permanent restrictions apply even when a starting era supplied the
// underlying tier flag. Temporary prerequisites do not reduce the roster.
export function unavailable(p,d){
 if(d.k==='silo'&&p.civ===2||banned(p.civ,d.k))return true
 if(d.tiers&&(p.limits[d.k]??2)<d.age)return true
 return !!d.line&&d.tier>(p.limits[d.line]??2)
}
export function requirement(p,d,types){
 if(unavailable(p,d))return 'Unavailable to this nation'
 if(d.line&&d.tier!==tier(p,d.line)+1)return 'Research the preceding upgrade first'
 if((d.age||0)>p.era)return 'Advance to '+epochs[d.age]+' at headquarters'
 if(d.study&&!p.tech[d.study])return 'Research '+types[d.study].name+' at '+label(p.civ,types[d.study].facility)
 if(d.requires&&!p.sites[d.requires])return 'Requires a completed '+label(p.civ,d.requires)
 return ''
}
export function applyTier(u,p,d){
 d=d&&spec(p,d.k)
 if(!d?.tiers)return
 const n=tier(p,d.k),v=d.tiers[n]
 if(u.tier===n)return
 // Keep the fraction of remaining HP. Research cannot resurrect a casualty.
 u.hp=u.hp/u.max*v.hp
 u.max=v.hp;u.tier=n;u.attack=v.damage
}

// Each occupied housing block supports a share of the commercial tax base.
// Values are whole currency per minute. Track the fractional carry in the simulation.
export function revenue(sites,extra='',residentialWings=0){
 const count=k=>(sites[k]||0)+Number(extra===k)
 const homes=count('home')+3*count('flats')+2*residentialWings
 const business=Math.min(homes,3*count('office'))
 return homes*30+business*40
}
// The same with the nation's bonuses: a share for every building, foreign aid.
export function income(p,extra=''){
 const built=trait(p,'building')
 return Math.round((revenue(p.sites,extra,p.residentialWings||0)+(built?built*(structures(p.sites)+Number(!!extra)):0))*(trait(p,'income')||1))
}
export const nationLimits=civ=>({...doctrine(civ).caps})
export function finances(p){
 const rate=income(p)
 return {rate,housing:(p.sites.home||0)*30+(p.sites.flats||0)*90+(p.residentialWings||0)*60,
  gain:Object.fromEntries(['home','flats','office'].map(k=>[k,income(p,k)-rate]))}
}

