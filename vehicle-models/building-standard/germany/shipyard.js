// German advanced shipyard (de-shipyard), 5 × 5 tiles: the same plan as `shipyard`. Kept: the huge building hall with the submarine rolling out down
// the slipway, the hammerhead crane over it (jib and trolley move), the outfitting block along the front, the shop at the back, hull rings on cradles.
// German: a modern brick yard of the coast. The hall is clinker set in a black steel grid with tall fields of glass, a glass wall around the door and
// the yellow board WERFT over it, a long glass lantern and solar rows on the flat roof; the offices hang in slate above a clinker foot, white ribbon
// windows and a stair corner all in glass; a tall round clinker stack behind; the crane tower stands on a black and yellow foot.
{
// ---------- every number (metres): the same as `shipyard` ----------
const HX0=-23, HX1=3.6, HZ0=-15, HZ1=4.6, PL=3.0, HE=25.5;     // building hall: plan, plinth height, eaves
const MZ0=-8.2, MZ1=-1.8, MH=2.8;                              // roof lantern along the ridge line
const DZ0=-10.4, DZ1=.4, DH=19.4, IX=-8;                     // hall door (z span, height) and depth of the lit bay inside
const AX0=-23, AX1=1.8, AZ0=4.6, AZ1=12.6, AE=11.8;           // outfitting block along the front
const SX1=23, SZ0=-14.4, SZ1=4.4, SY1=.5;                     // slipway: end, sides, height at the sea end
const SUBZ=-5.0, SR=3.4;                                      // submarine: centre line, hull radius
const SLOPE=(PL-SY1)/(SX1-HX1), ANG=Math.atan(SLOPE);         // slipway fall
const PIV=[HX1+4.6,PL+1.5+SR-4.6*SLOPE,SUBZ];                 // submarine axis origin, a little out of the door
const CRX=19.2, CRZ=-18.6, CRH=36, JZ0=-23.4, JZ1=2.4;        // hammerhead crane: tower, jib height and jib ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const TILE=[[56,60,63],[62,66,69],[51,55,58],[67,71,74],[59,63,66]], PRIM=[[168,86,54],[156,78,50],[178,94,60]], YELS=[[224,162,40],[214,152,34],[232,172,50]], PALE=[[86,92,96],[76,82,86],[96,102,106]];
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// ---------- the submarine: hull of revolution in anechoic tiles, sail with planes, X-rudders and pump-jet ----------
// local frame: x along the axis (bow +), y up, z across; the group sits on the slipway, tilted with it
const SB=[-24,-13,8.6,13.2];                                // stern tip, end of the parallel body, start of the bow, bow tip
const rad=x=>x<SB[1]?SR*(.3+.7*Math.pow(Math.max(0,(x-SB[0])/(SB[1]-SB[0])),.75)):x<SB[2]?SR:SR*Math.sqrt(Math.max(0,1-Math.pow((x-SB[2])/(SB[3]-SB[2]),2)));
function submarine(H,{group}={}){ const {THREE,add,m,merge,shade,pick,bg}=H, g=group, x0=SB[0], x1=SB[3], cols=TILE, L=[], C=[], n=26;
  const st=[]; for(let x=x0;x<x1-.01;){ const d=x>SB[2]?.8:1.45; st.push([x,Math.min(x1,x+d)]); x+=d; }
  const P=(x,a,r)=>[x,(r??rad(x))*Math.cos(a),(r??rad(x))*Math.sin(a)];
  st.forEach(([a,b],i)=>{ for(let k=0;k<n;k++){ const t0=(k+(i%2)*.5)/n*2*Math.PI,t1=t0+2*Math.PI/n,rb=Math.max(.05,rad(b)); quad(C,P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1),[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)]);
    plate4(THREE,L,[P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1)],[x1>SB[2]&&a>SB[2]?.6:0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.045,shade(pick(cols),.12),.05); } });
  add(geo(THREE,C),m.black,0,0,0,g);
  { const s0=2.6,s1=7.2,y0=SR-.3,y1=SR+4.2,w=.9,S=[];
    S.push([new THREE.BoxGeometry(s1-s0,y1-y0,2*w).translate((s0+s1)/2,(y0+y1)/2,0),[30,32,34]]); { const c=new THREE.CylinderGeometry(w,w,y1-y0,12,1,false,0,Math.PI); c.translate(s1,(y0+y1)/2,0); S.push([c,[30,32,34]]); }
    for(let x=s0;x<s1-.05;x+=1.25) for(let y=y0+.3;y<y1-.05;y+=1.1) [-1,1].forEach(s=>plate4(THREE,L,[[x,y,s*w],[Math.min(s1,x+1.25),y,s*w],[Math.min(s1,x+1.25),Math.min(y1,y+1.1),s*w],[x,Math.min(y1,y+1.1),s*w]],[0,0,s],.06,shade(pick(cols),.12)));
    S.push([new THREE.BoxGeometry(s1-s0+.8,.22,2*w+.3).translate((s0+s1)/2+.3,y1+.1,0),[44,46,48]]);
    [-1,1].forEach(s=>S.push([new THREE.BoxGeometry(1.6,.22,2.1).translate(s1-.9,y1-1.3,s*(w+1.0)),[36,38,40]]));
    [[3.8,2.8,.16],[4.6,2.2,.14],[5.4,1.6,.12],[6.2,2.6,.18]].forEach(([x,h,r])=>S.push([bg([x,y1,0],[x,y1+h,0],r,r*.8,6),[60,64,66]]));
    S.push([new THREE.BoxGeometry(.6,.6,.6).translate(5.4,y1+1.9,0),[60,64,66]]);
    add(merge(S),m.any,0,0,0,g); }
  { const R=[]; // X rudders, pump-jet shroud and its cone
    [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(a=>{ const G=new THREE.BoxGeometry(3.4,3.2,.3); G.translate(0,1.6+rad(SB[0]+3)*.6,0); G.rotateX(a); G.translate(SB[0]+3.4,0,0); R.push([G,[32,34,36]]); });
    const sh=new THREE.CylinderGeometry(2.0,2.3,2.6,20,1,true); sh.rotateZ(Math.PI/2); sh.translate(SB[0]+.6,0,0); R.push([sh,[40,42,44]]); add(merge(R),Object.assign(m.any.clone(),{side:THREE.DoubleSide}),0,0,0,g); }
  if(L.length) add(merge(L),m.any,0,0,0,g); }
