// Russian SAM battery (ru-samSite), 3 × 3 tiles: the same plan as `samSite`. Kept: the raised concrete firing platform with its side ramp, the three
// launchers on the same spots in their own bays, the engagement radar high on its mast at the back (`array` turns the same way), command shelter, generator.
// Russian: S-400 look. Each launcher is a trailer with four long round tubes raised upright, the radar is a pale cut-corner array on an open
// lattice tower, the platform is clad in diamond panels, the bays are walled with concrete foundation blocks, the shelter has a green metal
// roof and a red star, and the sign on the sunny wall reads ЗРК (surface-to-air missile system).
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const PX0=-15.4, PX1=11.2, PZ0=-12.2, PZ1=12.2, PH=3.2;        // firing platform and its deck height
const RZ0=12.2, RZ1=16.4, RX0=-9.6, RXT=-3.6, RX1=11.6;          // side ramp: landing from RX0 to RXT, slope down to RX1
const LCH=[[1.2,-7.6,.34],[2.6,0,0],[1.2,7.6,-.34]];             // launchers: pivot x, z, yaw (splayed outward)
const EL=Math.PI/2, CL=9.4, CS=1.42, TRD=.66;                    // tube elevation (upright), length, spacing, radius
const MX=-10.6, MZ=-3.2, MT=PH+12.4;                             // radar mast foot and top of the mast
const AY=-.42, AT=.38, AW=7.6, AH=7.8;                           // array: yaw (faces +X+Z), back tilt, width, height
const SX0=-14.6, SX1=-6.6, SZ0=4.4, SZ1=11.2, SE=PH+3.8;          // command shelter on the deck
const REV=[[-2.6,7.0,-11.4],[-2.6,7.0,-3.8],[-2.6,7.0,3.8],[-2.6,7.0,11.4]];   // revetment walls along X: x0,x1,z
const BACKW=[-3.4,-11.4,11.4];                                    // revetment back wall: x, z0, z1
const OD=[[92,112,74],[84,103,67],[100,121,82]], CAN=[[88,108,72],[80,99,65],[96,117,79]], ODD=[62,78,50], FACE=[[150,160,140],[141,151,131],[160,169,149]],
  DG=[[50,76,60],[44,68,54],[58,86,68],[40,61,49],[54,80,63]], FBS=[[168,168,163],[158,158,154],[178,177,171],[149,149,146]], TW=[150,158,146], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const PREC=[[176,174,166],[168,166,158],[184,182,174],[162,160,152]];
const RK=H=>H.ruKit||(H.ruKit=RU(H)), RS={x0:SX0+.2,x1:SX1-.2,z0:SZ0+.2,z1:SZ1-.2,y:SE,h:.95,run:1.15,over:.5,kind:'skirt',tw:.8,th:1.3,s:.8,cols:DG,snow:0}, STOP=RS.y+RS.h;     // shelter roof and its flat deck
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'ru-samSite', name:'Russian SAM Battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
// the engagement radar scans its sector: the array swings 40 degrees to one side of its rest bearing and back.
// One-sided on purpose: swinging the other way lifts the array's top corner and would shift every state's sprite.
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('array'); if(g) g.rotation.y-=.7*(1-Math.cos(2*Math.PI*t))/2; } },

build(H){
  const {m,THREE,add,mesh,bb,bx,bg,shade,pick,face,trim,pipe,hazard,unit,drum,cont,YEL,RED,BLU,tufts,cy,at,GEO}=H;
  platform(H); ramp(H); deck(H);
  REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
  LCH.forEach(([x,z,y],i)=>launcher(H,x,z,y,{open:i===1?4:2}));
  radar(H); shelter(H); generator(H); cables(H);
  // reload tubes on timber cradles on the ramp landing, drums by the shelter
  { const L=[]; for(let k=0;k<2;k++){ const z=13.5+k*1.45; for(const x of [RX0+.9,RXT-.9]) bb(L,x-.18,x+.18,PH,PH+.5,z-.6,z+.6,[176,136,92]); tube(H,L,p=>H.at(p,(RX0+RXT)/2,PH+1.12,z,0,0,-PI2),5.2,{}); } mesh(L); }
  { const P=[]; drum(P,-6.0,10.6,OD[0],PH); drum(P,-5.0,11.0,RED,PH); drum(P,-5.6,9.6,OD[1],PH); mesh(P); }
  tufts([[12.6,-11.4],[-15.8,13.4],[13.2,10.6],[-4,-13.4],[12.4,1.4]]);
},

