// British SAM battery (gb-samSite), 3 × 3 tiles, finished building only: the same plan as `samSite`. Kept: raised platform with its ramp, three box launchers between
// revetments, the engagement radar on its mast (group `array` swings), command shelter, generator.
// British: board-marked concrete, launchers in dark green, a white High-Tech shelter with pipes and a stair drum outside, the radar on a red-brick radar house with coped gables.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const PX0=-15.4, PX1=11.2, PZ0=-12.2, PZ1=12.2, PH=3.2;        // firing platform and its deck height
const RZ0=12.2, RZ1=16.4, RX0=-9.6, RXT=-3.6, RX1=11.6;          // side ramp: landing from RX0 to RXT, slope down to RX1
const LCH=[[1.2,-7.6,.34],[2.6,0,0],[1.2,7.6,-.34]];             // launchers: pivot x, z, yaw (splayed outward)
const EL=.84, CL=8.6, CS=1.22;                                   // canister elevation, length, cell size
const MX=-10.6, MZ=-3.2, MT=PH+12.4;                             // radar mast foot and top of the mast
const AY=-.42, AT=.38, AW=7.6, AH=7.8;                           // array: yaw (faces +X+Z), back tilt, width, height
const SX0=-14.6, SX1=-6.6, SZ0=4.4, SZ1=11.2, SE=PH+3.8;          // command shelter on the deck
const REV=[[-2.6,7.0,-11.4],[-2.6,7.0,-3.8],[-2.6,7.0,3.8],[-2.6,7.0,11.4]];   // revetment walls along X: x0,x1,z
const BACKW=[-3.4,-11.4,11.4];                                    // revetment back wall: x, z0, z1
const OD=[[44,84,62],[38,74,54],[52,94,70]], CAN=[[52,92,68],[46,84,62],[60,102,76]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const PREC=[[172,164,148],[162,154,139],[182,174,158],[153,146,131]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'gb-samSite', name:'British SAM Battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
// the engagement radar scans its sector: the array swings 40 degrees to one side of its rest bearing and back.
// One-sided on purpose: swinging the other way lifts the array's top corner and would shift every state's sprite.
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('array'); if(g) g.rotation.y-=.7*(1-Math.cos(2*Math.PI*t))/2; } },

build(H){
  const C=GB(H), HP={...H,CONC:C.BOARD,YEL:C.IRONW};
  const {m,THREE,add,mesh,bb,bx,bg,shade,pick,face,trim,pipe,hazard,unit,drum,cont,YEL,RED,BLU,tufts,cy,at,GEO}=H;
  platform(HP); ramp({...HP,YEL:H.YEL}); deck(H);
  REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
  LCH.forEach(([x,z,y],i)=>launcher(H,x,z,y,{open:i===1?4:2}));
  radar(H,C); shelter(H,C); generator(H); cables(H);
  // reload canisters on a cradle on the ramp landing, drums by the shelter
  { const L=[]; for(let k=0;k<2;k++){ const z=13.6+k*1.3; bb(L,RX0+.6,RX0+.9,PH,PH+.6,z-.5,z+.5,YEL); bb(L,RXT-.9,RXT-.6,PH,PH+.6,z-.5,z+.5,YEL); for(let s=0;s<4;s++) bb(L,RX0+.4+s*1.45,RX0+1.8+s*1.45,PH+.6,PH+1.6,z-.48,z+.48,shade(pick(CAN),.12)); bb(L,RXT-.5,RXT-.3,PH+.65,PH+1.55,z-.4,z+.4,[60,66,70]); } mesh(L); }
  { const P=[]; drum(P,-6.0,10.6,OD[0],PH); drum(P,-5.0,11.0,RED,PH); drum(P,-5.6,9.6,OD[1],PH); mesh(P); }
  tufts([[12.6,-11.4],[-15.8,13.4],[13.2,10.6],[-4,-13.4],[12.4,1.4]]);
} });

// ---------- parts shared by the states ----------
const GEO=(H,w,h,d)=>new H.THREE.BoxGeometry(w,h,d), at=(H,g,...a)=>H.at(g,...a);

