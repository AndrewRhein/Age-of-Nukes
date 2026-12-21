// Pure match rules. Stats are shared by class and epoch, independent of model choice.
// Later countries can lower a line's ceiling without copying a roster.
export const epochs=['1970s','2000s','Current day']
export const resources=['Food','Timber','Steel','Oil','Money']
export const MONEY=4
export const lines=['rifle','lightTank','tank','arty']
export const countryLimits={}
export const tierKey=(k,i)=>k+'Tier'+(i+1)
export function tier(p,k){
 return p.tech[tierKey(k,2)]?2:p.tech[tierKey(k,1)]?1:0
}
export function setEpoch(p,i){
 p.era=i
 if(i>=1)p.tech.ind=true
 if(i>=2)p.tech.avi=true
 for(const k of lines)for(let n=1;n<=Math.min(i,p.limits[k]??2);n++)p.tech[tierKey(k,n)]=true
}
export function configureRoster(types){
 for(const k of lines){
  const d=types[k]
  d.age=0
  d.tiers=[.82,1,1.18].map(f=>({hp:Math.round(d.hp*f),damage:Math.round(d.damage*f)}))
  for(const n of [1,2]){
   const key=tierKey(k,n),prev=d.tiers[n-1],v=d.tiers[n]
   types[key]={k:key,tech:true,line:k,tier:n,age:n,facility:d.facility,
    name:d.name+' · '+epochs[n],time:10+n*4,
    requires:n===2?'armory':null,
    desc:'All '+d.name.toLowerCase()+' units gain '+(v.hp-prev.hp)+' HP and '+(v.damage-prev.damage)+' attack.',
    cost:k==='rifle'?[100*n,0,0,0,80*n]:[0,0,110*n,35*n,90*n]}
   types[d.facility].train.push(key)
  }
 }
}
export function requirement(p,d,types){
 if(d.line){
  if(d.tier>(p.limits[d.line]??2))return 'Unavailable to this nation'
  if(d.tier!==tier(p,d.line)+1)return 'Research the preceding upgrade first'
 }
 if((d.age||0)>p.era)return 'Advance to '+epochs[d.age]+' at headquarters'
 if(d.requires&&!p.sites[d.requires])return 'Requires a completed '+types[d.requires].name
 return ''
}
export function applyTier(u,p,d){
 if(!d?.tiers)return
 const n=tier(p,d.k),v=d.tiers[n]
 if(u.tier===n)return
 // Keep the fraction of remaining HP. Research cannot resurrect a casualty.
 u.hp=u.hp/u.max*v.hp
 u.max=v.hp;u.tier=n;u.attack=v.damage
}

// Each occupied housing block supports a share of the commercial tax base.
// Values are whole currency per minute. Track the fractional carry in the simulation.
export function revenue(sites,extra=''){
 const count=k=>(sites[k]||0)+Number(extra===k)
 const homes=count('home')+3*count('flats')
 const business=Math.min(homes,3*count('office'))
 return homes*30+business*40
}
export function finances(p){
 const rate=revenue(p.sites)
 return {rate,housing:(p.sites.home||0)*30+(p.sites.flats||0)*90,
  gain:Object.fromEntries(['home','flats','office'].map(k=>[k,revenue(p.sites,k)-rate]))}
}

