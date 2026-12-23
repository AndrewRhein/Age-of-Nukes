// Modern House (city style `home-modern`), 2 × 2 tiles. Replaces B-094.
// Stacked boxes: a dark split-stone ground floor with sliding glass walls, a long white upper box turned across it
// and cantilevered six metres out toward the sunlit +X side with a full-height glass end, a tall cedar-slatted stair
// tower as the skyline feature, a roof terrace with glass balustrade, solar on the upper roof, a timber deck and a
// lap pool tucked under the cantilever. Flat roofs with slim aluminium copings. Brand new.
{
// ---------- shared by every state (metres) ----------
const GX0=-7, GX1=3, GZ0=-6, GZ1=6, GE=5.4;                 // ground floor box (stone)
const UX0=-4.5, UX1=9.2, UZ0=-8.2, UZ1=.6, UE=11.0;          // upper box (white), cantilevered past GX1 toward +X
const SX0=-7, SX1=-4.0, SZ0=1.6, SZ1=5.4, SE=14.4;           // stair tower (cedar)
const DX1=9.4, DZ1=6.0, PZ0=1.6, PZ1=5.2, PX0=4.0, PX1=9.0;   // deck edge, lap pool
const STONE=[[70,74,78],[82,86,90],[62,66,70],[90,92,94],[76,78,80]];
const RENDER=[[246,246,242],[238,238,234],[250,250,246],[232,234,232],[242,242,236]];
const CEDAR=[[170,108,62],[156,98,56],[184,120,72],[146,90,52],[176,114,66]];
const ALU=[196,200,202], DARKF=[46,50,54], LT=[255,226,170];

// ---------- shared tools ----------
const tools=H=>{ const {THREE,add,m,V,at,shade,pick,mesh,GEO,R,face,bx,bb,bg}=H;
  const bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:(L,a,b,w,d,q)=>F.bar(L,a,b,w,-d,q)});
  const cut=(P,holes)=>{ for(const [p,q,u,w] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||w<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,w),D]]).filter(([A,B,C,D])=>B-A>.06&&D-C>.06); return P; };
  // stone courses or render panels: staggered pieces, each its own shade
  const course=(F,s0,s1,y0,y1,{len=.9,h=.36,cols=STONE,holes=[],mt=m.any,d0=.03,d1=.14,gap=.05,v=.2,stagger=.5}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh,d=c+rh; let a=s0-(j%2)*len*stagger;
      while(a<s1-.02){ let b=a+len*(.75+R()*.5); if(s1-b<len*.3) b=s1; const A=Math.max(s0,a),B=Math.min(s1,b); a=b; if(B-A<.08) continue; const t=shade(pick(cols),v); cut([[A,B,c,d]],holes).forEach(([p,q,u,w])=>F.bb(L,p+gap/2,q-gap/2,u+gap/2,w-gap/2,d0,d1+R()*.03,t)); } }
    mesh(L,mt); };
  // vertical boards with dark gaps: cedar slats
  const slats=(F,s0,s1,y0,y1,{w=.22,cols=CEDAR,holes=[],d0=.04,d1=.16,gap=.07}={})=>{ const L=[],n=Math.round((s1-s0)/w),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,t=shade(pick(cols),.22); let y=y0; while(y<y1-.05){ const top=Math.min(y1,y+2.4+R()*1.6); cut([[a+gap/2,a+e-gap/2,y,top-.03]],holes).forEach(([p,q,u,v])=>F.bb(L,p,q,u,v,d0,d1,t)); y=top; } } mesh(L); };
  // a glass wall: slim dark frames, panes about 1.2 m, a few lit warm
  const wall=(F,s0,s1,y0,y1,{nx=null,ny=null,warm=.1}={})=>{ nx=nx||Math.max(1,Math.round((s1-s0)/1.3)); ny=ny||Math.max(1,Math.round((y1-y0)/1.6)); H.glaze(F,s0,s1,y0,y1,nx,ny,{warm,fr:0,d:.06}); const L=[]; for(let i=0;i<=nx;i++){ const s=s0+i*(s1-s0)/nx; F.bb(L,s-.06,s+.06,y0,y1,0,.26,DARKF); } [y0,y1].forEach(y=>F.bb(L,s0-.06,s1+.06,y-.08,y+.08,0,.28,DARKF)); for(let j=1;j<ny;j++){ const y=y0+j*(y1-y0)/ny; F.bb(L,s0,s1,y-.05,y+.05,0,.22,DARKF); } mesh(L); };
  // flat roof: deck of pale gravel tiles inside a parapet with aluminium coping and a thin team band on the fascia
  const flatroof=(x0,x1,z0,z1,y,{p=.6,team=1,sides=[1,1,1,1]}={})=>{ const L=[],G=[]; for(let x=x0+.3;x<x1-.3;x+=1.2) for(let z=z0+.3;z<z1-.3;z+=1.2) bb(G,x+.03,Math.min(x1-.3,x+1.2)-.03,y,y+.1,z+.03,Math.min(z1-.3,z+1.2)-.03,shade([150,150,146],.25)); mesh(G);
    [[x0,x1,z1-.3,z1],[x1-.3,x1,z0,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1]].forEach(([a,b,c,d])=>bx(a,b,y,y+p,c,d,m.slab)); bb(L,x0-.08,x1+.08,y+p,y+p+.12,z1-.38,z1+.08,ALU); bb(L,x1-.38,x1+.08,y+p,y+p+.12,z0-.08,z1+.08,ALU); bb(L,x0-.08,x1+.08,y+p,y+p+.12,z0-.08,z0+.3,ALU); bb(L,x0-.08,x0+.3,y+p,y+p+.12,z0-.08,z1+.08,ALU); mesh(L);
    if(team){ const B=[]; for(let z=z0;z<z1-.2;z+=1.0) bb(B,x1+.02,x1+.12,y+p-.26,y+p-.04,z+.05,Math.min(z1,z+1)-.05,[255,255,255]); for(let x=x0;x<x1-.2;x+=1.0) bb(B,x+.05,Math.min(x1,x+1)-.05,y+p-.26,y+p-.04,z1+.02,z1+.12,[255,255,255]); mesh(B,m.team); } };
  return {bk,course,slats,wall,flatroof};
};
const panel={len:1.45,h:1.5,cols:RENDER,gap:.09,v:.12,d1:.14,stagger:0};

