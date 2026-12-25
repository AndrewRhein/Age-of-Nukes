// Chinese shipyard (cn-shipyard), 5 × 5 tiles: the same plan as `shipyard`. Kept: huge covered building hall with a submarine rolling out of
// its open end down the slipway, roof lantern, low outfitting block along the front, hammerhead crane over the slip, hull rings in the yard.
// Chinese: green tiled eaves with upturned corners round the hall and the outfitting block, a barrel-vaulted lantern, warm white panels on
// red columns, grey brick workshops with a tiled stair pavilion, a red board 造船厂 over the door, a red crane, a boat with a red underbody.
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

const PX0=-4.6, PX1=-.4, PVZ0=6.6, PVZ1=10.6, PVH=AE+1.5+3.2;     // stair pavilion on the outfitting block: plan and eave
const LX0=-19.8, LX1=.2;                                       // roof lantern ends
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  hall:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:1.9,run:1.9,over:.95,lift:1.2,kind:'skirt',...g},
  annex:{x0:AX0,x1:AX1,z0:AZ0-1.5,z1:AZ1,y:AE,h:1.5,run:1.5,over:.9,lift:.9,kind:'skirt',...g},
  pav:{x0:PX0,x1:PX1,z0:PVZ0,z1:PVZ1,y:PVH,h:2.2,over:.9,lift:.7,kind:'hip',tw:.8,th:.8,...g} }; };

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const TILE=[[56,60,63],[62,66,69],[51,55,58],[67,71,74],[59,63,66]], PRIM=[[168,86,54],[156,78,50],[178,94,60]], YELS=[[172,50,37],[160,44,33],[182,58,43]], BOOT=[[116,44,36],[106,39,32],[126,50,40]], CHARR=[[126,58,44],[104,50,40],[88,50,42]], PALE=[[206,210,210],[196,200,201],[214,218,218]];
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// red window frame over a glazed band: n bays, head and sill
const mull=(H,C,F,a,b,c,d,n,k=.13)=>{ const L=[],q=C.RED[0]; for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; F.bb(L,s-k,s+k,c-.1,d+.1,.05,.42,H.shade(q,.14)); } F.bb(L,a-.2,b+.2,d,d+.24,0,.46,H.shade(q,.12)); F.bb(L,a-.25,b+.25,c-.26,c,0,.55,H.shade(C.TRIM,.1)); H.mesh(L); };
// barrel vault of small grey-green sheets along x, with pale ribs and a glazed end
const barrel=(H,C,x0,x1,z0,z1,E,rise,{part=1}={})=>{ const {at,GEO,mesh,shade,pick,PI,m,extrude,root}=H,c=(z0+z1)/2,half=(z1-z0)/2+.35,n=8,a0=x0-.4,a1=x1+.4,k=Math.round((a1-a0)/1.5),w=(a1-a0)/k,L=[],K=[],P=[]; for(let i=0;i<=n;i++){ const t=PI*i/n; P.push([c-Math.cos(t)*half,E+Math.sin(t)*rise]); }
  for(let i=0;i<n;i++){ const [p,h]=P[i],[q,g]=P[i+1],l=Math.hypot(q-p,g-h),an=-Math.atan2(g-h,q-p); for(let j=0;j<k;j++) if((j+.5)/k<part) L.push([at(GEO(w-.09,.2,l+.1),a0+(j+.5)*w,(h+g)/2,(p+q)/2,an),shade(pick([[104,120,112],[94,110,102],[114,130,121],[86,102,95]]),.3)]); for(let j=0;j<=4;j++) K.push([at(GEO(.3,.34,l+.12),a0+.2+(a1-a0-.4)*j/4,(h+g)/2+.05,(p+q)/2,an),part<1?shade(H.PRIMER[0],.2):shade([196,202,200],.1)]); }
  if(part>=1){ const g=extrude(P.map(([p,h])=>[p*.97+c*.03,E+(h-E)*.94]),x1-x0,m.black,0,root,0); g.rotation.y=-PI/2; g.position.x=(x0+x1)/2; for(let i=1;i<n;i++) H.face('x',x1).bb(K,P[i][0]-.12,P[i][0]+.12,E,P[i][1]-.1,-.1,.2,shade(C.RED[0],.14)); }
  mesh(L); mesh(K); };