const subGroup=(H)=>{ const g=H.group(PIV[0],PIV[1],PIV[2]); g.rotation.z=-ANG; return g; };
// world height of the hull bottom at x, and of the slipway top at x
const subBottom=x=>{ const lx=(x-PIV[0])/Math.cos(ANG); return PIV[1]-(x-PIV[0])*SLOPE-rad(lx)/Math.cos(ANG); };
const slipY=x=>x<=HX1?PL:PL-(x-HX1)*SLOPE;

// ---------- slipway: sloped concrete ramp, ground ways, cradles ----------
function slipway(H){ const {THREE,m,extrude,root,mesh,bb,shade,pick,CONC,bg,c8,YEL,face,skin}=H, L=[], cols=CONC;
  extrude([[HX1-.2,0],[SX1,0],[SX1,SY1],[HX1-.2,PL]],SZ1-SZ0,m.slab,(SZ0+SZ1)/2,root,0);
  // top: sloped concrete bays
  const n=Math.round((SX1-HX1)/2.4),k=Math.round((SZ1-SZ0)/2.3); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n,z0=SZ0+j*(SZ1-SZ0)/k,z1=z0+(SZ1-SZ0)/k; plate4(THREE,L,[[x0,slipY(x0),z0],[x1,slipY(x1),z0],[x1,slipY(x1),z1],[x0,slipY(x0),z1]],[0,1,0],.08,shade(pick(cols),.14),.02); }
  // sides: concrete panels following the slope
  [SZ1,SZ0].forEach((z,e)=>{ for(let i=0;i<n;i++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n; for(let y=0;y<slipY(x0)-.1;y+=1.5){ const ya=Math.min(slipY(x0),y+1.5),yb=Math.min(slipY(x1),y+1.5); if(yb<=y+.05) continue; plate4(THREE,L,[[x0,y,z],[x1,y,z],[x1,yb,z],[x0,ya,z]],[0,0,e?-1:1],.08,shade(pick(cols),.14),.03); } } });
  // sea end: stepped quay edge
  for(let i=0;i<3;i++) bb(L,SX1-.2-i*.6,SX1+.2-i*.6,0,SY1*.35*(i+1)+.02,SZ0,SZ1,shade(pick(cols),.1));
  mesh(L);
  { const W=[]; [SUBZ-2.6,SUBZ+2.6].forEach(z=>{ W.push([bg([HX1-.2,PL+.2,z],[SX1-.6,SY1+.2,z],.4,.4,4),[80,86,90]],[bg([HX1-.2,PL+.45,z],[SX1-.6,SY1+.45,z],.14,.14,4),[150,154,154]]); }); mesh(W); }
  { const Cr=[]; for(let x=HX1+1.8;x<SX1-1;x+=3.2){ const b=subBottom(x),y=slipY(x); if(b<y+.3) continue; [SUBZ-2.6,SUBZ+2.6].forEach(z=>bb(Cr,x-.45,x+.45,y+.2,b+.5,z-.5,z+.5,YEL)); bb(Cr,x-.5,x+.5,b-.2,b+.4,SUBZ-3.2,SUBZ+3.2,[222,160,38]); bb(Cr,x-.55,x+.55,b+.3,b+.55,SUBZ-1.6,SUBZ+1.6,[150,112,68]); } mesh(Cr); }
  // edge rails along both sides of the slip
  { const R=[]; [SZ0+.2,SZ1-.2].forEach(z=>{ [.6,1.12].forEach(h=>R.push([bg([HX1+.3,PL+h,z],[SX1-.3,SY1+h,z],.055,.055,4),YEL])); for(let x=HX1+.3;x<=SX1-.2;x+=2.2) R.push([bg([x,slipY(x),z],[x,slipY(x)+1.12,z],.055,.055,4),YEL]); }); mesh(R); } }

