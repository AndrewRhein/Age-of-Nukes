// German SAM battery (de-samSite), 3 × 3 tiles: the same plan as `samSite`. Kept: the raised firing platform with its side ramp, three box launchers in
// their revetments, the phased-array radar on its tower (the group `array` swings), the command shelter with aerials, the generator, reload canisters.
// German: platform walls of dark clinker with a yellow and black striped edge; a round brick tower with cream rings and corbels under the radar, slate
// roof round its foot; canisters in green, brown and black; the command post hung in slate with white ribbon windows and solar rows.
{
// ---------- every number (metres): the same as `samSite` ----------
const PX0=-15.4, PX1=11.2, PZ0=-12.2, PZ1=12.2, PH=3.2;        // firing platform and its deck height
const RZ0=12.2, RZ1=16.4, RX0=-9.6, RXT=-3.6, RX1=11.6;          // side ramp: landing from RX0 to RXT, slope down to RX1
const LCH=[[1.2,-7.6,.34],[2.6,0,0],[1.2,7.6,-.34]];             // launchers: pivot x, z, yaw (splayed outward)
const EL=.84, CL=8.6, CS=1.22;                                   // canister elevation, length, cell size
const MX=-10.6, MZ=-3.2, MT=PH+12.4;                             // radar mast foot and top of the mast
const AY=-.42, AT=.38, AW=7.6, AH=7.8;                           // array: yaw (faces +X+Z), back tilt, width, height
const SX0=-14.6, SX1=-6.6, SZ0=4.4, SZ1=11.2, SE=PH+3.8;          // command shelter on the deck
const REV=[[-2.6,7.0,-11.4],[-2.6,7.0,-3.8],[-2.6,7.0,3.8],[-2.6,7.0,11.4]];   // revetment walls along X: x0,x1,z
const BACKW=[-3.4,-11.4,11.4];                                    // revetment back wall: x, z0, z1
const OD=[[78,98,64],[70,90,58],[86,106,70]], CAN=[[78,98,64],[78,98,64],[104,76,54],[46,48,48]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const PREC=[[196,195,190],[187,186,181],[205,204,199],[180,178,172]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const GEO=(H,w,h,d)=>new H.THREE.BoxGeometry(w,h,d), at=(H,g,...a)=>H.at(g,...a);
function platform(H){ const {m,bx,bb,mesh,shade,pick,face,trim,YEL}=H;
  const FX=face('x',PX1), FZ=face('z',PZ1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0));
  bx(PX0,PX1,0,PH-.1,PZ0,PZ1,m.slab);
  const C=DE(H), top=PH-.1;
  [[FX,PZ0,PZ1],[FZ,PX0,PX1],[BX,PZ0,PZ1],[BZ,PX0,PX1]].forEach(([F,a,b])=>C.wall(F,a,b,.05,top,'klinker',{bands:[.6]}));
  // plinth course and coping upstand with a yellow guard rail
  { const L=[]; [[FX,PZ0-.2,PZ1+.2],[FZ,PX0-.2,PX1+.2],[BX,PZ0-.2,PZ1+.2],[BZ,PX0-.2,PX1+.2]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++) { F.bb(L,a+i*(b-a)/n+.04,a+(i+1)*(b-a)/n-.04,PH-.1,PH+.55,-.3,.3,shade(pick(PREC),.1)); for(let q=0;q<4;q++) F.bb(L,a+(i+q/4)*(b-a)/n,a+(i+(q+1)/4)*(b-a)/n,PH+.02,PH+.5,.28,.42,q%2?C.SCHWARZ:C.GELB); } F.bb(L,a,b,0,.35,0,.4,[150,148,140]); }); mesh(L); }
  trim(FX,PZ0+.4,PZ1-.4,PH-1.2,.42); trim(FZ,PX0+.4,RX0-.2,PH-1.2,.42); 
  { const L=[],rail=(a,b)=>{ const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.55,1.1].forEach(h=>L.push([H.bg([a[0],PH+.55+h,a[1]],[b[0],PH+.55+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([H.bg([x,PH+.5,z],[x,PH+1.7,z],.06,.06,4),YEL]); } };
    rail([PX1-.1,PZ0+.2],[PX1-.1,PZ1-.2]); rail([RXT+.3,PZ1-.1],[PX1-.1,PZ1-.1]); rail([PX0+.2,PZ1-.1],[RX0-.2,PZ1-.1]); mesh(L); }
  // corner lamp masts, a ladder on the sunny face, drain spouts
  { const L=[],Q=[]; [[PX1+.25,PZ0+.25],[PX1+.25,PZ1+.25],[PX0+.25,PZ1+.25]].forEach(([x,z])=>{ L.push([H.bg([x,0,z],[x,PH+5.6,z],.12,.1,6),[196,202,206]]); bb(L,x-.5,x+.5,PH+5.5,PH+5.8,z-.3,z+.3,DK); bb(Q,x-.42,x+.42,PH+5.38,PH+5.5,z-.24,z+.24,LT); });
    for(let y=.35;y<PH+.5;y+=.5) FX.bb(L,-1.55,-.75,y,y+.09,.25,.4,DK); [-1.6,-.75].forEach(s=>FX.bb(L,s,s+.1,0,PH+1.6,.22,.42,DK)); [-9,-3,6,9.5].forEach(s=>FX.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); [-12,0,6].forEach(s=>FZ.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); mesh(L); mesh(Q,m.sign); } }
function ramp(H){ const {m,bx,bb,mesh,shade,pick,face,skin,extrude,root,broken,CONC,YEL,hazard,THREE}=H, k=PH/(RX1-RXT), hgt=x=>x<=RXT?PH:Math.max(0,PH-(x-RXT)*k);
  const F=face('z',RZ1);
  extrude([[RX0,0],[RXT,0],[RX1,0],[RXT,PH-.2],[RX0,PH-.2]],RZ1-RZ0,m.slab,(RZ0+RZ1)/2,root,0);
  DE(H).wall(F,RX0,RX1-.2,.05,PH,'klinker',{top:x=>hgt(x)-.05});
  skin(flip(face('x',RX0)),RZ0+.05,RZ1-.1,.05,PH-.1,{tw:2.1,th:1.5,cols:CONC,mt:m.any});
  // running surface: precast slabs following the slope, with grip strips
  { const L=[],ang=Math.atan(k),n=Math.round((RX1-RXT)/Math.cos(ang)/2.0); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n,x0=RXT+(RX1-RXT)*t0,x1=RXT+(RX1-RXT)*t1,xc=(x0+x1)/2,yc=PH-(xc-RXT)*k; for(let j=0;j<2;j++){ const z=RZ0+.35+j*(RZ1-RZ0-.6)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang)-.08,.22,(RZ1-RZ0-.6)/2-.08),xc,yc-.05,z+(RZ1-RZ0-.6)/4,0,0,-ang),shade(pick(PREC),.12)]); } }
    for(let i=0;i<Math.round((RXT-RX0)/2.1);i++) for(let j=0;j<2;j++) bb(L,RX0+i*2.1+.04,RX0+(i+1)*2.1-.04,PH-.2,PH+.02,RZ0+.3+j*(RZ1-RZ0-.6)/2+.04,RZ0+.3+(j+1)*(RZ1-RZ0-.6)/2-.04,shade(pick(PREC),.12)); mesh(L); }
  
  // kerb with hazard edge and rail on the open side
  { const L=[],n=Math.round((RX1-RXT)/.7),ang=Math.atan(k); for(let i=0;i<n;i++){ const x0=RXT+(RX1-RXT)*i/n,x1=RXT+(RX1-RXT)*(i+1)/n,xc=(x0+x1)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang),.36,.4),xc,hgt(xc)+.12,RZ1-.2,0,0,-ang),i%2?[26,24,20]:YEL]); }
    const pts=[[RX0+.3,PH],[RXT,PH],[RX1-.6,hgt(RX1-.6)]]; for(let i=0;i<2;i++){ const [a,ya]=pts[i],[b,yb]=pts[i+1]; [.6,1.15].forEach(h=>L.push([H.bg([a,ya+h,RZ1-.2],[b,yb+h,RZ1-.2],.06,.06,4),YEL])); const nn=Math.max(1,Math.round((b-a)/1.8)); for(let q=0;q<=nn;q++){ const x=a+(b-a)*q/nn,y=ya+(yb-ya)*q/nn; L.push([H.bg([x,y,RZ1-.2],[x,y+1.15,RZ1-.2],.06,.06,4),YEL]); } } mesh(L); } }
