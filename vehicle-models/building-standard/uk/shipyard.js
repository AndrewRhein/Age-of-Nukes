// British shipyard (gb-shipyard), 5 × 5 tiles, finished building only: the same plan as `shipyard`. Kept: huge covered building hall with the submarine rolling out of its lit
// bay down the slipway, hammerhead crane (`jib`, `trolley`), outfitting block along the front, back shop, hull rings in the yard.
// British: two giant iron-and-glass vaults side by side on red-brick arcades with white courses, a red mill front for the outfitting block, the crane in dark green.
{
// ---------- shared by every state (metres) ----------
const HX0=-23, HX1=3.6, HZ0=-15, HZ1=4.6, PL=3.0, HE=25.5;     // building hall: plan, plinth height, eaves
const MZ0=-8.2, MZ1=-1.8, MH=2.8;                              // roof lantern along the ridge line
const DZ0=-10.4, DZ1=.4, DH=19.4, IX=-8;                     // hall door (z span, height) and depth of the lit bay inside
const AX0=-23, AX1=1.8, AZ0=4.6, AZ1=12.6, AE=12.4;           // outfitting block along the front
const SX1=23, SZ0=-14.4, SZ1=4.4, SY1=.5;                     // slipway: end, sides, height at the sea end
const SUBZ=-5.0, SR=3.4;                                      // submarine: centre line, hull radius
const SLOPE=(PL-SY1)/(SX1-HX1), ANG=Math.atan(SLOPE);         // slipway fall
const PIV=[HX1+4.6,PL+1.5+SR-4.6*SLOPE,SUBZ];                 // submarine axis origin, a little out of the door
const CRX=19.2, CRZ=-18.6, CRH=36, JZ0=-23.4, JZ1=2.4;        // hammerhead crane: tower, jib height and jib ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const TILE=[[56,60,63],[62,66,69],[51,55,58],[67,71,74],[59,63,66]], PRIM=[[168,86,54],[156,78,50],[178,94,60]], YELS=[[42,92,70],[36,82,62],[50,104,80]], PALE=[[40,86,66],[34,76,58],[48,96,74]];
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
const flipF=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// ---------- the submarine: hull of revolution in anechoic tiles, sail with planes, X-rudders and pump-jet ----------
// local frame: x along the axis (bow +), y up, z across; the group sits on the slipway, tilted with it
const SB=[-24,-13,8.6,13.2];                                // stern tip, end of the parallel body, start of the bow, bow tip
const rad=x=>x<SB[1]?SR*(.3+.7*Math.pow(Math.max(0,(x-SB[0])/(SB[1]-SB[0])),.75)):x<SB[2]?SR:SR*Math.sqrt(Math.max(0,1-Math.pow((x-SB[2])/(SB[3]-SB[2]),2)));
function submarine(H,{x0=SB[0],x1=SB[3],sail=1,tiles=()=>1,cols=TILE,core=1,rings=0,burnt=0,group}={}){ const {THREE,add,m,merge,shade,pick,bg}=H, g=group, L=[], C=[], n=26, cp=typeof cols==='function'?(a=>cols(a,0)):(()=>pick(cols));
  const st=[]; for(let x=x0;x<x1-.01;){ const d=x>SB[2]?.8:1.45; st.push([x,Math.min(x1,x+d)]); x+=d; }
  const P=(x,a,r)=>[x,(r??rad(x))*Math.cos(a),(r??rad(x))*Math.sin(a)];
  st.forEach(([a,b],i)=>{ for(let k=0;k<n;k++){ const t0=(k+(i%2)*.5)/n*2*Math.PI,t1=t0+2*Math.PI/n,rb=Math.max(.05,rad(b)); if(core) quad(C,P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1),[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)]);
    if(tiles(a,b,(t0+t1)/2)) plate4(THREE,L,[P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1)],[x1>SB[2]&&a>SB[2]?.6:0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.045,shade(typeof cols==='function'?cols(a,t0):pick(cols),.12),.05); } });
  if(x0>SB[0]+.1){ for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n; tri(C,[x0,0,0],P(x0,t0),P(x0,t1),[-1,0,0]); } }
  if(core) add(geo(THREE,C),burnt?m.rub:m.black,0,0,0,g);
  // rings: weld seams between hull sections, in primer, while the boat is still being joined
  if(rings) rings.forEach(x=>{ const G=new THREE.CylinderGeometry(rad(x)+.1,rad(x)+.1,.35,26,1,true); G.rotateZ(Math.PI/2); G.translate(x,0,0); L.push([G,PRIM[0]]); });
  if(sail){ const s0=2.6,s1=7.2,y0=SR-.3,y1=SR+4.2,w=.9,S=[];
    S.push([new THREE.BoxGeometry(s1-s0,y1-y0,2*w).translate((s0+s1)/2,(y0+y1)/2,0),[30,32,34]]); { const c=new THREE.CylinderGeometry(w,w,y1-y0,12,1,false,0,Math.PI); c.translate(s1,(y0+y1)/2,0); S.push([c,[30,32,34]]); }
    for(let x=s0;x<s1-.05;x+=1.25) for(let y=y0+.3;y<y1-.05;y+=1.1) [-1,1].forEach(s=>plate4(THREE,L,[[x,y,s*w],[Math.min(s1,x+1.25),y,s*w],[Math.min(s1,x+1.25),Math.min(y1,y+1.1),s*w],[x,Math.min(y1,y+1.1),s*w]],[0,0,s],.06,shade(cp(x),.12)));
    S.push([new THREE.BoxGeometry(s1-s0+.8,.22,2*w+.3).translate((s0+s1)/2+.3,y1+.1,0),[44,46,48]]);
    [-1,1].forEach(s=>S.push([new THREE.BoxGeometry(1.6,.22,2.1).translate(s1-.9,y1-1.3,s*(w+1.0)),[36,38,40]]));
    [[3.8,2.8,.16],[4.6,2.2,.14],[5.4,1.6,.12],[6.2,2.6,.18]].forEach(([x,h,r])=>S.push([bg([x,y1,0],[x,y1+h,0],r,r*.8,6),[60,64,66]]));
    if(burnt===0) S.push([new THREE.BoxGeometry(.6,.6,.6).translate(5.4,y1+1.9,0),[60,64,66]]);
    add(merge(S),m.any,0,0,0,g); }
  if(x0<SB[0]+.1){ const R=[]; // X rudders, pump-jet shroud and its cone
    [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(a=>{ const G=new THREE.BoxGeometry(3.4,3.2,.3); G.translate(0,1.6+rad(SB[0]+3)*.6,0); G.rotateX(a); G.translate(SB[0]+3.4,0,0); R.push([G,[32,34,36]]); });
    const sh=new THREE.CylinderGeometry(2.0,2.3,2.6,20,1,true); sh.rotateZ(Math.PI/2); sh.translate(SB[0]+.6,0,0); R.push([sh,[40,42,44]]); add(merge(R),Object.assign(m.any.clone(),{side:THREE.DoubleSide}),0,0,0,g); }
  if(L.length) add(merge(L),m.any,0,0,0,g); }