// ---------- the building hall: brick in a steel grid, glass front, lantern and solar rows ----------
function hall(H){ const C=DE(H), {flip}=C, {m,block,face,trim,mesh,bb,shade,flat,hazard,glaze}=H, FX=face('x',HX1), FZ=face('z',HZ1), W=[214,220,222], DK=[48,52,56], LT=[255,226,160], L=[], Q=[], B=flip(face('x',HX0)), N=flip(face('z',HZ0)), c=(DZ0+DZ1)/2;
  block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); C.wall(FX,HZ0,HZ1,.02,PL,'tuff',{holes:[[DZ0,DZ1,0,PL+.1]]}); [[FZ,HX0,HX1],[B,HZ0,HZ1],[N,HX0,HX1]].forEach(([F,a,b])=>C.wall(F,a,b,.02,PL,'tuff',{}));
  block(HX0+.1,IX,HZ0+.1,HZ1-.1,PL,HE,m.slab); block(IX,HX1,HZ0+.1,DZ0,PL,HE,m.slab); block(IX,HX1,DZ1,HZ1-.1,PL,HE,m.slab); block(IX,HX1,DZ0,DZ1,DH+1.4,HE,m.slab);
  block(IX,HX1,DZ0,DZ1,PL,PL+.12,m.inC); block(IX,IX+.3,DZ0,DZ1,PL,DH+1.4,m.inC); [DZ0+.4,DZ1-.4].forEach(z=>block(IX,HX1-.4,z-.3,z+.3,DH-1.2,DH-.6,m.inS)); { const G=[]; for(let x=IX+2;x<HX1-1;x+=3.2) [SUBZ-4.4,SUBZ+4.4].forEach(z=>bb(G,x-.6,x+.6,DH+.9,DH+1.3,z-.3,z+.3,LT)); mesh(G,m.lamp); }
  // long side: brick fields, two rows of glass, a tall glass bay in every third field
  C.stahlfach(FZ,HX0,HX1,PL,HE-.1,{nx:9,ny:8,cell:(i,j)=>j===7?'b':j>=5||i%3===1?'g':'b',warm:.15}); C.stahlfach(B,HZ0,HZ1,PL,HE-.1,{nx:7,ny:8,cell:(i,j)=>j===5||j===6||i===3?'g':'b'}); C.stahlfach(N,HX0,HX1,PL,HE-.1,{nx:9,ny:8,cell:(i,j)=>j===5||j===6?'g':'b'});
  // sunny front: glass on both sides of the door, white header, the board
  const top=DH+2.2; [[HZ0,DZ0-1.2],[DZ1+1.2,HZ1]].forEach(([a,b])=>C.stahlfach(FX,a,b,PL,top,{nx:1+(b-a>3.2),ny:7,cell:(i,j)=>j?'g':'b',warm:.2})); C.wall(FX,HZ0,HZ1,top,HE-.05,'klinker',{cols:C.ZECHE}); FX.bb(L,HZ0-.1,HZ1+.1,top-.15,top+.2,0,.6,DK);
  { const D=[]; FX.bb(D,DZ0-1.2,DZ1+1.2,DH,DH+2.05,0,1.2,[96,104,108]); for(let i=0;i<4;i++) FX.bb(D,DZ0-1,DZ1+1,DH+.15+i*.46,DH+.56+i*.46,1.2,1.4,shade(C.MOOS,.1)); mesh(D); } hazard(FX,DZ0-1.2,DZ0-.2,PL,DH,-.1,1.0,1); hazard(FX,DZ1+.2,DZ1+1.2,PL,DH,-.1,1.0,1); hazard(FX,DZ0-1.2,DZ1+1.2,DH-.5,DH,-.1,.95,0);
  C.hsign(FX,(HZ0+HZ1)/2,HE-1.65,'WERFT',{size:2.3,pad:.5}); trim(FZ,HX0,HX1,HE-.6,.5); [[HZ0,-10.4],[0,HZ1]].forEach(([a,b])=>trim(FX,a,b,HE-.6,.5)); FX.bb(L,HZ1-.35,HZ1+.35,PL,HE,-.3,.5,DK); FX.bb(L,HZ0-.1,HZ0+.35,PL,HE,0,.5,DK);
  const y=flat(HX0,HX1,HZ0,HZ1,HE,{p:1.0,o:.4}); block(HX0+2,HX1-2,MZ0,MZ1,y,y+MH,m.slab); [face('z',MZ1),flip(face('z',MZ0))].forEach(F=>glaze(F,HX0+2.2,HX1-2.2,y+.3,y+MH-.2,22,2,{warm:.14,fr:0})); glaze(face('x',HX1-2),MZ0+.2,MZ1-.2,y+.3,y+MH-.2,5,2,{warm:.2,fr:0}); for(let i=0;i<=8;i++) bb(L,HX0+2+i*2.83-.15,HX0+2+i*2.83+.15,y,y+MH,MZ1,MZ1+.3,DK); C.seamroof({kind:'gable',mat:'kupfer',x0:HX0+2,x1:HX1-2,z0:MZ0,z1:MZ1,y:y+MH,h:1.7,over:.5,overl:.4,gable:'schiefer',ax:'x',band:0,s:.8});
  C.pvreihen(HX0+1.2,HX1-1.4,-.4,HZ1-1.1,y,{step:2.6,d:1.8,w:1.3}); C.pvreihen(HX0+1.2,HX1-1.4,HZ0+1.4,MZ0-1.6,y,{step:2.6,d:1.8,w:1.3}); C.downpipe(FZ,[HX0+.3,HX1-.5],AE,HE-.6,{q:DK});
  { const s0=HZ0+1.0; for(let i=0;i<6;i++) FX.bb(L,s0+i*.42,s0+(i+1)*.42,0,PL*(i+1)/6,0,1.6,shade(C.QUADER[2],.1)); } [DZ0-2.6,DZ1+2.6].forEach(s=>{ FX.bb(L,s-.45,s+.45,DH+1.0,DH+1.35,0,1.2,DK); FX.bb(Q,s-.36,s+.36,DH+.88,DH+1.0,.12,1.1,LT); }); mesh(L); mesh(Q,m.sign); }

