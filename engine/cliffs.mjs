// Long flat rock walls that turn, with deliberate passes through them, on the
// natural land maps. They only block ground: height, sight and firing range
// stay the same. Every wall is copied to all four quarters, or to every gap of
// a ring of starts, and a copy that does not fit drops the same stretch from
// all the others. Own seeded numbers, so no other generator's draw moves.
import {ringLayout,RIVER_VALLEY,WILLOW_MARSH} from './maps.mjs'
// Heartland stays open building country, Alpine Pass has its own plan, and
// islands and the geographic maps have none.
const MAPS=new Set([0,1,2,3,4,5,8,9,10,RIVER_VALLEY,WILLOW_MARSH])
export const cliffMap=map=>MAPS.has(map)
// A start keeps this much open ground. Shores keep a broad walkway.
export const APRON=28.5
const SHORE=4,MARGIN=1,BETWEEN=7,SHORTEST=8,MIN_PASS=5,TRIES=700
// Copies to try, fairest first. One river or one inlet only looks the same
// after a half turn, and wild forest can leave no room for a fuller set.
const turns=(room,bases)=>{
 if(!ringLayout(room))return [1,RIVER_VALLEY].includes(room.map)?[2]:[4,2]
 const n=bases.length
 return [n,n/2,n/3,4,2].filter((v,i,a)=>v>=2&&Number.isInteger(v)&&n%v===0&&a.indexOf(v)===i).sort((a,b)=>b-a)
}
const random=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296