const subGroup=(H)=>{ const g=H.group(PIV[0],PIV[1],PIV[2]); g.rotation.z=-ANG; return g; };
// world height of the hull bottom at x, and of the slipway top at x
const subBottom=x=>{ const lx=(x-PIV[0])/Math.cos(ANG); return PIV[1]-(x-PIV[0])*SLOPE-rad(lx)/Math.cos(ANG); };
const slipY=x=>x<=HX1?PL:PL-(x-HX1)*SLOPE;

// ---------- slipway: sloped concrete ramp, ground ways, cradles ----------
function slipway(H,{ways=1,cradles=1,steps=1,burnt=0}={}){ const {THREE,m,extrude,root,mesh,bb,shade,pick,CONC,BURNT,bg,c8,YEL,face,skin}=H, L=[], cols=burnt?BURNT:CONC;
  extrude([[HX1-.2,0],[SX1,0],[SX1,SY1],[HX1-.2,PL]],SZ1-SZ0,m.slab,(SZ0+SZ1)/2,root,0);
  // top: sloped concrete bays
  const n=Math.round((SX1-HX1)/2.4),k=Math.round((SZ1-SZ0)/2.3); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n,z0=SZ0+j*(SZ1-SZ0)/k,z1=z0+(SZ1-SZ0)/k; plate4(THREE,L,[[x0,slipY(x0),z0],[x1,slipY(x1),z0],[x1,slipY(x1),z1],[x0,slipY(x0),z1]],[0,1,0],.08,shade(pick(cols),.14),.02); }
  // sides: concrete panels following the slope
  [SZ1,SZ0].forEach((z,e)=>{ for(let i=0;i<n;i++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n; for(let y=0;y<slipY(x0)-.1;y+=1.5){ const ya=Math.min(slipY(x0),y+1.5),yb=Math.min(slipY(x1),y+1.5); if(yb<=y+.05) continue; plate4(THREE,L,[[x0,y,z],[x1,y,z],[x1,yb,z],[x0,ya,z]],[0,0,e?-1:1],.08,shade(pick(cols),.14),.03); } } });
  // sea end: stepped quay edge
  if(steps) for(let i=0;i<3;i++) bb(L,SX1-.2-i*.6,SX1+.2-i*.6,0,SY1*.35*(i+1)+.02,SZ0,SZ1,shade(pick(cols),.1));
  mesh(L);
  if(ways){ const W=[]; [SUBZ-2.6,SUBZ+2.6].forEach(z=>{ W.push([bg([HX1-.2,PL+.2,z],[SX1-.6,SY1+.2,z],.4,.4,4),[80,86,90]],[bg([HX1-.2,PL+.45,z],[SX1-.6,SY1+.45,z],.14,.14,4),[150,154,154]]); }); mesh(W); }
  if(cradles){ const Cr=[]; for(let x=HX1+1.8;x<SX1-1;x+=3.2){ const b=subBottom(x),y=slipY(x); if(b<y+.3) continue; [SUBZ-2.6,SUBZ+2.6].forEach(z=>bb(Cr,x-.45,x+.45,y+.2,b+.5,z-.5,z+.5,YEL)); bb(Cr,x-.5,x+.5,b-.2,b+.4,SUBZ-3.2,SUBZ+3.2,[222,160,38]); bb(Cr,x-.55,x+.55,b+.3,b+.55,SUBZ-1.6,SUBZ+1.6,[150,112,68]); } mesh(Cr); }
  // edge rails along both sides of the slip
  if(!burnt){ const R=[]; [SZ0+.2,SZ1-.2].forEach(z=>{ [.6,1.12].forEach(h=>R.push([bg([HX1+.3,PL+h,z],[SX1-.3,SY1+h,z],.055,.055,4),YEL])); for(let x=HX1+.3;x<=SX1-.2;x+=2.2) R.push([bg([x,slipY(x),z],[x,slipY(x)+1.12,z],.055,.055,4),YEL]); }); mesh(R); } }