// 1: footing, first precast wall panels and starter bars, the mast base bolted down, panels stacked on site
build1(H){
  const {m,mesh,bb,bx,shade,pick,face,skin,siteboard,PRIMER,CONC,YEL}=H;
  bx(PX0,PX1,0,.45,PZ0,PZ1,m.slab);
  const L=[]; [[PX1,'x'],[PZ1,'z']].forEach(([p,ax])=>{ const n=ax==='x'?Math.round((PZ1-PZ0)/2.3):Math.round((PX1-PX0)/2.3); for(let i=0;i<n;i++){ const s0=(ax==='x'?PZ0:PX0)+i*2.3, h=i<n*.6?PH*.62:.0; if(h<=0) continue; ax==='x'?bb(L,p-.5,p,.45,h,s0+.05,s0+2.25,shade(pick(PREC),.2)):bb(L,s0+.05,s0+2.25,.45,h,p-.5,p,shade(pick(PREC),.2)); } });
  for(let i=0;i<22;i++){ const s=PZ0+.6+i*1.1; bb(L,PX0+.3,PX0+.4,.45,1.8,s-.05,s+.05,[120,84,60]); }
  for(let i=0;i<18;i++){ const s=PX0+.8+i*1.35; bb(L,s-.05,s+.05,.45,1.8,PZ0+.3,PZ0+.4,[120,84,60]); }
  bb(L,MX-1.6,MX+1.6,.45,1.2,MZ-1.6,MZ+1.6,[176,174,168]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bb(L,MX+a*1.1-.25,MX+a*1.1+.25,1.2,3.4,MZ+b*1.1-.25,MZ+b*1.1+.25,shade(PRIMER[0],.2)));
  for(let i=0;i<3;i++) for(let k=0;k<2;k++) bb(L,-2+i*2.5,.3+i*2.5,.45+k*.4,.82+k*.4,3+k*.1,4.6+k*.1,shade(pick(PREC),.15));
  for(let i=0;i<6;i++) bb(L,-1.5,5.5,.45+(i>>1)*.36,.78+(i>>1)*.36,-6+(i%2)*.6,-5.55+(i%2)*.6,shade(PRIMER[1],.3));
  [[PX1-.3,PZ1-.3],[PX1-.3,PZ0+.3],[PX0+.3,PZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.45,1.7,z-.12,z+.12,YEL)); mesh(L);
  siteboard(PX1+.9,-3,0);
},

// 2: platform walls up and filled, deck half laid, mast frame standing with scaffold, revetment bases, ramp formed
build2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,skin,siteboard,scaffold,steelframe,PRIMER,CONC}=H;
  platform(H,{partial:1}); bx(PX0+.5,PX1-.5,PH-.4,PH-.05,PZ0+.5,PZ1-.5,m.slab); deck(H,{upto:.55});
  { const F=face('z',RZ1),L=[]; bx(RX0,RXT,0,PH,RZ0,RZ1,m.slab); for(let i=0;i<8;i++) bb(L,RXT+i*1.9,RXT+i*1.9+.15,0,PH*(1-i/8)+.6,RZ1-.05,RZ1+.1,shade([182,146,98],.2)); mesh(L); }
  REV.forEach(([a,b,z],i)=>revet(H,a,i%2?a+4.6:b,z,{h:.6}));
  { const L=[]; truss(H,L,(u,a,b)=>[MX+a,u,MZ+b],PH,MT-1.5,1.75,1.25,PRIMER[0],5); mesh(L); }
  scaffold(face('x',MX+1.9),MZ-1.8,MZ+1.8,MT-4.5);
  { const L=[]; LCH.forEach(([x,z])=>bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,[150,148,142])); mesh(L); }
  { const L=[]; bb(L,SX0+.3,SX1-.3,PH-.05,PH+.2,SZ0+.3,SZ1-.3,[150,148,142]); for(const x of [SX0+.4,(SX0+SX1)/2,SX1-.4]) for(const z of [SZ0+.4,SZ1-.4]) bb(L,x-.2,x+.2,PH,SE,z-.2,z+.2,PRIMER[0]); mesh(L); RK(H).roofframe({...RS,wood:0,deck:0}); }
  siteboard(PX1+.9,-3,0);
},

// 3: platform, ramp and bays finished; two launchers in, the third bay empty; array half tiled, scaffold on the mast, shelter open on one side
build3(H){
  const {m,mesh,bb,bx,shade,pick,face,skin,siteboard,scaffold,PRIMER}=H;
  platform(H); ramp(H); deck(H); REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
  launcher(H,LCH[0][0],LCH[0][1],LCH[0][2],{open:2}); launcher(H,LCH[1][0],LCH[1][1],LCH[1][2],{el:.0,open:0});
  { const [x,z]=LCH[2],L=[]; bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,[150,148,142]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bb(L,x+a*1.6-.15,x+a*1.6+.15,PH+.5,PH+.9,z+b*1.05-.15,z+b*1.05+.15,[90,90,88])); mesh(L); }
  radar(H,{cells:.5}); scaffold(face('x',MX+2.85),MZ-1.8,MZ+1.8,MT-5); shelter(H,{open:1}); cables(H);
  siteboard(PX1+.9,-3,0);
},

