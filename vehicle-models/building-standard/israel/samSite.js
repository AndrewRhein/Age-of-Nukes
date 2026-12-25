// Israeli SAM battery (il-samSite), 3 × 3 tiles: the same plan as `samSite`. Kept: the raised concrete firing platform with its side ramp, the three
// launchers on the same spots in their own bays, the engagement radar high on its mast at the back (`array` turns the same way), command shelter, generator.
// Israeli: a David's Sling type battery. Each launcher is a sand-grey trailer with a tall block of twelve square cells raised almost upright, the radar is one
// big flat pale panel on a round sand-coloured column, the bays are walled with earth baskets, the shelter is golden stone with solar water heaters on a
// flat white-edged roof, a desert net shades the deck corner, and the board on the sunny wall says יירוט (interception).
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const PX0=-15.4, PX1=11.2, PZ0=-12.2, PZ1=12.2, PH=3.2;        // firing platform and its deck height
const RZ0=12.2, RZ1=16.4, RX0=-9.6, RXT=-3.6, RX1=11.6;          // side ramp: landing from RX0 to RXT, slope down to RX1
const LCH=[[1.2,-7.6,.34],[2.6,0,0],[1.2,7.6,-.34]];             // launchers: pivot x, z, yaw (splayed outward)
const EL=1.36, CL=10.2, CS=.84, ROWS=3;                               // cell elevation, length, spacing and rows of the square cells
const MX=-10.6, MZ=-3.2, MT=PH+12.4;                             // radar mast foot and top of the mast
const AY=-.42, AT=.38, AW=7.5, AH=7.8;                           // array: yaw (faces +X+Z), back tilt, width, height
const SX0=-14.6, SX1=-6.6, SZ0=4.4, SZ1=11.2, SE=PH+3.9;          // command shelter on the deck
const REV=[[-2.6,7.0,-11.4],[-2.6,7.0,-3.8],[-2.6,7.0,3.8],[-2.6,7.0,11.4]];   // revetment walls along X: x0,x1,z
const BACKW=[-3.4,-11.4,11.4];                                    // revetment back wall: x, z0, z1
const OD=[[190,178,140],[180,168,131],[200,188,151]], DKS=[[160,148,114],[151,140,107]], CAN=[[206,194,156],[197,185,147],[214,203,166]], ODD=[104,96,76], FACE=[[200,190,160],[190,180,150],[210,200,171]],
W=[232,226,210], DK=[62,62,56], LT=[255,226,160];
const RAILQ=[224,170,40], PREC=[[186,174,146],[177,165,137],[195,183,155],[168,157,130]], CRC=[[228,210,172],[219,200,161],[236,219,185],[210,191,152]], CRM=[238,230,208];
const RK=H=>H.ilKit||(H.ilKit=IL(H));
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'il-samSite', name:'Israeli SAM battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
// the engagement radar scans its sector: the array swings 40 degrees to one side of its rest bearing and back.
// One-sided on purpose: swinging the other way lifts the array's top corner and would shift every state's sprite.
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('array'); if(g) g.rotation.y-=.7*(1-Math.cos(2*Math.PI*t))/2; } },