registerBuilding({ id:'home-modern', name:'Modern House', role:'Contemporary home with a cantilevered upper floor and roof terrace · 2 × 2 tiles', dist:52, ty:6.4, seed:94,

build(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,block,bush,R}=H, T=tools(H), {bk,course,slats,wall,flatroof}=T, L=[], Q=[];
  // ---------- ground floor: stone box with sliding glass walls ----------
  block(GX0,GX1,GZ0,GZ1,0,GE,m.slab);
  const GF=face('x',GX1), GZf=face('z',GZ1), GB=bk(face('x',GX0)), GN=bk(face('z',GZ0));
  course(GF,GZ0,GZ1,0,GE,{holes:[[GZ0+.6,GZ1-1.6,.35,GE-.5]]}); wall(GF,GZ0+.6,GZ1-1.6,.35,GE-.5,{ny:2});
  course(GZf,GX0,GX1,0,GE,{holes:[[-2.6,2.4,.35,GE-.5]]}); wall(GZf,-2.6,2.4,.35,GE-.5,{ny:2}); course(GB,GZ0,GZ1,0,GE,{holes:[[-3,0,1.6,3.6]]}); wall(GB,-3,0,1.6,3.6,{ny:1}); course(GN,GX0,GX1,0,GE,{holes:[[-5.4,-2.2,1.6,3.6]]}); wall(GN,-5.4,-2.2,1.6,3.6,{ny:1});
  // inside the glass: warm lit floor, a pale back wall, ceiling
  bx(GX1-4,GX1-.2,.3,.36,GZ0+.6,GZ1-1.6,m.inC); bx(GX1-4.1,GX1-4,.3,GE-.4,GZ0+.6,GZ1-1.6,m.inW);
  // entrance: pivot door in oak, a slim canopy and a wall light
  { const s=GZ1-.9; GF.bx(s-.6,s+.6,0,3.2,0,.1,m.black); const D=[]; for(let i=0;i<6;i++) GF.bb(D,s-.55+i*.185,s-.39+i*.185,.05,3.15,.08,.2,shade(CEDAR[i%3],.1)); GF.bb(D,s+.3,s+.38,1.0,2.4,.2,.32,ALU); mesh(D); GF.bb(L,s-1.0,s+1.0,3.3,3.45,0,1.4,DARKF); GF.bb(Q,s-.8,s+.8,3.25,3.3,.2,1.2,LT); }
  // ---------- upper box: white render panels, turned across, cantilevered out over the deck ----------
  bx(UX0,UX1,GE,UE,UZ0,UZ1,m.slab);
  const UF=face('x',UX1), UZf=face('z',UZ1), UB=bk(face('x',UX0)), UN=bk(face('z',UZ0));
  // the glass end: a full-height window wall in a deep white frame
  { const fr=.6; course(UF,UZ0,UZ1,GE,UE,{...panel,holes:[[UZ0+fr,UZ1-fr,GE+fr,UE-fr]]}); UF.bx(UZ0+fr,UZ1-fr,GE+fr,UE-fr,-1.2,0,m.black); wall(UF,UZ0+fr,UZ1-fr,GE+fr,UE-fr,{ny:3,warm:.14}); const F=[]; UF.bb(F,UZ0+fr-.2,UZ1-fr+.2,UE-fr,UE-fr+.2,-.2,.5,[246,246,242]); UF.bb(F,UZ0+fr-.2,UZ1-fr+.2,GE+fr-.2,GE+fr,-.2,.5,[246,246,242]); [UZ0+fr-.2,UZ1-fr].forEach(z=>UF.bb(F,z,z+.2,GE+fr,UE-fr,-.2,.5,[246,246,242])); mesh(F);
    // glass balustrade inside the opening and a lit room behind
    bx(UX1-3.6,UX1-.2,GE+fr,GE+fr+.06,UZ0+fr,UZ1-fr,m.inC); bx(UX1-3.7,UX1-3.6,GE+fr,UE-fr,UZ0+fr,UZ1-fr,m.inW); }
  course(UZf,UX0,UX1,GE,UE,{...panel,holes:[[GX1+.6,UX1-1.2,GE+1.4,UE-1.4],[-3.8,-.4,GE+1.6,UE-1.6]]}); wall(UZf,GX1+.6,UX1-1.2,GE+1.4,UE-1.4,{ny:2}); wall(UZf,-3.8,-.4,GE+1.6,UE-1.6,{ny:2});
  course(UN,UX0,UX1,GE,UE,{...panel,holes:[[1,7,GE+1.6,GE+3.2]]}); wall(UN,1,7,GE+1.6,GE+3.2,{ny:1}); course(UB,UZ0,UZ1,GE,UE,{...panel});
  // underside of the cantilever: timber soffit boards with downlights
  { const S=[],D=[]; for(let z=UZ0+.1;z<UZ1-.1;z+=.3) bb(S,GX1+.05,UX1-.05,GE-.12,GE,z,z+.24,shade(pick(CEDAR),.2)); [[5,-6],[5,-2],[8,-6],[8,-2]].forEach(([x,z])=>bb(D,x-.25,x+.25,GE-.16,GE-.1,z-.25,z+.25,LT)); mesh(S); mesh(D,m.sign); }
  // horizontal shading fins over the +Z windows
  { const F=[]; [UE-1.25,GE+1.3].forEach(y=>UZf.bb(F,GX1+.4,UX1-1.0,y,y+.12,0,1.0,ALU)); for(let x=GX1+.7;x<UX1-1.2;x+=.6) UZf.bb(F,x,x+.06,UE-1.25,UE-1.13,.1,.9,DARKF); mesh(F); }
  flatroof(UX0,UX1,UZ0,UZ1,UE);
  // solar array on the upper roof: split cells on low racks
  { const S=[],K=[]; for(let i=0;i<6;i++) for(let j=0;j<3;j++){ const x=UX0+1.2+i*1.75,z=UZ0+1.2+j*2.2; bb(K,x,x+1.6,UE+.1,UE+.35,z+.1,z+.25,ALU); bb(K,x,x+1.6,UE+.1,UE+.75,z+1.6,z+1.75,ALU); for(let a=0;a<3;a++) for(let b=0;b<2;b++) S.push([at(GEO(.5,.07,.8),x+.3+a*.52,UE+.58+b*.0-.16+(b?.28:0),z+.5+b*.85,-.3,0,0),shade([36,52,78],.5)]); } mesh(K); mesh(S,m.pane); }
  // ---------- stair tower: cedar slats, glass slot, roof hatch ----------
  { block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); const F=[face('x',SX1),face('z',SZ1),bk(face('x',SX0)),bk(face('z',SZ0))], sp=[[SZ0,SZ1],[SX0,SX1],[SZ0,SZ1],[SX0,SX1]];
    F.forEach((f,i)=>{ const [a,b]=sp[i],y0=i===0?GE:0, h=i===1?[[a+.8,a+1.4,1,SE-1.2]]:i===0?[[a+.6,b-.6,GE+2.2,SE-1.5]]:[]; slats(f,a,b,y0,SE,{holes:h}); if(i===1) wall(f,a+.8,a+1.4,1,SE-1.2,{nx:1,ny:8,warm:.3}); if(i===0) wall(f,a+.6,b-.6,GE+2.2,SE-1.5,{nx:2,ny:4,warm:.25}); });
    flatroof(SX0,SX1,SZ0,SZ1,SE,{p:.45}); { const B=[]; bb(B,SX0+.6,SX0+1.6,SE+.1,SE+.55,SZ0+.6,SZ0+1.6,[120,124,126]); mesh(B); }
    // tallest feature band
    const B=[]; for(let z=SZ0;z<SZ1-.1;z+=.9) bb(B,SX1+.17,SX1+.24,SE-.9,SE-.65,z+.05,Math.min(SZ1,z+.9)-.05,[255,255,255]); for(let x=SX0;x<SX1-.1;x+=.9) bb(B,x+.05,Math.min(SX1,x+.9)-.05,SE-.9,SE-.65,SZ1+.17,SZ1+.24,[255,255,255]); mesh(B,m.team); }
  // ---------- roof terrace on the ground box: timber deck, glass balustrade, planters, a pergola ----------
  { const y=GE; bx(GX0,GX1,y-.2,y,GZ0,GZ1,m.deck); const D=[]; for(let x=GX0+.1;x<GX1;x+=.3) if(!(x>UX0-.2)||true) bb(D,x,x+.25,y,y+.08,UZ1,GZ1-.1,shade(pick(CEDAR),.2)); for(let x=SX1;x<UX0;x+=.3) bb(D,x,x+.25,y,y+.08,GZ0+.1,UZ1,shade(pick(CEDAR),.2)); mesh(D);
    const G=[],P=[]; [[[GX0+.1,GZ1-.1],[GX1-.1,GZ1-.1]],[[GX1-.1,UZ1+.1],[GX1-.1,GZ1-.1]],[[SX1,GZ0+.1],[UX0-.1,GZ0+.1]]].forEach(([a,b])=>{ const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.3)); for(let i=0;i<n;i++){ const x0=a[0]+(b[0]-a[0])*i/n,z0=a[1]+(b[1]-a[1])*i/n,x1=a[0]+(b[0]-a[0])*(i+1)/n,z1=a[1]+(b[1]-a[1])*(i+1)/n; P.push([at(GEO(Math.max(.04,Math.abs(x1-x0)-.06),1.0,Math.max(.04,Math.abs(z1-z0)-.06)),(x0+x1)/2,y+.6,(z0+z1)/2),shade([150,196,200],.15)]); } G.push([bg([a[0],y+1.12,a[1]],[b[0],y+1.12,b[1]],.05,.05,4),ALU]); }); mesh(G); mesh(P,m.pane);
    [[-2.2,GZ1-.7],[0,GZ1-.7]].forEach(([x,z])=>{ bb(L,x-.8,x+.8,y,y+.6,z-.35,z+.35,[92,96,100]); const S=[]; bush(S,x,y+.5,z,1.2,.6,.3,6); mesh(S,m.leaf); }); }
  // ---------- timber deck and lap pool under the cantilever ----------
  { const D=[]; for(let z=UZ0+.2;z<DZ1;z+=.32) bb(D,GX1+.05,DX1,0,.22,z,z+.27,shade(pick(CEDAR),.18)); mesh(D);
    bx(PX0,PX1,.0,.24,PZ0,PZ1,m.dark); add(at(new THREE.BoxGeometry(PX1-PX0-.4,.06,PZ1-PZ0-.4),(PX0+PX1)/2,.27,(PZ0+PZ1)/2),m.signG); const C=[]; [[PX0,PX1,PZ0-.3,PZ0],[PX0,PX1,PZ1,PZ1+.3],[PX0-.3,PX0,PZ0-.3,PZ1+.3],[PX1,PX1+.3,PZ0-.3,PZ1+.3]].forEach(([a,b,c,d])=>bb(C,a,b,.22,.32,c,d,[214,212,206])); mesh(C);
    // stone steps down from the deck at the +X edge
    [0,1].forEach(k=>bb(L,DX1+k*.35,DX1+.35+k*.35,0,.16-k*.08,UZ0+1.0,UZ0+3.0,[200,198,192])); }
  // ---------- finish: a ground-floor fin wall in stone, garden lights, ornamental grasses ----------
  { bx(GX1+.2,GX1+.8,0,GE,GZ1-.1,GZ1+.2,m.slab); course(face('z',GZ1+.2),GX1+.2,GX1+.8,0,GE,{len:.6}); [[DX1-.4,DZ1-.3],[DX1-.4,UZ0+.4],[GX1+.4,DZ1-.3]].forEach(([x,z])=>{ bb(L,x-.1,x+.1,0,.8,z-.1,z+.1,DARKF); bb(Q,x-.12,x+.12,.8,.95,z-.12,z+.12,LT); });
    const S=[]; for(let z=GZ0+.4;z<GZ1;z+=.8) bush(S,GX0-.5,0,z,.35,.7,.3,2); mesh(S,m.leaf); H.tufts([[GX1+1,GZ1+.4],[GX1+1.8,GZ1+.4],[GX1+2.6,GZ1+.4]]); }
  // rainwater: slim dark downpipes on the back corners
  [[UX0+.2,UZ0-.18],[GX0-.18,GZ0+.3]].forEach(([x,z])=>L.push([bg([x,x>-6?UE+.3:GE+.3,z],[x,.1,z],.08,.08,6),DARKF]));
  mesh(L); mesh(Q,m.sign);
},