// retaining walls of the platform: precast panels, coping, team trim, corner lamps; partial: no coping, panels to 70%
function platform(H,{partial=0,burnt=0,low=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,broken,CONC,BURNT,YEL}=H, cols=burnt?BURNT:CONC;
  const FX=face('x',PX1), FZ=face('z',PZ1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0));
  if(low){ bx(PX0,PX1,0,.5,PZ0,PZ1,m.rub); [[FX,PZ0,PZ1],[FZ,PX0,PX1],[BX,PZ0,PZ1],[BZ,PX0,PX1]].forEach(([F,a,b])=>broken(F,a,b,s=>1.4+Math.sin(s*.7)*.8+(Math.abs(s)>8?.6:0),{t:.5})); return; }
  if(burnt){ const SC=[[132,128,120],[116,112,106],[146,140,132],[104,100,96]], P={tw:2.3,th:1.5,cols:SC,mt:m.any}; bx(PX0,PX1,0,PH-.1,PZ0,PZ1,m.slab); const gx=[3.4,7.6,PH-1.9,PH+.2], gz=[-2,3.6,PH-1.6,PH+.2]; skin(FX,PZ0+.1,PZ1-.1,.05,PH-.1,{...P,holes:[gx]}); skin(FZ,PX0+.1,PX1-.1,.05,PH-.1,{...P,holes:[gz]}); skin(BX,PZ0+.1,PZ1-.1,.05,PH-.1,P); skin(BZ,PX0+.1,PX1-.1,.05,PH-.1,P); FX.bx(gx[0],gx[1],gx[2],gx[3],-.2,.02,m.rub); FZ.bx(gz[0],gz[1],gz[2],gz[3],-.2,.02,m.rub);
    const L=[]; [[FX,PZ0-.2,PZ1+.2,gx],[FZ,PX0-.2,PX1+.2,gz],[BX,PZ0-.2,PZ1+.2,null],[BZ,PX0-.2,PX1+.2,null]].forEach(([F,a,b,g])=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n,s1=s0+(b-a)/n; if(g&&s1>g[0]&&s0<g[1]) continue; if(H.R()<.25) continue; F.bb(L,s0+.04,s1-.04,PH-.1,PH+.2+H.R()*.35,-.3,.32,shade(pick(SC),.1)); } F.bb(L,a,b,0,.35,0,.4,[110,106,100]); }); mesh(L); trim(FX,PZ0+.4,gx[0]-.3,PH-.75,.5); return; }
  bx(PX0,PX1,0,PH-.1,PZ0,PZ1,m.slab);
  const top=partial?PH*.72:PH-.1, P={tw:2.3,th:1.5,cols,mt:m.any};
  skin(FX,PZ0+.1,PZ1-.1,.05,top,P); skin(FZ,PX0+.1,PX1-.1,.05,top,P); skin(BX,PZ0+.1,PZ1-.1,.05,top,P); skin(BZ,PX0+.1,PX1-.1,.05,top,P);
  if(partial) return;
  // plinth course and coping upstand with a yellow guard rail
  { const L=[]; [[FX,PZ0-.2,PZ1+.2],[FZ,PX0-.2,PX1+.2],[BX,PZ0-.2,PZ1+.2],[BZ,PX0-.2,PX1+.2]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++) F.bb(L,a+i*(b-a)/n+.04,a+(i+1)*(b-a)/n-.04,PH-.1,PH+.55,-.3,.32,shade(pick(PREC),.1)); F.bb(L,a,b,0,.35,0,.4,[150,148,140]); }); mesh(L); }
  trim(FX,PZ0+.4,PZ1-.4,PH-.75,.5); trim(FZ,PX0+.4,RX0-.2,PH-.75,.5); 
  { const L=[],rail=(a,b)=>{ const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.55,1.1].forEach(h=>L.push([H.bg([a[0],PH+.55+h,a[1]],[b[0],PH+.55+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([H.bg([x,PH+.5,z],[x,PH+1.7,z],.06,.06,4),YEL]); } };
    rail([PX1-.1,PZ0+.2],[PX1-.1,PZ1-.2]); rail([RXT+.3,PZ1-.1],[PX1-.1,PZ1-.1]); rail([PX0+.2,PZ1-.1],[RX0-.2,PZ1-.1]); mesh(L); }
  // corner lamp masts, a ladder on the sunny face, drain spouts
  { const L=[],Q=[]; [[PX1+.25,PZ0+.25],[PX1+.25,PZ1+.25],[PX0+.25,PZ1+.25]].forEach(([x,z])=>{ L.push([H.bg([x,0,z],[x,PH+5.6,z],.12,.1,6),[196,202,206]]); bb(L,x-.5,x+.5,PH+5.5,PH+5.8,z-.3,z+.3,DK); bb(Q,x-.42,x+.42,PH+5.38,PH+5.5,z-.24,z+.24,LT); });
    for(let y=.35;y<PH+.5;y+=.5) FX.bb(L,-1.55,-.75,y,y+.09,.25,.4,DK); [-1.6,-.75].forEach(s=>FX.bb(L,s,s+.1,0,PH+1.6,.22,.42,DK)); [-9,-3,6,9.5].forEach(s=>FX.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); [-12,0,6].forEach(s=>FZ.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); mesh(L); mesh(Q,m.sign); } }

// side ramp up to the deck along the +Z wall: landing, sloped precast slabs, side wall, kerbs and rails
function ramp(H,{burnt=0,low=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,extrude,root,broken,CONC,BURNT,YEL,hazard,THREE}=H, cols=burnt?BURNT:CONC, k=PH/(RX1-RXT), hgt=x=>x<=RXT?PH:Math.max(0,PH-(x-RXT)*k);
  const F=face('z',RZ1);
  if(low){ broken(F,RX0,RX1,x=>Math.min(1.6,hgt(x)),{t:RZ1-RZ0}); return; }
  extrude([[RX0,0],[RXT,0],[RX1,0],[RXT,PH-.2],[RX0,PH-.2]],RZ1-RZ0,burnt?m.rub:m.slab,(RZ0+RZ1)/2,root,0);
  skin(F,RX0+.1,RX1-.2,.05,PH,{tw:2.3,th:1.5,cols,mt:m.any,top:x=>hgt(x)-.05});
  skin(flip(face('x',RX0)),RZ0+.05,RZ1-.1,.05,PH-.1,{tw:2.1,th:1.5,cols,mt:m.any});
  // running surface: precast slabs following the slope, with grip strips
  { const L=[],ang=Math.atan(k),n=Math.round((RX1-RXT)/Math.cos(ang)/2.0); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n,x0=RXT+(RX1-RXT)*t0,x1=RXT+(RX1-RXT)*t1,xc=(x0+x1)/2,yc=PH-(xc-RXT)*k; for(let j=0;j<2;j++){ const z=RZ0+.35+j*(RZ1-RZ0-.6)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang)-.08,.22,(RZ1-RZ0-.6)/2-.08),xc,yc-.05,z+(RZ1-RZ0-.6)/4,0,0,-ang),shade(pick(burnt?BURNT:PREC),.12)]); } }
    for(let i=0;i<Math.round((RXT-RX0)/2.1);i++) for(let j=0;j<2;j++) bb(L,RX0+i*2.1+.04,RX0+(i+1)*2.1-.04,PH-.2,PH+.02,RZ0+.3+j*(RZ1-RZ0-.6)/2+.04,RZ0+.3+(j+1)*(RZ1-RZ0-.6)/2-.04,shade(pick(burnt?BURNT:PREC),.12)); mesh(L); }
  if(burnt) return;
  // kerb with hazard edge and rail on the open side
  { const L=[],n=Math.round((RX1-RXT)/.7),ang=Math.atan(k); for(let i=0;i<n;i++){ const x0=RXT+(RX1-RXT)*i/n,x1=RXT+(RX1-RXT)*(i+1)/n,xc=(x0+x1)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang),.36,.4),xc,hgt(xc)+.12,RZ1-.2,0,0,-ang),i%2?[26,24,20]:YEL]); }
    const pts=[[RX0+.3,PH],[RXT,PH],[RX1-.6,hgt(RX1-.6)]]; for(let i=0;i<2;i++){ const [a,ya]=pts[i],[b,yb]=pts[i+1]; [.6,1.15].forEach(h=>L.push([H.bg([a,ya+h,RZ1-.2],[b,yb+h,RZ1-.2],.06,.06,4),YEL])); const nn=Math.max(1,Math.round((b-a)/1.8)); for(let q=0;q<=nn;q++){ const x=a+(b-a)*q/nn,y=ya+(yb-ya)*q/nn; L.push([H.bg([x,y,RZ1-.2],[x,y+1.15,RZ1-.2],.06,.06,4),YEL]); } } mesh(L); } }