build(H){
  const {m,THREE,add,mesh,bb,bx,bg,shade,pick,face,trim,pipe,hazard,unit,drum,cont,YEL,RED,BLU,tufts,cy,at,GEO}=H;
  platform(H); ramp(H); deck(H);
  REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
  LCH.forEach(([x,z,y],i)=>launcher(H,x,z,y,{open:i===1?3:1}));
  radar(H); shelter(H); generator(H); cables(H);
  // reload tubes on timber cradles on the ramp landing, drums by the shelter
  { const L=[]; for(let k=0;k<2;k++){ const z=13.5+k*1.45; for(const x of [RX0+.9,RXT-.9]) bb(L,x-.18,x+.18,PH,PH+.5,z-.6,z+.6,[150,120,80]); tube(H,L,p=>H.at(p,(RX0+RXT)/2,PH+1.0,z,0,0,-PI2),5.2,{}); } mesh(L); }
  { const P=[]; drum(P,-6.0,10.6,OD[0],PH); drum(P,-5.0,11.0,RED,PH); drum(P,-5.6,9.6,OD[1],PH); mesh(P); }
  RK(H).net(-8.2,-3.9,-11.6,-6.9,PH+4.2,{h:1.0,step:2.6,y0:PH,skirt:1.0,t:.62});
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
  { const L=[]; column(H,PH,PH+7.4); for(let i=0;i<12;i++){ const t=i/12*Math.PI*2; L.push([bg([MX+Math.cos(t)*1.55,PH+7.2,MZ+Math.sin(t)*1.55],[MX+Math.cos(t)*1.55,PH+8.7+(i%3)*.2,MZ+Math.sin(t)*1.55],.05,.05,4),RK(H).REBAR]); } for(let i=0;i<8;i++){ const t=i/8*Math.PI*2; L.push([H.at(H.GEO(.16,1.9,1.35),MX+Math.cos(t)*1.95,PH+6.6,MZ+Math.sin(t)*1.95,0,-t,0),shade([222,160,38],.1)]); } mesh(L); }
  scaffold(face('x',MX+1.9),MZ-1.8,MZ+1.8,MT-4.5);
  { const L=[]; LCH.forEach(([x,z])=>bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,[150,148,142])); mesh(L); }
  { const L=[]; bb(L,SX0+.3,SX1-.3,PH-.05,PH+.2,SZ0+.3,SZ1-.3,[150,148,142]); for(const x of [SX0+.4,(SX0+SX1)/2,SX1-.4]) for(const z of [SZ0+.4,SZ1-.4]) bb(L,x-.24,x+.24,PH,SE-.4,z-.24,z+.24,shade(pick(RK(H).BETON),.1)); mesh(L); RK(H).roofframe({kind:'flat',x0:SX0,x1:SX1,z0:SZ0,z1:SZ1,y:SE,p:.6,over:.25,part:.3,prop:3}); }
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
  { const {group,add,merge,THREE}=H, SC=RK(H).soot(CRC), r=1.15; bx(MX-2.8,MX+2.8,PH,PH+.3,MZ-2.6,MZ+2.6,m.rub); broken(face('x',MX+2.8),MZ-2.6,MZ+2.6,s=>2.6-Math.abs(s-MZ)*.3,{t:.4}); broken(face('z',MZ+2.6),MX-2.8,MX+2.8,s=>3.0,{t:.4});
    column(H,PH,PH+7.6,{burnt:1});
    const g=group(MX+2.2,PH+1.7,MZ+2.0); g.rotation.set(0,-.95,-.14); const T=[]; for(let i=0;i<5;i++) T.push([H.at(H.cy(1.5,1.55,1.5,8),.8+i*1.55,1.4,0,H.PI/8,0,-H.PI/2),shade(pick(SC),.2)]); bb(T,8.3,8.7,-.4,3.2,-1.7,1.7,[60,56,52]); add(merge(T),m.any,0,0,0,g);
    const a=group(-6.0,PH+.5,-7.4); a.rotation.set(.0,.5,.22); const C=[],B=[]; bb(B,-3.6,3.6,-.2,.2,-3.4,3.4,[74,70,58]); bb(B,-2.2,2.2,-.5,-.2,-2.0,2.0,[62,58,48]); for(let i=0;i<8;i++) for(let j=0;j<7;j++){ if((i*5+j*3)%7===0) continue; bb(C,-3.5+i*.88+.04,-3.5+(i+1)*.88-.04,.2,.34,-3.3+j*.94+.04,-3.3+(j+1)*.94-.04,shade(pick([[142,140,130],[120,117,108],[104,100,92]]),.2)); } add(merge(B),m.any,0,0,0,a); add(merge(C),m.any,0,0,0,a); }
  shelter(H,{burnt:1}); trim(face('z',PZ1),PX0+1,PX0+7,PH-.6,.4);
  rubble(PX0+1,PX1-1,PZ0+1,PZ1-1,1.6,110,{ember:.12,cols:[...RK(H).soot(CRC),...RK(H).soot(RK(H).EARTH)]});
},

// 2: low heap: broken platform walls, a burnt canister box and the array frame lying in the rubble
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,BURNT}=H;
  scorch(PX0-.5,PX1+1,PZ0-1,RZ1); platform(H,{burnt:1,low:1}); ramp(H,{burnt:1,low:1});
  rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,2.6,300,{ember:.03,cols:[...RK(H).soot(CRC),...RK(H).soot(RK(H).EARTH),...CRC.map(q=>q.map(v=>v*.72)),...RK(H).JER.map(q=>q.map(v=>v*.7))]});
  canisters(H,1.0,1.0,-1.0,.03,.5,{burnt:1,open:0,roll:.15});
  { const L=[]; L.push([bg([MX-1.4,1.6,MZ-1],[MX+6,2.2,MZ+4],.9,.8,6),[84,80,76]]); for(let i=0;i<5;i++) L.push([bg([-9+i*1.2,2.6,-9.8],[-8.4+i*1.2,2.9,-4.4],.1,.1,4),[70,66,62]]); bb(L,-9.4,-3.0,2.5,2.75,-10.2,-4.2,[54,52,50]); mesh(L); }
}});

// ---------- parts shared by the states ----------
const GEO=(H,w,h,d)=>new H.THREE.BoxGeometry(w,h,d), at=(H,g,...a)=>H.at(g,...a);