// 1: the battery has been struck: the array is down on the deck, the mast snapped, one launcher blown over,
//    the others burnt with canisters split; the platform edge torn and the shelter gutted
destroyed1(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,trim,BURNT}=H;
  scorch(PX0-.5,PX1+1,PZ0-1,RZ1); platform(H,{burnt:1}); ramp(H,{burnt:1}); deck(H,{burnt:1});
  REV.forEach(([a,b,z],i)=>revet(H,a,b,z,{burnt:1,ragged:1})); backwall(H,{burnt:1});
  launcher(H,LCH[0][0],LCH[0][1],LCH[0][2],{burnt:1,el:.55,open:1}); launcher(H,LCH[2][0],LCH[2][1],LCH[2][2]-.2,{burnt:1,el:.3,open:0,split:1});
  // the middle launcher blown off its base, canister box lying across the bay
  { const [x,z]=LCH[1],L=[]; bb(L,x-2.0,x+2.0,PH,PH+.9,z-1.4,z+1.4,[70,68,64]); mesh(L); canisters(H,x+1.6,PH+.05,z+.4,.25,0,{burnt:1,open:0,roll:.4}); }
  // mast snapped at mid height, array face down beside it
  // mast snapped above the equipment shelter, the top section lying across the back of the bays, array face up on the deck
  { const {group,add,merge,THREE}=H, SC=[[110,106,100],[96,92,88],[124,118,112]], r=1.15; bx(MX-2.8,MX+2.8,PH,PH+.3,MZ-2.6,MZ+2.6,m.rub); broken(face('x',MX+2.8),MZ-2.6,MZ+2.6,s=>2.6-Math.abs(s-MZ)*.3,{t:.4}); broken(face('z',MZ+2.6),MX-2.8,MX+2.8,s=>3.0,{t:.4});
    { const L=[], Q=[84,80,74]; truss(H,L,(u,a,b)=>[MX+a+(u-PH>5?(u-PH-5)*.25:0),u,MZ+b],PH,PH+8.0,1.75,1.45,Q,3,[1.2,-.8,.4,-.2]); mesh(L); }
    const g=group(MX+2.2,PH+1.7,MZ+2.0); g.rotation.set(0,-.95,-.14); const T=[]; truss(H,T,(u,a,b)=>[u,a,b],0,8.2,1.35,1.15,[96,92,84],4); bb(T,8.0,8.4,-1.5,1.5,-1.5,1.5,[60,56,52]); add(merge(T),m.any,0,0,0,g);
    const a=group(-6.0,PH+.4,-7.4); a.rotation.set(.0,.5,.22); const C=[],B=[]; bb(B,-3.6,3.6,-.2,.2,-1.8,1.8,[56,60,50]); bb(B,-1.9,1.9,-.18,.18,-3.4,3.4,[56,60,50]); bb(B,-2.8,2.8,-.19,.19,-2.7,2.7,[56,60,50]); for(let i=0;i<12;i++) for(let j=0;j<12;j++){ if((i*5+j*3)%7===0||Math.min(i,11-i)+Math.min(j,11-j)<3) continue; bb(C,-3.5+i*.6+.04,-3.5+(i+1)*.6-.04,.2,.32,-3.3+j*.55+.04,-3.3+(j+1)*.55-.04,shade(pick([[118,124,108],[104,110,95],[90,95,82]]),.2)); } add(merge(B),m.any,0,0,0,a); add(merge(C),m.any,0,0,0,a); }
  shelter(H,{burnt:1}); trim(face('z',PZ1),PX0+1,PX0+7,PH-.6,.4);
  rubble(PX0+1,PX1-1,PZ0+1,PZ1-1,1.6,110,{ember:.12});
},

// 2: low heap: broken platform walls, a burnt canister box and the array frame lying in the rubble
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,BURNT}=H;
  scorch(PX0-.5,PX1+1,PZ0-1,RZ1); platform(H,{burnt:1,low:1}); ramp(H,{burnt:1,low:1});
  rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,2.6,300,{ember:.03});
  canisters(H,1.0,1.15,-1.0,.03,.5,{burnt:1,open:0,roll:.15});
  { const L=[]; L.push([bg([MX-1.4,1.6,MZ-1],[MX+6,2.2,MZ+4],.9,.8,6),[84,80,76]]); for(let i=0;i<5;i++) L.push([bg([-9+i*1.2,2.6,-9.8],[-8.4+i*1.2,2.9,-4.4],.1,.1,4),[70,66,62]]); bb(L,-9.4,-3.0,2.5,2.75,-10.2,-4.2,[54,52,50]); mesh(L); }
}});

// ---------- parts shared by the states ----------
const GEO=(H,w,h,d)=>new H.THREE.BoxGeometry(w,h,d), at=(H,g,...a)=>H.at(g,...a);