const flipF=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// ---------- the submarine: hull of revolution in anechoic tiles, sail with planes, X-rudders and pump-jet ----------
// local frame: x along the axis (bow +), y up, z across; the group sits on the slipway, tilted with it
const SB=[-24,-13,8.6,13.2];                                // stern tip, end of the parallel body, start of the bow, bow tip
const rad=x=>x<SB[1]?SR*(.3+.7*Math.pow(Math.max(0,(x-SB[0])/(SB[1]-SB[0])),.75)):x<SB[2]?SR:SR*Math.sqrt(Math.max(0,1-Math.pow((x-SB[2])/(SB[3]-SB[2]),2)));
function submarine(H,{x0=SB[0],x1=SB[3],sail=1,tiles=()=>1,cols=TILE,core=1,rings=0,burnt=0,group}={}){ const {THREE,add,m,merge,shade,pick,bg}=H, g=group, L=[], C=[], n=26, cp=cols!==TILE&&typeof cols==='function'?(a=>cols(a,0)):(()=>pick(cols));
  const st=[]; for(let x=x0;x<x1-.01;){ const d=x>SB[2]?.8:1.45; st.push([x,Math.min(x1,x+d)]); x+=d; }
  const P=(x,a,r)=>[x,(r??rad(x))*Math.cos(a),(r??rad(x))*Math.sin(a)];
  st.forEach(([a,b],i)=>{ for(let k=0;k<n;k++){ const t0=(k+(i%2)*.5)/n*2*Math.PI,t1=t0+2*Math.PI/n,rb=Math.max(.05,rad(b)); if(core) quad(C,P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1),[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)]);
    if(tiles(a,b,(t0+t1)/2)) plate4(THREE,L,[P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1)],[x1>SB[2]&&a>SB[2]?.6:0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.045,shade(cols===TILE?pick(Math.cos(t0+.1)<-.02?BOOT:TILE):typeof cols==='function'?cols(a,t0):pick(cols),.12),.05); } });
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
    if(burnt===0) [0,1,2].forEach(i=>[-1,1].forEach(q=>S.push([new THREE.BoxGeometry(.42,.42,.1).translate(5.7+i*.62,y1-.55,q*(w+.08)),[150,178,176]])));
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
function hall(H,{roofDone=1,doorWall=1}={}){ const C=CN(H), RF=roofs(C), {m,block,face,glaze,mesh,bb,shade,pick,unit,pipe,hazard}=H, FX=face('x',HX1), FZ=face('z',HZ1), BX=flipF(face('x',HX0)), BZ=flipF(face('z',HZ0)), W=[214,220,222], DK=[52,60,66], LT=[255,226,160], RD=C.RED[0];
  plinth(H);
  // solid hall behind the lit bay, walls around the bay
  block(HX0+.1,IX,HZ0+.1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,HZ0+.1,DZ0,PL,HE,m.clad); block(IX,HX1,DZ1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,DZ0,DZ1,DH+1.4,HE,m.clad);
  // the bay inside: lit floor, back wall, crane rails and lamps under the roof
  block(IX,HX1,DZ0,DZ1,PL,PL+.12,m.inC); block(IX,IX+.3,DZ0,DZ1,PL,DH+1.4,m.inC); [DZ0+.4,DZ1-.4].forEach(z=>block(IX,HX1-.4,z-.3,z+.3,DH-1.2,DH-.6,m.inS));
  { const Q=[]; for(let x=IX+2;x<HX1-1;x+=3.2) [SUBZ-4.4,SUBZ+4.4].forEach(z=>bb(Q,x-.6,x+.6,DH+.9,DH+1.3,z-.3,z+.3,LT)); mesh(Q,m.lamp); }
  // walls: warm white panels between red columns, a clerestory band high up, the big door
  const top=HE-.1, c0=HE-6.1, c1=HE-2.7, mid=[]; for(const [a,b] of [[HX0+1.2,-17.8],[-16.6,-12],[-10.8,-6.2],[-5,-.4]]) mid.push([a,b,AE+1.6,AE+4.4]);
  C.wall(FZ,HX0+.1,HX1-.1,PL,top,'white',{holes:[[HX0+1,HX1-1,c0-.1,c1+.1],...mid]}); glaze(FZ,HX0+1,HX1-1,c0,c1,26,3,{warm:.14,fr:0}); mull(H,C,FZ,HX0+1,HX1-1,c0,c1,13); mid.forEach(([a,b,c,d])=>{ glaze(FZ,a,b,c+.1,d-.1,4,2,{warm:.2,fr:0}); mull(H,C,FZ,a,b,c+.1,d-.1,2); });
  C.wall(BX,HZ0+.1,HZ1-.1,PL,top,'white'); C.wall(BZ,HX0+.1,HX1-.1,PL,top,'white');
  if(doorWall){ C.wall(FX,HZ0+.1,HZ1-.1,PL,top,'white',{holes:[[DZ0-1.2,DZ1+1.2,0,DH+3.1]]}); [[HZ0+1,DZ0-2,3],[DZ1+2,HZ1-1,2]].forEach(([a,b,n])=>{ glaze(FX,a,b,c0,c1,n,3,{warm:.2,fr:0}); mull(H,C,FX,a,b,c0,c1,n); });
    // door: deep header with the painted beam and the yard's board, hazard jambs behind two red columns
    const D=[]; FX.bb(D,DZ0-1.2,DZ1+1.2,DH,DH+3.1,0,1.0,[96,104,108]); C.painted(D,FX,DZ0-1.3,DZ1+1.3,DH-.15,DH+.4,.9,1.3); mesh(D); C.hsign(face('x',HX1+1.3),SUBZ,DH+1.75,'造船厂',{size:2.35});
    hazard(FX,DZ0-1.2,DZ0-.2,PL,DH,-.1,1.0,1); hazard(FX,DZ1+.2,DZ1+1.2,PL,DH,-.1,1.0,1); C.pillars([[HX1+1.4,DZ0-.75],[HX1+1.4,DZ1+.75]],PL-.25,DH,.52); }
  { const P=[]; [HX0+.3,-17.2,-11.4,-5.6,.2,HX1-.3].forEach(s=>FZ.bb(P,s-.3,s+.3,AE,HE-.3,0,.5,shade(RD,.14))); [HZ0+.3,...(doorWall?[DZ0-1.6,DZ1+1.6]:[]),HZ1-.3].forEach(s=>FX.bb(P,s-.3,s+.3,PL,HE-.3,0,.5,shade(RD,.14))); mesh(P); }
  if(roofDone){ const y=C.tileroof({...RF.hall,brackets:1}).top;
    { const R=[]; for(let x=HX0+2.1;x<HX1-2.2;x+=2.6) for(let z=HZ0+2.1;z<HZ1-2.2;z+=3.1) bb(R,x+.04,Math.min(HX1-2.1,x+2.6)-.04,y-.05,y+.06,z+.04,Math.min(HZ1-2.1,z+3.1)-.04,shade([92,96,98],.16)); mesh(R); }
    lantern(H,C,y); unit(HX0+5.4,y,.4,3.0,1.4,3.2,2); C.solarheater(-10.6,y,.4,{n:1,w:3.2}); C.solarheater(-7.0,y,.4,{n:1,w:3.2}); C.solarheater(-3.4,y,.4,{n:1,w:3.2}); unit(-2,y,-11.2,2.8,1.4,3.0,2); { const V=[]; for(let i=0;i<3;i++) bb(V,HX0+4+i*5,HX0+6+i*5,y,y+.9,-12.2,-10.2,[150,156,158]); mesh(V); } }
  // downpipes, lamps, stair up the plinth to a staff door on the sunny end
  const L=[],Q=[]; [HX0+.9,-14.3,-2.7,HX1-.9].forEach(x=>pipe(L,[[x,HE-.6,HZ1+.45],[x,AE+.2,HZ1+.45]],.15,W)); [HZ0+.95,HZ1-.95].forEach(z=>pipe(L,[[HX1+.45,HE-.6,z],[HX1+.45,PL+.2,z]],.15,W));
  [DZ0-3,DZ1+3].forEach(s=>{ FX.bb(L,s-.45,s+.45,DH-1.2,DH-.85,0,1,DK); FX.bb(Q,s-.36,s+.36,DH-1.3,DH-1.2,.12,.94,LT); });
  { const s0=HZ0+1.4; for(let i=0;i<6;i++) FX.bb(L,s0+i*.45,s0+(i+1)*.45,0,PL*(i+1)/6,0,1.6,shade([176,170,156],.1)); FX.bb(L,s0+2.7,s0+5,PL-.1,PL,0,1.6,[176,170,156]); }
  mesh(L); mesh(Q,m.sign); C.reddoors(FX,HZ0+5.2,1.5,2.6,{y0:PL}); }
