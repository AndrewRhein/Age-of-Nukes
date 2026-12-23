// SAM battery (game id `samSite`), 3 × 3 tiles. Long-range surface-to-air missile defence.
// Shape comes from the job: a raised precast concrete firing platform reached by a side ramp, three trainable
// box launchers with their canisters raised toward the threat (+X, in the sun), each in its own revetment bay,
// a phased-array engagement radar on a tall mast at the back, and a hardened command shelter with a generator.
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
const OD=[[104,112,90],[96,104,84],[112,120,96]], CAN=[[214,218,212],[204,208,202],[222,224,218]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const PREC=[[176,174,166],[168,166,158],[184,182,174],[162,160,152]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'samSite', name:'SAM battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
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
  REV.forEach(([a,b,z],i)=>revet(H,a,i%2?a+4.6:b,z,{h:.55}));
  steelframe(MX-1.2,MX+1.2,MZ-1.2,MZ+1.2,MT,{nx:1,nz:1,floors:4,cols:PRIMER});
  scaffold(face('x',MX+1.2),MZ-1.8,MZ+1.8,MT-2);
  { const L=[]; LCH.forEach(([x,z])=>bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,[150,148,142])); steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE-PH,{nx:2,nz:2,floors:1,cols:PRIMER,brace:0}); mesh(L); }
  { const L=[]; for(let i=0;i<4;i++) bb(L,SX0+.3+i*.0,SX1-.3,PH-.05,PH+.2,SZ0+.3,SZ1-.3,[150,148,142]); mesh(L); }
  siteboard(PX1+.9,-3,0);
},

