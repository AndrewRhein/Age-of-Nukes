// Each resource has a baseline and two optional purchases. Research the
// line at its collection building. The same data drives F2 and production.
export const gathering=[
 ['agriculture','Food','farm','Crop rotation','Precision farming',[95,80,0,0,40],[150,110,60,0,90]],
 ['forestry','Timber','lumber','Power saws','Timber harvesters',[100,65,0,0,40],[140,85,75,0,90]],
 ['mining','Steel','mine','Power drills','Automated mining',[115,90,0,0,50],[160,120,50,0,110]],
 ['extraction','Oil','refinery','Pump controls','Smart pumps',[0,115,90,0,70],[0,150,155,0,150]]
]
export function addGathering(types){
 for(const [resource,[key,label,facility,second,third,price2,price3]] of gathering.entries()){
  const steps=[key+'II',key+'III']
  for(const age of [1,2]){
   const k=steps[age-1]
   const effect=resource===3?(4+age)+' oil/s per pump':(age===1?'+25%':'+56%')+' work speed'
   const desc=resource===3?'Each connected pump draws '+(4+age)+' oil/s. A spent field keeps giving a quarter of that.':
    label+' gathering takes '+(age===1?'38.4':'30.8')+' s per load. '+(resource===0?'Fields cultivate at triple the ordinary labor speed; travel is unchanged.':'Travel time stays the same.')
   types[k]={k,name:age===1?second:third,tech:true,age,facility,time:age===1?14:19,
    cost:age===1?price2:price3,study:age===2?steps[0]:undefined,desc,
    resource,program:label,effect,steps}
   types[facility].train.push(k)
  }
 }
}
export function level(p,r){
 const key=gathering[r]?.[0]
 // The hot ordinary worker checks known literal research properties.
 // The original dynamic lookup remains the fallback for an extended line.
 switch(key){
  case 'agriculture':return p.tech.agricultureIII?2:p.tech.agricultureII?1:0
  case 'forestry':return p.tech.forestryIII?2:p.tech.forestryII?1:0
  case 'mining':return p.tech.miningIII?2:p.tech.miningII?1:0
  case 'extraction':return p.tech.extractionIII?2:p.tech.extractionII?1:0
  default:return key&&p.tech[key+'III']?2:key&&p.tech[key+'II']?1:0
 }
}
// Ticks of labor behind one load. Workers fill a load in one long stint,
// so most of their day is spent working and not walking.
// Workers harvest at a quarter of their old pace (was 120, 96 and 77).
// Optional local worker extraction pace, not cargo size or delivery speed.
export const gatheringPace=value=>value===50||value===150||value===200?value:100
const NORMAL_TICKS=[480,384,308]
export function workTicks(p,r){
 const normal=NORMAL_TICKS[level(p,r)]
 // No allocation or rate normalization in the common, unmodified worker path.
 if(p.gatherPace==null||p.gatherPace===100||!(r===0||r===1||r===2))return normal
 const pace=gatheringPace(p.gatherPace)
 // Preserve the native timing exactly at the default. A fractional tick
 // rounds upward so a configured rate never secretly extracts faster.
 return pace===100?normal:Math.ceil(normal*100/pace)
}
// Field cultivation alone is faster. Neutral Food, timber, steel and
// carrying capacity retain their existing work rates.
export const farmWorkTicks=p=>Math.ceil(workTicks(p,0)/3)
export const oilRate=p=>4+level(p,3)
// A spent field still seeps a quarter of the normal draw, rounded up.
export const seepRate=p=>Math.ceil(oilRate(p)/4)
export const capacity=p=>p.tech.tools?25:17.5

// Depletion stage a resource node shows: a tree is felled once cut, a bush or ore heap shrinks in thirds.
// A vehicle can knock down a full tree. Older saves only record the cut.
export const felled=o=>o.r===1&&(o.felled||o.stock<o.initialStock)
export const nodeStage=o=>o.r===1?Number(felled(o)):o.stock>o.initialStock*2/3?0:o.stock>o.initialStock/3?1:2