// ---------- outfitting block: offices hung in slate over a clinker foot, white ribbon windows, glass stair corner ----------
function annex(H){ const C=DE(H), {flip}=C, {m,block,face,trim,mesh,at,GEO,flat,shutter,hazard}=H, FZ=face('z',AZ1), FX=face('x',AX1), WX=flip(face('x',AX0)), DK=[48,52,56], LT=[255,226,160], L=[], Q=[], T=AE+4.4, sx=AX1-5, sz=AZ1-4.6, W=[238,235,226];
  block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); block(sx,AX1,sz,AZ1,AE,T,m.slab); const g1=C.glashaut(FZ,sx+.1,AX1-.02,.5,T-.4,{floor:3.6,warm:.24}), g2=C.glashaut(FX,sz+.1,AZ1-.02,.5,T-.4,{floor:3.6,warm:.24}); L.push([at(GEO(.24,T-.6,.24),AX1+.08,T/2+.1,AZ1+.08),DK]);
  const bz=[5.0,8.8].map(y=>C.bandfenster(FZ,AX0+.9,sx-.7,y,y+1.9,{q:W,warm:.24})), bx=[5.0,8.8].map(y=>C.bandfenster(FX,AZ0+.6,sz-.4,y,y+1.9,{q:W,warm:.24})), dr=[[-13.4,-7.4,0,3.9]];
  C.wall(FZ,AX0,AX1,.02,4.3,'klinker',{holes:[g1,...dr,...C.holes([[-20.2,2.4],[-16.8,2.4]],1.7,1.6)]}); C.fenster(FZ,[[-20.2,2.4],[-16.8,2.4]],1.7,1.6,{rahmen:'weiss',k:1}); C.wall(FZ,AX0,AX1,4.3,AE-.05,'schiefer',{holes:[g1,...bz]}); C.wall(FX,AZ0,AZ1,.02,4.3,'klinker',{holes:[g2]}); C.wall(FX,AZ0,AZ1,4.3,AE-.05,'schiefer',{holes:[g2,...bx]}); const bw=C.bandfenster(WX,AZ0+.8,AZ1-.8,8.8,10.7,{q:W}); C.wall(WX,AZ0,AZ1,.02,4.3,'klinker',{}); C.wall(WX,AZ0,AZ1,4.3,AE,'schiefer',{holes:[bw]});
  [[FZ,AX0,sx],[FX,AZ0,sz]].forEach(([F,a,b])=>{ F.bb(L,a,b,4.15,4.4,0,.45,W); F.bb(L,a-.05,b,AE-.15,AE+.2,0,.5,W); trim(F,a,b,AE-.55,.4); }); shutter(FZ,-12.8,-8.0,.1,3.7,C.MOOS); hazard(FZ,-13.4,-12.8,0,3.8,0,.55,1); hazard(FZ,-8.0,-7.4,0,3.8,0,.55,1);
  const y=flat(AX0,sx,AZ0,AZ1,AE,{p:.6}); C.pvreihen(AX0+.9,sx-1.2,AZ0+1.2,AZ1-.9,y,{step:2.5,d:1.7,w:1.25}); C.wall(flip(face('x',sx)),sz,AZ1,AE,T,'schiefer',{}); C.wall(flip(face('z',sz)),sx,AX1,AE,T,'schiefer',{}); block(sx-.35,AX1+.5,sz-.35,AZ1+.5,T-.4,T,m.dark); block(sx-.45,AX1+.6,sz-.45,AZ1+.6,T,T+.3,m.slab); [[FZ,sx,AX1+.6],[FX,sz,AZ1+.6]].forEach(([F,a,b])=>trim(C.off(F,.45),a,b,T-.2,.3));
  [-18.5,-6.2].forEach(s=>{ FZ.bb(L,s-.4,s+.4,3.6,3.85,0,.9,DK); FZ.bb(Q,s-.32,s+.32,3.5,3.6,.12,.84,LT); }); mesh(L); mesh(Q,m.sign); }