// ---------- the building hall ----------

function hall(H,C){ const {m,block,face,mesh,bb,shade,pick,hazard}=H,{flip}=C,FX=face('x',HX1),FZ=face('z',HZ1),BX=flip(face('x',HX0)),NZ=flip(face('z',HZ0)),LT=[255,226,160],E=HE-2.2,L=[],Q=[],T=DH+4.1;
  block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); block(HX0+.1,IX,HZ0+.1,HZ1-.1,PL,E,m.slab); block(IX,HX1,HZ0+.1,DZ0,PL,E,m.slab); block(IX,HX1,DZ1,HZ1-.1,PL,E,m.slab); block(IX,HX1,DZ0,DZ1,DH+1.4,E,m.slab);
  block(IX,HX1,DZ0,DZ1,PL,PL+.12,m.inC); block(IX,IX+.3,DZ0,DZ1,PL,DH+1.4,m.inC); [DZ0+.4,DZ1-.4].forEach(z=>block(IX,HX1-.4,z-.3,z+.3,DH-1.2,DH-.6,m.inS));
  { const Q=[]; for(let x=IX+2;x<HX1-1;x+=3.2) [SUBZ-4.4,SUBZ+4.4].forEach(z=>bb(Q,x-.6,x+.6,DH+.9,DH+1.45,z-.3,z+.3,LT)); mesh(Q,m.lamp); }
  // brick arcades: tall arches over the outfitting block and round the back
  C.millfront(FZ,HX0,HX1,AE,E,{nx:7,ny:1,w:2.6,warm:.14}); C.wall(FZ,HX0,HX1,0,AE,'red',{bands:[PL]}); C.millfront(NZ,HX0,HX1,13.2,E,{nx:7,ny:1,w:2.6}); C.wall(NZ,HX0,HX1,0,13.2,'red'); C.millfront(BX,HZ0,HZ1,0,E,{nx:5,ny:2,w:2.7});
  // sunlit end: piers with white courses, the door, the name over it
  { const P=[[-12.9,PL+3.6],[-12.9,PL+11],[2.7,PL+3.6],[2.7,PL+11]]; C.archwins(FX,P,1.7,5,{nx:2,warm:.2}); C.wall(FX,HZ0,HZ1,0,PL,'portland',{h:.75,holes:[[DZ0,DZ1,0,PL+.1]]}); C.wall(FX,HZ0,HZ1,PL,E,'red',{bands:C.courses(PL,E,3.3),holes:[[DZ0-1.2,DZ1+1.2,0,T],...C.archholes(P,1.7,5)]}); [HZ0+.8,DZ0-1.9,DZ1+1.9,HZ1-.8].forEach(s=>C.wall(FX,s-.75,s+.75,PL,E,'red',{bands:C.courses(PL,E,3.3),d0:.05,d1:.65}));
    const D=[]; FX.bb(D,DZ0-1.2,DZ1+1.2,DH,T,0,.7,C.PORT[1]); for(let i=0;i<4;i++) FX.bb(D,DZ0-1,DZ1+1,DH+.08+i*.35,DH+.36+i*.35,.7,1.1,shade(C.DGREEN,.1)); mesh(D); hazard(FX,DZ0-1.2,DZ0-.2,PL,DH,-.1,1,1); hazard(FX,DZ1+.2,DZ1+1.2,PL,DH,-.1,1,1); C.hsign(face('x',HX1+.75),SUBZ,DH+3,'SHIPYARD',{size:1.85,pad:.4}); }
  // two glass vaults, a gutter between them, brick turrets with lead caps at the corners
  const c=(HZ0+HZ1)/2; [[HZ0,c],[c,HZ1]].forEach(([a,b])=>C.trainshed({x0:HX0+.4,x1:HX1,z0:a+.2,z1:b-.2,y:E,h:5.6,ax:'x',ends:'+-',glass:.7,band:0,over:.3,ribs:2.7,spokes:9})); block(HX0+.3,HX1,c-.5,c+.5,E-.1,E+.5,m.deck); C.teamline(FX,HZ0,HZ1,E-.75,{h:.5,d:.75}); C.teamline(FZ,HX0,HX1,E-.6,{h:.45,d:.72});
  [HZ0+.8,c,HZ1-.8].forEach(z=>{ C.box({x0:HX1-1.3,x1:HX1+.62,z0:z-.95,z1:z+.95},E,E+2.6,'red',{len:.8,bands:[E+1.2]}); C.oct(HX1-.34,z,1.2,E+2.6,E+3.1,{kind:C.PORT,cap:'spire',ch:2,slits:0,n:4,capc:C.LEAD}); });
  [DZ0-3,DZ1+3].forEach(s=>{ FX.bb(L,s-.45,s+.45,DH+1.4,DH+1.75,0,1.3,[52,60,66]); FX.bb(Q,s-.36,s+.36,DH+1.3,DH+1.4,.6,1.2,LT); });
  { const s0=HZ0+.5; for(let i=0;i<6;i++) FX.bb(L,s0+i*.45,s0+(i+1)*.45,0,PL*(i+1)/6,0,1.6,shade(C.PORT[1],.1)); FX.bb(L,s0+2.7,s0+3.9,PL-.1,PL,0,1.6,C.PORT[1]); }
  mesh(L); mesh(Q,m.sign); }

