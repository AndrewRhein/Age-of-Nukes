// Chinese SAM battery (cn-samSite), 3 × 3 tiles: the same plan as `samSite`. Kept: the raised firing platform with its side ramp, three trainable
// launchers raised toward +X in their own revetment bays, the square phased-array radar on a tall mast at the back (same named part `array`,
// same motion), the command shelter with antennas, the generator and the reload rounds on the ramp landing.
// Chinese: HQ-9 style launchers with four round green tubes, banded and capped, raised steeply; a radar face with cut corners like the HT-233;
// grey brick platform and shelter with khaki concrete copings, sandbagged revetments painted green and brown, a low green tiled eave on the
// shelter with the board 指挥所 (command post), and 导弹营 (missile battalion) on the sunny platform wall.
{
// ---------- Chinese field-works parts shared by the four gun and missile sites ----------
const KH=[[128,127,102],[136,135,109],[119,119,95],[142,140,116]], CG=[[86,97,65],[79,90,59],[93,104,71]], CB=[[121,105,78],[113,97,71],[129,112,84]], BAGQ=[[160,148,108],[148,138,100],[138,130,92],[168,156,118]], BAGB=[[84,76,62],[70,64,54],[96,88,72]];
// painted concrete: khaki with broad patches of green and brown, decided by where the panel is
const camo=(H,x,y,z,v=.14)=>{ const s=Math.sin(x*.46+z*.33+1.3)+Math.sin(z*.52-x*.21+y*.45)+.6*Math.sin((x+z)*.95+y*.8); return H.shade(H.pick(s>.95?CG:s<-1.2?CB:KH),v); };
const bag=(H,L,x,y,z,t,burnt)=>L.push([H.at(new H.THREE.SphereGeometry(.52,7,5).scale(1.02,.54,.72),x,y+.24,z,0,t,0),H.shade(H.pick(burnt?BAGB:BAGQ),.28)]);
// a wall of sandbags from a to b ([x,z]) standing on height y
const bagline=(H,L,a,b,y,{rows=1,burnt=0,miss=0}={})=>{ const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.max(1,Math.round(l/.96)),t=-Math.atan2(dz,dx); for(let j=0;j<rows;j++) for(let i=0;i<n-j%2;i++){ if(miss&&H.R()<miss) continue; const f=(i+.5+(j%2)*.5)/n; bag(H,L,a[0]+dx*f,y+j*.42,a[1]+dz*f,t+H.J(.08),burnt); } };
// panels on a wall plane, coloured by camo
const cskin=(H,F,s0,s1,y0,y1,{tw=2.3,th=1.5,holes=[],top=null,col=null}={})=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/tw)),w=(s1-s0)/n,k=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/k;
  for(let j=0;j<k;j++) for(let i=0;i<=n;i++){ const a=Math.max(s0,s0+(i-(j%2)*.5)*w),b=Math.min(s1,s0+(i+1-(j%2)*.5)*w); if(b-a<.15) continue; const c=y0+j*h,d=top?Math.min(c+h,top((a+b)/2)):c+h; if(d-c<.1) continue; const m=(a+b)/2,q=col?col():F.ax==='x'?camo(H,F.p,(c+d)/2,m):camo(H,m,(c+d)/2,F.p),o=.13+H.R()*.05;
    let P=[[a,b,c,d]]; for(const [p,r,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||r<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,r),B,C,D],[Math.max(A,p),Math.min(B,r),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,r),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.1&&D-C>.1);
    P.forEach(([A,B,C,D])=>F.bb(L,A+.04,B-.04,C+.04,D-.01,.02,o,q)); } H.mesh(L); };
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const PX0=-15.4, PX1=11.2, PZ0=-12.2, PZ1=12.2, PH=3.2;        // firing platform and its deck height
const RZ0=12.2, RZ1=16.4, RX0=-9.6, RXT=-3.6, RX1=11.6;          // side ramp: landing from RX0 to RXT, slope down to RX1
const LCH=[[1.2,-7.6,.34],[2.6,0,0],[1.2,7.6,-.34]];             // launchers: pivot x, z, yaw (splayed outward)
const EL=1.0, CL=8.6, CS=1.22;                                   // canister elevation, length, cell size
const MX=-10.6, MZ=-3.2, MT=PH+12.4;                             // radar mast foot and top of the mast
const AY=-.42, AT=.38, AW=7.6, AH=7.8;                           // array: yaw (faces +X+Z), back tilt, width, height
const SX0=-14.6, SX1=-6.6, SZ0=4.4, SZ1=11.2, SE=PH+3.8;          // command shelter on the deck
const REV=[[-2.6,7.0,-11.4],[-2.6,7.0,-3.8],[-2.6,7.0,3.8],[-2.6,7.0,11.4]];   // revetment walls along X: x0,x1,z
const BACKW=[-3.4,-11.4,11.4];                                    // revetment back wall: x, z0, z1
const OD=[[96,110,70],[88,101,63],[104,118,77]], ODD=[[66,77,50],[60,70,45]], CAN=[[104,120,78],[97,112,72],[111,127,84]], CAP=[[104,50,37],[95,44,33]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const PREC=[[148,145,124],[156,153,132],[140,137,117],[163,160,140]];
// the one tiled roof, shared by all states: a low eave round the flat shelter roof
const roofs=C=>({ cp:{x0:SX0,x1:SX1,z0:SZ0,z1:SZ1,y:SE,h:.72,run:1.1,over:.55,lift:.2,flare:.05,kind:'skirt',cols:C.GREEN_TILE,tw:.8,th:.75,rs:.6} });
const ST=SE+.72;                                                 // flat shelter roof inside the eave
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'cn-samSite', name:'Chinese SAM Battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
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
  { const L=[]; for(const x of [RX0+.9,RXT-1.0]) bb(L,x-.15,x+.15,PH+.02,PH+.4,12.9,15.6,[120,84,60]); for(let k=0;k<2;k++) tube(H,L,RX0+.35,PH+.93,13.6+k*1.3,RXT-RX0-.7,{closed:1}); tube(H,L,RX0+.35,PH+1.95,14.25,RXT-RX0-.7,{closed:1}); mesh(L); }
  { const P=[]; drum(P,-6.0,10.6,OD[0],PH); drum(P,-5.0,11.0,OD[2],PH); drum(P,-5.6,9.6,OD[1],PH); mesh(P); }
  tufts([[12.6,-11.4],[-15.8,13.4],[13.2,10.6],[-4,-13.4],[12.4,1.4]]);
},