// 1: ground slab, starter bars, formwork for the stone box walls, steel on site
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,PRIMER}=H, L=[];
  block(GX0,GX1,GZ0,GZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.4,m.slab); block(GX1,DX1,UZ0,UZ1,0,.25,m.slab);
  // starter bars along the wall lines and column bases for the cantilever
  for(let x=GX0+.3;x<GX1;x+=.6) [GZ0+.2,GZ1-.2].forEach(z=>bb(L,x-.03,x+.03,.4,1.6,z-.03,z+.03,[90,70,60])); for(let z=GZ0+.3;z<GZ1;z+=.6) [GX0+.2,GX1-.2].forEach(x=>bb(L,x-.03,x+.03,.4,1.6,z-.03,z+.03,[90,70,60]));
  // plywood formwork on one wall, steel beams stacked
  for(let i=0;i<6;i++) bb(L,GX0+.3+i*1.6,GX0+1.85+i*1.6,.4,2.0,GZ1-.6,GZ1-.45,shade([206,176,120],.15)); for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,4.2+i*.6,4.7+i*.6,.25+k*.45,.65+k*.45,UZ0+1,UZ0+8,shade(PRIMER[0],.2));
  mesh(L); siteboard(DX1-.5,-1.5,.25);
},
// 2: ground box walls up in concrete, the upper box as a steel frame with cantilever trusses on shoring props
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg,PRIMER,CONC,skin}=H, T=tools(H), L=[];
  block(GX0,GX1,GZ0,GZ1,0,.4,m.slab); block(GX1,DX1,UZ0,UZ1,0,.25,m.slab);
  bx(GX0,GX1,0,GE,GZ0,GZ1,m.slab); T.course(face('x',GX1),GZ0,GZ1,0,GE,{len:2.3,h:1.5,cols:CONC,gap:.05,v:.1,holes:[[GZ0+.6,GZ1-1.6,.35,GE-.5]]}); T.course(face('z',GZ1),GX0,GX1,0,GE,{len:2.3,h:1.5,cols:CONC,gap:.05,v:.1,holes:[[-2.6,2.4,.35,GE-.5]]}); face('x',GX1).bx(GZ0+.6,GZ1-1.6,.35,GE-.5,0,.05,m.black); face('z',GZ1).bx(-2.6,2.4,.35,GE-.5,0,.05,m.black);
  // steel frame of the upper box with diagonal trusses in the long walls
  const P=()=>shade(pick(PRIMER),.2); [UZ0+.15,UZ1-.15].forEach(z=>{ [GE,UE].forEach(y=>bb(L,UX0,UX1,y-.3,y,z-.15,z+.15,P())); for(let x=UX0;x<=UX1+.01;x+=(UX1-UX0)/6) bb(L,x-.15,x+.15,GE,UE,z-.15,z+.15,P()); for(let i=0;i<6;i++){ const a=UX0+i*(UX1-UX0)/6,b=a+(UX1-UX0)/6; L.push([bg([a,i%2?UE-.3:GE,z],[b,i%2?GE:UE-.3,z],.12,.12,4),P()]); } });
  for(let x=UX0;x<=UX1+.01;x+=(UX1-UX0)/6) [GE,UE].forEach(y=>bb(L,x-.12,x+.12,y-.28,y,UZ0,UZ1,P())); bb(L,UX0,UX1,GE-.1,GE,UZ0,UZ1,[170,168,162]);
  // temporary shoring under the cantilever
  [[5,-7.6],[5,0],[8.6,-7.6],[8.6,0]].forEach(([x,z])=>{ bb(L,x-.1,x+.1,.25,GE-.3,z-.1,z+.1,[214,170,40]); bb(L,x-.3,x+.3,.25,.4,z-.3,z+.3,[214,170,40]); });
  // stair tower core in concrete, rising
  bx(SX0,SX1,0,SE-3,SZ0,SZ1,m.slab); T.course(face('x',SX1),SZ0,SZ1,GE,SE-3,{len:2.3,h:1.5,cols:CONC,gap:.05,v:.1}); T.course(face('z',SZ1),SX0,SX1,0,SE-3,{len:2.3,h:1.5,cols:CONC,gap:.05,v:.1});
  mesh(L); scaffold(face('z',SZ1+.1),SX0,SX1,SE-3.5,.4); siteboard(DX1-.5,3.2,0);
},
// 3: stone and render mostly on, the glass end still open, slats on two sides of the tower, props under the cantilever
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg,CONC}=H, T=tools(H), {bk,course,slats,wall,flatroof}=T, L=[];
  block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); course(face('x',GX1),GZ0,GZ1,0,GE,{holes:[[GZ0+.6,GZ1-1.6,.35,GE-.5]]}); wall(face('x',GX1),GZ0+.6,GZ1-1.6,.35,GE-.5,{ny:2}); course(face('z',GZ1),GX0,2.4,0,GE,{holes:[[-2.6,2.4,.35,GE-.5],[SX0,SX1,0,9]]}); face('z',GZ1).bx(-2.6,2.4,.35,GE-.5,0,.05,m.black);
  bx(UX0,UX1,GE,UE,UZ0,UZ1,m.slab); course(face('z',UZ1),UX0,UX1,GE,UE,{...panel,holes:[[GX1+.6,UX1-1.2,GE+1.4,UE-1.4],[-3.8,-.4,GE+1.6,UE-1.6],[3,UX1,GE,UE-1.5]]}); T.course(face('z',UZ1),3,UX1,GE,UE-1.5,{len:2.3,h:1.5,cols:CONC,gap:.05,v:.1,holes:[[GX1+.6,UX1-1.2,GE+1.4,UE-1.4]]}); face('z',UZ1).bx(GX1+.6,UX1-1.2,GE+1.4,UE-1.4,0,.05,m.black); wall(face('z',UZ1),-3.8,-.4,GE+1.6,UE-1.6,{ny:2});
  { const UF=face('x',UX1),fr=.6; course(UF,UZ0,UZ1,GE,UE,{...panel,holes:[[UZ0+fr,UZ1-fr,GE+fr,UE-fr]]}); UF.bx(UZ0+fr,UZ1-fr,GE+fr,UE-fr,-1.2,0,m.black); for(let z=UZ0+fr;z<=UZ1-fr+.01;z+=(UZ1-UZ0-2*fr)/5) bb(L,UX1-.15,UX1+.05,GE+fr,UE-fr,z-.07,z+.07,[46,50,54]); }
  flatroof(UX0,UX1,UZ0,UZ1,UE,{team:0}); [[5,-7.6],[5,0],[8.6,-7.6],[8.6,0]].forEach(([x,z])=>bb(L,x-.1,x+.1,.25,GE,z-.1,z+.1,[214,170,40])); block(GX1,DX1,UZ0,UZ1,0,.25,m.slab);
  block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); slats(face('x',SX1),SZ0,SZ1,GE,SE); T.course(face('z',SZ1),SX0,SX1,0,SE,{len:2.3,h:1.5,cols:CONC,gap:.05,v:.1});
  bx(GX0,GX1,GE-.2,GE,GZ0,GZ1,m.deck);
  mesh(L); scaffold(face('z',UZ1+.1),GX1,UX1,UE-1,.4); siteboard(DX1-.5,3.2,0);
},
// 1: burnt out, the cantilever snapped and sagging to the deck, glass gone, the stair tower standing
destroyed1(H){
  const {m,bb,bx,mesh,face,broken,rubble,scorch,bg,add,at,GEO,block,shade,pick}=H, T=tools(H), L=[], SOOT=[[70,72,74],[56,58,60],[96,96,94],[44,44,44],[120,118,114]], RS=[[150,148,142],[110,108,104],[72,70,68],[172,170,164]];
  scorch(GX0,DX1,UZ0,GZ1);
  block(GX0,GX1,GZ0,GZ1,0,.4,m.dark); broken(face('x',GX1+.15),GZ0,GZ1,s=>s<GZ0+.8||s>GZ1-1.8?GE:1.2+Math.abs(Math.sin(s*2))*1.4,{cols:SOOT,w:.9}); broken(face('z',GZ1+.15),GX0,GX1,s=>Math.abs(s)<2.6?1.4:GE-.4,{cols:SOOT,w:.9}); broken(face('x',GX0+.45),GZ0,GZ1,s=>GE-.2,{cols:SOOT,w:.9}); broken(face('z',GZ0+.45),GX0,GX1,s=>GE,{cols:SOOT,w:.9});
  // the upper box: back half standing on the stone box, burnt and broken, front half hinged down to the deck
  bx(UX0,GX1,GE,GE+.4,UZ0,UZ1,m.dark); broken(face('z',UZ1+.12),UX0,GX1,s=>GE+3.4+Math.sin(s)*1.6,{cols:RS,w:1.2}); broken(face('z',UZ0+.45),UX0,GX1,s=>GE+4.6-Math.abs(s+1)*.4,{cols:RS,w:1.2}); broken(face('x',UX0+.45),UZ0,UZ1,s=>GE+4.2,{cols:RS,w:1.2});
  { const g=H.group(GX1,GE,0), ang=-.62, len=UX1-GX1; g.rotation.z=ang; const P=[]; const mk=(x0,x1,y0,y1,z0,z1,q)=>P.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]); mk(0,len,-.4,0,UZ0,UZ1,[60,60,62]); for(let x=0;x<len-.2;x+=1.45){ const h=1.4+Math.abs(Math.sin(x*1.7))*2.6; mk(x+.03,x+1.42,0,h,UZ1-.2,UZ1,shade(pick(RS),.2)); mk(x+.03,x+1.42,0,h*.8,UZ0,UZ0+.2,shade(pick(RS),.2)); } for(let z=UZ0;z<UZ1;z+=1.1) mk(len-.3,len,0,1.6+Math.abs(Math.cos(z))*1.4,z+.04,z+1.06,shade(pick(RS),.2)); add(H.merge(P),m.any,0,0,0,g); }
  // stair tower: slats burnt off one face, core and team band scrap left
  bx(SX0,SX1,0,SE-1.4,SZ0,SZ1,m.slab); T.course(face('x',SX1),SZ0,SZ1,GE,SE-1.4,{len:2.3,h:1.5,cols:SOOT,gap:.05,v:.1}); T.slats(face('z',SZ1),SX0,SX1,0,SE-2.8,{cols:[[88,60,44],[60,46,38],[110,76,52],[40,36,34]]});
  { const B=[]; for(let z=SZ0;z<SZ0+2;z+=.9) bb(B,SX1+.17,SX1+.24,SE-2.6,SE-2.35,z+.05,z+.85,[255,255,255]); mesh(B,m.team); }
  // deck charred, pool full of debris
  const D=[]; for(let z=UZ0+.2;z<DZ1;z+=.32) if(Math.sin(z*3)>-.6) bb(D,GX1+.05,DX1-Math.abs(Math.sin(z))*2,0,.22,z,z+.27,shade([60,48,40],.3)); mesh(D); bx(PX0,PX1,0,.24,PZ0,PZ1,m.dark);
  rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,3.2,170,{ember:.08,cols:[...SOOT,...RS]}); rubble(PX0,PX1,PZ0,PZ1,1.0,40,{cols:RS});
},
// 2: low heap of render and stone, the stair core stump and the snapped cantilever slab tilted on the deck
destroyed2(H){
  const {m,bb,bx,mesh,face,broken,rubble,scorch,add,at,GEO,block}=H, T=tools(H), SOOT=[[70,72,74],[56,58,60],[96,96,94],[44,44,44]], HEAP={cols:[...SOOT,[150,148,142],[110,108,104],[214,212,206],[120,84,60]]};
  scorch(GX0,DX1,UZ0,GZ1); block(GX0,GX1,GZ0,GZ1,0,.4,m.dark);
  bx(SX0,SX1,0,3.2,SZ0,SZ1,m.slab); T.course(face('x',SX1),SZ0,SZ1,0,3.2,{len:2.3,h:1.5,cols:SOOT,gap:.05,v:.1}); T.course(face('z',SZ1),SX0,SX1,0,3.2,{len:2.3,h:1.5,cols:SOOT,gap:.05,v:.1});
  broken(face('x',GX0+.45),GZ0,GZ1,s=>1.4+Math.sin(s)*.5,{cols:SOOT}); broken(face('z',GZ0+.45),GX0,GX1,s=>1.8,{cols:SOOT});
  { const g=H.group(GX1+.4,0,0); g.rotation.z=-.12; add(at(new H.THREE.BoxGeometry(UX1-GX1-.6,.4,UZ1-UZ0-.8),(UX1-GX1-.6)/2,1.2,(UZ0+UZ1)/2),m.dark,0,0,0,g); }
  rubble(GX0+.2,GX1+2,GZ0+.2,GZ1-.2,2.6,260,HEAP); rubble(GX1,UX1-.6,UZ0+.4,UZ1,1.6,120,HEAP);
}});
}
