// Assign slots in facing-relative coordinates. Depth order avoids swapping whole ranks.
export const formations=['line','box','staggered','flank']
export function slots(members,goal,shape,spacing,origin=u=>u){
 const n=members.length
 if(!n)return []
 const p=members.map(unit=>({unit,...pick(origin(unit))}))
 const cx=p.reduce((s,u)=>s+u.x,0)/n,cy=p.reduce((s,u)=>s+u.y,0)/n
 const heading=Math.atan2(goal.y-cy,goal.x-cx),c=Math.cos(heading),s=Math.sin(heading)
 for(const u of p){u.front=u.x*c+u.y*s;u.side=u.y*c-u.x*s}
 p.sort((a,b)=>b.front-a.front||a.unit.id-b.unit.id)
 const width=Math.min(n,Math.ceil(Math.sqrt(n)*(shape==='box'?1:1.9)))
 const rows=Math.ceil(n/width),result=[]
 for(let row=0;row<rows;row++){
  const rank=p.slice(row*width,row*width+width).sort((a,b)=>a.side-b.side||a.unit.id-b.unit.id)
  for(let col=0;col<rank.length;col++){
   let side=col-(rank.length-1)/2,front=(rows-1)/2-row
   if(shape==='staggered'){side=side*1.55+(rows>1?(row%2-.5)*.8:0);front*=1.5}
   if(shape==='flank'&&n>1){side+=Math.sign(side||((row%2)*2-1))*1.8;front+=Math.abs(side)*.28}
   result.push({unit:rank[col].unit,x:spacing*(front*c-side*s),y:spacing*(front*s+side*c)})
  }
 }
 const dx=goal.x-result.reduce((a,u)=>a+u.x,0)/n,dy=goal.y-result.reduce((a,u)=>a+u.y,0)/n
 for(const slot of result){slot.x+=dx;slot.y+=dy}
 return result
}
function pick({x,y}){return {x,y}}