// deck: precast slabs in slightly different shades, joints, painted bay lines; upto lays only part of it
function deck(H,{upto=1,burnt=0}={}){ const {mesh,bb,shade,pick,BURNT,m,bx}=H, L=[], n=Math.round((PX1-PX0)/2.3), k=Math.round((PZ1-PZ0)/2.3), w=(PX1-PX0)/n, d=(PZ1-PZ0)/k;
  if(upto>=1) bx(PX0+.05,PX1-.05,PH-.12,PH-.02,PZ0+.05,PZ1-.05,m.black);
  for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(i/n>upto) continue; bb(L,PX0+i*w+.06,PX0+(i+1)*w-.06,PH-.1,PH+.06+H.R()*.03,PZ0+j*d+.06,PZ0+(j+1)*d-.06,shade(pick(burnt?BURNT:PREC),.14)); }
  mesh(L); if(burnt||upto<1) return;
  const Y=[]; LCH.forEach(([x,z])=>{ [[-2.8,2.8,-2.2,-2.0],[-2.8,2.8,2.0,2.2],[2.6,2.8,-2.2,2.2]].forEach(([a,b,c,e])=>bb(Y,x+a,x+b,PH+.06,PH+.1,z+c,z+e,[226,180,50])); }); mesh(Y); }