// raised diamonds over a panelled wall: rows of flat four-sided pyramids inside a frame, one framed field per precast panel
function diamonds(H,F,a,b,y0,y1,{cols=PREC,w=3.4}={}){ const {THREE,mesh,shade,pick}=H, L=[], n=Math.max(1,Math.round((b-a)/w)), e=(b-a)/n, rows=Math.max(1,Math.round((y1-y0)/3.3)), h=(y1-y0)/rows, sg=F.sg||(F.bb===H.face(F.ax,F.p).bb?1:0);
  const out=(()=>{ const T=[]; F.bb(T,0,1,0,1,0,1,[1,1,1]); const g=T[0][0]; g.computeBoundingBox(); const c=F.ax==='x'?(g.boundingBox.min.x+g.boundingBox.max.x)/2:(g.boundingBox.min.z+g.boundingBox.max.z)/2; return c>F.p?1:-1; })();
  for(let i=0;i<n;i++) for(let r=0;r<rows;r++){ const s0=a+i*e,c0=y0+r*h,base=pick(cols); F.bb(L,s0+.24,s0+e-.24,c0+.22,c0+h-.22,.05,.12,base.map(q=>q*.55)); F.bb(L,s0+.03,s0+.24,c0+.03,c0+h-.03,.05,.34,shade(base,.08)); F.bb(L,s0+e-.24,s0+e-.03,c0+.03,c0+h-.03,.05,.34,shade(base,.08)); F.bb(L,s0+.24,s0+e-.24,c0+.03,c0+.22,.05,.34,shade(base,.08)); F.bb(L,s0+.24,s0+e-.24,c0+h-.22,c0+h-.03,.05,.34,shade(base,.08));
    const W1=e-.5,H1=h-.46,nx=Math.max(2,Math.round(W1/1.45)),ny=2,dx=W1/nx,dy=H1/ny; for(let u=0;u<nx;u++) for(let v=0;v<ny;v++){ const g=new THREE.ConeGeometry(1,.46,4,1); g.rotateX(out>0?Math.PI/2:-Math.PI/2); g.scale(dx*.49,dy*.49,1); if(F.ax==='x') g.rotateY(Math.PI/2); const s=s0+.25+(u+.5)*dx,y=c0+.23+(v+.5)*dy,k=F.p+out*.33; F.ax==='x'?g.translate(k,y,s):g.translate(s,y,k); L.push([g,shade(base.map(q=>Math.min(255,q*1.12)),.08)]); } }
  mesh(L); }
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
  diamonds(H,FX,PZ0+.2,-1.75,.45,PH-1.0); diamonds(H,FX,9.0,PZ1-.2,.45,PH-1.0); diamonds(H,FZ,PX0+.2,RX0-.2,.45,PH-1.0); diamonds(H,BX,PZ0+.2,PZ1-.2,.45,PH-1.0); diamonds(H,BZ,PX0+.2,PX1-.2,.45,PH-1.0);
  RK(H).hsign(FX,4.25,1.32,'ЗРК С-400',{size:1.0});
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
  { const L=[],n=Math.round((RX1-RXT)/.7),ang=Math.atan(k); for(let i=0;i<n;i++){ const x0=RXT+(RX1-RXT)*i/n,x1=RXT+(RX1-RXT)*(i+1)/n,xc=(x0+x1)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang),.36,.4),xc,hgt(xc)+.12,RZ1-.2,0,0,-ang),i%2?[178,42,34]:[230,228,220]]); }
    const pts=[[RX0+.3,PH],[RXT,PH],[RX1-.6,hgt(RX1-.6)]]; for(let i=0;i<2;i++){ const [a,ya]=pts[i],[b,yb]=pts[i+1]; [.6,1.15].forEach(h=>L.push([H.bg([a,ya+h,RZ1-.2],[b,yb+h,RZ1-.2],.06,.06,4),YEL])); const nn=Math.max(1,Math.round((b-a)/1.8)); for(let q=0;q<=nn;q++){ const x=a+(b-a)*q/nn,y=ya+(yb-ya)*q/nn; L.push([H.bg([x,y,RZ1-.2],[x,y+1.15,RZ1-.2],.06,.06,4),YEL]); } } mesh(L); } }

// deck: precast slabs in slightly different shades, joints, painted bay lines; upto lays only part of it
function deck(H,{upto=1,burnt=0}={}){ const {mesh,bb,shade,pick,BURNT,m,bx}=H, L=[], n=Math.round((PX1-PX0)/2.3), k=Math.round((PZ1-PZ0)/2.3), w=(PX1-PX0)/n, d=(PZ1-PZ0)/k;
  if(upto>=1) bx(PX0+.05,PX1-.05,PH-.12,PH-.02,PZ0+.05,PZ1-.05,m.black);
  for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(i/n>upto) continue; bb(L,PX0+i*w+.06,PX0+(i+1)*w-.06,PH-.1,PH+.06+H.R()*.03,PZ0+j*d+.06,PZ0+(j+1)*d-.06,shade(pick(burnt?BURNT:PREC),.14)); }
  mesh(L); if(burnt||upto<1) return;
  const Y=[]; LCH.forEach(([x,z])=>{ [[-2.8,2.8,-2.2,-2.0],[-2.8,2.8,2.0,2.2],[2.6,2.8,-2.2,2.2]].forEach(([a,b,c,e])=>bb(Y,x+a,x+b,PH+.06,PH+.1,z+c,z+e,[226,180,50])); }); mesh(Y); }

// bay walls
function revet(H,x0,x1,z,{h=1,burnt=0,ragged=0}={}){ blocks(H,x0,x1,(L,a,b,y0,y1,t,q)=>H.bb(L,a,b,y0,y1,z-t,z+t,q),h,burnt,ragged); }
// foundation blocks in staggered courses on a wide foot, with a dark joint and lifting loops on top
function blocks(H,s0,s1,put,h,burnt,ragged){ const {mesh,shade,pick,BURNT,R}=H, L=[], n=Math.max(1,Math.round((s1-s0)/2.1)), w=(s1-s0)/n, rows=Math.max(1,Math.round(3*h)), e=.82, cols=burnt?BURNT:FBS;
  put(L,s0,s1,PH,PH+.3,.75,shade(pick(cols),.1)); put(L,s0+.1,s1-.1,PH+.3,PH+.3+(ragged?1:rows)*e-.05,.34,[52,52,50]);
  for(let j=0;j<rows;j++) for(let i=0;i<=n;i++){ const a=Math.max(s0,s0+(i-(j%2)*.5)*w), b=Math.min(s1,s0+(i+1-(j%2)*.5)*w); if(b-a<.3||(ragged&&j&&R()<j*.35)) continue; put(L,a+.04,b-.04,PH+.3+j*e+.02,PH+.3+(j+1)*e-.03,.42+R()*.05,shade(pick(cols),.16)); if(j===rows-1&&!ragged&&h===1) for(const o of [.3,.7]) put(L,a+(b-a)*o-.1,a+(b-a)*o+.1,PH+.3+rows*e-.03,PH+.3+rows*e+.09,.1,[70,74,76]); }
  mesh(L); }