// grey brick plinth under the whole hall, shared by every standing state
function plinth(H){ const C=CN(H),{m,block,face}=H; block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); [[face('x',HX1),HZ0,HZ1,[[DZ0,DZ1,0,PL+.1]]],[face('z',HZ1),HX0,HX1,[]],[flipF(face('x',HX0)),HZ0,HZ1,[]],[flipF(face('z',HZ0)),HX0,HX1,[]]].forEach(([F,a,b,holes])=>C.wall(F,a+.05,b-.05,.05,PL,'greybrick',{len:1.3,h:.6,holes})); }
// glazed lantern along the ridge line under a barrel vault
function lantern(H,C,y){ const {m,block,face,glaze}=H; block(LX0,LX1,MZ0,MZ1,y,y+MH,m.clad); const F=face('z',MZ1),G=face('x',LX1); glaze(F,LX0+.3,LX1-.3,y+.4,y+MH-.4,18,1,{warm:.12,fr:0}); mull(H,C,F,LX0+.3,LX1-.3,y+.4,y+MH-.4,9,.1); glaze(G,MZ0+.3,MZ1-.3,y+.4,y+MH-.4,4,1,{warm:.12,fr:0}); mull(H,C,G,MZ0+.3,MZ1-.3,y+.4,y+MH-.4,4,.1); barrel(H,C,LX0,LX1,MZ0,MZ1,y+MH,2.0); }

