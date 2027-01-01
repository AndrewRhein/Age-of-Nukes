// Assign slots in facing-relative coordinates. Depth order avoids swapping whole ranks.
export const formations=['line','box','staggered','flank']
// Explicit local game formation envelope: angle and requested entity columns.
// The older unit@degrees command remains a separate one-squad format.
export function formationEnvelope(c){
 if(!c||c.kind!=='go'||c.target||c.attack||!Array.isArray(c.ids)||c.ids.length<2||c.ids.length>4000||
    !c.ids.every(id=>Number.isSafeInteger(id)&&id!==0)||new Set(c.ids).size!==c.ids.length||typeof c.what!=='string')return null
 const match=/^unit@(0|[1-9][0-9]{0,2}):([1-9][0-9]{0,3})$/.exec(c.what)
 if(!match)return null
 const degrees=Number(match[1]),columns=Number(match[2])
 if(degrees>=360||columns>c.ids.length)return null
 return {columns,heading:(degrees>180?degrees-360:degrees)*Math.PI/180}
}
export const squadWidth=(kind,count)=>Math.ceil(count/(!kind||kind==='rifle'?3:2))
// Spacing is one number, or {side,front} when ranks need more depth than
// width (vehicle hulls are long). Heading, when given, faces the slots that
// way instead of along the march, so a group can re-form where it stands.
export function slots(members,goal,shape,spacing,origin=u=>u,facing){
 const n=members.length
 if(!n)return []
 const p=members.map(unit=>({unit,...pick(origin(unit))}))
 const cx=p.reduce((s,u)=>s+u.x,0)/n,cy=p.reduce((s,u)=>s+u.y,0)/n
 const heading=facing??Math.atan2(goal.y-cy,goal.x-cx),c=Math.cos(heading),s=Math.sin(heading)
 const across=typeof spacing==='number'?spacing:spacing.side,deep=typeof spacing==='number'?spacing:spacing.front
 for(const u of p){u.front=u.x*c+u.y*s;u.side=u.y*c-u.x*s}
 p.sort((a,b)=>b.front-a.front||a.unit.id-b.unit.id)
 // Mainline rifles keep their three ranks; smaller specialists use two.
 const width=shape==='squad'?squadWidth(members[0].k,n):Math.min(n,Math.ceil(Math.sqrt(n)*(shape==='box'?1:1.9)))
 const rows=Math.ceil(n/width),result=[]
 for(let row=0;row<rows;row++){
  const rank=p.slice(row*width,row*width+width).sort((a,b)=>a.side-b.side||a.unit.id-b.unit.id)
  for(let col=0;col<rank.length;col++){
   let side=col-(rank.length-1)/2,front=(rows-1)/2-row
   if(shape==='staggered'){side=side*1.55+(rows>1?(row%2-.5)*.8:0);front*=1.5}
   if(shape==='flank'&&n>1){side+=Math.sign(side||((row%2)*2-1))*1.8;front+=Math.abs(side)*.28}
   result.push({unit:rank[col].unit,x:deep*front*c-across*side*s,y:deep*front*s+across*side*c})
  }
 }
 const dx=goal.x-result.reduce((a,u)=>a+u.x,0)/n,dy=goal.y-result.reduce((a,u)=>a+u.y,0)/n
 for(const slot of result){slot.x+=dx;slot.y+=dy}
 result.heading=heading
 return result
}
function pick({x,y}){return {x,y}}

// Shift the entire shape away from the edge. If it is wider than the
// whole battlefield, scale both axes together before choosing its center.
export function fit(plan,x,y,edge){
 const lo=1,hi=edge-1
 let left=x,right=x,top=y,bottom=y
 for(const slot of plan){
  left=Math.min(left,slot.x);right=Math.max(right,slot.x)
  top=Math.min(top,slot.y);bottom=Math.max(bottom,slot.y)
 }
 const scale=Math.min(1,(hi-lo)/(right-left),(hi-lo)/(bottom-top))
 const bound=(v,a,b)=>Math.min(b,Math.max(a,v))
 const cx=bound(x,lo+(x-left)*scale,hi-(right-x)*scale)
 const cy=bound(y,lo+(y-top)*scale,hi-(bottom-y)*scale)
 plan.center={x:cx,y:cy}
 if(cx===x&&cy===y&&scale===1)return
 for(const slot of plan){
  slot.x=bound(cx+(slot.x-x)*scale,lo,hi)
  slot.y=bound(cy+(slot.y-y)*scale,lo,hi)
 }
}

// The most common formation among the units wins; ties go to the earlier
// entry of the list, so Line beats the others. Units never told otherwise
// stand in Line.
export function common(units){
 const count=new Map(),squads=new Set()
 for(const u of units){
  const sq=u.sq?u.i+':'+u.sq:null
  if(sq&&squads.has(sq))continue
  if(sq)squads.add(sq)
  const k=formations.includes(u.formation)?u.formation:'line';count.set(k,(count.get(k)||0)+1)
 }
 let best='line',most=0
 for(const k of formations)if((count.get(k)||0)>most){best=k;most=count.get(k)}
 return best
}