// ---------- outfitting block: a red textile-mill front, stair turret with a slate cap ----------
function annex(H,C){ const {m,block,face,mesh,bb,shade,unit,shutter,hazard}=H,{flip}=C,FZ=face('z',AZ1),FX=face('x',AX1),L=[],d=[-9.1,-2.9,0,4.9]; block(AX0,AX1,AZ0,AZ1,0,AE,m.slab);
  shutter(FZ,-8.4,-3.6,.1,4.2,C.DGREEN); hazard(FZ,-9,-8.4,0,4.3,0,.6,1); hazard(FZ,-3.6,-3,0,4.3,0,.6,1); FZ.bb(L,-9.2,-2.8,4.3,4.9,0,.8,C.PORT[2]); C.millfront(FZ,AX0,AX1,0,AE,{nx:7,ny:3,w:2.1,holes:[d],warm:.22}); C.millfront(FX,AZ0,AZ1,0,AE,{nx:2,ny:3,w:2.1,warm:.25}); C.wall(flip(face('x',AX0)),AZ0,AZ1,0,AE,'red',{bands:C.courses(0,AE,4)});
  const y=C.leadroof({x0:AX0,x1:AX1,z0:AZ0+.6,z1:AZ1},AE,{par:{kind:'red',w:1.1,g:.7,h:.75,b:.45,cap:C.PORT[2]}}); unit(AX0+5,y,AZ0+3.8,3,1.4,3.4,2); unit(-9,y,AZ0+3.8,2.4,1.2,2.6,1); C.chim(-14,8.6,AE,AE+4.6,{w:1.1,d:3,kind:'red',pots:5});
  const o={x0:AX1-4,x1:AX1+.1,z0:AZ1-4,z1:AZ1+.1},T=AE+3.6; block(o.x0,o.x1,o.z0,o.z1,AE,T,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ const P=[[(a+b)/2,AE+.9]]; C.archwins(F,P,1.7,2.4,{nx:2,warm:.4}); C.wall(F,a,b,AE-.3,T,'red',{bands:[T-.5],holes:C.archholes(P,1.7,2.4)}); }); C.seamroof({kind:'tent',x:(o.x0+o.x1)/2,z:(o.z0+o.z1)/2,r:2.9,n:4,y:T,h:3.4,over:.45,mat:'welsh',fine:.9}); mesh(L); }