function deck(H){ const {mesh,bb,shade,pick,m,bx}=H, L=[], n=Math.round((PX1-PX0)/2.3), k=Math.round((PZ1-PZ0)/2.3), w=(PX1-PX0)/n, d=(PZ1-PZ0)/k;
  bx(PX0+.05,PX1-.05,PH-.12,PH-.02,PZ0+.05,PZ1-.05,m.black);
  for(let i=0;i<n;i++) for(let j=0;j<k;j++){ bb(L,PX0+i*w+.06,PX0+(i+1)*w-.06,PH-.1,PH+.06+H.R()*.03,PZ0+j*d+.06,PZ0+(j+1)*d-.06,shade(pick(PREC),.14)); }
  mesh(L);
  const Y=[]; LCH.forEach(([x,z])=>{ [[-2.8,2.8,-2.2,-2.0],[-2.8,2.8,2.0,2.2],[2.6,2.8,-2.2,2.2]].forEach(([a,b,c,e])=>bb(Y,x+a,x+b,PH+.06,PH+.1,z+c,z+e,[226,180,50])); }); mesh(Y); }
function revet(H,x0,x1,z,){ const {mesh,bb,shade,pick,R}=H, L=[], n=Math.max(1,Math.round((x1-x0)/1.55)), w=(x1-x0)/n, top=PH+2.4;
  for(let i=0;i<n;i++){ const a=x0+i*w+.05,b=a+w-.1, t=top, q=shade(pick(PREC),.16); bb(L,a,b,PH,PH+.45,z-.75,z+.75,q); bb(L,a,b,PH+.45,Math.min(t,PH+1.3),z-.36,z+.36,q); if(t>PH+1.3) bb(L,a,b,PH+1.3,t,z-.26,z+.26,q); bb(L,(a+b)/2-.12,(a+b)/2+.12,t,t+.16,z-.06,z+.06,[70,74,76]); }
  mesh(L); }