// ---------- shop on the back of the hall, tall stack ----------
function backShop(H){ const C=DE(H), {flip}=C, {m,block,face,trim,flat,shutter,hazard}=H, X0=-23,X1=1,Z0=-23,Z1=HZ0,E=13.2, FX=face('x',X1), N=flip(face('z',Z0)), B=flip(face('x',X0)); block(X0,X1,Z0,Z1,0,E,m.slab);
  C.stahlfach(FX,Z0,Z1,.2,E,{nx:3,ny:5,cell:(i,j)=>j===3?'g':'b',holes:[[Z0+1.2,Z0+6.4,0,6.5]]}); shutter(FX,Z0+1.8,Z0+5.8,.1,6.2,C.MOOS); hazard(FX,Z0+1.2,Z0+1.8,0,6.3,0,.55,1); hazard(FX,Z0+5.8,Z0+6.4,0,6.3,0,.55,1); C.stahlfach(N,X0,X1,.2,E,{nx:9,ny:5,cell:(i,j)=>j===3?'g':'b'}); C.stahlfach(B,Z0,Z1,.2,E,{nx:3,ny:5,cell:(i,j)=>j===3?'g':'b'});
  const y=flat(X0,X1,Z0,Z1,E,{p:.8}); trim(FX,Z0-.35,Z1,E+.4,.5); C.schlot(-3.2,-19.2,39,1.5,{y0:y-.2}); C.pvreihen(X0+1,-6.4,Z0+1.2,Z1-1.2,y,{step:2.6,d:1.8,w:1.3}); }