function backwall(H,{burnt=0}={}){ const [x,z0,z1]=BACKW; blocks(H,z0,z1,(L,a,b,y0,y1,t,q)=>H.bb(L,x-t,x+t,y0,y1,a,b,q),burnt?1:1.34,burnt,burnt); }
// one round launch tube along +Y, centred on the origin, len long: ribbed sections, collars, domed lid or an open mouth; put(g) places every piece
function tube(H,L,put,len,{open=0,burnt=0,r=TRD}={}){ const {cy,shade,pick,GEO,at,THREE}=H, n=Math.max(2,Math.round(len/1.55)), e=(len-.5)/n, c=burnt?[[70,66,60],[58,55,50],[84,78,70]]:CAN, P=(g,q)=>L.push([put(g),q]), k=(a,b,y0,y1,q,s=18)=>P(at(cy(b,a,y1-y0,s),0,(y0+y1)/2-len/2,0),q);
  k(r*1.06,r*1.06,0,.4,burnt?[50,48,46]:ODD); for(let i=0;i<n;i++){ k(r,r,.4+i*e+.03,.4+(i+1)*e-.03,shade(pick(c),.1)); if(i) k(r*1.09,r*1.09,.4+i*e-.08,.4+i*e+.08,burnt?[50,48,46]:ODD); }
  k(r*1.12,r*1.12,len-.35,len,burnt?[52,50,48]:shade(ODD,.05)); if(open){ k(r*.9,r*.9,len-.02,len+.02,[14,14,14]); k(r*.55,.05,len-.1,len+.55,[226,226,220],12); } else { k(r*.98,r*.6,len,len+.2,burnt?[60,58,54]:[206,204,190]); k(r*.6,r*.1,len+.2,len+.28,burnt?[60,58,54]:[214,212,198]); }
  for(const s of [-1,1]) P(at(GEO(.14,len-1.2,.2),s*r*1.02,0,0),burnt?[54,52,50]:ODD); }
// the four tubes two by two in their yokes, along local +X; open = how many lids are off
function canisters(H,x,y,z,el,yaw,{open=1,burnt=0,roll=0,par=null}={}){ const {group,add,merge,bb,m,at}=H, g=group(x,y,z,par||H.root); g.rotation.set(roll,yaw,0); const e=group(0,0,0,g); e.rotation.z=el; const L=[], s=CS;
  for(let r=0;r<2;r++) for(let c=0;c<2;c++) tube(H,L,p=>at(p,CL/2,s*(r+.5),(c-.5)*s,0,0,-PI2),CL,{open:!burnt&&(r*2+c)<open,burnt});
  // yokes tying the tubes together, spine frame on the underside with rungs
  for(const u of burnt?[1.2,6.2]:[1.0,3.6,6.4]){ const q=burnt?[50,48,45]:[72,90,58]; bb(L,u-.16,u+.16,-.12,.02,-s-.08,s+.08,q); bb(L,u-.16,u+.16,2*s-.02,2*s+.1,-s-.08,s+.08,q); for(const o of [-1,1]) bb(L,u-.16,u+.16,-.12,2*s+.1,o*(s+.02)-.07,o*(s+.02)+.07,q); bb(L,u-.12,u+.12,s-.1,s+.1,-s,s,q); bb(L,u-.12,u+.12,0,2*s,-.1,.1,q); }
  for(const o of [-1,1]) bb(L,.2,7.4,-.38,-.12,o*.8-.13,o*.8+.13,burnt?[56,54,50]:[72,90,58]); for(let i=0;i<8;i++) bb(L,.6+i*.9,.72+i*.9,-.34,-.18,-.8,.8,burnt?[56,54,50]:[60,64,58]);
  add(merge(L),m.any,0,0,0,e); return g; }
const PI2=Math.PI/2;