function backShop(H,C){ const {m,block,face,shutter,hazard}=H,{flip}=C,X0=-23,X1=1,Z0=-22.8,Z1=HZ0,E=10.4,FX=face('x',X1),NZ=flip(face('z',Z0)); block(X0,X1,Z0,Z1,0,E,m.slab); shutter(FX,Z0+1.8,Z0+5.8,.1,6.2,C.DGREEN); hazard(FX,Z0+1.2,Z0+1.8,0,6.3,0,.55,1); hazard(FX,Z0+5.8,Z0+6.4,0,6.3,0,.55,1); C.wall(FX,Z0,Z1,0,E,'stock',{bands:[7.4],holes:[[Z0+1.2,Z0+6.4,0,6.4]]}); C.millfront(NZ,X0,X1,0,E,{nx:6,ny:2,w:2.2,kind:'stock'}); C.wall(flip(face('x',X0)),Z0,Z1,0,E,'stock',{bands:C.courses(0,E,4)}); C.seamroof({x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:3.8,over:.35,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.STOCK}); C.gablend(FX,(Z0+Z1)/2,Z1-Z0,E,3.8,{over:.35,n:0,round:1.7}); }

// ---------- a tapered box member clad in small panels ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- hammerhead crane: plated tower, slewing deck, deep yellow truss jib with a king post and stays ----------
function crane(H,{tower=1,jib=1,hook=1}={}){ const {mesh,bb,bg,shade,pick,add,m,THREE,face,trim,YEL,c8}=H, L=[], top=1.4+(CRH-1.4)*tower;
  bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[170,168,162]); tube(H,L,[CRX,1.4,CRZ],[CRX,top,CRZ],[2.7,2.7],[2.7-.7*tower,2.7-.7*tower],'y',PALE,{seg:1.75,col:1.35});
  // caged ladder and rest platforms on the sunny face
  { const x=CRX+2.7,z0=CRZ-.6,z1=CRZ+.6; for(let y=2;y<top-1;y+=.6) L.push([new THREE.BoxGeometry(.12,.08,1.2).translate(x+.5,y,CRZ),[60,64,66]]); [z0,z1].forEach(z=>L.push([bg([x+.5,1.4,z],[x+.25,top,z],.05,.05,4),[60,64,66]])); for(let y=7;y<top-2;y+=7) bb(L,x-.1,x+1.4,y,y+.15,z0-.6,z1+.6,YEL); }
  if(tower>=1){ const y=CRH; bb(L,CRX-2.4,CRX+2.4,y,y+.5,CRZ-2.4,CRZ+2.4,[96,104,108]); c8(L,CRX,y+.5,CRZ,2.4,.6,[60,64,66],20); bb(L,CRX-2.8,CRX+2.8,y+1.1,y+1.6,CRZ-3.2,CRZ+3.2,[110,116,120]);
    bb(L,CRX+1.8,CRX+3.7,y-2.3,y+.1,CRZ+1.0,CRZ+2.8,[214,220,222]); bb(L,CRX+3.7,CRX+3.82,y-1.9,y-.5,CRZ+1.2,CRZ+2.6,[84,128,140]); bb(L,CRX+2.0,CRX+3.7,y-1.9,y-.5,CRZ+2.8,CRZ+2.92,[84,128,140]); }
  mesh(L); if(tower>=1) trim(face('x',CRX+2.05),CRZ-2.05,CRZ+2.05,CRH-3.2,.12);
  if(jib&&tower>=1){ const J=[],T=[],y0=CRH+1.6,y1=CRH+6.2,hw=1.8,Y=YELS, n0=H.root.children.length;
    [[-hw,y0],[hw,y0],[-hw,y1],[hw,y1]].forEach(([dx,y])=>J.push([bg([CRX+dx,y,JZ0],[CRX+dx,y,JZ1],.26,.26,4),shade(Y[0],.06)]));
    for(let z=JZ0,k=0;z<JZ1-.1;z+=2.3,k++){ const z2=Math.min(JZ1,z+2.3); [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,k%2?y0:y1,z],[CRX+dx,k%2?y1:y0,z2],.13,.13,4),shade(Y[1],.06)],[bg([CRX+dx,y0,z],[CRX+dx,y1,z],.13,.13,4),shade(Y[1],.06)])); J.push([bg([CRX-hw,y1,z],[CRX+hw,y1,z2],.1,.1,4),Y[2]],[bg([CRX-hw,y0,z],[CRX+hw,y0,z],.1,.1,4),Y[2]],[bg([CRX-hw,y1,z],[CRX+hw,y1,z],.1,.1,4),Y[2]]); }
    [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,y0,JZ1],[CRX+dx,y1,JZ1],.13,.13,4),Y[1]]));
    // king post over the tower and stays to both ends
    const kp=[CRX,y1+7.5,CRZ]; [[-hw,-1.4],[hw,-1.4],[-hw,1.4],[hw,1.4]].forEach(([dx,dz])=>J.push([bg([CRX+dx*.8,y1,CRZ+dz],kp,.2,.16,4),Y[0]])); [JZ0+.4,JZ1-.2,(CRZ+JZ1)/2].forEach(z=>[-.5,.5].forEach(o=>J.push([bg([CRX+o,kp[1]-.2,kp[2]],[CRX+o*3,y1+.1,z],.07,.07,4),[60,60,60]]))); add(new THREE.SphereGeometry(.34,8,6),m.lamp,kp[0],kp[1]+.3,kp[2]);
    // walkway, machinery house and counterweight at the back end
    bb(J,CRX-hw-.2,CRX+hw+.2,y1+.26,y1+.38,JZ0+4.6,JZ1,[150,154,154]); [-hw,hw].forEach(dx=>[.6,1.1].forEach(h=>J.push([bg([CRX+dx,y1+.38+h,JZ0+4.6],[CRX+dx,y1+.38+h,JZ1],.05,.05,4),YEL])));
    bb(J,CRX-2.5,CRX+2.5,y0-.6,y1+2.6,JZ0,JZ0+4.6,[214,220,222]); for(let i=0;i<6;i++) bb(J,CRX+2.5,CRX+2.62,y0+.2,y1+2.0,JZ0+.4+i*.7,JZ0+.8+i*.7,[150,156,158]); bb(J,CRX-2.7,CRX+2.7,y1+2.6,y1+2.9,JZ0-.2,JZ0+4.8,[96,104,108]); bb(J,CRX-2.3,CRX+2.3,y0-4.2,y0-.6,JZ0+.2,JZ0+2.8,[112,114,114]);
    // trolley over the boat, hook and spreader beam
    const tz=SUBZ-.2; bb(T,CRX-2.1,CRX+2.1,y0-1.3,y0,tz-1.5,tz+1.5,[62,66,68]); if(hook){ [-.45,.45].forEach(o=>T.push([bg([CRX+o,y0-1.3,tz],[CRX+o,21.2,tz],.06,.06,4),[34,34,34]])); bb(T,CRX-.7,CRX+.7,20.2,21.2,tz-.5,tz+.5,YEL); bb(T,CRX-3.6,CRX+3.6,19.4,19.8,tz-.3,tz+.3,YEL); [-3.2,3.2].forEach(o=>T.push([bg([CRX+o,19.8,tz],[CRX,20.2,tz],.05,.05,4),[34,34,34]])); }
    mesh(J); { const g=H.group(0,0,0); g.name='trolley'; add(H.merge(T),m.any,0,0,0,g); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,CRX,y1+.6,JZ1);
    trim(face('x',CRX+hw+.27),JZ0+4.8,JZ1-.4,(y0+y1)/2,.1);
    // everything above the slewing ring goes into one group turning about the tower axis, so the anim can slew the jib
    const G=H.group(CRX,0,CRZ); G.name='jib'; H.root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=CRX; o.position.z-=CRZ; G.add(o); }); } }