function backwall(H){ const {mesh,bb,shade,pick,R}=H, L=[], [x,z0,z1]=BACKW, n=Math.round((z1-z0)/1.55), w=(z1-z0)/n;
  for(let i=0;i<n;i++){ const a=z0+i*w+.05,b=a+w-.1, t=PH+2.8, q=shade(pick(PREC),.16); bb(L,x-.75,x+.75,PH,PH+.45,a,b,q); bb(L,x-.36,x+.36,PH+.45,Math.min(t,PH+1.3),a,b,q); if(t>PH+1.3) bb(L,x-.26,x+.26,PH+1.3,t,a,b,q); }
  mesh(L); }
function canisters(H,x,y,z,el,yaw,{open=2,roll=0,par=null}={}){ const {group,add,merge,bb,shade,pick,m,THREE,YEL}=H, g=group(x,y,z,par||H.root); g.rotation.set(roll,yaw,0); const e=group(0,0,0,g); e.rotation.z=el; const L=[],N=[],B=[],cols=CAN;
  const s=CS, hw=s+.08;
  bb(L,.3,CL-.3,.2,2*s-.2,-hw+.3,hw-.3,[60,66,62]); bb(L,.05,.35,-.12,2*s+.12,-hw-.12,hw+.12,[96,104,84]); bb(L,CL-.25,CL+.05,-.12,2*s+.12,-hw-.12,hw+.12,[96,104,84]);
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){ const y0=r*s+.04,y1=y0+s-.08,z0=-hw+c*(s+.08)+.12,z1=z0+s-.08; for(let k=0;k<4;k++) bb(L,.1+k*CL/4+.04,.1+(k+1)*CL/4-.06,y0,y1,z0-.08,z1+.08,shade(pick(cols),.1));
    for(let k=1;k<4;k++) bb(L,.1+k*CL/4-.1,.1+k*CL/4+.06,y0-.05,y1+.05,z0-.12,z1+.12,[170,176,172]);
    const isOpen=(r*2+c)<open; if(isOpen){ bb(B,CL+.1,CL+.16,y0+.06,y1-.06,z0+.06,z1-.06,[20,20,20]); N.push([H.at(new THREE.ConeGeometry(.44,1.3,12),CL+.68,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[236,236,230]]); N.push([H.at(new THREE.CylinderGeometry(.45,.45,.2,12),CL+.08,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[60,90,60]]); }
    else bb(L,CL+.1,CL+.26,y0,y1,z0-.04,z1+.04,[200,160,44]); }
  [-1,1].forEach(o=>bb(L,.6,CL-.6,-.3,-.1,o*(hw-.2)-.12,o*(hw-.2)+.12,[70,76,80]));
  add(merge(L),m.any,0,0,0,e); if(N.length) add(merge(N),m.any,0,0,0,e); if(B.length) add(merge(B),m.black,0,0,0,e); return g; }
const PI2=Math.PI/2;
function launcher(H,x,z,yaw,{el=EL,open=2}={}){ const {group,add,merge,bb,shade,pick,m,THREE,YEL,cy}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],Q=[],c=null;
  bb(L,-2.2,2.0,0,.9,-1.35,1.35,c||[96,104,84]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ bb(L,a*1.7-.15,a*1.7+.15,.1,.7,b*1.35,b*1.35+b*.7,c||[70,76,62]); bb(L,a*1.7-.3,a*1.7+.3,0,.12,b*2.0-.3,b*2.0+.3,c||[60,62,60]); });
  bb(L,-2.3,-1.0,.9,2.2,-1.2,1.2,c||[104,112,90]); for(let i=0;i<4;i++) bb(L,-2.36,-2.3,1.1+i*.25,1.2+i*.25,-.9,.9,c||[40,44,40]); bb(L,-1.0,1.4,.9,1.25,-1.1,1.1,c||[86,94,76]);
  L.push([H.at(new THREE.CylinderGeometry(1.0,1.1,.4,16),.2,1.45,0),c||[70,76,62]]);
  [-1,1].forEach(o=>bb(L,-.4,.4,1.6,2.6,o*1.16-.14,o*1.16+.14,c||[104,112,90]));
  [[-1,-1],[1,-1]].forEach(([a,b])=>bb(Q,-2.36,-2.3,1.9,2.05,b*.4-.15,b*.4+.15,[255,200,90]));
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.sign,0,0,0,g);
  // raising ram from the base to the canister underside
  const px=-.2,py=2.6, ex=Math.cos(el),ey=Math.sin(el); { const A=[1.2,1.25,0],Bp=[px+ex*3.2-ey*(-.3),py+ey*3.2+ex*(-.3),0]; add(H.bg(A,Bp,.18,.14,8),m.steel,0,0,0,g); }
  canisters(H,px,py,0,el,0,{open,par:g});
  return g; }