// ---------- outfitting block along the front: grey brick offices over workshops, tiled eaves, stair pavilion on the roof ----------
function annex(H,{done=1,roof=1}={}){ const C=CN(H), RF=roofs(C), {m,block,face,glaze,mesh,unit,shutter,hazard,pipe,shade}=H, FZ=face('z',AZ1), FX=face('x',AX1), W=[214,220,222], DK=[52,60,66], LT=[255,226,160], RD=C.RED[0], br={len:1.25,h:.6};
  block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const wz=[[AX0+1,AX1-1,8.2,10.2],[AX0+1,-9.2,4.7,6.7],[-2.6,AX1-1,4.7,6.7]], wx=[[AZ0+1,AZ1-1,8.2,10.2],[AZ0+1,AZ1-1,4.7,6.7]];
  C.wall(FZ,AX0+.05,AX1-.05,.05,AE-.05,'greybrick',{...br,holes:[...wz,[-8.6,-3.2,0,4.4]]}); C.wall(FX,AZ0+.05,AZ1-.05,.05,AE-.05,'greybrick',{...br,holes:wx}); C.wall(flipF(face('x',AX0)),AZ0+.05,AZ1-.05,.05,AE-.05,'greybrick',br);
  wz.forEach(([a,b,c,d])=>{ const n=Math.round((b-a)/1.1); glaze(FZ,a,b,c,d,n,2,{warm:.24,fr:0}); mull(H,C,FZ,a,b,c,d,Math.round(n/2)); }); wx.forEach(([a,b,c,d])=>{ glaze(FX,a,b,c,d,6,2,{warm:.24,fr:0}); mull(H,C,FX,a,b,c,d,3); });
  shutter(FZ,-8.2,-3.6,.1,4.2,[148,120,96]); hazard(FZ,-8.8,-8.2,0,4.3,0,.55,1); hazard(FZ,-3.6,-3.0,0,4.3,0,.55,1); FZ.bx(-9,-2.8,4.3,4.8,0,.85,m.steel);
  const L=[],Q=[]; FZ.bb(L,AX0,AX1,7.3,7.6,0,.55,shade(C.TRIM,.05)); FX.bb(L,AZ0,AZ1,7.3,7.6,0,.55,shade(C.TRIM,.05)); [-19,-12.4].forEach(s=>{ FZ.bb(L,s-.4,s+.4,3.6,3.9,0,.9,DK); FZ.bb(Q,s-.32,s+.32,3.5,3.6,.12,.84,LT); }); [AX0+.6,-12.4,AX1-.6].forEach(x=>pipe(L,[[x,AE-.6,AZ1+.45],[x,.2,AZ1+.45]],.13,W)); mesh(L); mesh(Q,m.sign);
  C.reddoors(FZ,-.7,1.6,2.7); C.pent(FZ,-2.4,1.0,3.3,1.3,{cols:C.GREEN_TILE});
  if(!roof) return; const y=C.tileroof(RF.annex).top; pavilion(H,C,y,1); if(done){ unit(AX0+5,y,AZ0+3.4,3.0,1.4,3.4,2); C.solarheater(-13.4,y,AZ0+3.4,{n:1,w:3.6}); C.solarheater(-9.8,y,AZ0+3.4,{n:1,w:3.6}); } }
function pavilion(H,C,y,tiled){ const {m,block,face,glaze}=H; block(PX0,PX1,PVZ0,PVZ1,y-.1,PVH,m.slab); [[face('z',PVZ1),PX0,PX1],[face('x',PX1),PVZ0,PVZ1]].forEach(([F,a,b])=>{ C.wall(F,a+.05,b-.05,y,PVH-.05,'cream',{holes:[[a+.6,b-.6,y+.6,PVH-.7]]}); C.latwin(F,a+.6,b-.6,y+.6,PVH-.7,{nx:3,ny:1,warm:.5}); }); if(tiled) C.tileroof({...roofs(C).pav,band:0}); }

// ---------- a tapered box member clad in small panels ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- hammerhead crane: plated tower, slewing deck, deep yellow truss jib with a king post and stays ----------
function crane(H,{tower=1,jib=1,hook=1}={}){ const {mesh,bb,bg,shade,pick,add,m,THREE,face,trim,YEL,c8}=H, L=[], top=1.4+(CRH-1.4)*tower;
  bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[170,168,162]); { const w=y=>2.7-.7*(y-1.4)/(CRH-1.4), Y=tower>=1?[1.4,21.4,24.9,28.4,31.9,top]:[1.4,top]; for(let i=0;i<Y.length-1;i++) tube(H,L,[CRX,Y[i],CRZ],[CRX,Y[i+1],CRZ],[w(Y[i]),w(Y[i])],[w(Y[i+1]),w(Y[i+1])],'y',i%2?YELS:PALE,{seg:1.75,col:1.35}); }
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
    bb(J,CRX-2.5,CRX+2.5,y0-.6,y1+2.6,JZ0,JZ0+4.6,[214,220,222]); for(let i=0;i<6;i++) bb(J,CRX+2.5,CRX+2.62,y0+.2,y1+2.0,JZ0+.4+i*.7,JZ0+.8+i*.7,[150,156,158]); bb(J,CRX-2.7,CRX+2.7,y1+2.6,y1+2.9,JZ0-.2,JZ0+4.8,[92,114,98]); bb(J,CRX-2.3,CRX+2.3,y0-4.2,y0-.6,JZ0+.2,JZ0+2.8,[112,114,114]);
    // trolley over the boat, hook and spreader beam
    const tz=SUBZ-.2; bb(T,CRX-2.1,CRX+2.1,y0-1.3,y0,tz-1.5,tz+1.5,[62,66,68]); if(hook){ [-.45,.45].forEach(o=>T.push([bg([CRX+o,y0-1.3,tz],[CRX+o,21.2,tz],.06,.06,4),[34,34,34]])); bb(T,CRX-.7,CRX+.7,20.2,21.2,tz-.5,tz+.5,YEL); bb(T,CRX-3.6,CRX+3.6,19.4,19.8,tz-.3,tz+.3,YEL); [-3.2,3.2].forEach(o=>T.push([bg([CRX+o,19.8,tz],[CRX,20.2,tz],.05,.05,4),[34,34,34]])); }
    mesh(J); { const g=H.group(0,0,0); g.name='trolley'; add(H.merge(T),m.any,0,0,0,g); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,CRX,y1+.6,JZ1);
    trim(face('x',CRX+hw+.27),JZ0+4.8,JZ1-.4,(y0+y1)/2,.1);
    // everything above the slewing ring goes into one group turning about the tower axis, so the anim can slew the jib
    const G=H.group(CRX,0,CRZ); G.name='jib'; H.root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=CRX; o.position.z-=CRZ; G.add(o); }); } }