// 1: footing, first precast wall panels and starter bars, the mast base bolted down, panels stacked on site
build1(H){
  const {m,mesh,bb,bx,shade,pick,face,skin,siteboard,PRIMER,CONC,YEL}=H;
  bx(PX0,PX1,0,.45,PZ0,PZ1,m.slab);
  const L=[]; [[PX1,'x'],[PZ1,'z']].forEach(([p,ax])=>{ const n=ax==='x'?Math.round((PZ1-PZ0)/2.3):Math.round((PX1-PX0)/2.3); for(let i=0;i<n;i++){ const s0=(ax==='x'?PZ0:PX0)+i*2.3, h=i<n*.6?PH*.62:.0; if(h<=0) continue; ax==='x'?bb(L,p-.5,p,.45,h,s0+.05,s0+2.25,shade([118,122,121],.25)):bb(L,s0+.05,s0+2.25,.45,h,p-.5,p,shade([118,122,121],.25)); } });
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
  { const L=[]; LCH.forEach(([x,z])=>bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,[150,148,142])); mesh(L);
    // shelter: brick walls half up on the finished part of the deck
    const C=CN(H); [[face('x',SX1),SZ0,SZ1],[face('z',SZ1),SX0,SX1],[flip(face('x',SX0)),SZ0,SZ1],[flip(face('z',SZ0)),SX0,SX1]].forEach(([F,a,b])=>{ F.bx(a,b,F.p>0||F.p<-8?PH-.05:PH-.05,PH+1.3,F.p===SX0||F.p===SZ0?0:-.4,F.p===SX0||F.p===SZ0?.4:0,m.black); C.brick(F,a,b,PH,PH+2.4,{len:1.1,h:.5,top:s=>PH+1.4+1.0*Math.round(.5+.5*Math.sin(s*1.1))}); }); }
  { const L=[]; for(let i=0;i<4;i++) bb(L,SX0+.3+i*.0,SX1-.3,PH-.05,PH+.12,SZ0+.3,SZ1-.3,[150,148,142]); mesh(L); }
  siteboard(PX1+.9,-3,0);
},

// 3: platform, ramp and bays finished; two launchers in, the third bay empty; array half tiled, scaffold on the mast, shelter open on one side
build3(H){
  const {m,mesh,bb,bx,shade,pick,face,skin,siteboard,scaffold,PRIMER}=H;
  platform(H,{sign:0}); ramp(H); deck(H); REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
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
  shelter(H,{burnt:1}); { const C=CN(H); C.brokenroof({...roofs(C).cp,y:PH+2.7,over:.4,sag:.7,keep:.5,drop:2.6}); C.tilefall(SX0+.3,SX1+2,SZ0,SZ1,26,C.GREEN_TILE,.6); H.root.children[H.root.children.length-1].position.y+=PH; } trim(face('z',PZ1),PX0+1,PX0+7,PH-.6,.4);
  rubble(PX0+1,PX1-1,PZ0+1,PZ1-1,1.6,110,{ember:.12});
},