// 3: platform, ramp and bays finished; two launchers in, the third bay empty; array half tiled, scaffold on the mast, shelter open on one side
build3(H){
  const {m,mesh,bb,bx,shade,pick,face,skin,siteboard,scaffold,PRIMER}=H;
  platform(H); ramp(H); deck(H); REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
  launcher(H,LCH[0][0],LCH[0][1],LCH[0][2],{open:2}); launcher(H,LCH[1][0],LCH[1][1],LCH[1][2],{el:.0,open:0});
  { const [x,z]=LCH[2],L=[]; bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,[150,148,142]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bb(L,x+a*1.6-.15,x+a*1.6+.15,PH+.5,PH+.9,z+b*1.05-.15,z+b*1.05+.15,[90,90,88])); mesh(L); }
  radar(H,{cells:.5}); scaffold(face('x',MX+1.25),MZ-1.8,MZ+1.8,MT-3); shelter(H,{open:1}); cables(H);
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
    bx(MX-r+.2,MX+r-.2,PH,PH+8.2,MZ-r+.2,MZ+r-.2,m.rub); [[face('x',MX+r),MZ],[face('z',MZ+r),MX],[flip(face('x',MX-r)),MZ],[flip(face('z',MZ-r)),MX]].forEach(([F,c],k)=>broken(F,c-r,c+r,s=>PH+7.6+[1.2,-.6,.4,0][k]+(s-c)*.8,{t:.25,cols:SC}));
    const g=group(MX+1.0,PH+1.5,MZ+1.6); g.rotation.set(0,-.95,-.16); const T=[]; for(let i=0;i<5;i++) for(let s=0;s<2;s++) bb(T,i*1.6+.05,(i+1)*1.6-.05,-r+s*r,s*r,-r,r,shade(pick(SC),.12)); bb(T,8.0,8.3,-r,r,-r,r,[60,56,52]); bb(T,0,8,-.2,.2,r,r+.25,[70,64,40]); add(merge(T),m.any,0,0,0,g);
    const a=group(-6.0,PH+.4,-7.4); a.rotation.set(.0,.5,.22); const C=[],B=[]; bb(B,-3.6,3.6,-.2,.2,-3.4,3.4,[56,60,50]); for(let i=0;i<12;i++) for(let j=0;j<12;j++){ if((i*5+j*3)%7===0) continue; bb(C,-3.5+i*.6+.04,-3.5+(i+1)*.6-.04,.2,.32,-3.3+j*.55+.04,-3.3+(j+1)*.55-.04,shade(pick([[96,104,86],[84,92,76],[76,82,70]]),.2)); } add(merge(B),m.any,0,0,0,a); add(merge(C),m.any,0,0,0,a); }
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
  bb(L,.3,CL-.3,.2,2*s-.2,-hw+.3,hw-.3,burnt?[40,38,36]:[60,66,62]); bb(L,.05,.35,-.12,2*s+.12,-hw-.12,hw+.12,burnt?[60,58,54]:[96,104,84]); bb(L,CL-.25,CL+.05,-.12,2*s+.12,-hw-.12,hw+.12,burnt?[60,58,54]:[96,104,84]);
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){ const y0=r*s+.04,y1=y0+s-.08,z0=-hw+c*(s+.08)+.12,z1=z0+s-.08; for(let k=0;k<4;k++) bb(L,.1+k*CL/4+.04,.1+(k+1)*CL/4-.06,y0,y1,z0-.08,z1+.08,shade(pick(cols),.1));
    for(let k=1;k<4;k++) bb(L,.1+k*CL/4-.1,.1+k*CL/4+.06,y0-.05,y1+.05,z0-.12,z1+.12,burnt?[50,48,46]:[170,176,172]);
    const isOpen=(r*2+c)<open; if(isOpen&&!burnt){ bb(B,CL+.1,CL+.16,y0+.06,y1-.06,z0+.06,z1-.06,[20,20,20]); N.push([H.at(new THREE.ConeGeometry(.44,1.3,12),CL+.68,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[236,236,230]]); N.push([H.at(new THREE.CylinderGeometry(.45,.45,.2,12),CL+.08,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[60,90,60]]); }
    else bb(L,CL+.1,CL+.26,y0,y1,z0-.04,z1+.04,burnt?[44,42,40]:[200,160,44]); }
  [-1,1].forEach(o=>bb(L,.6,CL-.6,-.3,-.1,o*(hw-.2)-.12,o*(hw-.2)+.12,burnt?[56,54,50]:[70,76,80]));
  add(merge(L),m.any,0,0,0,e); if(N.length) add(merge(N),m.any,0,0,0,e); if(B.length) add(merge(B),m.black,0,0,0,e); return g; }
const PI2=Math.PI/2;

// a launcher on its base: outrigger jacks, power cabinet, turntable, trunnions and raising ram, canister box on top
function launcher(H,x,z,yaw,{el=EL,open=2,burnt=0,split=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE,BURNT,YEL,cy}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],Q=[],c=burnt?[72,70,66]:null;
  bb(L,-2.2,2.0,0,.9,-1.35,1.35,c||[96,104,84]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ bb(L,a*1.7-.15,a*1.7+.15,.1,.7,b*1.35,b*1.35+b*.7,c||[70,76,62]); bb(L,a*1.7-.3,a*1.7+.3,0,.12,b*2.0-.3,b*2.0+.3,c||[60,62,60]); });
  bb(L,-2.3,-1.0,.9,2.2,-1.2,1.2,c||[104,112,90]); for(let i=0;i<4;i++) bb(L,-2.36,-2.3,1.1+i*.25,1.2+i*.25,-.9,.9,c||[40,44,40]); bb(L,-1.0,1.4,.9,1.25,-1.1,1.1,c||[86,94,76]);
  L.push([H.at(new THREE.CylinderGeometry(1.0,1.1,.4,16),.2,1.45,0),c||[70,76,62]]);
  [-1,1].forEach(o=>bb(L,-.4,.4,1.6,2.6,o*1.16-.14,o*1.16+.14,c||[104,112,90]));
  if(!burnt) [[-1,-1],[1,-1]].forEach(([a,b])=>bb(Q,-2.36,-2.3,1.9,2.05,b*.4-.15,b*.4+.15,[255,200,90]));
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.sign,0,0,0,g);
  // raising ram from the base to the canister underside
  const px=-.2,py=2.6, ex=Math.cos(el),ey=Math.sin(el); { const A=[1.2,1.25,0],Bp=[px+ex*3.2-ey*(-.3),py+ey*3.2+ex*(-.3),0]; add(H.bg(A,Bp,.18,.14,8),burnt?m.rub:m.steel,0,0,0,g); }
  canisters(H,px,py,0,el,0,{open,burnt,par:g});
  if(split){ const s=group(4.0,.4,1.6,g); add(new THREE.BoxGeometry(2.6,.3,1.0),m.rub,0,0,0,s).rotation.set(.3,.4,.2); }
  return g; }