// ---------- pipe and module shop leaning on the back of the hall ----------
function backShop(H){ const C=CN(H), {m,block,face,glaze,trim,unit,flat,shutter,hazard}=H, X0=-23,X1=1,Z0=-23,Z1=HZ0,E=13.2, FX=face('x',X1), BZ=flipF(face('z',Z0));
  block(X0,X1,Z0,Z1,0,E,m.clad); C.wall(FX,Z0+.1,Z1-.1,2.2,E-.1,'white',{holes:[[Z0+1.4,Z0+6.2,0,6.6]]}); C.wall(FX,Z0+.1,Z1-.1,.05,2.15,'greybrick',{len:1.25,h:.6,holes:[[Z0+1.4,Z0+6.2,0,6.6]]}); shutter(FX,Z0+1.8,Z0+5.8,.1,6.2,[148,120,96]); hazard(FX,Z0+1.2,Z0+1.8,0,6.3,0,.55,1); hazard(FX,Z0+5.8,Z0+6.4,0,6.3,0,.55,1); C.pent(FX,Z0+.5,Z0+7.1,6.9,1.6,{cols:C.GREEN_TILE});
  C.wall(BZ,X0+.1,X1-.1,.05,E-.1,'white',{holes:[[X0+1,X1-1,8.6,10.8]]}); glaze(BZ,X0+1,X1-1,8.7,10.7,18,2,{warm:.2,fr:0}); mull(H,C,BZ,X0+1,X1-1,8.7,10.7,9); C.wall(flipF(face('x',X0)),Z0+.1,Z1-.1,.05,E-.1,'white');
  const y=flat(X0,X1,Z0,Z1,E,{p:.8}); trim(FX,Z0-.35,Z1,E+.4,.5); unit(X0+6,y,Z0+4,3,1.4,3.6,2); C.solarheater(X0+14,y,Z0+4,{n:2,w:2.4}); C.solarheater(X0+18,y,Z0+4,{n:2,w:2.4}); }

// hull rings waiting in the yard: cut sections of pressure hull on cradles
function hullRing(H,x,z,len,{q=PRIM,r=SR}={}){ const {THREE,mesh,bb,shade,pick,add,m}=H, L=[], n=22; for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n,P=(xx,t)=>[xx,r+.9+r*Math.cos(t),z+r*Math.sin(t)]; for(let s=0;s<len-.05;s+=1.4){ const a=x+s,b=Math.min(x+len,a+1.4); plate4(THREE,L,[P(a,t0),P(b,t0),P(b,t1),P(a,t1)],[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.07,shade(pick(q===TILE&&Math.cos(t0+.1)<-.02?BOOT:q),.12),.05); } }
  const c=new THREE.CylinderGeometry(r,r,len,n,1,true); c.rotateZ(Math.PI/2); c.translate(x+len/2,r+.9,z); add(c,Object.assign(m.dark.clone(),{side:THREE.DoubleSide}));
  const f=[]; for(let k=0;k<n;k++){ const t=k/n*2*Math.PI; f.push([new THREE.BoxGeometry(.3,.5,1.0).rotateX(t).translate(x+.15,r+.9+(r-.25)*Math.cos(t),z+(r-.25)*Math.sin(t)),[120,124,126]]); } mesh(f);
  [x+.6,x+len-.6].forEach(cx=>{ bb(L,cx-.5,cx+.5,0,1.6,z-r*.8,z+r*.8,[222,160,38]); }); mesh(L); }