function radar(H){ const {group,add,merge,bb,bx,bg,mesh,shade,pick,m,THREE,face,skin,trim,R,CONC,YEL}=H;
  // equipment shelter wrapped round the mast foot
  const KD=DE(H), {cy,PI}=H, r=1.75, L0=[], x0=MX-2.6,x1=MX+2.6,z0=MZ-2.5,z1=MZ+2.5,h=PH+2.7; bx(x0,x1,PH,h,z0,z1,m.slab); [[face('x',x1),z0,z1,1],[face('z',z1),x0,x1,0],[KD.flip(face('x',x0)),z0,z1,0],[KD.flip(face('z',z0)),x0,x1,0]].forEach(([F,a,b,d])=>{ KD.wall(F,a,b,PH,h,'klinker',{holes:d?[[MZ-.8,MZ+.8,PH,PH+2.3]]:[]}); if(d) KD.doors(F,MZ,1.4,2.2,{y0:PH,n:1,q:KD.TANNE}); });
  KD.seamroof({kind:'hip',mat:'schiefer',x0,x1,z0,z1,y:h,h:2.4,over:.35,ax:'x',ins:2.1,fine:.8,s:.8,band:0});
  H.add(cy(r-.06,r-.06,MT+.2-PH,18),m.slab,MX,(MT+.2+PH)/2,MZ);
  // round brick tower with cream rings, corbels under the round platform
  KD.rundturm(MX,MZ,r,PH+2.6,MT-.5,{cols:KD.KLINKER,h:.46,len:.95,slits:[[.3,8.6,.7,1.5],[1.2,10.8,.7,1.5]]}); [[7.2,KD.CREMEF[0]],[9.8,KD.CREMEF[0]],[12.4,KD.CREMEF[0]]].forEach(([y,q])=>KD.ringbox(L0,MX,MZ,y,r-.05,{h:.5,d:.16,n:18,q})); mesh(L0); KD.kragsteine(MX,MZ,MT-1.4,MT-.2,r,r+.75,{n:16,q:KD.QUADER[2]}); { const T=[]; KD.ringbox(T,MX,MZ,MT-2.3,r,{h:.6,d:.18,n:18,q:[1,1,1],gap:.08}); mesh(T.map(e=>e[0]),m.team); }
  { const L=[]; L.push([H.at(cy(r+.85,r+.85,.4,20),MX,MT+.1,MZ),KD.QUADER[2]]); const n=12,q=r+.7; for(let i=0;i<n;i++){ const t=i/n*2*PI,u=(i+1)/n*2*PI; L.push([bg([MX+Math.cos(t)*q,MT+.3,MZ+Math.sin(t)*q],[MX+Math.cos(t)*q,MT+1.35,MZ+Math.sin(t)*q],.06,.06,4),YEL]); [.85,1.35].forEach(k=>L.push([bg([MX+Math.cos(t)*q,MT+k,MZ+Math.sin(t)*q],[MX+Math.cos(u)*q,MT+k,MZ+Math.sin(u)*q],.06,.06,4),YEL])); } mesh(L); }
  // turntable, then the array: frame, tilted face of small radiating tiles, back housing, IFF bar on top
  add(new THREE.CylinderGeometry(1.2,1.4,.8,16),m.dark,MX,MT+.75,MZ);
  const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[],C=[],B=[];
  bb(L,-.4,.4,0,1.2,-1.2,1.2,[96,104,84]); bb(L,-1.9,-.1,.6,AH-.4,-AW/2+.4,AW/2-.4,[104,112,90]); for(let i=0;i<5;i++) bb(L,-1.96,-1.9,1.2+i*1.3,1.9+i*1.3,-AW/2+.6,AW/2-.6,[86,94,76]);
  bb(B,-.1,.08,.3,AH,-AW/2,AW/2,[20,20,20]);
  bb(L,-.15,.36,0,.3,-AW/2-.18,AW/2+.18,[84,92,76]); bb(L,-.15,.36,AH,AH+.3,-AW/2-.18,AW/2+.18,[84,92,76]); [-1,1].forEach(o=>bb(L,-.15,.36,0,AH+.3,o*(AW/2)-.18,o*(AW/2)+.18,[84,92,76]));
  const nx=12,ny=12,cw=AW/nx,ch=(AH-.3)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ bb(C,.08,.22,.3+j*ch+.06,.3+(j+1)*ch-.06,-AW/2+i*cw+.06,-AW/2+(i+1)*cw-.06,shade(pick([[92,112,78],[84,104,70],[100,120,84],[112,86,62]]),.12)); }
  { bb(L,-.3,.3,AH+.3,AH+.6,-1.4,1.4,[96,104,84]); bb(L,-.1,.2,AH+.6,AH+1.4,-2.4,2.4,[200,204,200]); for(let i=0;i<8;i++) bb(L,.2,.3,AH+.7,AH+1.3,-2.3+i*.6,-2.0+i*.6,[60,66,62]); }
  add(merge(L),m.any,0,0,0,t); if(C.length) add(merge(C),m.any,0,0,0,t); add(merge(B),m.black,0,0,0,t);
  { add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+1.9,MT+1.6,MZ-1.9); } }