// a launcher: two-axle trailer on jacks, power cabinet behind, erector frame and rams, the four tubes standing upright on their foot plate
function launcher(H,x,z,yaw,{el=EL,open=1,burnt=0,split=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE,cy,at,bg}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],Q=[],T=[],c=burnt?[72,70,66]:null, up=el>1.2, flatT=el<.1, q=k=>c||shade(pick(k?OD:[ODD]),.08);
  // chassis rails, cross deck, wheels, jacks with pads
  for(const o of [-1,1]) bb(L,-3.6,2.3,.55,1.0,o*.85-.2,o*.85+.2,q(0)); for(let i=0;i<6;i++) bb(L,-3.6+i*.98+.03,-3.6+(i+1)*.98-.03,1.0,1.14,-1.35,1.35,q(1));
  for(const ax of [-3.0,-1.75]) for(const o of [-1,1]){ L.push([at(cy(.52,.52,.4,14),ax,.52,o*1.3,PI2),c||[38,38,37]],[at(cy(.28,.28,.44,10),ax,.52,o*1.31,PI2),q(1)]); bb(L,ax-.6,ax+.6,1.04,1.14,o*1.3-.25,o*1.3+.25,q(0)); }
  for(const [a,b] of [[-.6,-1],[2.0,-1],[-.6,1],[2.0,1]]){ bb(L,a-.16,a+.16,.35,.95,Math.min(b*1.0,b*1.9),Math.max(b*1.0,b*1.9),q(0)); L.push([at(cy(.13,.13,.9,8),a,.5,b*1.8),c||[176,182,176]]); bb(L,a-.32,a+.32,0,.12,b*1.8-.3,b*1.8+.3,c||[70,74,68]); }
  // power cabinet with louvres and lamps at the tail
  if(!flatT){ bb(L,-3.5,-1.5,1.14,2.7,-1.2,1.2,q(1)); for(let i=0;i<3;i++) bb(L,-3.4+i*.62,-2.85+i*.62,2.7,2.8,-1.1,1.1,q(1)); for(let i=0;i<4;i++) bb(L,-3.4,-1.6,1.4+i*.27,1.52+i*.27,1.2,1.28,c||[46,56,40]); for(let k=0;k<3;k++) bb(L,-1.5,-1.44,1.35,2.5,-1.05+k*.72,-.45+k*.72,q(0)); if(!burnt){ bb(Q,-1.44,-1.38,2.2,2.35,-.9,-.6,[255,200,90]); bb(T,-3.52,-1.48,2.44,2.64,1.2,1.26,[1,1,1]); bb(T,-1.48,-1.42,2.54,2.68,-1.2,1.2,[1,1,1]); } }
  const px=up?2.25:flatT?-3.9:-.2, py=up?.62:flatT?1.55:1.7;
  if(up){ bb(L,-.95,2.6,.12,.5,-1.6,1.6,q(0)); for(const o of [-1,1]){ const w=o*1.72; bb(L,-1.1,-.75,1.0,3.6,w-.13,w+.13,q(1)); L.push([bg([-1.35,1.3,o*.62],[-.72,5.2,o*.62],.15,.12,8),c||[190,196,190]],[bg([-1.4,1.2,o*.62],[-1.1,3.1,o*.62],.21,.21,8),q(0)]); } }
  else for(const o of [-1,1]) bb(L,-.5,.5,1.1,2.0,o*1.1-.14,o*1.1+.14,q(1));
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.sign,0,0,0,g); if(T.length) add(merge(T.map(e=>e[0])),m.team,0,0,0,g);
  canisters(H,px,py,0,el,0,{open,burnt,par:g});
  if(!burnt&&up){ const B=[]; for(const o of [-1,1]) for(let k=0;k<2;k++) B.push(at(new THREE.BoxGeometry(1.2,.3,.06),px-.72-k*1.42,py+6.4,o*(CS+.14))); for(let k=0;k<2;k++) B.push(at(new THREE.BoxGeometry(.06,.3,1.2),px+.42,py+6.4,-.71+k*1.42)); add(merge(B),m.team,0,0,0,g); }
  if(split){ const s=group(4.0,.4,1.6,g); add(new THREE.BoxGeometry(2.6,.3,1.0),m.rub,0,0,0,s).rotation.set(.3,.4,.2); }
  return g; }
// square lattice tower: map(u,a,b) turns height u and half-width offsets into a point; r0..r1 half width, n bays; ends = how much each leg is short or long
function truss(H,L,map,u0,u1,r0,r1,q,n,ends){ const C=RK(H), K=[[1,1],[1,-1],[-1,-1],[-1,1]], r=u=>r0+(r1-r0)*(u-u0)/(u1-u0), P=(k,u)=>map(u,K[k%4][0]*r(u),K[k%4][1]*r(u)), s=k=>H.shade(k?q:q.map(v=>v*.86),.1);
  for(let k=0;k<4;k++) for(let i=0;i<n;i++){ const a=u0+(u1-u0)*i/n, b=u0+(u1-u0)*(i+1)/n+(ends&&i===n-1?ends[k]:0); C.beam(L,P(k,a),P(k,b),.3,.3,s(1)); if(ends&&i===n-1) continue; C.beam(L,P(k,b),P(k+1,b),.18,.2,s(1)); C.beam(L,P(k,a),P(k+1,b),.13,.13,s(0)); C.beam(L,P(k+1,a),P(k,b),.13,.13,s(0)); } }