registerBuilding({ id:'cn-shipyard', name:'Chinese Shipyard', role:'Builds submarines and capital ships · 5 × 5 tiles', dist:128, ty:17, seed:47,
// in the game the hammerhead crane works over the slip: its trolley runs out along the jib toward the tip carrying the
// hook and spreader and back over the boat, while the whole jib slews a few degrees and back.
anim:{ frames:16, fps:5, run(root,t){ const a=2*Math.PI*t; root.getObjectByName('trolley').position.z+=5.6*(1-Math.cos(a))/2; root.getObjectByName('jib').rotation.y=.1*Math.sin(a); } },

build(H){
  const {m,mesh,bb,shade,pick,drum,tufts,BLU,RED,face}=H;
  hall(H); annex(H); backShop(H); slipway(H);
  const g=subGroup(H); submarine(H,{group:g});
  crane(H);
  // inside the bay: a work platform tower each side of the boat
  { const L=[],G=[176,182,186]; [SUBZ-5.6,SUBZ+5.6].forEach(z=>{ for(let x=IX+1.2;x<HX1-1.5;x+=3){ [z-.6,z+.6].forEach(zz=>bb(L,x-.07,x+.07,PL,PL+12,zz-.07,zz+.07,G)); } for(let y=PL+2.4;y<PL+12;y+=2.4) bb(L,IX+1,HX1-1.4,y-.12,y,z-.7,z+.7,shade([196,150,92],.2)); }); mesh(L); }
  // yard: two hull rings for the next boat, gas bottles, drums
  hullRing(H,6.4,9.2,4.0,{q:PRIM,r:3.4}); hullRing(H,11.2,9.2,3.4,{q:TILE,r:3.4});
  H.cont(19.4,0,11.0,[86,112,66],0); H.cont(19.4,2.75,11.1,[176,66,40],0);
  { const P=[]; drum(P,21.6,8.4,H.GRN); drum(P,22.2,9.6,RED); drum(P,20.8,9.8,H.GRN); for(let i=0;i<6;i++) H.c8(P,8.4+i*.5,0,-19.8,.22,1.6,i%2?[60,110,72]:[200,200,196]); mesh(P); }
  tufts([[-22.8,12.4],[22.6,6.4],[22.8,-21],[5.4,13.2]]);
},

// 1: plinth and slipway poured, crane foundation and first tower section, hull rings, columns and roof tiles delivered
build1(H){
  const C=CN(H), {m,block,mesh,bb,shade,pick,siteboard,steelframe,PRIMER,at,cy}=H;
  plinth(H);
  { const L=[]; for(let x=HX0+1;x<HX1-1;x+=6.4) for(let z=HZ0+1;z<HZ1-1;z+=6.6){ bb(L,x-.06,x+.06,PL,PL+1.4,z-.06,z+.06,[132,80,56]); bb(L,x-.5,x+.5,PL,PL+.25,z-.5,z+.5,[150,148,142]); } 
    // red columns and pallets of green tile waiting on the slab
    for(let i=0;i<5;i++) L.push([at(cy(.5,.5,8,10),-12,PL+.5+(i>2?.86:0),-8+(i%3)*1.05+(i>2?.5:0),0,0,Math.PI/2),shade(C.RED[0],.15)]);
    [[-19,-1.4],[-16.4,-1.4],[-19,1.4]].forEach(([x,z])=>{ bb(L,x-1.05,x+1.05,PL,PL+.2,z-1.05,z+1.05,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-1+i*.5,x-.55+i*.5,PL+.2+j*.42,PL+.58+j*.42,z-1,z+1,shade(pick(C.GREEN_TILE),.25)); }); mesh(L); }
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:5,nz:2,floors:2,upto:.3});
  slipway(H,{ways:0,cradles:0});
  { const L=[]; bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[170,168,162]); tube(H,L,[CRX,1.4,CRZ],[CRX,5.0,CRZ],[2.7,2.7],[2.62,2.62],'y',PALE,{seg:1.75,col:1.35}); for(let i=0;i<6;i++) bb(L,14,21,.1+(i>>1)*.4,.42+(i>>1)*.4,8.6+(i%2)*.8,9.2+(i%2)*.8,shade(PRIMER[0],.3)); mesh(L); }
  hullRing(H,13.2,13.0,4.4,{q:PRIM});
  siteboard(22.4,8.6,0);
},

// 2: the hall's portal frames stand full height with the curved eave frames on top, the annex framed, the crane tower up, the first boat rings inside
build2(H){
  const C=CN(H), RF=roofs(C), {m,block,face,mesh,bb,shade,pick,siteboard,steelframe,scaffold}=H;
  plinth(H);
  { const L=[],X=[HX0+.4,-16.6,-10.2,-3.8,HX1-.4],c=()=>shade(pick(H.PRIMER),.2); X.forEach(x=>{ [HZ0+.4,MZ0,MZ1,HZ1-.4].forEach(z=>bb(L,x-.3,x+.3,PL,HE,z-.3,z+.3,c())); bb(L,x-.25,x+.25,HE-1.2,HE,HZ0+.4,HZ1-.4,c()); }); [HZ0+.4,HZ1-.4].forEach(z=>{ [PL+8,PL+16,HE-.6].forEach(y=>bb(L,HX0+.4,HX1-.4,y-.3,y,z-.2,z+.2,c())); }); [PL+8,PL+16].forEach(y=>bb(L,HX0+.2,HX0+.6,y-.3,y,HZ0,HZ1,c()));
    for(let i=0;i<X.length-1;i++){ L.push([H.bg([X[i],PL+.3,HZ1-.4],[X[i+1],HE-1.2,HZ1-.4],.12,.12,4),c()]); } mesh(L); }
  C.roofframe({...RF.hall,deck:0,wood:0}); C.pillars([[HX1+1.4,DZ0-.75],[HX1+1.4,DZ1+.75]],PL-.25,DH,.52); { const D=[]; face('x',HX1).bb(D,DZ0-1.6,DZ1+1.6,DH,DH+.8,-.6,1.8,shade(H.PRIMER[1],.1)); [DZ0-1.4,DZ1+1.4].forEach(z=>bb(D,HX1-.6,HX1,PL,DH+.4,z-.25,z+.25,shade(H.PRIMER[0],.1))); mesh(D); }
  scaffold(face('z',HZ1),HX0+.4,-6,10); block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:5,nz:2,floors:2}); C.wall(face('z',AZ1),AX0+.05,-8,.05,3.6,'greybrick',{len:1.25,h:.6}); block(AX0,-8,AZ1-.5,AZ1,.4,3.6,m.slab); C.roofframe({...RF.annex,deck:0});
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-14,PL+1.5+SR,SUBZ); submarine(H,{group:g,x0:-6,x1:6,sail:0,rings:[-3,0,3],cols:PRIM}); { const L=[]; [-10.8,-5.8,-.8].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-2.8,SUBZ+2.8,[222,160,38])); mesh(L); }
  crane(H,{jib:0});
  siteboard(22.4,8.6,0);
},