function rotated(u,v,k,sym){
 // Exact quarter turns keep the copies identical tile for tile.
 if(sym===2||sym===4){
  for(let j=0;j<k*4/sym;j++)[u,v]=[-v,u]
  return [u,v]
 }
 const a=k*Math.PI*2/sym,c=Math.cos(a),s=Math.sin(a)
 return [u*c-v*s,u*s+v*c]
}
// Cells joined edge to edge, so that nothing slips through a diagonal.
function cells(points,n){
 const out=[],seen=new Map()
 const add=(x,y)=>{
  // Rounding a bend can step back onto the line: erase that small loop.
  const j=y*n+x,at=seen.get(j)
  if(at===undefined){seen.set(j,out.length);out.push([x,y])}
  else while(out.length>at+1){const [a,b]=out.pop();seen.delete(b*n+a)}
 }
 let px,py
 for(const [fx,fy] of points){
  const x=Math.floor(fx),y=Math.floor(fy)
  if(px===undefined){px=x;py=y;add(x,y)}
  while(px!==x||py!==y){
   if(px!==x){px+=Math.sign(x-px);add(px,py)}
   if(py!==y){py+=Math.sign(y-py);add(px,py)}
  }
 }
 return out
}
// Ground a worker can reach from the first start.
function reach(w){
 const n=w.n,seen=new Uint8Array(n*n),queue=new Int32Array(n*n)
 let head=0,tail=0
 const visit=j=>{if(!seen[j]&&w.land[j]&&!w.block[j]){seen[j]=1;queue[tail++]=j}}
 const [bx,by]=w.bases[0]
 for(let d=2;d<9&&!tail;d++)for(const [dx,dy] of [[d,d],[-d,d],[d,-d],[-d,-d]])if(!tail)visit((by+dy)*n+bx+dx)
 while(head<tail){
  const j=queue[head++],x=j%n
  if(x)visit(j-1)
  if(x<n-1)visit(j+1)
  if(j>=n)visit(j-n)
  if(j<n*n-n)visit(j+n)
 }
 return seen
}
// Grow every marked tile by r in both directions.
function grow(from,n,r){
 const rows=new Uint8Array(n*n),out=new Uint8Array(n*n)
 for(let j=0;j<n*n;j++)if(from[j]){const x=j%n;for(let a=Math.max(-x,-r);a<=Math.min(n-1-x,r);a++)rows[j+a]=1}
 for(let j=0;j<n*n;j++)if(rows[j])for(let b=-r;b<=r;b++){const k=j+b*n;if(k>=0&&k<n*n)out[k]=1}
 return out
}
export function planCliffs(w){
 const {room,bases,n}=w,mid=n/2,s=n/208
 const rand=random((room.seed|0)^0x2c11ff5)
 // One map of tiles a wall may never use, so that a try is a few lookups.
 const wet=new Uint8Array(n*n),closed=new Uint8Array(n*n)
 for(let j=0;j<n*n;j++){wet[j]=w.land[j]?0:1;closed[j]=w.block[j]||w.fields[j]||w.oilLand[j]?1:0}
 const shut=grow(wet,n,SHORE),full=grow(closed,n,MARGIN)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const j=y*n+x,a=x+.5-mid,b=y+.5-mid
  // The fords and the marsh meadow are the only broad ways across.
  if(full[j]||x<10||y<10||x>=n-10||y>=n-10||bases.some(([p,q])=>Math.hypot(x+.5-p,y+.5-q)<APRON)||
   room.map===RIVER_VALLEY&&Math.abs(a)<32*s&&(Math.abs(b)<14*s||Math.abs(Math.abs(b)-60*s)<12*s)||
   room.map===WILLOW_MARSH&&Math.hypot(a,b)<24*s)shut[j]=1
 }
 const groups=[],want=1.7*n
 let total=0
 for(const sym of turns(room,bases)){
 const fits=(u,v)=>{
  for(let k=0;k<sym;k++){
   const [a,b]=rotated(u,v,k,sym),x=Math.floor(mid+a),y=Math.floor(mid+b)
   if(x<0||y<0||x>=n||y>=n||shut[y*n+x])return false
  }
  return true
 }
 for(let attempt=0;attempt<TRIES&&total<want;attempt++){
  // One wandering line: straight stretches, real turns, and a pass now
  // and then. Anything in the way makes another, wider, pass.
  const slice=rand()*Math.PI*2/sym,d=Math.sqrt(.02+.98*rand())*92*s
  let u=Math.cos(slice)*d,v=Math.sin(slice)*d,dir=rand()*Math.PI*2
  const bend=rand()<.5?1:-1,length=34+rand()*30
  let leg=5+rand()*7,pass=13+rand()*9,wait=0,run=[]
  const runs=[],close=()=>{if(run.length>=SHORTEST)runs.push(run);run=[]}
  for(let j=0;j<length;j++){
   if(--leg<0){leg=5+rand()*7;dir+=(rand()<.72?bend:-bend)*(.5+rand()*.85)}
   u+=Math.cos(dir);v+=Math.sin(dir)
   if(wait>0){wait--;continue}
   if(--pass<0){close();pass=13+rand()*9;wait=MIN_PASS+1+Math.floor(rand()*3);continue}
   if(!fits(u,v)){close();wait=MIN_PASS+1;continue}
   run.push([u,v])
  }
  close()
  if(!runs.length)continue
  // Quarter copies must share no ground near the axes of symmetry.
  const copies=[],owner=new Map()
  let good=true
  for(const [r,line] of runs.entries()){
   const base=sym===2||sym===4?cells(line.map(([a,b])=>[mid+a,mid+b]),n):null
   for(let k=0;k<sym;k++){
    const list=base?base.map(([x,y])=>{for(let j=0;j<k*4/sym;j++)[x,y]=[n-1-y,x];return [x,y]}):
     cells(line.map(([a,b])=>{const [x,y]=rotated(a,b,k,sym);return [mid+x,mid+y]}),n)
    copies.push(list)
    for(const [x,y] of list)owner.set(y*n+x,r*sym+k)
   }
  }
  // Each pass, and the space to another copy, stays wide enough to march.
  if(copies.some(list=>list.length<SHORTEST))continue
  check:for(let i=0;i<copies.length;i++)for(const [x,y] of copies[i]){
   if(shut[y*n+x]){good=false;break check}
   for(let b=-MIN_PASS;b<=MIN_PASS;b++)for(let a=-MIN_PASS;a<=MIN_PASS;a++){
    const o=owner.get((y+b)*n+x+a)
    if(o!==undefined&&o!==i){good=false;break check}
   }
  }
  if(!good)continue
  for(const list of copies)for(const [x,y] of list){
   total++
   for(let b=-BETWEEN;b<=BETWEEN;b++)for(let a=-BETWEEN;a<=BETWEEN;a++)shut[(y+b)*n+x+a]=1
  }
  groups.push(copies)
 }
 }
 return groups
}
export function installCliffs(w){
 const groups=planCliffs(w),before=reach(w),n=w.n
 const set=(copies,v)=>{for(const run of copies)for(const [x,y] of run)w.block[y*n+x]=v}
 for(const g of groups)set(g,-1)
 // The margins already leave a way round every end. Prove it on the real
 // map, and take back the last wall until every reachable tile still is.
 while(groups.length){
  const after=reach(w)
  let cut=false
  for(let j=0;j<after.length&&!cut;j++)cut=before[j]&&!after[j]&&w.block[j]!==-1
  if(!cut)break
  set(groups.pop(),0)
 }
 w.cliffs=groups.flat().map(run=>run.map(([x,y])=>[x+.5,y+.5]))
 if(w.cliffs.length)w.ids[-1]={id:-1,k:'cliff',i:-1}
 w.layoutChanged()
}