// cast concrete ribs against a sand panel wall, one every w metres
function bays(H,F,a,b,y0,y1,{w=3.6}={}){ const {mesh,shade,pick}=H, C=RK(H), L=[], n=Math.max(1,Math.round((b-a)/w)), e=(b-a)/n; for(let i=0;i<=n;i++){ const c=Math.min(b-.35,Math.max(a+.35,a+i*e)); F.bb(L,c-.26,c+.26,.35,(y0+y1)*.62,0,.5,shade(pick(C.BETON),.08)); F.bb(L,c-.2,c+.2,(y0+y1)*.62,PH-.12,0,.3,shade(pick(C.BETON),.08)); } mesh(L); }
// retaining walls of the platform: precast panels, coping, team trim, corner lamps; partial: no coping, panels to 70%
function platform(H,{partial=0,burnt=0,low=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,broken,CONC,BURNT,YEL}=H, cols=burnt?RK(H).soot(CRC):CRC;
  const FX=face('x',PX1), FZ=face('z',PZ1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0));
  if(low){ bx(PX0,PX1,0,.5,PZ0,PZ1,m.rub); [[FX,PZ0,PZ1],[FZ,PX0,PX1],[BX,PZ0,PZ1],[BZ,PX0,PX1]].forEach(([F,a,b])=>broken(F,a,b,s=>1.4+Math.sin(s*.7)*.8+(Math.abs(s)>8?.6:0),{t:.5,cols:RK(H).soot(CRC)})); return; }
  if(burnt){ const SC=RK(H).soot(CRC), P={tw:2.3,th:1.5,cols:SC,mt:m.any}; bx(PX0,PX1,0,PH-.1,PZ0,PZ1,m.slab); const gx=[3.4,7.6,PH-1.9,PH+.2], gz=[-2,3.6,PH-1.6,PH+.2]; skin(FX,PZ0+.1,PZ1-.1,.05,PH-.1,{...P,holes:[gx]}); skin(FZ,PX0+.1,PX1-.1,.05,PH-.1,{...P,holes:[gz]}); skin(BX,PZ0+.1,PZ1-.1,.05,PH-.1,P); skin(BZ,PX0+.1,PX1-.1,.05,PH-.1,P); FX.bx(gx[0],gx[1],gx[2],gx[3],-.2,.02,m.rub); FZ.bx(gz[0],gz[1],gz[2],gz[3],-.2,.02,m.rub);
    const L=[]; [[FX,PZ0-.2,PZ1+.2,gx],[FZ,PX0-.2,PX1+.2,gz],[BX,PZ0-.2,PZ1+.2,null],[BZ,PX0-.2,PX1+.2,null]].forEach(([F,a,b,g])=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n,s1=s0+(b-a)/n; if(g&&s1>g[0]&&s0<g[1]) continue; if(H.R()<.25) continue; F.bb(L,s0+.04,s1-.04,PH-.1,PH+.2+H.R()*.35,-.3,.32,shade(pick(SC),.1)); } F.bb(L,a,b,0,.35,0,.4,[110,106,100]); }); mesh(L); trim(FX,PZ0+.4,gx[0]-.3,PH-.75,.5); return; }
  bx(PX0,PX1,0,PH-.1,PZ0,PZ1,m.slab);
  const top=partial?PH*.72:PH-.1, P={tw:2.3,th:1.5,cols,mt:m.any};
  skin(FX,PZ0+.1,PZ1-.1,.05,top,P); skin(FZ,PX0+.1,PX1-.1,.05,top,P); skin(BX,PZ0+.1,PZ1-.1,.05,top,P); skin(BZ,PX0+.1,PX1-.1,.05,top,P);
  if(partial) return;
  bays(H,FX,PZ0+.2,-1.75,.45,PH-1.0); bays(H,FX,9.0,PZ1-.2,.45,PH-1.0); bays(H,FZ,PX0+.2,RX0-.2,.45,PH-1.0); bays(H,BX,PZ0+.2,PZ1-.2,.45,PH-1.0); bays(H,BZ,PX0+.2,PX1-.2,.45,PH-1.0);
  RK(H).hsign(FX,3.6,1.36,'יירוט',{size:1.45,pad:.55});
  // plinth course and coping upstand with a yellow guard rail
  { const L=[]; [[FX,PZ0-.2,PZ1+.2],[FZ,PX0-.2,PX1+.2],[BX,PZ0-.2,PZ1+.2],[BZ,PX0-.2,PX1+.2]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++) F.bb(L,a+i*(b-a)/n+.04,a+(i+1)*(b-a)/n-.04,PH-.1,PH+.42,-.3,.3,shade(pick(PREC),.1)); for(let i=0;i<n;i++) F.bb(L,a+i*(b-a)/n+.02,a+(i+1)*(b-a)/n-.02,PH+.42,PH+.58,-.38,.42,shade(RK(H).WHITEB[2],.06)); F.bb(L,a,b,0,.42,0,.44,[166,160,144]); }); mesh(L); }
  trim(FX,PZ0+.4,-.6,PH-.75,.5); trim(FX,7.8,PZ1-.4,PH-.75,.5); trim(FZ,PX0+.4,RX0-.2,PH-.75,.5); 
  { const L=[],rail=(a,b)=>{ const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.55,1.1].forEach(h=>L.push([H.bg([a[0],PH+.55+h,a[1]],[b[0],PH+.55+h,b[1]],.055,.055,4),RAILQ])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([H.bg([x,PH+.5,z],[x,PH+1.7,z],.055,.055,4),RAILQ]); } };
    rail([PX1-.1,PZ0+.2],[PX1-.1,PZ1-.2]); rail([RXT+.3,PZ1-.1],[PX1-.1,PZ1-.1]); rail([PX0+.2,PZ1-.1],[RX0-.2,PZ1-.1]); mesh(L); }
  // corner lamp masts, a ladder on the sunny face, drain spouts
  { const L=[],Q=[]; [[PX1+.25,PZ0+.25],[PX1+.25,PZ1+.25],[PX0+.25,PZ1+.25]].forEach(([x,z])=>{ L.push([H.bg([x,0,z],[x,PH+5.6,z],.12,.1,6),[196,202,206]]); bb(L,x-.5,x+.5,PH+5.5,PH+5.8,z-.3,z+.3,DK); bb(Q,x-.42,x+.42,PH+5.38,PH+5.5,z-.24,z+.24,LT); });
    for(let y=.35;y<PH+.5;y+=.5) FX.bb(L,-1.55,-.75,y,y+.09,.25,.4,DK); [-1.6,-.75].forEach(s=>FX.bb(L,s,s+.1,0,PH+1.6,.22,.42,DK)); [-9,-3,6,9.5].forEach(s=>FX.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); [-12,0,6].forEach(s=>FZ.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); mesh(L); mesh(Q,m.sign); } }