// 3: hall clad except the door end, tiles on the far half, lantern ribs bare; annex closed under its unfinished eave; crane complete; boat joined
build3(H){
  const C=CN(H), RF=roofs(C), {m,block,face,mesh,bb,shade,pick,siteboard,scaffold}=H;
  hall(H,{roofDone:0,doorWall:0});
  { const L=[],c=()=>shade(pick(H.PRIMER),.2); [HZ0+.4,DZ0-1.4,DZ1+1.4,HZ1-.4].forEach(z=>bb(L,HX1-.5,HX1+.1,PL,HE,z-.3,z+.3,c())); [PL+8,PL+16,DH+1].forEach(y=>[[HZ0,DZ0],[DZ1,HZ1]].forEach(([a,b])=>bb(L,HX1-.5,HX1+.1,y-.3,y,a,b,c()))); bb(L,HX1-.5,HX1+1.4,DH,DH+.8,DZ0-1.6,DZ1+1.6,c()); mesh(L); C.pillars([[HX1+1.4,DZ0-.75],[HX1+1.4,DZ1+.75]],PL-.25,DH,.52); }
  { const y=C.roofframe({...RF.hall,part:(sd,u)=>sd===1||sd===3||(sd===0&&u<.05)}).top; block(LX0,LX1,MZ0,MZ1,y,y+.4,m.slab); const L=[]; for(let i=0;i<=8;i++) [MZ0+.2,MZ1-.2].forEach(z=>{ const x=LX0+.2+i*(LX1-LX0-.4)/8; bb(L,x-.14,x+.14,y,y+MH,z-.14,z+.14,shade(pick(H.PRIMER),.2)); }); [MZ0+.2,MZ1-.2].forEach(z=>bb(L,LX0,LX1,y+MH-.25,y+MH+.1,z-.16,z+.16,shade(pick(H.PRIMER),.2))); mesh(L); barrel(H,C,LX0,LX1,MZ0,MZ1,y+MH,2.0,{part:.4}); }
  scaffold(face('x',HX1),DZ1+1.6,HZ1-.4,HE-3); annex(H,{done:0,roof:0}); { const y=C.roofframe({...RF.annex,part:(sd,u)=>sd!==2&&(sd!==0||u<.1)}).top; block(PX0,PX1,PVZ0,PVZ1,y-.1,y+1.2,m.slab); C.roofframe({...RF.pav}); const L=[]; [[PX0+.2,PVZ0+.2],[PX1-.2,PVZ0+.2],[PX0+.2,PVZ1-.2],[PX1-.2,PVZ1-.2]].forEach(([x,z])=>bb(L,x-.2,x+.2,y,PVH,z-.2,z+.2,shade(C.RED[0],.15))); mesh(L); } scaffold(face('z',AZ1),-6,AX1,AE-1.4);
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-12,PL+1.5+SR,SUBZ); submarine(H,{group:g,x0:-10,x1:SB[3],sail:0,tiles:(a)=>a<4,rings:[-1,4]}); { const L=[]; [-7,-3,1].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-2.8,SUBZ+2.8,[222,160,38])); mesh(L); }
  crane(H,{hook:0});
  siteboard(22.4,8.6,0);
},