function cables(H){ const {mesh,bb}=H, L=[]; LCH.forEach(([x,z])=>{ bb(L,MX+2.8,x-2.4,PH+.06,PH+.22,z-.12-.0,z+.12,[40,44,46]); }); bb(L,MX+2.8,MX+3.1,PH+.06,PH+.22,LCH[0][1],LCH[2][1],[40,44,46]); mesh(L); }
// command post: slate-hung box, white ribbon windows, solar rows, whip aerials
function shelter(H){ const C=DE(H), {m,bx,bb,mesh,face,trim,bg}=H, FX=face('x',SX1), FZ=face('z',SZ1), W2=[238,235,226], L=[]; bx(SX0,SX1,PH,SE,SZ0,SZ1,m.slab); const g=C.bandfenster(FX,SZ0+3.2,SZ1-.5,PH+1.5,PH+2.9,{q:W2,ny:1,warm:.35}), k=C.bandfenster(FZ,SX0+.7,SX1-.7,PH+1.5,PH+2.9,{q:W2,ny:1,warm:.35});
  C.wall(FX,SZ0,SZ1,PH,SE,'schiefer',{k:.9,holes:[g,[SZ0+.9,SZ0+2.5,PH,PH+2.5]]}); C.doors(FX,SZ0+1.7,1.4,2.3,{y0:PH,n:1,q:C.TANNE}); C.wall(FZ,SX0,SX1,PH,SE,'schiefer',{k:.9,holes:[k]}); C.wall(flip(face('x',SX0)),SZ0,SZ1,PH,SE,'schiefer',{k:.9}); C.wall(flip(face('z',SZ0)),SX0,SX1,PH,SE,'schiefer',{k:.9}); trim(FX,SZ0,SZ1,SE-.3,.36); trim(FZ,SX0,SX1,SE-.3,.36);
  const y=H.flat(SX0,SX1,SZ0,SZ1,SE,{p:.45,o:.3}); C.pvreihen(SX0+.7,SX1-1.6,SZ0+.7,SZ1-.7,y,{step:2.0,d:1.4,w:1.1}); [[SX1-.8,SZ1-.8,7],[SX1-.8,SZ0+.8,5]].forEach(([x,z,h])=>{ L.push([bg([x,y,z],[x,y+h,z],.07,.03,4),C.STAHL]); bb(L,x-.25,x+.25,y,y+.35,z-.25,z+.25,DK); }); mesh(L); C.warnband(FX,SZ0+.05,SZ0+.8,PH+.1,PH+.7,.3); }