// side ramp up to the deck along the +Z wall: landing, sloped precast slabs, side wall, kerbs and rails
function ramp(H,{burnt=0,low=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,extrude,root,broken,CONC,BURNT,YEL,hazard,THREE}=H, cols=burnt?RK(H).soot(CRC):CRC, k=PH/(RX1-RXT), hgt=x=>x<=RXT?PH:Math.max(0,PH-(x-RXT)*k);
  const F=face('z',RZ1);
  if(low){ broken(F,RX0,RX1,x=>Math.min(1.6,hgt(x)),{t:RZ1-RZ0,cols:RK(H).soot(CRC)}); return; }
  extrude([[RX0,0],[RXT,0],[RX1,0],[RXT,PH-.2],[RX0,PH-.2]],RZ1-RZ0,burnt?m.rub:m.slab,(RZ0+RZ1)/2,root,0);
  skin(F,RX0+.1,RX1-.2,.05,PH,{tw:2.3,th:1.5,cols,mt:m.any,top:x=>hgt(x)-.05});
  skin(flip(face('x',RX0)),RZ0+.05,RZ1-.1,.05,PH-.1,{tw:2.1,th:1.5,cols,mt:m.any});
  // running surface: precast slabs following the slope, with grip strips
  { const L=[],ang=Math.atan(k),n=Math.round((RX1-RXT)/Math.cos(ang)/2.0); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n,x0=RXT+(RX1-RXT)*t0,x1=RXT+(RX1-RXT)*t1,xc=(x0+x1)/2,yc=PH-(xc-RXT)*k; for(let j=0;j<2;j++){ const z=RZ0+.35+j*(RZ1-RZ0-.6)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang)-.08,.22,(RZ1-RZ0-.6)/2-.08),xc,yc-.05,z+(RZ1-RZ0-.6)/4,0,0,-ang),shade(pick(burnt?BURNT:PREC),.12)]); } }
    for(let i=0;i<Math.round((RXT-RX0)/2.1);i++) for(let j=0;j<2;j++) bb(L,RX0+i*2.1+.04,RX0+(i+1)*2.1-.04,PH-.2,PH+.02,RZ0+.3+j*(RZ1-RZ0-.6)/2+.04,RZ0+.3+(j+1)*(RZ1-RZ0-.6)/2-.04,shade(pick(burnt?BURNT:PREC),.12)); mesh(L); }
  if(burnt) return;
  // kerb with hazard edge and rail on the open side
  { const L=[],n=Math.round((RX1-RXT)/.7),ang=Math.atan(k); for(let i=0;i<n;i++){ const x0=RXT+(RX1-RXT)*i/n,x1=RXT+(RX1-RXT)*(i+1)/n,xc=(x0+x1)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang),.36,.4),xc,hgt(xc)+.12,RZ1-.2,0,0,-ang),i%2?[216,170,52]:[46,48,50]]); }
    const pts=[[RX0+.3,PH],[RXT,PH],[RX1-.6,hgt(RX1-.6)]]; for(let i=0;i<2;i++){ const [a,ya]=pts[i],[b,yb]=pts[i+1]; [.6,1.15].forEach(h=>L.push([H.bg([a,ya+h,RZ1-.2],[b,yb+h,RZ1-.2],.055,.055,4),RAILQ])); const nn=Math.max(1,Math.round((b-a)/1.8)); for(let q=0;q<=nn;q++){ const x=a+(b-a)*q/nn,y=ya+(yb-ya)*q/nn; L.push([H.bg([x,y,RZ1-.2],[x,y+1.15,RZ1-.2],.055,.055,4),RAILQ]); } } mesh(L); } }