// ---------- a tapered box member clad in small panels ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- hammerhead crane: plated tower, slewing deck, deep yellow truss jib with a king post and stays ----------
function crane(H){ const {mesh,bb,bg,shade,pick,add,m,THREE,face,trim,YEL,c8}=H, L=[], top=CRH;
  bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[170,168,162]); tube(H,L,[CRX,1.4,CRZ],[CRX,top,CRZ],[2.7,2.7],[2,2],'y',PALE,{seg:1.75,col:1.35});
  { const C=DE(H); for(let i=0;i<7;i++) bb(L,CRX-2.82,CRX+2.82,1.4+i*.8,2.2+i*.8,CRZ-2.82,CRZ+2.82,i%2?C.GELB:C.SCHWARZ); }
  // caged ladder and rest platforms on the sunny face
  { const x=CRX+2.7,z0=CRZ-.6,z1=CRZ+.6; for(let y=2;y<top-1;y+=.6) L.push([new THREE.BoxGeometry(.12,.08,1.2).translate(x+.5,y,CRZ),[60,64,66]]); [z0,z1].forEach(z=>L.push([bg([x+.5,1.4,z],[x+.25,top,z],.05,.05,4),[60,64,66]])); for(let y=7;y<top-2;y+=7) bb(L,x-.1,x+1.4,y,y+.15,z0-.6,z1+.6,YEL); }
  { const y=CRH; bb(L,CRX-2.4,CRX+2.4,y,y+.5,CRZ-2.4,CRZ+2.4,[96,104,108]); c8(L,CRX,y+.5,CRZ,2.4,.6,[60,64,66],20); bb(L,CRX-2.8,CRX+2.8,y+1.1,y+1.6,CRZ-3.2,CRZ+3.2,[110,116,120]);
    bb(L,CRX+1.8,CRX+3.7,y-2.3,y+.1,CRZ+1.0,CRZ+2.8,[214,220,222]); bb(L,CRX+3.7,CRX+3.82,y-1.9,y-.5,CRZ+1.2,CRZ+2.6,[84,128,140]); bb(L,CRX+2.0,CRX+3.7,y-1.9,y-.5,CRZ+2.8,CRZ+2.92,[84,128,140]); }
  mesh(L); trim(face('x',CRX+2.05),CRZ-2.05,CRZ+2.05,CRH-3.2,.12);
  { const J=[],T=[],y0=CRH+1.6,y1=CRH+6.2,hw=1.8,Y=YELS, n0=H.root.children.length;
    [[-hw,y0],[hw,y0],[-hw,y1],[hw,y1]].forEach(([dx,y])=>J.push([bg([CRX+dx,y,JZ0],[CRX+dx,y,JZ1],.26,.26,4),shade(Y[0],.06)]));
    for(let z=JZ0,k=0;z<JZ1-.1;z+=2.3,k++){ const z2=Math.min(JZ1,z+2.3); [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,k%2?y0:y1,z],[CRX+dx,k%2?y1:y0,z2],.13,.13,4),shade(Y[1],.06)],[bg([CRX+dx,y0,z],[CRX+dx,y1,z],.13,.13,4),shade(Y[1],.06)])); J.push([bg([CRX-hw,y1,z],[CRX+hw,y1,z2],.1,.1,4),Y[2]],[bg([CRX-hw,y0,z],[CRX+hw,y0,z],.1,.1,4),Y[2]],[bg([CRX-hw,y1,z],[CRX+hw,y1,z],.1,.1,4),Y[2]]); }
    [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,y0,JZ1],[CRX+dx,y1,JZ1],.13,.13,4),Y[1]]));
    // king post over the tower and stays to both ends
    const kp=[CRX,y1+7.5,CRZ]; [[-hw,-1.4],[hw,-1.4],[-hw,1.4],[hw,1.4]].forEach(([dx,dz])=>J.push([bg([CRX+dx*.8,y1,CRZ+dz],kp,.2,.16,4),Y[0]])); [JZ0+.4,JZ1-.2,(CRZ+JZ1)/2].forEach(z=>[-.5,.5].forEach(o=>J.push([bg([CRX+o,kp[1]-.2,kp[2]],[CRX+o*3,y1+.1,z],.07,.07,4),[60,60,60]]))); add(new THREE.SphereGeometry(.34,8,6),m.lamp,kp[0],kp[1]+.3,kp[2]);
    // walkway, machinery house and counterweight at the back end
    bb(J,CRX-hw-.2,CRX+hw+.2,y1+.26,y1+.38,JZ0+4.6,JZ1,[150,154,154]); [-hw,hw].forEach(dx=>[.6,1.1].forEach(h=>J.push([bg([CRX+dx,y1+.38+h,JZ0+4.6],[CRX+dx,y1+.38+h,JZ1],.05,.05,4),YEL])));
    bb(J,CRX-2.5,CRX+2.5,y0-.6,y1+2.6,JZ0,JZ0+4.6,[214,220,222]); for(let i=0;i<6;i++) bb(J,CRX+2.5,CRX+2.62,y0+.2,y1+2.0,JZ0+.4+i*.7,JZ0+.8+i*.7,[150,156,158]); bb(J,CRX-2.7,CRX+2.7,y1+2.6,y1+2.9,JZ0-.2,JZ0+4.8,[96,104,108]); bb(J,CRX-2.3,CRX+2.3,y0-4.2,y0-.6,JZ0+.2,JZ0+2.8,[112,114,114]);
    // trolley over the boat, hook and spreader beam
    const tz=SUBZ-.2; bb(T,CRX-2.1,CRX+2.1,y0-1.3,y0,tz-1.5,tz+1.5,[62,66,68]); { [-.45,.45].forEach(o=>T.push([bg([CRX+o,y0-1.3,tz],[CRX+o,21.2,tz],.06,.06,4),[34,34,34]])); bb(T,CRX-.7,CRX+.7,20.2,21.2,tz-.5,tz+.5,YEL); bb(T,CRX-3.6,CRX+3.6,19.4,19.8,tz-.3,tz+.3,YEL); [-3.2,3.2].forEach(o=>T.push([bg([CRX+o,19.8,tz],[CRX,20.2,tz],.05,.05,4),[34,34,34]])); }
    mesh(J); { const g=H.group(0,0,0); g.name='trolley'; add(H.merge(T),m.any,0,0,0,g); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,CRX,y1+.6,JZ1);
    trim(face('x',CRX+hw+.27),JZ0+4.8,JZ1-.4,(y0+y1)/2,.1);
    // everything above the slewing ring goes into one group turning about the tower axis, so the anim can slew the jib
    const G=H.group(CRX,0,CRZ); G.name='jib'; H.root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=CRX; o.position.z-=CRZ; G.add(o); }); } }