// 1: just hit: the hall roof gone and walls torn, the boat burnt with its sail standing, the crane jib down across the slip
destroyed1(H){
  const C=CN(H), RF=roofs(C), {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,lattice}=H;
  scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab);
  steelframe(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,HE,{nx:5,nz:4,floors:3,upto:.62,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(face('z',HZ1),HX0,HX1,s=>HE*.6-Math.abs(s+8)*.5,{w:1.3}); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?PL+(s>DZ1-3?6:0):HE*.7-Math.abs(s-HZ0)*.3,{w:1.3}); broken(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>HE*.75,{w:1.3}); broken(flipF(face('z',HZ0+.6)),HX0,HX1,s=>HE*.8-Math.max(0,s)*.4,{w:1.3});
  rubble(HX0+1,HX1-1,HZ0+1,HZ1-1,4.4,220,{ember:.1});
  // the tiled eave has dropped with the walls and hangs in patches; charred door columns still stand
  C.brokenroof({...RF.hall,y:15.6,h:2.2,sag:1.1,keep:.42,drop:13}); C.brokenroof({...RF.annex,y:7.4,sag:.7,keep:.42,drop:7}); C.tilefall(HX1+.4,HX1+3,1,4.2,16,C.GREEN_TILE,3); C.tilefall(AX1,6,5,12.4,60,C.GREEN_TILE); { const P=[]; [[DZ0-.75,15],[DZ1+.75,9]].forEach(([z,h])=>P.push([H.at(H.cy(.48,.52,h,12),HX1+1.4,PL-.3+h/2,z),[96,36,29]])); mesh(P); }
  block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); broken(face('z',AZ1),AX0,AX1,s=>AE*.6-Math.abs(s+12)*.25); broken(face('x',AX1),AZ0,AZ1,s=>5); broken(flipF(face('z',AZ0+.4)),AX0,AX1,s=>AE*.7); trim(face('z',AZ1),AX0+.3,-15,AE*.45,.3); rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.4,90,{ember:.1});
  slipway(H,{burnt:1});
  const g=subGroup(H); submarine(H,{group:g,x0:-8,cols:(a)=>a>-2&&a<4?pick(BURNT):pick(TILE),burnt:1,tiles:(a,b,t)=>!(a>-3&&a<5&&Math.cos(t)>.2)});
  // the crane: tower stands, the jib broke off and lies across the slip
  { const L=[]; bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[120,118,112]); tube(H,L,[CRX,1.4,CRZ],[CRX,CRH*.8,CRZ],[2.7,2.7],[2.14,2.14],'y',[[150,146,140],[120,116,110],[96,92,88]],{seg:1.75,col:1.35}); tube(H,L,[CRX,21.4,CRZ],[CRX,24.9,CRZ],[2.4,2.4],[2.34,2.34],'y',CHARR,{seg:1.75,col:1.35}); H.broken(H.face('x',CRX+2.2),CRZ-2.2,CRZ+2.2,s=>CRH*.8+1.5+Math.sin(s*2)*1.2,{t:.3});
    const A=[CRX-1,CRH*.78,CRZ+1],B=[SX1-2.4,1.2,SZ1+1.4]; [[-1.4,0],[1.4,0],[-1.4,3],[1.4,3]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy*.8,A[2]],[B[0]+dx,B[1]+dy,B[2]],.22,.22,4),[138,54,40]])); for(let i=0;i<10;i++){ const t0=i/10,t1=(i+1)/10,p=t=>A.map((v,k)=>v+(B[k]-v)*t); const a=p(t0),b=p(t1); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-1.4,b[1]+3,b[2]],.12,.12,4),[122,50,38]],[bg([a[0]+1.4,a[1],a[2]],[b[0]+1.4,b[1]+3,b[2]],.12,.12,4),[122,50,38]]); }
    mesh(L); }
},

// 2: low heap: hall plinth with burnt stumps, the boat's broken bow on the slip, the crane jib lying across it
destroyed2(H){
  const C=CN(H), {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,BURNT,at,GEO,R,J}=H;
  scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); block(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,PL,PL+.12,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>PL+1.8+Math.sin(s*.7)*.8,{w:1.3}); broken(face('x',HX1),HZ0,HZ1,s=>PL+1.4+Math.sin(s)*.5,{w:1.3}); broken(flipF(face('z',HZ0+.6)),HX0,HX1,s=>PL+2.6,{w:1.3}); broken(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>PL+2.2,{w:1.3});
  // heap on the hall floor: burnt sheets, bent beams, a few embers
  { const L=[],Q=[]; for(let i=0;i<320;i++){ const u=R(),v=R(),x=HX0+1+(HX1-HX0-2)*u,z=HZ0+1+(HZ1-HZ0-2)*v,f=Math.sin(Math.PI*u)*Math.sin(Math.PI*v),y=PL+.1+2.6*f*(.3+R()*.7),k=R(); L.push([at(k<.7?GEO(.8+R()*1.6,.18+R()*.3,.6+R()*1.2):GEO(2+R()*2.6,.22,.22),x,y,z,J(.8),R()*3,J(.8)),k<.7?shade(pick(BURNT),.35):shade([112,70,50],.4)]); if(R()<.05) Q.push([at(GEO(.4,.12,.3),x,y+.3,z),[255,122,32]]); } mesh(L); mesh(Q,m.sign); }
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.0,120); C.tilefall(HX0+2,HX1-1,HZ0+2,HZ1-1,110,C.GREEN_TILE,PL+1.4); C.tilefall(AX0+1,AX1,AZ0+1,AZ1,80,C.GREEN_TILE,1.4); C.brokenroof({x0:-19,x1:-9,z0:-9,z1:0,y:PL+1.2,h:2.0,run:1.9,over:1,lift:1,kind:'skirt',deck:0,cols:C.GREEN_TILE,keep:.5,sag:1.1,drop:1.6}); slipway(H,{burnt:1,cradles:0,ways:1});
  const g=H.group(PIV[0]-3,PL+2.4,SUBZ); g.rotation.z=-ANG; g.scale.set(1,.55,1); submarine(H,{group:g,x0:2,x1:SB[3],sail:0,cols:BURNT,burnt:1,tiles:(a,b,t)=>Math.cos(t)<.6});
  { const L=[]; const A=[CRX-7,1.4,CRZ+4],B=[CRX-1,1.4,SZ1+.6]; [[-1.4,0],[1.4,0],[-1.4,2.4],[1.4,2.4]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy,A[2]],[B[0]+dx,B[1]+dy*.6,B[2]],.22,.22,4),[122,50,38]])); for(let i=0;i<9;i++){ const t=i/9,p=A.map((v,k)=>v+(B[k]-v)*t); L.push([bg([p[0]-1.4,p[1],p[2]],[p[0]+1.4,p[1]+2.2,p[2]+2.4],.12,.12,4),[112,48,38]]); } bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[110,108,104]); tube(H,L,[CRX,1.4,CRZ],[CRX,4.6,CRZ],[2.7,2.7],[2.6,2.6],'y',[[120,116,110],[96,92,88]]); mesh(L); }
}});
}