// engagement radar: mast clad in panels, equipment shelter at its foot, turntable and a tilted phased-array face toward +X+Z
function radar(H,{cells=1}={}){ const {group,add,merge,bb,bx,bg,mesh,shade,pick,m,THREE,face,skin,trim,R,CONC,YEL}=H;
  // equipment shelter wrapped round the mast foot
  bx(MX-2.8,MX+2.8,PH,PH+3.2,MZ-2.6,MZ+2.6,m.slab); skin(face('x',MX+2.8),MZ-2.5,MZ+2.5,PH+.05,PH+3.15,{holes:[[MZ-.8,MZ+.6,PH,PH+2.4]]}); skin(face('z',MZ+2.6),MX-2.7,MX+2.7,PH+.05,PH+3.15,{});
  H.pdoor(face('x',MX+2.8),MZ-.1,[96,104,84],{w:1.2,h:2.3,can:0});
  { const L=[]; bb(L,MX-3.0,MX+3.0,PH+3.2,PH+3.5,MZ-2.8,MZ+2.8,[150,154,156]); mesh(L); H.unit(MX-1.2,PH+3.5,MZ+1.6,1.6,.9,1.6,1); }
  // mast: panelled square column, platform with rails, cable ladder
  const r=1.15, Fm=face('x',MX+r), Zm=face('z',MZ+r); bx(MX-r,MX+r,PH+3.5,MT,MZ-r,MZ+r,m.slab);
  skin(Fm,MZ-r+.05,MZ+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6}); skin(Zm,MX-r+.05,MX+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6});
  skin(flip(face('x',MX-r)),MZ-r+.05,MZ+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6}); skin(flip(face('z',MZ-r)),MX-r+.05,MX+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6});
  add(new THREE.BoxGeometry(2*r+.3,1.4,2*r+.3),m.team,MX,MT-3.2,MZ); add(new THREE.BoxGeometry(2*r+.32,.5,2*r+.32),m.signW,MX,MT-4.3,MZ);
  { const L=[]; for(let y=PH+3.7;y<MT-.6;y+=.55) Fm.bb(L,-.35+MZ,.35+MZ,y,y+.08,.22,.36,DK); [-.4,.35].forEach(s=>Fm.bb(L,MZ+s,MZ+s+.08,PH+3.5,MT,.2,.38,DK)); for(let y=PH+6;y<MT-1;y+=2.4) Fm.bb(L,MZ-.6,MZ+.6,y,y+.1,.2,1.0,YEL);
    bb(L,MX-2.0,MX+2.0,MT,MT+.35,MZ-2.0,MZ+2.0,[150,154,156]); const n=8; for(let i=0;i<n;i++){ const t=i/n*Math.PI*2; L.push([bg([MX+Math.cos(t)*1.95,MT+.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t)*1.95,MT+1.4,MZ+Math.sin(t)*1.95],.05,.05,4),YEL]); L.push([bg([MX+Math.cos(t)*1.95,MT+1.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t+Math.PI*2/n)*1.95,MT+1.35,MZ+Math.sin(t+Math.PI*2/n)*1.95],.05,.05,4),YEL]); } mesh(L); }
  // turntable, then the array: frame, tilted face of small radiating tiles, back housing, IFF bar on top
  add(new THREE.CylinderGeometry(1.2,1.4,.8,16),m.dark,MX,MT+.75,MZ);
  const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[],C=[],B=[];
  bb(L,-.4,.4,0,1.2,-1.2,1.2,[96,104,84]); bb(L,-1.9,-.1,.6,AH-.4,-AW/2+.4,AW/2-.4,[104,112,90]); for(let i=0;i<5;i++) bb(L,-1.96,-1.9,1.2+i*1.3,1.9+i*1.3,-AW/2+.6,AW/2-.6,[86,94,76]);
  bb(B,-.1,.08,.3,AH,-AW/2,AW/2,[20,20,20]);
  bb(L,-.15,.36,0,.3,-AW/2-.18,AW/2+.18,[84,92,76]); bb(L,-.15,.36,AH,AH+.3,-AW/2-.18,AW/2+.18,[84,92,76]); [-1,1].forEach(o=>bb(L,-.15,.36,0,AH+.3,o*(AW/2)-.18,o*(AW/2)+.18,[84,92,76]));
  const nx=12,ny=12,cw=AW/nx,ch=(AH-.3)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ if(cells<1&&(j/ny>cells||(i+j)%4===0&&j/ny>cells-.25)) continue; bb(C,.08,.22,.3+j*ch+.06,.3+(j+1)*ch-.06,-AW/2+i*cw+.06,-AW/2+(i+1)*cw-.06,shade(pick([[118,128,104],[110,120,98],[126,136,110],[104,114,94]]),.12)); }
  if(cells>=1){ bb(L,-.3,.3,AH+.3,AH+.6,-1.4,1.4,[96,104,84]); bb(L,-.1,.2,AH+.6,AH+1.4,-2.4,2.4,[200,204,200]); for(let i=0;i<8;i++) bb(L,.2,.3,AH+.7,AH+1.3,-2.3+i*.6,-2.0+i*.6,[60,66,62]); }
  add(merge(L),m.any,0,0,0,t); if(C.length) add(merge(C),m.any,0,0,0,t); add(merge(B),m.black,0,0,0,t);
  if(cells>=1){ add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+1.9,MT+1.6,MZ-1.9); } }