// precast T-wall revetment: each segment its own shade, wide foot, tapering stem, lifting eyes on top
function revet(H,x0,x1,z,{h=1,burnt=0,ragged=0}={}){ const {mesh,bb,shade,pick,BURNT,R}=H, L=[], n=Math.max(1,Math.round((x1-x0)/1.55)), w=(x1-x0)/n, top=PH+2.4*h;
  for(let i=0;i<n;i++){ const a=x0+i*w+.05,b=a+w-.1, t=ragged?PH+.4+R()*2.0*(i%3?1:.4):top, q=shade(pick(burnt?BURNT:PREC),.16); bb(L,a,b,PH,PH+.45,z-.75,z+.75,q); bb(L,a,b,PH+.45,Math.min(t,PH+1.3),z-.36,z+.36,q); if(t>PH+1.3) bb(L,a,b,PH+1.3,t,z-.26,z+.26,q); if(!ragged&&h===1) bb(L,(a+b)/2-.12,(a+b)/2+.12,t,t+.16,z-.06,z+.06,[70,74,76]); }
  mesh(L); }
function backwall(H,{burnt=0}={}){ const {mesh,bb,shade,pick,BURNT,R}=H, L=[], [x,z0,z1]=BACKW, n=Math.round((z1-z0)/1.55), w=(z1-z0)/n;
  for(let i=0;i<n;i++){ const a=z0+i*w+.05,b=a+w-.1, t=burnt?PH+1+R()*1.8:PH+2.8, q=shade(pick(burnt?BURNT:PREC),.16); bb(L,x-.75,x+.75,PH,PH+.45,a,b,q); bb(L,x-.36,x+.36,PH+.45,Math.min(t,PH+1.3),a,b,q); if(t>PH+1.3) bb(L,x-.26,x+.26,PH+1.3,t,a,b,q); }
  mesh(L); }