// deck: precast slabs in slightly different shades, joints, painted bay lines; upto lays only part of it
function deck(H,{upto=1,burnt=0}={}){ const {mesh,bb,shade,pick,BURNT,m,bx}=H, L=[], BN=RK(H).soot(PREC), n=Math.round((PX1-PX0)/2.3), k=Math.round((PZ1-PZ0)/2.3), w=(PX1-PX0)/n, d=(PZ1-PZ0)/k;
  if(upto>=1) bx(PX0+.05,PX1-.05,PH-.12,PH-.02,PZ0+.05,PZ1-.05,m.black);
  for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(i/n>upto) continue; bb(L,PX0+i*w+.06,PX0+(i+1)*w-.06,PH-.1,PH+.06+H.R()*.03,PZ0+j*d+.06,PZ0+(j+1)*d-.06,shade(pick(burnt?BN:PREC),.14)); }
  mesh(L); if(burnt||upto<1) return;
  const Y=[]; LCH.forEach(([x,z])=>{ [[-2.8,2.8,-2.2,-2.0],[-2.8,2.8,2.0,2.2],[2.6,2.8,-2.2,2.2]].forEach(([a,b,c,e])=>bb(Y,x+a,x+b,PH+.06,PH+.1,z+c,z+e,[226,180,50])); }); mesh(Y); }

// bay walls of earth-filled baskets, two rows high, the back wall three
function revet(H,x0,x1,z,{h=1,burnt=0}={}){ RK(H).hesco(x0,z,x1,z,{rows:h<1?1:2,h:1.25,w:1.35,burnt}); lift(H); }
function backwall(H,{burnt=0}={}){ const [x,z0,z1]=BACKW; RK(H).hesco(x,z0,x,z1,{rows:burnt?2:3,h:1.25,w:1.35,burnt}); lift(H); }
// the kit builds baskets on the ground: raise the last one drawn to the deck
function lift(H){ const o=H.root.children[H.root.children.length-1]; o.position.y+=PH+.05; }
// one square launch cell along +Y, centred on the origin, len long: ribbed sections, a pale lid closed or blown off; put(g) places every piece
function tube(H,L,put,len,{open=0,burnt=0,w=.9,q=null}={}){ const {shade,pick,GEO,at}=H, n=Math.max(2,Math.round(len/2.3)), e=(len-.6)/n, c=burnt?[[74,68,58],[60,56,48],[88,80,66]]:q||CAN, dk=burnt?[50,48,44]:ODD, B=(a,b,y0,y1,k,x=0,z=0)=>L.push([put(at(GEO(a,y1-y0,b),x,(y0+y1)/2-len/2,z)),k]);
  B(w*1.02,w*1.02,0,.3,dk); for(let i=0;i<n;i++){ B(w*.94,w*.94,.3+i*e+.03,.3+(i+1)*e-.03,shade(pick(c),.08)); B(w*1.01,w*1.01,.3+(i+1)*e-.08,.3+(i+1)*e+.06,burnt?dk:shade(OD[1],.05)); }
  B(w*1.0,w*1.0,len-.22,len-.02,burnt?[52,50,48]:shade(OD[0],.05)); if(open){ B(w*.82,w*.82,len-.03,len+.01,[14,14,14]); L.push([put(at(H.cy(.04,.26,.7,8),0,len/2+.2,0)),[236,232,220]]); } else { B(w*.88,w*.88,len-.03,len+.08,shade(burnt?[60,58,54]:[236,230,212],.05)); B(w*.12,w*.8,len+.07,len+.13,dk); B(w*.8,w*.12,len+.07,len+.13,dk); } }
// twelve cells, three rows of four, in their yokes, along local +X; open = how many lids are off
function canisters(H,x,y,z,el,yaw,{open=1,burnt=0,roll=0,par=null}={}){ const {group,add,merge,bb,m,at}=H, g=group(x,y,z,par||H.root); g.rotation.set(roll,yaw,0); const e=group(0,0,0,g); e.rotation.z=el; const L=[], s=CS, hw=2*s, q=burnt?[50,48,45]:OD[2], top=ROWS*s;
  for(let r=0;r<ROWS;r++) for(let c=0;c<4;c++) tube(H,L,p=>at(p,CL/2,s*(r+.5),(c-1.5)*s,0,0,-PI2),CL,{w:s*.93,open:!burnt&&r===1&&c>0&&c<=open,burnt});
  // yokes tying the cells together, spine frame on the underside with rungs
  for(const u of burnt?[1.2,7.4]:[1.2,4.7,8.2]){ bb(L,u-.18,u+.18,-.14,.02,-hw-.1,hw+.1,q); bb(L,u-.18,u+.18,top-.02,top+.12,-hw-.1,hw+.1,q); for(const o of [-1,1]) bb(L,u-.18,u+.18,-.14,top+.12,o*(hw+.04)-.08,o*(hw+.04)+.08,q); }
  for(const o of [-1,1]) bb(L,.2,CL-1.2,-.44,-.14,o*1.0-.14,o*1.0+.14,q); for(let i=0;i<7;i++) bb(L,.7+i*1.25,.85+i*1.25,-.38,-.2,-1.0,1.0,burnt?[56,54,50]:ODD);
  add(merge(L),m.any,0,0,0,e); return g; }
const PI2=Math.PI/2;