// engagement radar: mast clad in panels, equipment shelter at its foot, turntable and a tilted phased-array face toward +X+Z
function radar(H,{cells=1}={}){ const {group,add,merge,bb,bx,bg,mesh,shade,pick,m,THREE,face,skin,trim,R,CONC,YEL}=H;
  // equipment shelter wrapped round the mast foot
  bx(MX-2.8,MX+2.8,PH,PH+3.2,MZ-2.6,MZ+2.6,m.slab); skin(face('x',MX+2.8),MZ-2.5,MZ+2.5,PH+.05,PH+3.15,{cols:OD,mt:m.any,holes:[[MZ-.8,MZ+.6,PH,PH+2.4]]}); skin(face('z',MZ+2.6),MX-2.7,MX+2.7,PH+.05,PH+3.15,{cols:OD,mt:m.any}); skin(flip(face('x',MX-2.8)),MZ-2.5,MZ+2.5,PH+.05,PH+3.15,{cols:OD,mt:m.any}); skin(flip(face('z',MZ-2.6)),MX-2.7,MX+2.7,PH+.05,PH+3.15,{cols:OD,mt:m.any});
  H.pdoor(face('x',MX+2.8),MZ-.1,[96,104,84],{w:1.2,h:2.3,can:0});
  { const L=[]; bb(L,MX-3.0,MX+3.0,PH+3.2,PH+3.5,MZ-2.8,MZ+2.8,[150,154,156]); mesh(L); }
  // mast: open lattice tower standing over the shelter, ladder up the sunny side, cable run, a team-colour band near the head
  { const L=[]; truss(H,L,(u,a,b)=>[MX+a,u,MZ+b],PH+3.5,MT,1.75,1.25,TW,5); mesh(L); }
  add(new THREE.BoxGeometry(2.95,.8,2.95),m.team,MX,MT-2.6,MZ); add(new THREE.BoxGeometry(2.8,1.0,2.8),m.slab,MX,MT-2.6,MZ); add(new THREE.BoxGeometry(.5,MT-PH-3.6,.5),m.dark,MX-.3,(MT+PH+3.6)/2,MZ);
  { const L=[], Fm=face('x',MX+1.75); for(let y=PH+3.7;y<MT-.6;y+=.55) Fm.bb(L,-.35+MZ,.35+MZ,y,y+.08,.1,.24,DK); [-.4,.35].forEach(s=>Fm.bb(L,MZ+s,MZ+s+.08,PH+3.5,MT,.08,.26,DK)); for(let y=PH+5.5;y<MT-1;y+=2.4) Fm.bb(L,MZ-.6,MZ+.6,y,y+.1,-.5,.8,YEL);
    bb(L,MX-2.0,MX+2.0,MT,MT+.35,MZ-2.0,MZ+2.0,[150,154,156]); const n=8; for(let i=0;i<n;i++){ const t=i/n*Math.PI*2; L.push([bg([MX+Math.cos(t)*1.95,MT+.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t)*1.95,MT+1.4,MZ+Math.sin(t)*1.95],.05,.05,4),YEL]); L.push([bg([MX+Math.cos(t)*1.95,MT+1.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t+Math.PI*2/n)*1.95,MT+1.35,MZ+Math.sin(t+Math.PI*2/n)*1.95],.05,.05,4),YEL]); } mesh(L); }
  // turntable, then the array: frame, tilted face of small radiating tiles, back housing, IFF bar on top
  add(new THREE.CylinderGeometry(1.2,1.4,.8,16),m.dark,MX,MT+.75,MZ);
  const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[],C=[],B=[];
  // cut-corner array: dark green ribbed housing behind, a rim following the eight sides, pale radiating tiles in front
  const Y=AH/2+.15, W2=AW/2+.1, H2=AH/2+.1, CC=1.75, O=[[-W2,-H2+CC],[-W2,H2-CC],[-W2+CC,H2],[W2-CC,H2],[W2,H2-CC],[W2,-H2+CC],[W2-CC,-H2],[-W2+CC,-H2]];
  bb(L,-.5,.5,-.2,.8,-1.2,1.2,OD[0]); bb(L,-1.7,-.12,1.1,AH-.8,-AW/2+1.0,AW/2-1.0,OD[0]); bb(L,-1.1,-.1,Y-H2+CC+.1,Y+H2-CC-.1,-W2+.35,W2-.35,OD[1]); for(let i=0;i<5;i++) bb(L,-1.85,-1.7,1.4+i*1.15,2.1+i*1.15,-AW/2+1.2,AW/2-1.2,ODD);
  bb(B,-.12,.06,Y-H2+CC,Y+H2-CC,-W2,W2,[20,20,20]); bb(B,-.12,.05,Y-H2,Y+H2,-W2+CC,W2-CC,[20,20,20]); bb(B,-.12,.055,Y-H2+CC*.5,Y+H2-CC*.5,-W2+CC*.5,W2-CC*.5,[20,20,20]);
  for(let i=0;i<8;i++){ const [a,b]=O[i],[c,d]=O[(i+1)%8]; RK(H).beam(L,[.1,Y+b,a],[.1,Y+d,c],.5,.3,H.shade([74,93,60],.08)); }
  const nx=13,ny=13,cw=(2*W2-.3)/nx,ch=(2*H2-.3)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const z=-W2+.15+(i+.5)*cw, y=-H2+.15+(j+.5)*ch; if(Math.abs(z)+Math.abs(y)>W2+H2-CC-.3) continue; if(cells<1&&(j/ny>cells||(i+j)%4===0&&j/ny>cells-.25)) continue; const mid=Math.hypot(i-6,j-6)<1.6; bb(C,.06,mid?.3:.22,Y+y-ch/2+.035,Y+y+ch/2-.035,z-cw/2+.035,z+cw/2-.035,mid?shade([82,100,68],.1):shade(pick(FACE),.1)); }
  if(cells>=1){ for(const o of [-1,0,1]) bb(L,.1,.5,-.35,.35,o*1.5-.6,o*1.5+.6,shade([186,192,176],.08)); bb(L,-.2,.2,AH+.3,AH+.7,-1.2,1.2,ODD); bb(L,-.1,.2,AH+.7,AH+1.4,-2.0,2.0,[206,208,196]); for(let i=0;i<7;i++) bb(L,.2,.3,AH+.8,AH+1.3,-1.85+i*.55,-1.6+i*.55,[74,93,60]); }
  add(merge(L),m.any,0,0,0,t); if(C.length) add(merge(C),m.any,0,0,0,t); add(merge(B),m.black,0,0,0,t);
  if(cells>=1){ add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+1.9,MT+1.6,MZ-1.9); } }