// 2: low heap: broken platform walls, a burnt canister box and the array frame lying in the rubble
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,BURNT}=H;
  scorch(PX0-.5,PX1+1,PZ0-1,RZ1); platform(H,{burnt:1,low:1}); ramp(H,{burnt:1,low:1});
  rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,2.6,300,{ember:.03});
  canisters(H,1.0,1.15,-1.0,.03,.5,{burnt:1,open:0,roll:.15}); CN(H).tilefall(SX0+1,SX1,SZ0,SZ1,36,CN(H).GREEN_TILE,1.6);
  { const L=[]; L.push([bg([MX-1.4,1.6,MZ-1],[MX+6,2.2,MZ+4],.9,.8,6),[84,80,76]]); for(let i=0;i<5;i++) L.push([bg([-9+i*1.2,2.6,-9.8],[-8.4+i*1.2,2.9,-4.4],.1,.1,4),[70,66,62]]); bb(L,-9.4,-3.0,2.5,2.75,-10.2,-4.2,[54,52,50]); mesh(L); }
}});

// ---------- parts shared by the states ----------
const GEO=(H,w,h,d)=>new H.THREE.BoxGeometry(w,h,d), at=(H,g,...a)=>H.at(g,...a);

// retaining walls of the platform: precast panels, coping, team trim, corner lamps; partial: no coping, panels to 70%
function platform(H,{partial=0,burnt=0,low=0,sign=1}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,broken,CONC,BURNT,YEL}=H, cols=burnt?BURNT:CONC;
  const FX=face('x',PX1), FZ=face('z',PZ1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0));
  if(low){ bx(PX0,PX1,0,.5,PZ0,PZ1,m.rub); [[FX,PZ0,PZ1],[FZ,PX0,PX1],[BX,PZ0,PZ1],[BZ,PX0,PX1]].forEach(([F,a,b])=>broken(F,a,b,s=>1.4+Math.sin(s*.7)*.8+(Math.abs(s)>8?.6:0),{t:.5})); return; }
  if(burnt){ const SC=[[132,128,120],[116,112,106],[146,140,132],[104,100,96]], P={tw:2.3,th:1.5,cols:SC,mt:m.any}; bx(PX0,PX1,0,PH-.1,PZ0,PZ1,m.slab); const gx=[3.4,7.6,PH-1.9,PH+.2], gz=[-2,3.6,PH-1.6,PH+.2]; skin(FX,PZ0+.1,PZ1-.1,.05,PH-.1,{...P,holes:[gx]}); skin(FZ,PX0+.1,PX1-.1,.05,PH-.1,{...P,holes:[gz]}); skin(BX,PZ0+.1,PZ1-.1,.05,PH-.1,P); skin(BZ,PX0+.1,PX1-.1,.05,PH-.1,P); FX.bx(gx[0],gx[1],gx[2],gx[3],-.2,.02,m.rub); FZ.bx(gz[0],gz[1],gz[2],gz[3],-.2,.02,m.rub);
    const L=[]; [[FX,PZ0-.2,PZ1+.2,gx],[FZ,PX0-.2,PX1+.2,gz],[BX,PZ0-.2,PZ1+.2,null],[BZ,PX0-.2,PX1+.2,null]].forEach(([F,a,b,g])=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n,s1=s0+(b-a)/n; if(g&&s1>g[0]&&s0<g[1]) continue; if(H.R()<.25) continue; F.bb(L,s0+.04,s1-.04,PH-.1,PH+.2+H.R()*.35,-.3,.32,shade(pick(SC),.1)); } F.bb(L,a,b,0,.35,0,.4,[110,106,100]); }); mesh(L); trim(FX,PZ0+.4,gx[0]-.3,PH-.75,.5); return; }
  bx(PX0+.1,PX1-.1,0,PH-.1,PZ0+.1,PZ1-.1,m.black);
  const top=partial?PH*.72:PH-.1, C=CN(H); if(partial) bx(PX0+.02,PX1-.02,PH*.72,PH-.1,PZ0+.02,PZ1-.02,m.slab);
  [[FX,PZ0,PZ1],[FZ,PX0,PX1],[BX,PZ0,PZ1],[BZ,PX0,PX1]].forEach(([F,a,b])=>C.brick(F,a,b,.05,top,{len:1.25,h:.5}));
  if(partial) return;
  // plinth course and coping upstand with a yellow guard rail
  { const L=[]; [[FX,PZ0-.2,PZ1+.2],[FZ,PX0-.2,PX1+.2],[BX,PZ0-.2,PZ1+.2],[BZ,PX0-.2,PX1+.2]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++) F.bb(L,a+i*(b-a)/n+.04,a+(i+1)*(b-a)/n-.04,PH-.1,PH+.55,-.3,.32,shade(pick(PREC),.1)); F.bb(L,a,b,0,.35,0,.4,[124,122,110]); }); mesh(L); }
  if(sign) CN(H).hsign(FX,-6.4,1.35,'导弹营',{size:1.4,q:[238,226,196]});
  trim(FX,PZ0+.4,PZ1-.4,PH-.75,.5); trim(FZ,PX0+.4,RX0-.2,PH-.75,.5); 
  { const L=[],rail=(a,b)=>{ const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.55,1.1].forEach(h=>L.push([H.bg([a[0],PH+.55+h,a[1]],[b[0],PH+.55+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([H.bg([x,PH+.5,z],[x,PH+1.7,z],.06,.06,4),YEL]); } };
    rail([PX1-.1,PZ0+.2],[PX1-.1,PZ1-.2]); rail([RXT+.3,PZ1-.1],[PX1-.1,PZ1-.1]); rail([PX0+.2,PZ1-.1],[RX0-.2,PZ1-.1]); mesh(L); }
  // corner lamp masts, a ladder on the sunny face, drain spouts
  { const L=[],Q=[]; [[PX1+.25,PZ0+.25],[PX1+.25,PZ1+.25],[PX0+.25,PZ1+.25]].forEach(([x,z])=>{ L.push([H.bg([x,0,z],[x,PH+5.6,z],.12,.1,6),[120,130,102]]); bb(L,x-.5,x+.5,PH+5.5,PH+5.8,z-.3,z+.3,DK); bb(Q,x-.42,x+.42,PH+5.38,PH+5.5,z-.24,z+.24,LT); });
    for(let y=.35;y<PH+.5;y+=.5) FX.bb(L,-1.55,-.75,y,y+.09,.25,.4,DK); [-1.6,-.75].forEach(s=>FX.bb(L,s,s+.1,0,PH+1.6,.22,.42,DK)); [-11,-2.6,6,9.5].forEach(s=>FX.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); [-12,0,6].forEach(s=>FZ.bb(L,s-.2,s+.2,PH-1.05,PH-.85,0,.8,[150,154,156])); mesh(L); mesh(Q,m.sign); } }

// side ramp up to the deck along the +Z wall: landing, sloped precast slabs, side wall, kerbs and rails
function ramp(H,{burnt=0,low=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,extrude,root,broken,CONC,BURNT,YEL,hazard,THREE}=H, cols=burnt?BURNT:CONC, k=PH/(RX1-RXT), hgt=x=>x<=RXT?PH:Math.max(0,PH-(x-RXT)*k);
  const F=face('z',RZ1);
  if(low){ broken(F,RX0,RX1,x=>Math.min(1.6,hgt(x)),{t:RZ1-RZ0}); return; }
  extrude([[RX0,0],[RXT,0],[RX1,0],[RXT,PH-.2],[RX0,PH-.2]],RZ1-RZ0,burnt?m.rub:m.slab,(RZ0+RZ1)/2,root,0);
  if(burnt) skin(F,RX0+.1,RX1-.2,.05,PH,{tw:2.3,th:1.5,cols,mt:m.any,top:x=>hgt(x)-.05}); else CN(H).brick(F,RX0,RX1-.2,.05,PH,{len:1.25,h:.5,top:x=>hgt(x)-.05});
  if(burnt) skin(flip(face('x',RX0)),RZ0+.05,RZ1-.1,.05,PH-.1,{tw:2.1,th:1.5,cols,mt:m.any}); else CN(H).brick(flip(face('x',RX0)),RZ0,RZ1,.05,PH-.1,{len:1.25,h:.5});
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

// revetment: khaki concrete wall in painted lengths on a wide foot, two rows of sandbags along its top and one against its foot
function wallrun(H,ax,p0,s0,s1,{h=1,burnt=0,ragged=0,H1=1.75}={}){ const {mesh,shade,pick,BURNT,R}=H, F=H.face(ax==='x'?'z':'x',p0), L=[], n=Math.max(1,Math.round((s1-s0)/1.55)), w=(s1-s0)/n, P=(s,o)=>ax==='x'?[s,p0+o]:[p0+o,s];
  for(let i=0;i<n;i++){ const a=s0+i*w+.05,b=a+w-.1,c=P((a+b)/2,0), t=ragged?PH+.4+R()*2.0*(i%3?1:.4):PH+H1*h, q=burnt?shade(pick(BURNT),.16):camo(H,c[0]*1.3,0,c[1]*.8,.12); F.bb(L,a,b,PH,PH+.4,-.75,.75,q); F.bb(L,a,b,PH+.4,t,-.36,.36,q); }
  if(!ragged&&h===1){ for(const o of [-.02]) bagline(H,L,P(s0+.05,o),P(s1-.05,o),PH+H1-.04,{rows:2}); bagline(H,L,P(s0+.1,.95),P(s1-.1,.95),PH+.04,{rows:1}); bagline(H,L,P(s0+.1,-.95),P(s1-.1,-.95),PH+.04,{rows:1}); }
  if(ragged) bagline(H,L,P(s0+.1,.95),P(s1-.1,.95),PH+.04,{rows:1,burnt:1,miss:.4});
  mesh(L); }
function revet(H,x0,x1,z,o={}){ wallrun(H,'x',z,x0,x1,o); }
function backwall(H,{burnt=0}={}){ wallrun(H,'z',BACKW[0],BACKW[1],BACKW[2],{burnt,ragged:burnt,H1:2.0}); }

// one launch tube along +X from x, centre y,z: green lengths with lighter hoops, end flange, domed front cap or the round showing
function tube(H,L,x,y,z,len,{r=.52,burnt=0,closed=1,N=null,B=null}={}){ const {at,cy,shade,pick,THREE,BURNT}=H, X=(r0,r1,a,b,q,s=16)=>L.push([at(cy(r1,r0,b-a,s),x+(a+b)/2,y,z,0,0,-PI2),q]), n=Math.max(3,Math.round(len/1.35));
  for(let k=0;k<n;k++) X(r,r,k*len/n+.03,(k+1)*len/n-.03,shade(pick(burnt?BURNT:CAN),.12)); X(r-.04,r-.04,.02,len-.02,burnt?[40,38,36]:[56,64,44]); for(let k=1;k<n;k++) X(r+.06,r+.06,k*len/n-.07,k*len/n+.07,burnt?[52,50,47]:shade(pick(OD),.08));
  X(r+.1,r+.1,0,.16,burnt?[48,46,43]:shade(pick(ODD),.1)); X(r+.1,r+.1,len-.18,len,burnt?[48,46,43]:shade(pick(ODD),.1)); X(r-.06,.2,-.12,0,burnt?[44,42,40]:[70,76,62]);
  if(!burnt) X(r+.03,r+.03,len-1.0,len-.8,[206,200,176]);
  if(closed||burnt){ X(r+.02,r*.8,len,len+.14,burnt?[46,44,42]:shade(pick(CAP),.1)); X(r*.8,.12,len+.14,len+.28,burnt?[46,44,42]:shade(pick(CAP),.1)); }
  else { B.push([at(cy(r-.03,r-.03,.04,16),x+len+.02,y,z,0,0,-PI2),[20,20,20]]); N.push([at(cy(.36,.36,.24,12),x+len+.1,y,z,0,0,-PI2),[150,46,34]],[at(cy(.2,.36,.6,12),x+len+.5,y,z,0,0,-PI2),[226,226,214]],[at(new THREE.ConeGeometry(.2,.55,12),x+len+1.07,y,z,0,0,-PI2),[206,206,194]]); } }

// four round launch tubes in a 2 × 2 cradle; the first `open` ones have lost their caps and show the missile noses
function canisters(H,x,y,z,el,yaw,{open=2,burnt=0,roll=0,par=null}={}){ const {group,add,merge,bb,shade,pick,m}=H, g=group(x,y,z,par||H.root); g.rotation.set(roll,yaw,0); const e=group(0,0,0,g); e.rotation.z=el; const L=[],N=[],B=[], s=CS, hw=s+.02, q=()=>burnt?[60,58,54]:shade(pick(OD),.1), d=()=>burnt?[50,48,45]:shade(pick(ODD),.1);
  // strongback beam, cradle frames that hold the tubes, side ties
  bb(L,.4,CL-.8,s-.09,s+.09,-hw+.1,hw-.1,d()); for(const o of [-.72,.72]) bb(L,.2,CL-1.4,-.32,.0,o-.16,o+.16,q()); bb(L,3.0,3.45,-.46,-.02,-.86,.86,d());
  for(const a of [.5,3.0,5.5,7.6]){ bb(L,a-.13,a+.13,-.1,.12,-hw-.1,hw+.1,q()); bb(L,a-.13,a+.13,2*s-.1,2*s+.12,-hw-.1,hw+.1,q()); for(const o of [-hw-.02,0,hw+.02]) bb(L,a-.13,a+.13,-.1,2*s+.12,o-.1,o+.1,q()); }
  for(const o of [-hw-.06,hw+.06]) bb(L,.5,7.6,s-.12,s+.12,o-.07,o+.07,d());
  for(let r=0;r<2;r++) for(let c=0;c<2;c++) tube(H,L,.05,r*s+.62,(c?1:-1)*(s/2+.02),CL,{burnt,closed:(r*2+c)>=open,N,B});
  add(merge(L),m.any,0,0,0,e); if(N.length) add(merge(N),m.any,0,0,0,e); if(B.length) add(merge(B),m.black,0,0,0,e); return g; }
const PI2=Math.PI/2, MAST=[[116,128,94],[108,120,87],[124,136,102],[112,124,90]];

// a launcher on its base: outrigger jacks, power cabinet, turntable, trunnions and raising ram, canister box on top
function launcher(H,x,z,yaw,{el=EL,open=2,burnt=0,split=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE,BURNT,YEL,cy}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],Q=[],c=burnt?[72,70,66]:null;
  bb(L,-2.2,2.0,0,.9,-1.35,1.35,c||[92,106,67]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ bb(L,a*1.7-.15,a*1.7+.15,.1,.7,b*1.35,b*1.35+b*.7,c||[66,77,50]); bb(L,a*1.7-.3,a*1.7+.3,0,.12,b*2.0-.3,b*2.0+.3,c||[60,62,60]); });
  bb(L,-2.3,-1.0,.9,2.2,-1.2,1.2,c||[100,115,74]); for(let i=0;i<4;i++) bb(L,-2.36,-2.3,1.1+i*.25,1.2+i*.25,-.9,.9,c||[40,44,40]); bb(L,-1.0,1.4,.9,1.25,-1.1,1.1,c||[84,97,61]);
  L.push([H.at(new THREE.CylinderGeometry(1.0,1.1,.4,16),.2,1.45,0),c||[66,77,50]]);
  [-1,1].forEach(o=>bb(L,-.4,.4,1.6,2.6,o*1.16-.14,o*1.16+.14,c||[100,115,74]));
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
  bx(MX-2.72,MX+2.72,PH,PH+3.2,MZ-2.52,MZ+2.52,m.black); { const C=CN(H), Q={len:1.1,h:.5}; C.brick(face('x',MX+2.8),MZ-2.6,MZ+2.6,PH+.05,PH+3.2,{...Q,holes:[[MZ-.8,MZ+.6,PH,PH+2.4]]}); C.brick(face('z',MZ+2.6),MX-2.8,MX+2.8,PH+.05,PH+3.2,Q); C.brick(flip(face('x',MX-2.8)),MZ-2.6,MZ+2.6,PH+.05,PH+3.2,Q); C.brick(flip(face('z',MZ-2.6)),MX-2.8,MX+2.8,PH+.05,PH+3.2,Q); }
  { const n=H.root.children.length; H.pdoor(face('x',MX+2.8),MZ-.1,[76,90,56],{w:1.2,h:2.3,can:0}); H.root.children.slice(n).forEach(o=>o.position.y+=PH); }
  { const L=[]; bb(L,MX-3.0,MX+3.0,PH+3.2,PH+3.5,MZ-2.8,MZ+2.8,[146,143,122]); mesh(L); H.unit(MX-1.2,PH+3.5,MZ+1.6,1.6,.9,1.6,1); }
  // mast: panelled square column, platform with rails, cable ladder
  const r=1.15, Fm=face('x',MX+r), Zm=face('z',MZ+r); bx(MX-r,MX+r,PH+3.5,MT,MZ-r,MZ+r,m.slab);
  skin(Fm,MZ-r+.05,MZ+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6,cols:MAST}); skin(Zm,MX-r+.05,MX+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6,cols:MAST});
  skin(flip(face('x',MX-r)),MZ-r+.05,MZ+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6,cols:MAST}); skin(flip(face('z',MZ-r)),MX-r+.05,MX+r-.05,PH+3.5,MT-.1,{tw:1.15,th:1.6,cols:MAST});
  add(new THREE.BoxGeometry(2*r+.3,1.4,2*r+.3),m.team,MX,MT-3.2,MZ); add(new THREE.BoxGeometry(2*r+.32,.5,2*r+.32),m.signW,MX,MT-4.3,MZ);
  { const L=[]; for(let y=PH+3.7;y<MT-.6;y+=.55) Fm.bb(L,-.35+MZ,.35+MZ,y,y+.08,.22,.36,DK); [-.4,.35].forEach(s=>Fm.bb(L,MZ+s,MZ+s+.08,PH+3.5,MT,.2,.38,DK)); for(let y=PH+6;y<MT-1;y+=2.4) Fm.bb(L,MZ-.6,MZ+.6,y,y+.1,.2,1.0,YEL);
    bb(L,MX-2.0,MX+2.0,MT,MT+.35,MZ-2.0,MZ+2.0,[92,102,72]); const n=8; for(let i=0;i<n;i++){ const t=i/n*Math.PI*2; L.push([bg([MX+Math.cos(t)*1.95,MT+.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t)*1.95,MT+1.4,MZ+Math.sin(t)*1.95],.05,.05,4),YEL]); L.push([bg([MX+Math.cos(t)*1.95,MT+1.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t+Math.PI*2/n)*1.95,MT+1.35,MZ+Math.sin(t+Math.PI*2/n)*1.95],.05,.05,4),YEL]); } mesh(L); }
  // turntable, then the array: frame, tilted face of small radiating tiles, back housing, IFF bar on top
  add(new THREE.CylinderGeometry(1.2,1.4,.8,16),m.dark,MX,MT+.75,MZ);
  const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[],C=[],B=[];
  // array with cut corners: deep housing with ribs, frame of straight pieces, small cells, a round feed boss in the middle and a sight bar on top
  const K=1.7, OC=[[-AW/2+K,0],[AW/2-K,0],[AW/2,K],[AW/2,AH-K],[AW/2-K,AH],[-AW/2+K,AH],[-AW/2,AH-K],[-AW/2,K]], inside=(z,y,o=0)=>Math.max(0,Math.abs(z)-(AW/2-K))+Math.max(0,Math.abs(y-AH/2)-(AH/2-K))<=K+o&&Math.abs(z)<AW/2+.01;
  bb(L,-.4,.4,0,1.2,-1.2,1.2,[84,97,61]); bb(L,-1.7,-.1,K,AH-K,-AW/2+.4,AW/2-.4,[92,106,67]); bb(L,-1.6,-.1,.5,AH-.5,-AW/2+K,AW/2-K,[88,101,64]); bb(L,-2.1,-1.6,2.4,AH-2.4,-1.5,1.5,[66,77,50]); for(let i=0;i<5;i++) bb(L,-1.78,-1.7,K+.2+i*.95,K+.6+i*.95,-AW/2+.6,AW/2-.6,[72,84,54]);
  const face8=(k,x0,x1,arr,q)=>{ const n=16; for(let i=0;i<n;i++){ const y0=AH*i/n,y1=AH*(i+1)/n,ym=(y0+y1)/2,hz=AW/2-Math.max(0,Math.abs(ym-AH/2)-(AH/2-K)); bb(arr,x0,x1,y0,y1,-hz*k,hz*k,q); } }; face8(1,-.12,.08,B,[20,20,20]);
  OC.forEach((a,i)=>{ const b=OC[(i+1)%8]; L.push([bg([.1,a[1],a[0]],[.1,b[1],b[0]],.26,.26,4),shade([86,99,62],.1)]); });
  const nx=14,ny=14,cw=AW/nx,ch=AH/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const z=-AW/2+(i+.5)*cw,y=(j+.5)*ch; if(!inside(z,y,-.32)||(cells<1&&(j/ny>cells||(i+j)%4===0&&j/ny>cells-.25))) continue; const r=Math.hypot(z,y-AH/2); if(cells>=1&&r<.7) continue; bb(C,.08,.24,y-ch/2+.05,y+ch/2-.05,z-cw/2+.05,z+cw/2-.05,shade(pick(r<2.9?[[176,170,136],[168,162,129],[184,178,144]]:[[134,140,104],[126,132,98]]),.12)); }
  if(cells>=1){ L.push([H.at(new THREE.CylinderGeometry(.62,.72,.3,16),.2,AH/2,0,0,0,-PI2),[92,104,68]],[H.at(new THREE.CylinderGeometry(.4,.4,.12,16),.4,AH/2,0,0,0,-PI2),[206,202,180]]); bb(L,-.3,.3,AH+.1,AH+.6,-1.4,1.4,[84,97,61]); bb(L,-.1,.2,AH+.6,AH+1.4,-2.4,2.4,[196,196,176]); for(let i=0;i<8;i++) bb(L,.2,.3,AH+.7,AH+1.3,-2.3+i*.6,-2.0+i*.6,[60,66,52]); }
  add(merge(L),m.any,0,0,0,t); if(C.length) add(merge(C),m.any,0,0,0,t); add(merge(B),m.black,0,0,0,t);
  if(cells>=1){ add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+1.9,MT+1.6,MZ-1.9); } }