// a launcher: semi-trailer bed with two axles and jacks, power cabinet at the tail, erector rams, the twelve cells raised almost upright
function launcher(H,x,z,yaw,{el=EL,open=1,burnt=0,split=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE,cy,at,bg}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],Q=[],T=[],c=burnt?[72,68,60]:null, up=el>1.2, flatT=el<.1, q=k=>c||shade(pick(k===2?DKS:k?OD:[ODD]),.08);
  for(const o of [-1,1]) bb(L,-4.4,2.7,.55,1.0,o*.95-.2,o*.95+.2,q(0)); for(let i=0;i<6;i++) bb(L,-4.4+i*1.18+.03,-4.4+(i+1)*1.18-.03,1.0,1.16,-1.5,1.5,q(1+i%2));
  for(const ax of [-3.6,-2.3]) for(const o of [-1,1]){ L.push([at(cy(.55,.55,.45,14),ax,.55,o*1.35,PI2),c||[40,38,35]],[at(cy(.3,.3,.5,8),ax,.55,o*1.36,PI2),q(1)]); bb(L,ax-.62,ax+.62,1.1,1.22,o*1.38-.28,o*1.38+.28,q(2)); }
  for(const [a,b] of [[-1.0,-1],[2.1,-1],[-1.0,1],[2.1,1]]){ bb(L,a-.18,a+.18,.4,.95,Math.min(b*1.0,b*2.1),Math.max(b*1.0,b*2.1),q(2)); L.push([at(cy(.13,.13,.9,8),a,.5,b*2.0),c||[186,184,172]]); bb(L,a-.36,a+.36,0,.12,b*2.0-.34,b*2.0+.34,c||ODD); }
  if(!flatT){ bb(L,-4.3,-1.9,1.16,2.6,-1.35,1.35,q(1)); for(let i=0;i<3;i++) bb(L,-4.2+i*.76,-3.5+i*.76,2.6,2.72,-1.25,1.25,q(i%2+1)); for(let i=0;i<4;i++) bb(L,-4.1,-2.1,1.42+i*.27,1.54+i*.27,1.35,1.43,c||[92,86,68]); for(let k=0;k<3;k++) bb(L,-1.9,-1.84,1.4,2.45,-1.2+k*.82,-.46+k*.82,q(k===1?2:1)); if(!burnt){ bb(Q,-1.84,-1.78,2.2,2.35,-1.05,-.75,[255,200,90]); bb(T,-4.32,-1.88,2.36,2.54,1.35,1.41,[1,1,1]); } }
  const px=up?2.75:flatT?-4.2:.2, py=up?.75:flatT?1.6:1.75;
  if(up){ bb(L,.0,3.0,.16,.5,-2.0,2.0,q(2)); for(const o of [-1,1]){ const w=o*(2*CS+.22); bb(L,-.1,.35,1.0,3.4,w-.14,w+.14,q(2)); bb(L,.35,1.9,2.6,3.4,w-.12,w+.12,q(1)); L.push([bg([-1.3,1.3,o*1.1],[-.4,5.4,o*1.1],.16,.13,8),c||[196,192,178]],[bg([-1.35,1.2,o*1.1],[-.85,3.3,o*1.1],.24,.24,8),q(2)]); } }
  else for(const o of [-1,1]) bb(L,-.4,.6,1.1,2.0,o*1.2-.14,o*1.2+.14,q(2));
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.sign,0,0,0,g); if(T.length) add(merge(T.map(e=>e[0])),m.team,0,0,0,g);
  const cg=canisters(H,px,py,0,el,0,{open,burnt,par:g});
  if(!burnt&&up){ const B=[], w=2*CS, e=cg.children[0]; for(const o of [-1,1]) for(let k=0;k<ROWS;k++) B.push(at(new THREE.BoxGeometry(.32,CS-.12,.06),CL-1.55,CS*(k+.5),o*(w+.03))); for(const y of [-.02,ROWS*CS+.02]) for(let k=0;k<4;k++) B.push(at(new THREE.BoxGeometry(.32,.06,CS-.12),CL-1.55,y,(k-1.5)*CS)); add(merge(B),m.team,0,0,0,e); }
  if(split){ const s=group(4.0,.4,1.6,g); add(new THREE.BoxGeometry(2.6,.3,1.0),m.rub,0,0,0,s).rotation.set(.3,.4,.2); }
  return g; }
// smooth round column in cast rings from y0 to y1; the wreck stops ragged
function column(H,y0,y1,{burnt=0}={}){ const {THREE,at,GEO,mesh,shade,pick,add,cy,m,R,PI}=H, C=RK(H), L=[], N=10, n=Math.round((y1-y0)/1.7), e=(y1-y0)/n, rr=y=>1.95-(y-PH)/(MT-PH)*.45; add(cy(rr(y1)-.12,rr(y0)-.12,y1-y0-.1,16),burnt?m.rub:m.black,MX,(y0+y1)/2-.05,MZ);
  for(let j=0;j<n;j++){ const a=y0+j*e, r=rr(a+e/2)*Math.cos(PI/N); for(let i=0;i<N;i++){ const h=burnt&&j===n-1?e*R():e; if(h<.25) continue; const t=(i+j%2/2)/N*2*PI; L.push([at(GEO(.2,h-.05,2*r*Math.tan(PI/N)+.06),MX+Math.cos(t)*r,a+h/2,MZ+Math.sin(t)*r,0,-t,0),shade(pick(burnt?C.soot(CRC):CRC),.12)]); } } mesh(L); }