function generator(H){ const C=DE(H), {cont,mesh,bb,bg}=H; cont(-11.4,PH+.05,-10.2,C.MOOS,0); const L=[]; L.push([bg([-9.6,PH+2.8,-10.6],[-9.6,PH+4.6,-10.6],.18,.18,8),[70,74,76]]); bb(L,-14.8,-14.0,PH+.05,PH+2.3,-11.6,-8.8,C.MOOS); bb(L,-14.8,-14.0,PH+2.3,PH+2.45,-11.6,-8.8,C.TANNE); mesh(L); }

registerBuilding({ id:'de-samSite', name:'German SAM Battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
// the engagement radar scans its sector: the array swings 40 degrees to one side of its rest bearing and back.
// One-sided on purpose: swinging the other way lifts the array's top corner and would shift every state's sprite.
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('array'); if(g) g.rotation.y-=.7*(1-Math.cos(2*Math.PI*t))/2; } },

build(H){
  const {m,THREE,add,mesh,bb,bx,bg,shade,pick,face,trim,pipe,hazard,unit,drum,cont,YEL,RED,BLU,tufts,cy,at,GEO}=H;
  platform(H); ramp(H); deck(H);
  REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
  LCH.forEach(([x,z,y],i)=>launcher(H,x,z,y,{open:i===1?4:2}));
  radar(H); shelter(H); generator(H); cables(H);
  // reload canisters on a cradle on the ramp landing, drums by the shelter
  { const L=[]; for(let k=0;k<2;k++){ const z=13.6+k*1.3; bb(L,RX0+.6,RX0+.9,PH,PH+.6,z-.5,z+.5,YEL); bb(L,RXT-.9,RXT-.6,PH,PH+.6,z-.5,z+.5,YEL); for(let s=0;s<4;s++) bb(L,RX0+.4+s*1.45,RX0+1.8+s*1.45,PH+.6,PH+1.6,z-.48,z+.48,shade(pick(CAN),.12)); bb(L,RXT-.5,RXT-.3,PH+.65,PH+1.55,z-.4,z+.4,[60,66,70]); } mesh(L); }
  { const P=[]; drum(P,-6.0,10.6,OD[0],PH); drum(P,-5.0,11.0,RED,PH); drum(P,-5.6,9.6,OD[1],PH); mesh(P); }
  tufts([[12.6,-11.4],[-15.8,13.4],[13.2,10.6],[-4,-13.4],[12.4,1.4]]);
} });
}