// ---------- pipe and module shop leaning on the back of the hall ----------
// hull rings waiting in the yard: cut sections of pressure hull on cradles
function hullRing(H,x,z,len,{q=PRIM,r=SR}={}){ const {THREE,mesh,bb,shade,pick,add,m}=H, L=[], n=22; for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n,P=(xx,t)=>[xx,r+.9+r*Math.cos(t),z+r*Math.sin(t)]; for(let s=0;s<len-.05;s+=1.4){ const a=x+s,b=Math.min(x+len,a+1.4); plate4(THREE,L,[P(a,t0),P(b,t0),P(b,t1),P(a,t1)],[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.07,shade(pick(q),.12),.05); } }
  const c=new THREE.CylinderGeometry(r,r,len,n,1,true); c.rotateZ(Math.PI/2); c.translate(x+len/2,r+.9,z); add(c,Object.assign(m.dark.clone(),{side:THREE.DoubleSide}));
  const f=[]; for(let k=0;k<n;k++){ const t=k/n*2*Math.PI; f.push([new THREE.BoxGeometry(.3,.5,1.0).rotateX(t).translate(x+.15,r+.9+(r-.25)*Math.cos(t),z+(r-.25)*Math.sin(t)),[120,124,126]]); } mesh(f);
  [x+.6,x+len-.6].forEach(cx=>{ bb(L,cx-.5,cx+.5,0,1.6,z-r*.8,z+r*.8,[222,160,38]); }); mesh(L); }