// the 2 × 2 canister box: four canisters with ribs, front covers (some blown open to show the missile noses), rear hatches
function canisters(H,x,y,z,el,yaw,{open=2,burnt=0,roll=0,par=null}={}){ const {group,add,merge,bb,shade,pick,m,THREE,BURNT,YEL}=H, g=group(x,y,z,par||H.root); g.rotation.set(roll,yaw,0); const e=group(0,0,0,g); e.rotation.z=el; const L=[],N=[],B=[],cols=burnt?BURNT:CAN;
  const s=CS, hw=s+.08;
  bb(L,.3,CL-.3,.2,2*s-.2,-hw+.3,hw-.3,burnt?[40,38,36]:[60,66,62]); bb(L,.05,.35,-.12,2*s+.12,-hw-.12,hw+.12,burnt?[60,58,54]:[40,78,58]); bb(L,CL-.25,CL+.05,-.12,2*s+.12,-hw-.12,hw+.12,burnt?[60,58,54]:[40,78,58]);
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){ const y0=r*s+.04,y1=y0+s-.08,z0=-hw+c*(s+.08)+.12,z1=z0+s-.08; for(let k=0;k<4;k++) bb(L,.1+k*CL/4+.04,.1+(k+1)*CL/4-.06,y0,y1,z0-.08,z1+.08,shade(pick(cols),.1));
    for(let k=1;k<4;k++) bb(L,.1+k*CL/4-.1,.1+k*CL/4+.06,y0-.05,y1+.05,z0-.12,z1+.12,burnt?[50,48,46]:[170,176,172]);
    const isOpen=(r*2+c)<open; if(isOpen&&!burnt){ bb(B,CL+.1,CL+.16,y0+.06,y1-.06,z0+.06,z1-.06,[20,20,20]); N.push([H.at(new THREE.ConeGeometry(.44,1.3,12),CL+.68,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[236,236,230]]); N.push([H.at(new THREE.CylinderGeometry(.45,.45,.2,12),CL+.08,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[60,90,60]]); }
    else bb(L,CL+.1,CL+.26,y0,y1,z0-.04,z1+.04,burnt?[44,42,40]:[200,160,44]); }
  [-1,1].forEach(o=>bb(L,.6,CL-.6,-.3,-.1,o*(hw-.2)-.12,o*(hw-.2)+.12,burnt?[56,54,50]:[70,76,80]));
  add(merge(L),m.any,0,0,0,e); if(N.length) add(merge(N),m.any,0,0,0,e); if(B.length) add(merge(B),m.black,0,0,0,e); return g; }
const PI2=Math.PI/2;

// a launcher on its base: outrigger jacks, power cabinet, turntable, trunnions and raising ram, canister box on top
function launcher(H,x,z,yaw,{el=EL,open=2,burnt=0,split=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE,BURNT,YEL,cy}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],Q=[],c=burnt?[72,70,66]:null;
  bb(L,-2.2,2.0,0,.9,-1.35,1.35,c||[40,78,58]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ bb(L,a*1.7-.15,a*1.7+.15,.1,.7,b*1.35,b*1.35+b*.7,c||[70,76,62]); bb(L,a*1.7-.3,a*1.7+.3,0,.12,b*2.0-.3,b*2.0+.3,c||[60,62,60]); });
  bb(L,-2.3,-1.0,.9,2.2,-1.2,1.2,c||[46,88,66]); for(let i=0;i<4;i++) bb(L,-2.36,-2.3,1.1+i*.25,1.2+i*.25,-.9,.9,c||[40,44,40]); bb(L,-1.0,1.4,.9,1.25,-1.1,1.1,c||[34,66,50]);
  L.push([H.at(new THREE.CylinderGeometry(1.0,1.1,.4,16),.2,1.45,0),c||[70,76,62]]);
  [-1,1].forEach(o=>bb(L,-.4,.4,1.6,2.6,o*1.16-.14,o*1.16+.14,c||[46,88,66]));
  if(!burnt) [[-1,-1],[1,-1]].forEach(([a,b])=>bb(Q,-2.36,-2.3,1.9,2.05,b*.4-.15,b*.4+.15,[255,200,90]));
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.sign,0,0,0,g);
  // raising ram from the base to the canister underside
  const px=-.2,py=2.6, ex=Math.cos(el),ey=Math.sin(el); { const A=[1.2,1.25,0],Bp=[px+ex*3.2-ey*(-.3),py+ey*3.2+ex*(-.3),0]; add(H.bg(A,Bp,.18,.14,8),burnt?m.rub:m.steel,0,0,0,g); }
  canisters(H,px,py,0,el,0,{open,burnt,par:g});
  if(split){ const s=group(4.0,.4,1.6,g); add(new THREE.BoxGeometry(2.6,.3,1.0),m.rub,0,0,0,s).rotation.set(.3,.4,.2); }
  return g; }