// command shelter: hardened panel box on the deck, door to the bays, AC, whip antennas, cable entry
function shelter(H,{open=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,pdoor,unit,bg,broken,BURNT,CONC}=H, FX=face('x',SX1), FZ=face('z',SZ1);
  if(burnt){ bx(SX0,SX1,PH,PH+.3,SZ0,SZ1,m.rub); broken(FX,SZ0,SZ1,s=>2.6-Math.abs(s-7)*.3,{t:.4}); broken(FZ,SX0,SX1,s=>3.0-(s>-9?1.6:0),{t:.4}); broken(flip(face('x',SX0)),SZ0,SZ1,s=>3.4,{t:.4}); broken(flip(face('z',SZ0)),SX0,SX1,s=>3.2,{t:.4}); return; }
  const C=CN(H), Q={len:1.1,h:.5}; bx(SX0+.08,SX1-.08,PH,SE,SZ0+.08,SZ1-.08,m.black);
  C.brick(FX,SZ0,SZ1,PH+.05,SE-.2,{...Q,holes:[[SZ0+1.0,SZ0+2.6,PH,PH+2.7],[SZ0+4.0,SZ1-.8,PH+1.3,PH+2.6]]}); C.brick(flip(face('x',SX0)),SZ0,SZ1,PH+.05,SE-.2,Q); C.brick(flip(face('z',SZ0)),SX0,SX1,PH+.05,SE-.2,Q);
  if(!open) C.brick(FZ,SX0,SX1,PH+.05,SE-.2,{...Q,holes:[[SX0+.7,SX0+3.3,PH+1.3,PH+2.6]]});
  else { const L=[]; [SX0+.2,SX0+4,SX1-.2].forEach(x=>bb(L,x-.2,x+.2,PH,SE,SZ1-.4,SZ1,[156,152,132])); mesh(L); const n=H.root.children.length; H.scaffold(FZ,SX0+.2,SX1-.2,SE-PH-1,.35); H.root.children.slice(n).forEach(o=>o.position.y+=PH); }
  { const n=H.root.children.length; pdoor(FX,SZ0+1.8,[124,34,27],{w:1.3,h:2.5,can:0}); H.root.children.slice(n).forEach(o=>o.position.y+=PH); } C.latwin(FX,SZ0+4.1,SZ1-.9,PH+1.4,PH+2.5,{nx:2,ny:1,q:[84,97,61],warm:.4}); if(!open){ C.latwin(FZ,SX0+.8,SX0+3.2,PH+1.4,PH+2.5,{nx:2,ny:1,q:[84,97,61],warm:.4}); C.hsign(FZ,SX0+5.7,PH+1.9,'指挥所',{size:1.0,q:[238,226,196]}); }
  if(open) C.roofframe({...roofs(C).cp,part:.5}); else C.tileroof(roofs(C).cp);
  unit(SX0+2.6,ST,SZ0+2.6,1.8,.9,1.9,1);
  { const L=[]; [[SX1-1.6,SZ1-1.6,7],[SX1-1.8,SZ0+1.7,5]].forEach(([x,z,h])=>{ L.push([bg([x,ST,z],[x,ST+h,z],.07,.03,4),[60,66,52]]); bb(L,x-.25,x+.25,ST,ST+.3,z-.25,z+.25,DK); }); mesh(L); }
  if(!open){ const L=[]; for(let i=0;i<5;i++) bb(L,SX1+.05,SX1+.55,PH+.1,PH+.6,SZ1-1.6+i*.0,SZ1-1.1,[60,66,70]); mesh(L); } }

// generator set: olive container with exhaust, fuel tank beside it
function generator(H){ const {cont,mesh,bb,bg,m,add,THREE}=H; cont(-11.4,PH+.05,-10.2,[100,115,74],0); const L=[]; L.push([bg([-9.6,PH+2.8,-10.6],[-9.6,PH+4.6,-10.6],.18,.18,8),[70,74,76]]); bb(L,-14.8,-14.0,PH+.05,PH+2.3,-11.6,-8.8,[88,101,63]); bb(L,-14.8,-14.0,PH+2.3,PH+2.45,-11.6,-8.8,[62,73,47]); mesh(L); }

// cable trays from the radar shelter to each launcher
function cables(H){ const {mesh,bb}=H, L=[]; LCH.forEach(([x,z])=>{ bb(L,MX+2.8,x-2.4,PH+.06,PH+.22,z-.12-.0,z+.12,[40,44,46]); }); bb(L,MX+2.8,MX+3.1,PH+.06,PH+.22,LCH[0][1],LCH[2][1],[40,44,46]); mesh(L); }
}
