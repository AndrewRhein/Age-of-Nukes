// Turns one picture of a finished building into everything the game shows for it:
// the building, three stages of construction and two of ruin, all on one sheet.
// The picture is drawn from the game's angle (corner towards the viewer, seen from
// 30 degrees above) on a transparent background. civs/README.md explains it.
const noise=(x,y,s)=>{
 const h=(i,j)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,144665);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v)
 return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b
}
const PIXELS=57 // per tile, as in the built-in buildings
// Where the lot lies in the picture: its width as a share of the picture's, and the
// place of its centre. Without `fit`: the widest part stands on the lot's side
// corners and the lowest pixel on its front corner.
export function place(image,size,fit){
 const {width:W,height:H,data}=image
 let x0=W,x1=-1,y0=H,y1=-1
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(data[4*(y*W+x)+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 if(x1<0)throw Error('the picture is empty')
 if(x0===0&&y0===0&&data[3]>250&&data[4*(W-1)+3]>250)throw Error('the background is not transparent')
 const lot=fit?fit.width*W:x1-x0+1,cx=fit?fit.x*W:(x0+x1+1)/2,cy=fit?fit.y*H:y1+1-lot/4,unit=size*Math.SQRT2/lot
 const half=Math.max(cx-x0,x1+1-cx)*unit,up=(cy-y0)*unit,down=(y1+1-cy)*unit
 const span=Math.max(2*half,up+down)*1.03
 return {cx,cy,unit,span:+span.toFixed(5),anchor:+((up+(span-up-down)/2)/span).toFixed(5)}
}
export function sheet(image,size,fit){
 const {cx,cy,unit,span,anchor}=place(image,size,fit)
 const side=Math.min(448,Math.ceil(span*PIXELS/16)*16),px=side/span
 const {width:W,height:H,data}=image,full=new Uint8ClampedArray(side*side*4)
 // Average the source pixels under each new one, so nothing shimmers.
 const step=1/(px*unit),keep=new Uint8Array(side*side)
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const X0=cx+(x-side/2)*step,Y0=cy+(y-side*anchor)*step,X1=X0+step,Y1=Y0+step
  let r=0,g=0,b=0,a=0,w=0,exact=0
  for(let j=Math.floor(Y0);j<Math.max(Y1,Math.floor(Y0)+1);j++)for(let i=Math.floor(X0);i<Math.max(X1,Math.floor(X0)+1);i++){
   const f=Math.max(.001,(Math.min(X1,i+1)-Math.max(X0,i))*(Math.min(Y1,j+1)-Math.max(Y0,j)));w+=f
   if(i<0||j<0||i>=W||j>=H)continue
   const p=4*(j*W+i),q=data[p+3]*f;if(data[p+3]===254)exact+=f
   r+=data[p]*q;g+=data[p+1]*q;b+=data[p+2]*q;a+=q
  }
  if(a<=0)continue
  const p=4*(y*side+x);full[p]=r/a;full[p+1]=g/a;full[p+2]=b/a;full[p+3]=Math.min(255,a/w)
  // Alpha 254 marks blue that is paint, not the player's colour (sprite.gdshader).
  if(exact>w*.35&&full[p+3]>249)keep[y*side+x]=1
 }
 for(let i=0;i<keep.length;i++)if(keep[i])full[4*i+3]=254;else if(full[4*i+3]===254)full[4*i+3]=255
 const lot=size*px*Math.SQRT2,ox=side/2,oy=side*anchor
 // Height above the front walls' foot for every pixel, in pixels.
 const foot=x=>oy+lot/4*(1-Math.min(1,Math.abs(x+.5-ox)/(lot/2)))*.97
 const inLot=(x,y,up=0)=>Math.abs(x+.5-ox)/(lot/2)+Math.abs(y+.5-(oy-up))/(lot/4)<.965
 let top=0
 for(let y=0;y<side&&!top;y++)for(let x=0;x<side;x++)if(full[4*(y*side+x)+3]>40){top=oy-y;break}
 const tall=Math.max(lot*.12,Math.min(top,lot*.75))
 const frames=[]
 const dirt=(out,x,y,shade=1)=>{const n=noise(x/9,y/5,3)*.5+noise(x/2.5,y/1.6,5)*.5,p=4*(y*side+x),k=(.62+.6*n)*shade;out[p]=128*k;out[p+1]=101*k;out[p+2]=70*k;out[p+3]=255}
 const line=(out,a,b,wide,c)=>{
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2)
  for(let i=0;i<=n;i++)for(let j=0;j<wide*2;j++){const x=Math.round(a[0]+(b[0]-a[0])*i/n+j/2-wide/2),y=Math.round(a[1]+(b[1]-a[1])*i/n);if(x<1||y<1||x>=side-1||y>=side-1)continue;const p=4*(y*side+x),k=(.75+.5*noise(x/3,y/3,9))*(j<wide?1.1:.7);out[p]=c[0]*k;out[p+1]=c[1]*k;out[p+2]=c[2]*k;out[p+3]=255}
 }
 const wood=[134,98,58],at=(u,v,h)=>[ox+(u-v)*lot/4,oy+(u+v)*lot/8-h] // lot corners at u,v = -1..1
 for(const [i,share] of [.05,.42,.78].entries()){
  const out=new Uint8ClampedArray(side*side*4),h=tall*share
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const p=4*(y*side+x)
   if(inLot(x,y))dirt(out,x,y)
   const rough=(noise(x/6,i,11)-.5)*h*.24,cut=foot(x)-h-rough
   // Looking into the open top, as far as the finished building reaches.
   if(i&&full[p+3]>40&&y<cut&&(inLot(x,y,h*.9)||cut-y<tall*.05))dirt(out,x,y,cut-y<tall*.05?.62:.34)
   if(y>=cut&&full[p+3]>40)for(let c=0;c<4;c++)out[p+c]=full[p+c]
  }
  const w=Math.max(1.5,px*.045),up=h+px*(i?.5:.32)
  // scaffolding along the two walls that face the viewer
  for(const s of i?[-.94,-.3,.34,.94]:[-.94,.94]){line(out,at(.97,s,0),at(.97,s,up),w,wood);line(out,at(s,.97,0),at(s,.97,up),w,wood)}
  line(out,at(-.94,-.94,0),at(-.94,-.94,up),w,wood)
  for(const z of i===2?[.45,.95]:i?[.9]:[]){line(out,at(.97,-.97,up*z),at(.97,.97,up*z),w*1.2,wood);line(out,at(-.97,.97,up*z),at(.97,.97,up*z),w*1.2,wood)}
  frames.push(out)
 }
 frames.push(full)
 for(const [i,left] of [.58,.16].entries()){
  const out=new Uint8ClampedArray(side*side*4)
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const p=4*(y*side+x),n=noise(x/(px*.42),y/(px*.42),21+i),m=noise(x/(px*.12),y/(px*.12),31)
   if(inLot(x,y)){dirt(out,x,y,.38+.3*m)}
   const h=foot(x)-y,limit=tall*left*(.35+1.15*n)+tall*.12*(m-.5)
   const broken=h>limit||(!i&&h>tall*.1&&n*.6+m*.4>.71)
   if(full[p+3]>40&&!broken){
    const g=(full[p]*.35+full[p+1]*.45+full[p+2]*.2),k=(i?.42:.58)*(.55+.75*m),edge=limit-h<px*.07?.45:1
    for(let c=0;c<3;c++)out[p+c]=(g*.62+full[p+c]*.38*[1.06,.98,.84][c])*k*edge
    out[p+3]=full[p+3]
   }
  }
  // loose rubble and charred beams
  for(let r=0;r<(i?26:14)*Math.sqrt(size);r++){
   const u=noise(r*3.7,1,41+i)*1.9-.95,v=noise(r*2.9,7,43+i)*1.9-.95,[X,Y]=at(u,v,0),q=px*(.05+.11*noise(r,3,47))
   if(r%4===0){const a=noise(r,9,51)*6.28;line(out,[X,Y],[X+Math.cos(a)*q*4,Y-q*2.4*noise(r,5,53)],Math.max(1.5,q*.4),[62,48,38]);continue}
   for(let y=Math.max(0,Math.floor(Y-q));y<Math.min(side,Y+q*.6);y++)for(let x=Math.max(0,Math.floor(X-q));x<Math.min(side,X+q);x++)if(((x-X)/q)**2+((y-Y)/(q*.75))**2<.8+.4*noise(x/2,y/2,57)){const p=4*(y*side+x),k=(y<Y-q*.1?1:.55)*(.7+.5*noise(x/2,y/2,59));out[p]=104*k;out[p+1]=94*k;out[p+2]=82*k;out[p+3]=255}
  }
  frames.push(out)
 }
 const all={width:side*6,height:side,data:Buffer.alloc(side*side*24)}
 frames.forEach((f,i)=>{for(let y=0;y<side;y++)Buffer.from(f.buffer,y*side*4,side*4).copy(all.data,(y*side*6+i*side)*4)})
 // Two places on the building where flames can sit: well up, left and right.
 const fire=[-1,1].map(s=>{
  let best=null
  for(let y=1;y<side-1;y++)for(let x=1;x<side-1;x++){
   if(full[4*(y*side+x)+3]<250)continue
   const dx=(x+.5-ox)/lot,h=(oy-y-.5)/lot;if(h<.03)continue
   const score=Math.abs(dx-s*.16)+Math.abs(h-Math.min(.3,top/lot*.55))
   if(!best||score<best[0])best=[score,x,y]
  }
  if(!best)throw Error('the building is too flat')
  const r=(best[1]+.5-ox)/px*Math.SQRT1_2,h=(oy-best[2]-.5)/px/.866025
  return [r,h,-r].map(v=>+v.toFixed(5))
 })
 return {image:all,entry:{side,cols:6,rows:1,span,anchor,frames:{build1:0,build2:1,build3:2,build:3,destroyed1:4,destroyed2:5},fire}}
}