// multi-mission radar: equipment shelter, sand column, turntable and a big flat pale panel tilted back, facing +X+Z, with ribs and coolers on its back
function radar(H,{cells=1}={}){ const {group,add,merge,bb,bx,bg,mesh,shade,pick,m,THREE,face,GEO,at,cy}=H, C=RK(H), o={x0:MX-2.8,x1:MX+2.8,z0:MZ-2.6,z1:MZ+2.6}, X=face('x',MX+2.8);
  C.box(o,PH+.05,PH+3.1,'stone',{core:m.slab,k:.8,hx:[[MZ-.8,MZ+.6,0,PH+2.5]]}); X.bx(MZ-.75,MZ+.55,PH,PH+2.45,0,.05,m.black); { const L=[]; for(let k=0;k<3;k++) X.bb(L,MZ-.72+k*.42,MZ-.33+k*.42,PH+.06,PH+2.4,.05,.18,shade(C.GREENDK,.1)); X.bb(L,MZ-1.1,MZ+.9,PH+2.5,PH+2.72,0,.8,C.BETON[2]); mesh(L); }
  C.flatroof({...o,y:PH+3.1,p:.35,over:.2,bh:.2,t:1.8});
  column(H,PH+3.2,MT); add(cy(1.72,1.76,.7,20),m.team,MX,MT-2.5,MZ);
  { const L=[], Fm=face('x',MX+1.62); for(let y=PH+3.7;y<MT-.6;y+=.55) Fm.bb(L,-.35+MZ,.35+MZ,y,y+.08,.24,.38,DK); [-.4,.35].forEach(s=>Fm.bb(L,MZ+s,MZ+s+.08,PH+3.5,MT,.22,.4,DK));
    L.push([at(cy(2.3,1.6,.7,16),MX,MT-.35,MZ),shade(CRC[0],.05)],[at(cy(2.35,2.35,.3,16),MX,MT+.15,MZ),shade(CRM,.05)]); const n=10; for(let i=0;i<n;i++){ const p=t=>[MX+Math.cos(t)*2.2,0,MZ+Math.sin(t)*2.2], a=p(i/n*Math.PI*2), b=p((i+1)/n*Math.PI*2); L.push([bg([a[0],MT+.3,a[2]],[a[0],MT+1.35,a[2]],.05,.05,4),RAILQ]); for(const h of [.8,1.35]) L.push([bg([a[0],MT+h,a[2]],[b[0],MT+h,b[2]],.045,.045,4),RAILQ]); } mesh(L); }
  add(new THREE.CylinderGeometry(1.2,1.4,.8,16),m.dark,MX,MT+.7,MZ);
  const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[], D=[], K=[], Y=AH/2+.15, W2=AW/2, H2=AH/2, q=k=>shade(pick(k?DKS:OD),.08);
  bb(L,-.7,.6,-.2,.9,-1.3,1.3,q(1));
  // back: a shallow box with upright ribs, two cooler boxes and a cable trunk
  for(let a=0;a<4;a++) for(let b=0;b<4;b++) bb(L,-.95,-.3,Y-H2+.2+a*(2*H2-.4)/4+.03,Y-H2+.2+(a+1)*(2*H2-.4)/4-.03,-W2+.2+b*(2*W2-.4)/4+.03,-W2+.2+(b+1)*(2*W2-.4)/4-.03,q((a+b)%2)); for(const z of [-W2+.35,-1.2,1.2,W2-.35]) bb(L,-1.25,-.95,Y-H2+.3,Y+H2-.3,z-.12,z+.12,q(1)); for(const z of [-2.2,2.2]) bb(L,-1.7,-.95,Y-1.4,Y+1.2,z-.7,z+.7,shade(C.WHITEB[1],.06)); bb(L,-1.4,-.95,Y-H2+.1,Y+H2-1,-.35,.35,ODD);
  bb(K,-.3,.05,Y-H2+.1,Y+H2-.1,-W2+.1,W2-.1,[20,20,20]);
  // square frame in short lengths
  for(let i=0;i<4;i++){ const a=-W2+i*W2/2,b=a+W2/2,c=Y-H2+i*H2/2,d=c+H2/2; [[c,d,-W2-.15,-W2+.2],[c,d,W2-.2,W2+.15],[Y-H2-.15,Y-H2+.2,a,b],[Y+H2-.2,Y+H2+.15,a,b]].forEach(([y0,y1,z0,z1])=>bb(L,-.35,.3,y0+.01,y1-.01,z0+.01,z1-.01,shade(OD[i%3],.06))); }
  const nx=9, ny=9, cw=(2*W2-.4)/nx, ch=(2*H2-.4)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ if(cells<1&&j/ny>cells-(i%3)*.12) continue; const z=-W2+.2+(i+.5)*cw, y=Y-H2+.2+(j+.5)*ch; bb(D,.05,.2,y-ch/2+.03,y+ch/2-.03,z-cw/2+.03,z+cw/2-.03,shade(pick(FACE),.07)); }
  if(cells>=1){ bb(L,-.3,.1,Y+H2+.15,Y+H2+.45,-1.2,1.2,ODD); bb(L,-.2,.12,Y+H2+.45,Y+H2+1.0,-2.6,2.6,[232,226,208]); for(let i=0;i<8;i++) bb(L,.12,.2,Y+H2+.53,Y+H2+.92,-2.45+i*.63,-2.05+i*.63,ODD); }
  add(merge(L),m.any,0,0,0,t); if(D.length) add(merge(D),m.any,0,0,0,t); add(merge(K),m.black,0,0,0,t);
  if(cells>=1){ const T=[]; for(let i=0;i<6;i++) T.push(at(GEO(.06,.24,1.08),.32,Y-H2+.03,-3.0+i*1.2)); add(merge(T),m.team,0,0,0,t); add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+2.0,MT+1.6,MZ-1.9); } }