// radar house in red brick with coped gables and a round window, banded brick mast through its slate roof, the swinging array on top
function radar(H,C,{cells=1}={}){ const {group,add,merge,bb,bx,bg,mesh,shade,pick,m,THREE,face,R,YEL}=H,{flip}=C,o={x0:MX-2.8,x1:MX+2.8,z0:MZ-2.6,z1:MZ+2.6},E=PH+3.4,FX=face('x',o.x1),FZ=face('z',o.z1),BK={len:.95,h:.38}; bx(o.x0,o.x1,PH,E,o.z0,o.z1,m.slab);
  const d=[MZ-1.5,MZ+.9,PH,PH+3.3]; C.fandoor(FX,MZ-.3,{w:1.1,h:2,y0:PH,q:C.DGREEN,steps:0,columns:0}); const S=[[MX-1.3,PH+1.8],[MX+1.3,PH+1.8]]; C.sash(FZ,S,1.1,1.9,{head:'seg',nx:2,warm:.35}); C.wall(FX,o.z0,o.z1,PH,E,'red',{...BK,bands:[E-.5],holes:[d]}); C.wall(FZ,o.x0,o.x1,PH,E,'red',{...BK,bands:[E-.5],holes:C.holes(S,1.1,1.9)}); C.wall(flip(face('x',o.x0)),o.z0,o.z1,PH,E,'red',BK); C.wall(flip(face('z',o.z0)),o.x0,o.x1,PH,E,'red',BK);
  C.seamroof({...o,y:E,h:2.7,over:.3,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.RED,fine:.8}); [FX,flip(face('x',o.x0))].forEach(F=>C.gablend(F,MZ,5.2,E,2.7,{over:.3,n:1,round:1.1}));
  const r=1.25,Fm=face('x',MX+r),t0={x0:MX-r,x1:MX+r,z0:MZ-r,z1:MZ+r}; bx(MX-r,MX+r,E,MT,MZ-r,MZ+r,m.slab); C.faces(t0).forEach(([F,a,b])=>{ C.wall(F,a,b,E,MT-.7,'red',{...BK,bands:C.courses(E,MT-1,2.2)}); }); { const K=[]; [[.7,.45,.2],[.45,.2,.42],[.2,0,.62]].forEach(([p,q,e],i)=>bb(K,MX-r-e,MX+r+e,MT-p,MT-q,MZ-r-e,MZ+r+e,shade(i===1?C.RED[0]:C.PORT[2],.06))); mesh(K); } add(new THREE.BoxGeometry(2*r+.36,.7,2*r+.36),m.team,MX,MT-2.6,MZ);
  { const L=[]; for(let y=PH+6.4;y<MT-.6;y+=.55) Fm.bb(L,-.35+MZ,.35+MZ,y,y+.08,.22,.36,DK); [-.4,.35].forEach(s=>Fm.bb(L,MZ+s,MZ+s+.08,PH+6.2,MT,.2,.38,DK)); for(let y=PH+7.6;y<MT-1;y+=2.4) Fm.bb(L,MZ-.6,MZ+.6,y,y+.1,.2,1.0,YEL);
    bb(L,MX-2.0,MX+2.0,MT,MT+.35,MZ-2.0,MZ+2.0,[150,154,156]); const n=8; for(let i=0;i<n;i++){ const t=i/n*Math.PI*2; L.push([bg([MX+Math.cos(t)*1.95,MT+.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t)*1.95,MT+1.4,MZ+Math.sin(t)*1.95],.05,.05,4),YEL]); L.push([bg([MX+Math.cos(t)*1.95,MT+1.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t+Math.PI*2/n)*1.95,MT+1.35,MZ+Math.sin(t+Math.PI*2/n)*1.95],.05,.05,4),YEL]); } mesh(L); }
  // turntable, then the array: frame, tilted face of small radiating tiles, back housing, IFF bar on top
  add(new THREE.CylinderGeometry(1.2,1.4,.8,16),m.dark,MX,MT+.75,MZ);
  const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[],CE=[],B=[];
  bb(L,-.4,.4,0,1.2,-1.2,1.2,[40,78,58]); bb(L,-1.9,-.1,.6,AH-.4,-AW/2+.4,AW/2-.4,[46,88,66]); for(let i=0;i<5;i++) bb(L,-1.96,-1.9,1.2+i*1.3,1.9+i*1.3,-AW/2+.6,AW/2-.6,[34,66,50]);
  bb(B,-.1,.08,.3,AH,-AW/2,AW/2,[20,20,20]);
  bb(L,-.15,.36,0,.3,-AW/2-.18,AW/2+.18,[214,220,216]); bb(L,-.15,.36,AH,AH+.3,-AW/2-.18,AW/2+.18,[214,220,216]); [-1,1].forEach(o=>bb(L,-.15,.36,0,AH+.3,o*(AW/2)-.18,o*(AW/2)+.18,[214,220,216]));
  const nx=12,ny=12,cw=AW/nx,ch=(AH-.3)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ if(cells<1&&(j/ny>cells||(i+j)%4===0&&j/ny>cells-.25)) continue; bb(CE,.08,.22,.3+j*ch+.06,.3+(j+1)*ch-.06,-AW/2+i*cw+.06,-AW/2+(i+1)*cw-.06,shade(pick([[62,106,82],[54,96,74],[70,116,90],[48,88,66]]),.12)); }
  if(cells>=1){ bb(L,-.3,.3,AH+.3,AH+.6,-1.4,1.4,[40,78,58]); bb(L,-.1,.2,AH+.6,AH+1.4,-2.4,2.4,[200,204,200]); for(let i=0;i<8;i++) bb(L,.2,.3,AH+.7,AH+1.3,-2.3+i*.6,-2.0+i*.6,[60,66,62]); }
  add(merge(L),m.any,0,0,0,t); if(CE.length) add(merge(CE),m.any,0,0,0,t); add(merge(B),m.black,0,0,0,t);
  if(cells>=1){ add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+1.9,MT+1.6,MZ-1.9); } }