// command shelter: hardened panel box on the deck, door to the bays, AC, whip antennas, cable entry
function shelter(H,{open=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,pdoor,unit,bg,broken,BURNT,CONC}=H, FX=face('x',SX1), FZ=face('z',SZ1);
  if(burnt){ bx(SX0,SX1,PH,PH+.3,SZ0,SZ1,m.rub); broken(FX,SZ0,SZ1,s=>2.6-Math.abs(s-7)*.3,{t:.4}); broken(FZ,SX0,SX1,s=>3.0-(s>-9?1.6:0),{t:.4}); broken(flip(face('x',SX0)),SZ0,SZ1,s=>3.4,{t:.4}); broken(flip(face('z',SZ0)),SX0,SX1,s=>3.2,{t:.4}); return; }
  bx(SX0,SX1,PH,SE,SZ0,SZ1,open?m.black:m.slab);
  skin(FX,SZ0+.1,SZ1-.1,PH+.05,SE-.05,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:[[SZ0+1.0,SZ0+2.6,PH,PH+2.6],[SZ0+4.0,SZ1-.8,PH+1.6,PH+2.8]]});
  if(!open) skin(FZ,SX0+.1,SX1-.1,PH+.05,SE-.05,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:[[SX0+1.2,SX0+4.4,PH+1.6,PH+2.8]]});
  else { const L=[]; [SX0+.2,SX0+4,SX1-.2].forEach(x=>bb(L,x-.2,x+.2,PH,SE,SZ1-.4,SZ1,[168,84,52])); mesh(L); H.scaffold(FZ,SX0+.2,SX1-.2,SE-PH-1,.35); }
  pdoor(FX,SZ0+1.8,[96,104,84],{w:1.3,h:2.5,can:0}); glaze(FX,SZ0+4.1,SZ1-.9,PH+1.65,PH+2.75,3,1,{warm:.34}); if(!open) glaze(FZ,SX0+1.3,SX0+4.3,PH+1.65,PH+2.75,3,1,{warm:.34});
  { const L=[]; bb(L,SX0-.3,SX1+.3,SE,SE+.4,SZ0-.3,SZ1+.3,[150,148,140]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,SX0+.15+i*(SX1-SX0-.3)/4+.04,SX0+.15+(i+1)*(SX1-SX0-.3)/4-.04,SE+.4,SE+.52,SZ0+.15+j*(SZ1-SZ0-.3)/3+.04,SZ0+.15+(j+1)*(SZ1-SZ0-.3)/3-.04,shade([128,128,124],.2)); bb(L,SX0+.1,SX1-.1,SE+.38,SE+.42,SZ0+.1,SZ1-.1,[30,30,30]); for(let i=0;i<5;i++) FX.bb(L,SZ0+.6+i*.3,SZ0+.75+i*.3,PH+3.0,PH+3.6,0,.35,[60,66,70]); mesh(L); }
  trim(FX,SZ0,SZ1,SE-.4,.45); if(!open) trim(FZ,SX0,SX1,SE-.4,.45);
  unit(SX0+2.6,SE+.4,SZ0+2.2,1.8,1.0,2.0,1);
  { const L=[]; [[SX1-1.0,SZ1-1.0,7],[SX1-1.6,SZ0+.8,5]].forEach(([x,z,h])=>{ L.push([bg([x,SE+.4,z],[x,SE+.4+h,z],.07,.03,4),[60,66,70]]); bb(L,x-.25,x+.25,SE+.4,SE+.7,z-.25,z+.25,DK); }); mesh(L); }
  if(!open){ const L=[]; for(let i=0;i<5;i++) bb(L,SX1+.05,SX1+.55,PH+.1,PH+.6,SZ1-1.6+i*.0,SZ1-1.1,[60,66,70]); mesh(L); } }

// generator set: olive container with exhaust, fuel tank beside it
function generator(H){ const {cont,mesh,bb,bg,m,add,THREE}=H; cont(-11.4,PH+.05,-10.2,[128,138,112],0); const L=[]; L.push([bg([-9.6,PH+2.8,-10.6],[-9.6,PH+4.6,-10.6],.18,.18,8),[70,74,76]]); bb(L,-14.8,-14.0,PH+.05,PH+2.3,-11.6,-8.8,[96,104,84]); bb(L,-14.8,-14.0,PH+2.3,PH+2.45,-11.6,-8.8,[70,76,62]); mesh(L); }

// cable trays from the radar shelter to each launcher
function cables(H){ const {mesh,bb}=H, L=[]; LCH.forEach(([x,z])=>{ bb(L,MX+2.8,x-2.4,PH+.06,PH+.22,z-.12-.0,z+.12,[40,44,46]); }); bb(L,MX+2.8,MX+3.1,PH+.06,PH+.22,LCH[0][1],LCH[2][1],[40,44,46]); mesh(L); }
}