registerBuilding({ id:'gb-shipyard', name:'British Shipyard', role:'Builds submarines and capital ships · 5 × 5 tiles', dist:128, ty:17, seed:47,
// in the game the hammerhead crane works over the slip: its trolley runs out along the jib toward the tip carrying the
// hook and spreader and back over the boat, while the whole jib slews a few degrees and back.
anim:{ frames:16, fps:5, run(root,t){ const a=2*Math.PI*t; root.getObjectByName('trolley').position.z+=5.6*(1-Math.cos(a))/2; root.getObjectByName('jib').rotation.y=.1*Math.sin(a); } },

build(H){
  const {m,mesh,bb,shade,pick,drum,tufts,BLU,RED,face}=H;
  const C=GB(H);
  hall(H,C); annex(H,C); backShop(H,C); slipway(H);
  const g=subGroup(H); submarine(H,{group:g});
  crane(H);
  // inside the bay: a work platform tower each side of the boat
  { const L=[],G=[176,182,186]; [SUBZ-5.6,SUBZ+5.6].forEach(z=>{ for(let x=IX+1.2;x<HX1-1.5;x+=3){ [z-.6,z+.6].forEach(zz=>bb(L,x-.07,x+.07,PL,PL+12,zz-.07,zz+.07,G)); } for(let y=PL+2.4;y<PL+12;y+=2.4) bb(L,IX+1,HX1-1.4,y-.12,y,z-.7,z+.7,shade([196,150,92],.2)); }); mesh(L); }
  // yard: two hull rings for the next boat, gas bottles, drums
  hullRing(H,6.4,9.2,4.0,{q:PRIM,r:3.4}); hullRing(H,11.2,9.2,3.4,{q:TILE,r:3.4});
  H.cont(19.4,0,11.0,[34,84,60],0); H.cont(19.4,2.75,11.1,[176,66,40],0);
  { const P=[]; drum(P,21.6,8.4,BLU); drum(P,22.2,9.6,RED); drum(P,20.8,9.8,BLU); for(let i=0;i<6;i++) H.c8(P,8.4+i*.5,0,-19.8,.22,1.6,i%2?[60,110,72]:[200,200,196]); mesh(P); }
  tufts([[-22.8,12.4],[22.6,6.4],[22.8,-21],[5.4,13.2]]);
} });
}