// command shelter: white panels and glass inside a tube frame, red and steel pipes, a stair drum at the corner
function shelter(H,C){ const {m,bx,bb,mesh,bg,face,unit}=H,o={x0:SX0+.3,x1:SX1-.6,z0:SZ0,z1:SZ1-.7},E=SE+.9,L=[]; bx(o.x0,o.x1,PH,E,o.z0,o.z1,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ const w=i?[a+.7,b-.7]:[a+2.6,b-.5],Y=[PH+1.4,PH+3.3]; Y.forEach(y=>H.glaze(F,w[0],w[1],y,y+.95,Math.round((w[1]-w[0])/1),1,{warm:.35,fr:0})); C.wall(F,a,b,PH,E,'panel',{holes:[...Y.map(y=>[w[0]-.05,w[1]+.05,y-.05,y+1]),...(i?[]:[[a+.7,a+2.1,PH,PH+2.5]])]}); if(!i){ F.bb(L,a+.75,a+2.05,PH,PH+2.4,0,.16,C.DGREEN); F.bb(L,a+.6,a+2.2,PH+2.4,PH+2.6,0,.8,C.IRONW); } if(i<2){ C.xframe(F,a+.1,b-.1,PH,E,{nx:i?3:2,ny:1,d:.6,r:.11}); C.teamline(F,a,b,E-.25,{h:.36,d:.12}); } });
  const y=H.flat(o.x0,o.x1,o.z0,o.z1,E,{p:.4,o:.12}); C.stairdrum(o.x0+1.2,o.z1-.2,1.15,PH,E+1.5,{band:1}); C.ducts(face('x',o.x1),[o.z0+2.35],PH,E+.7,{r:.25,d:.85,cols:[[206,60,44]]}); C.ducts(face('x',o.x1),[o.z0+.3],PH,E+.7,{r:.25,d:.5,cols:[[186,196,198]]}); unit(o.x0+4.6,y,o.z0+1.6,2,1,2.2,1); L.push([bg([o.x1-1,y,o.z1-1],[o.x1-1,y+6,o.z1-1],.08,.03,5),[60,66,70]],[bg([o.x1-1.8,y,o.z1-1],[o.x1-1.8,y+4.4,o.z1-1],.07,.03,5),[60,66,70]]); mesh(L); }

// generator set: olive container with exhaust, fuel tank beside it
function generator(H){ const {cont,mesh,bb,bg,m,add,THREE}=H; cont(-11.4,PH+.05,-10.2,[46,88,66],0); const L=[]; L.push([bg([-9.6,PH+2.8,-10.6],[-9.6,PH+4.6,-10.6],.18,.18,8),[70,74,76]]); bb(L,-14.8,-14.0,PH+.05,PH+2.3,-11.6,-8.8,[40,78,58]); bb(L,-14.8,-14.0,PH+2.3,PH+2.45,-11.6,-8.8,[70,76,62]); mesh(L); }

// cable trays from the radar shelter to each launcher
function cables(H){ const {mesh,bb}=H, L=[]; LCH.forEach(([x,z])=>{ bb(L,MX+2.8,x-2.4,PH+.06,PH+.22,z-.12-.0,z+.12,[40,44,46]); }); bb(L,MX+2.8,MX+3.1,PH+.06,PH+.22,LCH[0][1],LCH[2][1],[40,44,46]); mesh(L); }
}