// hull rings waiting in the yard: cut sections of pressure hull on cradles
function hullRing(H,x,z,len,{q=PRIM,r=SR}={}){ const {THREE,mesh,bb,shade,pick,add,m}=H, L=[], n=22; for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n,P=(xx,t)=>[xx,r+.9+r*Math.cos(t),z+r*Math.sin(t)]; for(let s=0;s<len-.05;s+=1.4){ const a=x+s,b=Math.min(x+len,a+1.4); plate4(THREE,L,[P(a,t0),P(b,t0),P(b,t1),P(a,t1)],[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.07,shade(pick(q),.12),.05); } }
  const c=new THREE.CylinderGeometry(r,r,len,n,1,true); c.rotateZ(Math.PI/2); c.translate(x+len/2,r+.9,z); add(c,Object.assign(m.dark.clone(),{side:THREE.DoubleSide}));
  const f=[]; for(let k=0;k<n;k++){ const t=k/n*2*Math.PI; f.push([new THREE.BoxGeometry(.3,.5,1.0).rotateX(t).translate(x+.15,r+.9+(r-.25)*Math.cos(t),z+(r-.25)*Math.sin(t)),[120,124,126]]); } mesh(f);
  [x+.6,x+len-.6].forEach(cx=>{ bb(L,cx-.5,cx+.5,0,1.6,z-r*.8,z+r*.8,[222,160,38]); }); mesh(L); }