// command shelter: hardened panel box on the deck, door to the bays, AC, whip antennas, cable entry
function shelter(H,{open=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,pdoor,unit,bg,broken,BURNT,CONC}=H, FX=face('x',SX1), FZ=face('z',SZ1);
  if(burnt){ bx(SX0,SX1,PH,PH+.3,SZ0,SZ1,m.rub); broken(FX,SZ0,SZ1,s=>2.6-Math.abs(s-7)*.3,{t:.4}); broken(FZ,SX0,SX1,s=>3.0-(s>-9?1.6:0),{t:.4}); broken(flip(face('x',SX0)),SZ0,SZ1,s=>3.4,{t:.4}); broken(flip(face('z',SZ0)),SX0,SX1,s=>3.2,{t:.4}); RK(H).brokenroof({...RS,y:SE-1.0,h:1.4,kind:'hip',keep:.4}); return; }
  bx(SX0,SX1,PH,SE,SZ0,SZ1,open?m.black:m.slab);
  skin(FX,SZ0+.1,SZ1-.1,PH+.05,SE-.05,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:[[SZ0+1.0,SZ0+2.6,PH,PH+2.6],[SZ0+4.15,SZ0+5.65,PH+1.15,PH+2.85]]});
  if(!open) skin(FZ,SX0+.1,SX1-.1,PH+.05,SE-.05,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:[[SX0+1.05,SX0+2.55,PH+1.15,PH+2.85],[SX0+3.35,SX0+4.85,PH+1.15,PH+2.85]]});
  else { const L=[]; [SX0+.2,SX0+4,SX1-.2].forEach(x=>bb(L,x-.2,x+.2,PH,SE,SZ1-.4,SZ1,[168,84,52])); mesh(L); H.scaffold(FZ,SX0+.2,SX1-.2,SE-PH-1,.35); }
  pdoor(FX,SZ0+1.8,[96,104,84],{w:1.3,h:2.5,can:0}); { const C=RK(H); C.windows(FX,[[SZ0+4.9,PH+2.0]],1.5,1.7,{k:.7,style:'plain'}); if(!open) C.windows(FZ,[[SX0+1.8,PH+2.0],[SX0+4.1,PH+2.0]],1.5,1.7,{k:.7,style:'plain'}); }
  RK(H).seamroof(RS); if(!open) RK(H).star(FZ,SX0+6.2,PH+2.0,.8,{q:[186,40,32],d:.2});
  
  unit(SX0+2.9,STOP,SZ0+3.4,1.8,1.0,2.0,1);
  { const L=[]; [[SX1-2.0,SZ1-2.0,6.4],[SX1-2.0,SZ0+2.0,4.6]].forEach(([x,z,h])=>{ L.push([bg([x,STOP,z],[x,STOP+h,z],.07,.03,4),[60,66,70]]); bb(L,x-.25,x+.25,STOP-.1,STOP+.3,z-.25,z+.25,DK); }); mesh(L); }
  if(!open){ const L=[]; for(let i=0;i<5;i++) bb(L,SX1+.05,SX1+.55,PH+.1,PH+.6,SZ1-1.6+i*.0,SZ1-1.1,[60,66,70]); mesh(L); } }

// generator set: olive container with exhaust, fuel tank beside it
function generator(H){ const {cont,mesh,bb,bg,m,add,THREE}=H; cont(-11.4,PH+.05,-10.2,[96,118,80],0); const L=[]; L.push([bg([-9.6,PH+2.8,-10.6],[-9.6,PH+4.6,-10.6],.18,.18,8),[70,74,76]]); bb(L,-14.8,-14.0,PH+.05,PH+2.3,-11.6,-8.8,[96,104,84]); bb(L,-14.8,-14.0,PH+2.3,PH+2.45,-11.6,-8.8,[70,76,62]); mesh(L); }

// cable trays from the radar shelter to each launcher
function cables(H){ const {mesh,bb}=H, L=[]; LCH.forEach(([x,z])=>{ bb(L,MX+2.8,x-2.4,PH+.06,PH+.22,z-.12-.0,z+.12,[40,44,46]); }); bb(L,MX+2.8,MX+3.1,PH+.06,PH+.22,LCH[0][1],LCH[2][1],[40,44,46]); mesh(L); }
}