// command shelter: golden stone, flat white-edged roof with solar water heaters, hooded windows, green door to the bays, whip aerials
function shelter(H,{open=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,face,bg}=H, C=RK(H), FX=face('x',SX1), FZ=face('z',SZ1), o={x0:SX0,x1:SX1,z0:SZ0,z1:SZ1}, RS={kind:'flat',...o,y:SE,p:.6,over:.25,bh:.28,t:1.9};
  if(burnt){ const k={kind:'stone',len:1.2,h:.6,y0:PH}; bx(SX0,SX1,PH,PH+.3,SZ0,SZ1,m.rub); C.brokenwall(FX,SZ0,SZ1,s=>PH+3.0-Math.abs(s-7)*.3,k); C.brokenwall(FZ,SX0,SX1,s=>PH+3.4-(s>-9?1.4:0),k); C.brokenwall(flip(face('x',SX0)),SZ0,SZ1,s=>PH+3.4,k); C.brokenwall(flip(face('z',SZ0)),SX0,SX1,s=>PH+3.2,k); C.brokenroof({...RS,y:SE-.9,keep:.5,drop:2.4,over:0}); return; }
  const wx=[[SZ0+4.9,PH+2.0]], wz=[[SX0+2.0,PH+2.0],[SX0+5.4,PH+2.0]], door=[SZ0+1.1,SZ0+2.5,0,PH+2.55]; C.box(o,PH+.05,SE,'stone',{core:open?m.black:m.slab,k:.85,hx:[door,...C.holes(wx,1.6,1.15)],hz:open?0:C.holes(wz,1.6,1.15)}); C.windows(FX,wx,1.6,1.15,{style:'deep',k:.85,q:C.BETON[2],ny:1,roll:0,warm:.3}); if(!open) C.windows(FZ,wz,1.6,1.15,{style:'deep',k:.85,q:C.BETON[2],ny:1,roll:0,warm:.3});
  { const L=[]; FX.bx(door[0],door[1],PH,PH+2.5,0,.05,m.black); for(let k=0;k<3;k++) FX.bb(L,door[0]+k*.467+.02,door[0]+(k+1)*.467-.02,PH+.06,PH+2.45,.05,.18,shade(C.GREENDK,.1)); FX.bb(L,door[0]-.4,door[1]+.4,PH+2.6,PH+2.82,0,.95,C.BETON[2]); if(open) [SX0+.2,(SX0+SX1)/2,SX1-.2].forEach(x=>bb(L,x-.22,x+.22,PH,SE,SZ1-.44,SZ1,shade(C.BETON[1],.08))); mesh(L); if(open) H.scaffold({ax:'z',p:FZ.p,bb:(L,a,b,c,d,e,f,q)=>FZ.bb(L,a,b,c+PH,d+PH,e,f,q)},SX0+.2,SX1-.2,SE-PH-1,.35); }
  const y=open?SE:C.seamroof(RS).top; if(open){ C.roofframe({...RS,part:.6}); return; } C.solar(SX1-2.0,SZ0+3.4,y,{n:3,k:1.0}); C.coolers(SX0+1.7,SZ0+1.8,y,{n:2,k:1.0});
  { const L=[]; [[SX1-1.0,SZ1-.9,6.4],[SX0+1.0,SZ1-1.0,4.6]].forEach(([x,z,h])=>{ L.push([bg([x,y,z],[x,y+h,z],.07,.03,4),[70,72,68]]); bb(L,x-.25,x+.25,y-.05,y+.3,z-.25,z+.25,DK); }); mesh(L); } }

// generator set: sand-coloured container with exhaust, fuel tank beside it
function generator(H){ const {cont,mesh,bb,bg}=H; cont(-11.4,PH+.05,-10.2,[196,180,138],0); const L=[]; L.push([bg([-9.6,PH+2.8,-10.6],[-9.6,PH+4.6,-10.6],.18,.18,8),[78,76,68]]); bb(L,-14.8,-14.0,PH+.05,PH+2.3,-11.6,-8.8,OD[1]); bb(L,-14.8,-14.0,PH+2.3,PH+2.45,-11.6,-8.8,ODD); mesh(L); }

// cable trays from the radar shelter to each launcher
function cables(H){ const {mesh,bb}=H, L=[]; LCH.forEach(([x,z])=>{ bb(L,MX+2.8,x-2.4,PH+.06,PH+.22,z-.12,z+.12,[52,50,46]); }); bb(L,MX+2.8,MX+3.1,PH+.06,PH+.22,LCH[0][1],LCH[2][1],[52,50,46]); mesh(L); }
}