registerBuilding({ id:'de-shipyard', name:'German Advanced Shipyard', role:'Builds submarines and capital ships · 5 × 5 tiles', dist:128, ty:17, seed:47,
// in the game the hammerhead crane works over the slip: its trolley runs out along the jib toward the tip carrying the
// hook and spreader and back over the boat, while the whole jib slews a few degrees and back.
anim:{ frames:16, fps:5, run(root,t){ const a=2*Math.PI*t; root.getObjectByName('trolley').position.z+=5.6*(1-Math.cos(a))/2; root.getObjectByName('jib').rotation.y=.1*Math.sin(a); } },

build(H){
  const {m,mesh,bb,shade,pick,drum,tufts,RED}=H, MO=DE(H).MOOS;
  hall(H); annex(H); backShop(H); slipway(H);
  const g=subGroup(H); submarine(H,{group:g});
  crane(H);
  // inside the bay: a work platform tower each side of the boat
  { const L=[],G=[176,182,186]; [SUBZ-5.6,SUBZ+5.6].forEach(z=>{ for(let x=IX+1.2;x<HX1-1.5;x+=3){ [z-.6,z+.6].forEach(zz=>bb(L,x-.07,x+.07,PL,PL+12,zz-.07,zz+.07,G)); } for(let y=PL+2.4;y<PL+12;y+=2.4) bb(L,IX+1,HX1-1.4,y-.12,y,z-.7,z+.7,shade([196,150,92],.2)); }); mesh(L); }
  // yard: two hull rings for the next boat, gas bottles, drums
  hullRing(H,6.4,9.2,4.0,{q:PRIM,r:3.4}); hullRing(H,11.2,9.2,3.4,{q:TILE,r:3.4});
  H.cont(19.4,0,11.0,[86,112,66],0); H.cont(19.4,2.75,11.1,[176,66,40],0);
  { const P=[]; drum(P,21.6,8.4,MO); drum(P,22.2,9.6,RED); drum(P,20.8,9.8,MO); for(let i=0;i<6;i++) H.c8(P,8.4+i*.5,0,-19.8,.22,1.6,i%2?[60,110,72]:[200,200,196]); mesh(P); }
  tufts([[-22.8,12.4],[22.6,6.4],[22.8,-21],[5.4,13.2]]);
} });
}
