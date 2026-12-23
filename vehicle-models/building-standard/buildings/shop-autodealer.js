// Car Dealership (city style `shop-autodealer`), 3 × 3 tiles. Replaces B-122.
// Shape comes from the job: a double-height glass showroom on the sunlit +X front with cars on the floor and a tall
// silver entry portal, a glass car tower at the front corner stacking one car per floor as the skyline feature,
// a display ramp holding a car up to the street, and a lower panelled service shop behind with four bay doors.
{
// ---------- shared by every state (metres) ----------
const SX0=-1, SX1=14, SZ0=-8, SZ1=9, SE=9.0, SG=6.6, CF=16, CZ=10.4;     // showroom box, roof at the back wall, glass head, canopy front and side
const RK=.15, roofY=x=>SE+(x-SX0)*RK;                                   // wing roof sweeps up toward the street
const TX0=6.4, TX1=14.4, TZ0=-16, TZ1=-8, TL=3.3, TN=7, TC=2.6;         // car tower plan, level height, levels, crown height
const TE=TL*TN;                                                           // top of the last level
const VX0=-18, VX1=SX0, VZ0=-15, VZ1=11.2, VE=7.6;                       // service shop
const AX1=TX0, AZ0=-15, AZ1=SZ0, AE=6.0;                                 // parts store annex behind the tower
const PZ=[-4.6,.2], PH=14.2, PD=1.6;                                     // entry portal: span (z), height, projection
const PS=PH-3.3;                                                         // portal arch springs here
const RX=[14.7,17.3], RZ=[1.6,9.6], RH=[2.7,.35];                        // display ramp: x span, z span, height at each z end
const SILVER=[[200,206,210],[188,194,198],[214,218,222],[180,186,190]], CLADG=[[160,168,172],[150,158,162],[170,176,180],[144,152,156]];
const W=[236,238,236], DK=[44,48,52], LT=[255,226,160], YEL=[224,170,40];
const DECK=m=>DECK.q||(DECK.q=m.W(0x63676c,{t:'deckM',gain:1.05}));
const CARS=[0xb8261c,0xe8e8e4,0x1d2226,0x9aa4aa,0x22508c,0xd8a020,0x2f6a4c,0x7a1e24];

const kit=H=>{ const {THREE,m,PI,R,J,cy,at,bg,shade,pick,mesh,GEO,bb,face,skin,add,merge,group,frustum,glaze}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  // clear showroom glass: see-through panes in a mullion grid; the glass casts no shadow so the floor stays lit
  const CLR=[0,1].map(k=>{ const q=m.W(k?0x9ccdd2:0x7fb4bc,{amt:.1,gain:1.5,glow:.18,occ:0}); q.transparent=true; q.opacity=k?.3:.18; q.depthWrite=false; return q; });
  const clear=(F,s0,s1,y0,y1,nx,ny,{mull=[84,92,100],d=.12}={})=>{ const A=[[],[]],L=[],w=(s1-s0)/nx,h=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(A[(i*3+j)%4?0:1],s0+i*w+.06,s0+(i+1)*w-.06,y0+j*h+.06,y0+(j+1)*h-.06,d-.03,d+.03,[255,255,255]);
    A.forEach((g,k)=>{ if(g.length){ const q=add(merge(g.map(e=>e[0])),CLR[k]); q.castShadow=false; } });
    for(let i=0;i<=nx;i++) F.bb(L,s0+i*w-.09,s0+i*w+.09,y0,y1,0,d+.12,mull); for(let j=0;j<=ny;j++) F.bb(L,s0,s1,y0+j*h-.07,y0+j*h+.07,0,d+.1,mull); mesh(L); };
  // a car pointing +X before turning: body, glasshouse, roof, wheels, lamps. suv makes it taller
  const PAINT={}, paint=c=>PAINT[c]||(PAINT[c]=m.W(c,{amt:.25,gain:1.5}));
  const auto=(x,y,z,t,c,{suv=0,par,burnt=0,tilt=0}={})=>{ const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.y=t; g.rotation.x=tilt; const P=burnt?m.rub:paint(c), b0=.3, b1=suv?1.05:.82, l=suv?2.25:2.32, w=.92;
    frustum([[-l,-w],[l,-w],[l,w],[-l,w]],[[-l+.08,-w+.05],[l-.2,-w+.05],[l-.2,w-.05],[-l+.08,w-.05]],b0,b1,P,g);
    frustum([[l-.2,-w+.05],[l,-w+.08],[l,w-.08],[l-.2,w-.05]],[[l-.5,-w+.1],[l-.25,-w+.12],[l-.25,w-.12],[l-.5,w-.1]],b1-.02,b1+.06,P,g);
    const c0=suv?-l+.25:-1.45, c1=suv?1.0:.95, r0=suv?-l+.35:-1.0, r1=suv?.45:.2, ch=suv?.62:.56, G=burnt?m.black:m.signG;
    frustum([[c0,-w+.06],[c1,-w+.06],[c1,w-.06],[c0,w-.06]],[[r0,-w+.2],[r1,-w+.2],[r1,w-.2],[r0,w-.2]],b1,b1+ch,G,g);
    frustum([[r0,-w+.2],[r1,-w+.2],[r1,w-.2],[r0,w-.2]],[[r0+.05,-w+.24],[r1-.05,-w+.24],[r1-.05,w-.24],[r0+.05,w-.24]],b1+ch,b1+ch+.07,P,g);
    const L=[]; [[-1.45,-.86],[-1.45,.86],[1.45,-.86],[1.45,.86]].forEach(([a,b])=>{ L.push([at(cy(.36,.36,.26,12),a,.36,b,PI/2),[24,24,24]],[at(cy(.2,.2,.3,10),a,.36,b,PI/2),burnt?[60,58,56]:[196,200,204]]); });
    if(!burnt){ [-.62,.62].forEach(o=>{ L.push([at(GEO(.06,.14,.36),l+.01,b1-.16,o),[250,246,226]],[at(GEO(.06,.14,.36),-l-.01,b1-.16,o),[200,30,26]]); }); L.push([at(GEO(.05,.12,1.0),l+.02,.48,0),[40,42,44]]); }
    add(merge(L),m.any,0,0,0,g); return g; };
  // short letter board in block letters
  const FONT={C:[[0,0,.22,1],[0,.88,1,1],[0,0,1,.12]],A:[[0,0,.22,.88],[.78,0,1,.88],[.06,.86,.94,1],[0,.42,1,.54]],R:[[0,0,.22,1],[0,.88,.8,1],[.78,.56,1,.9],[0,.44,.8,.56],[.5,0,.72,.44],[.72,0,.94,.2]],S:[[0,.88,1,1],[0,.5,.22,.94],[0,.44,1,.56],[.78,.06,1,.5],[0,0,1,.12]],
    U:[[0,0,.22,1],[.78,0,1,1],[0,0,1,.12]],T:[[0,.88,1,1],[.39,0,.61,1]],O:[[0,0,.22,1],[.78,0,1,1],[0,0,1,.12],[0,.88,1,1]]};
  const word=(F,txt,c,y0,w,h,gap,d0,d1,q)=>{ const G=[],dir=F.ax==='x'?-1:1,tot=txt.length*w+(txt.length-1)*gap; [...txt].forEach((ch,i)=>{ const sL=c-dir*tot/2+dir*i*(w+gap); FONT[ch].forEach(([a,b,cc,d])=>{ const s0=sL+dir*a*w,s1=sL+dir*cc*w; F.bb(G,Math.min(s0,s1)+.02,Math.max(s0,s1)-.02,y0+b*h+.02,y0+d*h-.02,d0,d1,q); }); }); mesh(G,m.sign); };
  // car silhouette picture sign
  const carSign=(F,c,y,k,G,q=[250,246,236])=>{ const dir=F.ax==='x'?-1:1, P=(a,b,e,f)=>{ const s0=c+dir*a*k,s1=c+dir*b*k; F.bb(G,Math.min(s0,s1),Math.max(s0,s1),y+e*k,y+f*k,.3,.42,q); };
    P(-2.2,2.2,.25,.8); P(-1.2,1.0,.8,1.35); P(-1.0,.8,1.35,1.42); [[-1.4,-1.0],[1.0,1.4]].forEach(([a,b])=>P(a,b,0,.3)); };
  const clad=(F,s0,s1,y0,y1,o={})=>skin(F,s0,s1,y0,y1,{tw:1.25,th:1.7,cols:CLADG,...o});
  const silver=(F,s0,s1,y0,y1,o={})=>skin(F,s0,s1,y0,y1,{tw:1.1,th:1.4,cols:SILVER,...o});
  const conc=(F,s0,s1,y0,y1,o={})=>skin(F,s0,s1,y0,y1,{tw:2.3,th:1.5,cols:H.CONC,mt:m.any,...o});
  // ramp deck height along z
  const rampY=z=>RH[0]+(RH[1]-RH[0])*(z-RZ[0])/(RZ[1]-RZ[0]);
  // portal arch from angle t0 to t1 (0..PI), silver segments with a white street edge
  const arch=(t0,t1,{cols=SILVER,edge=W}={})=>{ const z0=PZ[0]-.8,z1=PZ[1]+.8,x0=SX1-.2,x1=SX1+PD,zc=(z0+z1)/2,a=(z1-z0)/2-.4,b=3.3-.4,P=t=>[zc-a*Math.cos(t),PS+b*Math.sin(t)],L=[],E=[],n=Math.max(1,Math.round((t1-t0)/PI*14));
    for(let k=0;k<n;k++){ const [za,ya]=P(t0+(t1-t0)*k/n),[zb,yb]=P(t0+(t1-t0)*(k+1)/n),dz=zb-za,dy=yb-ya,l=Math.hypot(dz,dy)+.08,th=Math.atan2(-dy,dz); L.push([at(GEO(PD,.8,l),(x0+x1)/2,(ya+yb)/2,(za+zb)/2,th,0,0),shade(pick(cols),.1)]); E.push([at(GEO(.14,.9,l),x1+.06,(ya+yb)/2,(za+zb)/2,th,0,0),edge]); }
    mesh(L); mesh(E); };
  return {flip,clear,auto,word,carSign,clad,silver,conc,rampY,arch};
};

registerBuilding({ id:'shop-autodealer', name:'Car Dealership', role:'Glass showroom with a car tower and display ramp · 3 × 3 tiles', dist:96, ty:9.5, seed:122,
build(H){
  const {m,PI,THREE,add,cy,at,bg,shade,pick,mesh,GEO,bb,bx,face,skin,block,flat,glaze,trim,posts,unit,pipe,shutter,hazard,STEEL,CONC}=H, {flip,clear,auto,word,carSign,clad,silver,conc,rampY,arch}=kit(H);
  // ---------- service shop: grey panels, four bay doors on the street side ----------
  { const FZ=face('z',VZ1), FX=face('x',VX1), BK=flip(face('x',VX0)), NZ=flip(face('z',VZ0)), DOORS=[-16.6,-12.6,-8.6,-4.6];
    block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); const y=flat(VX0,VX1,VZ0,VZ1,VE,{p:.8,deck:DECK(m)});
    const holes=DOORS.map(a=>[a,a+3.2,0,4.6]); conc(FZ,VX0+.1,VX1-.1,.05,1.5,{holes}); clad(FZ,VX0+.1,VX1-.1,1.5,VE-.1,{holes:[...holes,[-17.6,-1.6,5.6,6.6]]});
    clad(BK,VZ0+.1,VZ1-.1,1.5,VE-.1); conc(BK,VZ0+.1,VZ1-.1,.05,1.5); clad(NZ,VX0+.1,VX1-.1,1.5,VE-.1); conc(NZ,VX0+.1,VX1-.1,.05,1.5); clad(FX,SZ1,VZ1-.1,.05,VE-.1);
    DOORS.forEach((a,i)=>{ shutter(FZ,a,a+3.2,.1,4.6,[204,208,210]); glaze(FZ,a+.1,a+3.1,2.7,3.5,4,1,{warm:.3,d:.3,fr:0}); hazard(FZ,a-.35,a,0,4.7,0,.45,1); hazard(FZ,a+3.2,a+3.55,0,4.7,0,.45,1); FZ.bx(a-.5,a+3.7,4.6,5.0,0,.7,m.steel);
      const L=[],Q=[]; FZ.bb(L,a+1.1,a+2.1,5.15,5.5,0,.32,[44,98,150]); for(let k=0;k<=i;k++) FZ.bb(Q,a+1.25+k*.22,a+1.37+k*.22,5.2,5.45,.32,.38,[240,244,244]); mesh(L); mesh(Q); });
    glaze(FZ,-17.4,-1.8,5.7,6.6,14,1,{warm:.25}); trim(FZ,VX0,VX1,VE-.45,.45); trim(FX,SZ1,VZ1,VE-.45,.45);
    { const L=[],Q=[]; [-17.95,-1.05].forEach(x=>FZ.bb(L,x-.2,x+.2,0,VE,0,.36,W)); [-14.6,-6.6].forEach(x=>pipe(L,[[x,VE-.3,VZ1+.3],[x,.2,VZ1+.3]],.13,W)); DOORS.forEach(a=>{ FZ.bb(L,a+1.2,a+2.0,5.9,6.0,.0,.0,DK); }); [-10.6,-2.6].forEach(s=>{ FZ.bb(L,s-.35,s+.35,4.75,4.95,0,.8,DK); FZ.bb(Q,s-.28,s+.28,4.65,4.75,.1,.75,LT); }); mesh(L); mesh(Q,m.sign); }
    // wrench picture sign over the service doors
    { const G=[],L=[]; FZ.bb(L,-12.0,-7.6,7.0,8.6,0,.3,[34,40,46]); mesh(L); FZ.bar(G,[-11.4,7.4],[-8.6,8.2],.32,.42,[240,240,236]); [[-8.6,8.2],[-11.4,7.4]].forEach(([s,yy],k)=>{ FZ.bb(G,s-.32,s+.32,yy-.32,yy+.32,.3,.42,[240,240,236]); FZ.bb(G,s-.1+(k?-.18:.18),s+.1+(k?-.18:.18),yy-.08+(k?-.15:.15),yy+.12+(k?-.15:.15),.42,.46,[34,40,46]); }); mesh(G,m.sign); }
    unit(-5.2,y,4.6,3.0,1.3,3.6,2); unit(-5.0,y,-1.8,2.6,1.2,2.6); unit(-5.4,y,-10.5,2.4,1.1,2.4);
    // solar array on tilted racks, each panel split into cells
    { const S=[],F=[],t=.32; for(let r=0;r<5;r++){ const z=-13.6+r*4.6; for(let i=0;i<5;i++){ const x=-17.2+i*2.0; for(let a=0;a<2;a++) for(let c=0;c<3;c++) S.push([H.at(GEO(.58,.08,.92),x+.32+c*.62,y+.75+Math.sin(t)*(.5+a*.98)-.5*Math.sin(t),z+.5+a*.98,t,0,0),shade([40,58,86],.45)]); } bb(F,-17.4,-7.1,y,y+.55,z+.1,z+.3,[150,156,160]); bb(F,-17.4,-7.1,y,y+1.05,z+2.0,z+2.2,[150,156,160]); } mesh(S,m.pane); mesh(F); }
    { const L=[]; bb(L,-9.2,-7.8,y,y+.8,-12.8,-11.4,[190,194,196]); bb(L,-9.35,-7.65,y+.8,y+.95,-12.95,-11.25,[120,126,130]); for(let i=0;i<12;i++) bb(L,-1.9,-1.6,y,y+.3,-14+i*2.1,-13.2+i*2.1,[96,100,104]); pipe(L,[[-1.75,y+.35,-14],[-1.75,y+.35,9]],.16,[176,182,186]); mesh(L); }
 }
  // ---------- parts annex behind the tower ----------
  { block(AX1-8,AX1,AZ0,AZ1,0,AE,m.slab); flat(VX1,AX1,AZ0,AZ1,AE,{p:.6}); clad(flip(face('z',AZ0)),VX1,AX1,.05,AE-.1); clad(face('x',AX1),AZ0,AZ1,.05,AE-.1); }
  // ---------- showroom: clear glass on two sides, cars on a pale floor, floating canopy roof ----------
  { const FX=face('x',SX1), FZ=face('z',SZ1);
    block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); { const L=[]; for(let i=0;i<10;i++) for(let j=0;j<11;j++) bb(L,SX0+.1+i*1.5,SX0+1.55+i*1.5,.35,.42,SZ0+.1+j*1.54,SZ0+1.58+j*1.54,shade([226,224,218],.08)); mesh(L); }
    // back wall: timber slats and a car sign behind the desk
    { const BF=face('x',SX0+.3),G=[]; block(SX0,SX0+.3,SZ0,SZ1,.35,SE,m.slab); const L=[]; for(let s=SZ0+.2;s<SZ1-.2;s+=.32) BF.bb(L,s,s+.24,.4,SG,0,.12,shade([170,120,78],.18)); mesh(L); bb(G,SX0+.42,SX0+.5,3.0,5.4,-6,-1,[30,34,38]); mesh(G); const C=[]; carSign(face('x',SX0+.18),-3.5,3.6,.85,C); mesh(C,m.sign); }
    { const L=[]; bb(L,SX0+2.2,SX0+3.0,.42,1.5,-1.0,3.6,[236,236,232]); bb(L,SX0+2.1,SX0+3.1,1.5,1.62,-1.1,3.7,[60,64,68]); mesh(L); }
    // ceiling, columns, glass, and the up-swept wing roof
    block(SX0,SX1,SZ0,SZ1,SG+.2,SE,m.inW); posts(FX,[SZ0+.3,SZ1-.3],0,roofY(SX1),.2,.3); posts(FZ,[SX0+.3],0,roofY(SX0),.2,.3);
    clear(FX,SZ0+.3,PZ[0]-.2,.4,SG,3,2); clear(FX,PZ[1]+.2,SZ1-.3,.4,SG,5,2); clear(FZ,SX0+.4,SX1-.3,.4,SG,8,2);
    glaze(FX,SZ0+.3,SZ1-.3,SG+.45,roofY(SX1)-.6,12,2,{warm:.12}); skin(FZ,SX0+.5,SX1-.4,SG+.4,roofY(SX1),{tw:1.4,th:1.2,cols:[[72,120,132],[92,142,150],[54,96,110],[122,166,168],[196,160,92]],mt:m.pane,top:x=>roofY(x)-.45});
    skin(flip(face('z',SZ0)),SX0+.1,TX0,.05,roofY(TX0),{tw:1.25,th:1.7,cols:CLADG,top:x=>roofY(x)-.2}); block(SX0,TX0,SZ0,SZ0+.3,0,SE,m.slab);
    { const L=[]; FX.bb(L,SZ0,SZ1,SG+.05,SG+.4,0,.5,[70,78,86]); FZ.bb(L,SX0,SX1,SG+.05,SG+.4,0,.5,[70,78,86]); mesh(L,m.beam); } trim(FZ,SX0,SX1,SG+.22,.56); trim(FX,SZ0,PZ[0]-.8,SG+.22,.56); trim(FX,PZ[1]+.8,SZ1,SG+.22,.56);
    H.roof([SX0-.3,roofY(SX0-.3),CZ+.2],[0,0,SZ0-.3-CZ-.2],[CF+.5-SX0,(CF+.5-SX0)*RK,0],m.sheetX,1.5,1.9);
    { const L=[],y=x=>roofY(x)+.36; for(let i=0;i<3;i++){ const z=SZ0+2.4+i*5.2; for(let k=0;k<6;k++){ const x=SX0+1.0+k*2.3; for(let c=0;c<2;c++) for(let e=0;e<3;e++) L.push([H.at(GEO(.88,.12,.8),x+.47+c*.96,y(x+.47+c*.96)+.02,z+.45+e*.86,0,0,Math.atan(RK)),shade(pick([[96,132,144],[112,148,158],[84,118,130]]),.25)]); } } mesh(L,m.pane); }
    { const L=[],t=Math.atan(RK); L.push([H.at(GEO(.42,.62,CZ-SZ0+.9),CF+.42,roofY(CF+.42)+.02,(SZ0+CZ)/2-.1),W]); for(let k=0;k<9;k++){ const a=SX0-.3+k*(CF+.6-SX0)/9,b=a+(CF+.6-SX0)/9; L.push([bg([a,roofY(a)+.05,CZ+.45],[b,roofY(b)+.05,CZ+.45],.24,.24,4),W]); } mesh(L); }
    { const L=[]; [[CF-.4,CZ-.4],[CF-.4,SZ0+.6],[SX1+.1,CZ-.4]].forEach(([x,z])=>bb(L,x-.14,x+.14,0,roofY(x)-.1,z-.14,z+.14,STEEL[1])); mesh(L,m.beam); }
    trim(face('x',CF+.65),SZ0,CZ+.2,roofY(CF)-.05,.12);
    // cars on the floor
    auto(10.2,.42,4.6,.5,CARS[0]); auto(4.2,.42,5.2,-.2,CARS[4],{suv:1}); auto(6.6,.42,-4.4,.15,CARS[1]); auto(11.0,.42,-1.2,-.6,CARS[2],{suv:1}); }
  // ---------- silver entry portal ----------
  { const z0=PZ[0]-.8,z1=PZ[1]+.8,x0=SX1-.2,x1=SX1+PD,F=face('x',x1),Z=face('z',z1),N=flip(face('z',z0)),zc=(z0+z1)/2;
    block(x0,x1,z0,PZ[0],0,PS,m.slab); block(x0,x1,PZ[1],z1,0,PS,m.slab);
    silver(F,z0+.05,PZ[0],.05,PS); silver(F,PZ[1],z1-.05,.05,PS); silver(Z,x0,x1,.05,PS); silver(N,x0,x1,.05,PS);
    // the arch: small silver segments round a half ellipse, white edge strips, team band inside
    arch(0,PI);
    { const G=[],L=[]; F.bb(L,PZ[0]+.35,PZ[1]-.35,PS-1.0,PS+.9,-.6,-.3,[30,34,38]); [PZ[0]+.8,PZ[1]-.8].forEach(z=>L.push([bg([x1-.45,PS+.9,z],[x1-.45,PS+2.4,z],.05,.05,4),DK])); mesh(L); const F2=face('x',x1-.6); carSign(F2,zc,PS-.75,.6,G); mesh(G,m.sign); }
    trim(F,z0,PZ[0],PS-.6,.25); trim(F,PZ[1],z1,PS-.6,.25);
    clear(face('x',SX1+.1),PZ[0],PZ[1],3.4,SG,3,1); glaze(face('x',SX1+.1),PZ[0]+.6,PZ[1]-.6,.4,3.3,4,1,{warm:.4,fr:0}); { const L=[]; face('x',SX1+.1).bb(L,PZ[0],PZ[1],3.3,3.5,0,.3,W); face('x',SX1+.1).bb(L,PZ[0],PZ[0]+.6,.35,3.3,0,.3,W); face('x',SX1+.1).bb(L,PZ[1]-.6,PZ[1],.35,3.3,0,.3,W); bb(L,SX1,SX1+2.6,0,.16,PZ[0]-.4,PZ[1]+.4,[190,188,182]); mesh(L); }
    trim(F,z0,z1,PH-2.6,.25); }
  // ---------- car tower: glass box, one car per level, crown with letters ----------
  { const FX=face('x',TX1), FZ=face('z',TZ1), BK=flip(face('x',TX0)), NZ=flip(face('z',TZ0)), L=[],K=[];
    block(TX0,TX1,TZ0,TZ1,0,.4,m.slab);
    for(let i=0;i<=TN;i++){ const y=i*TL; bb(L,TX0,TX1,y+.2,y+.55,TZ0,TZ1,[120,124,128]); bb(L,TX0-.05,TX1+.05,y+.3,y+.55,TZ0-.05,TZ1+.05,[214,218,220]); }
    [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,TE+TC,z-.3,z+.3,[60,66,72]));
    // central lift guides and shaft behind the cars
    bb(L,TX0+.5,TX0+2.0,.4,TE,TZ0+2.2,TZ1-2.2,[150,156,160]); [-1,1].forEach(o=>bb(L,TX0+2.0,TX0+2.2,.4,TE,(TZ0+TZ1)/2+o*1.6-.1,(TZ0+TZ1)/2+o*1.6+.1,YEL));
    mesh(L);
    { const Q=[]; for(let i=1;i<=TN;i++) [-2.2,0,2.2].forEach(o=>bb(Q,TX0+2.6,TX1-.6,i*TL+.05,i*TL+.2,(TZ0+TZ1)/2+o-.15,(TZ0+TZ1)/2+o+.15,[255,236,196])); mesh(Q,m.sign); }
    for(let i=0;i<TN;i++){ const y=i*TL+.55; auto((TX0+TX1)/2+.9,y,(TZ0+TZ1)/2,(i%2?.06:-.06)+PI*0,CARS[(i+1)%CARS.length],{suv:i%3===1}); }
    [[FX,TZ0+.3,TZ1-.3],[FZ,TX0+.3,TX1-.3]].forEach(([F,a,b])=>{ for(let i=0;i<TN;i++) clear(F,a,b,i*TL+.55,(i+1)*TL+.2,4,1,{mull:[60,66,72]}); });
    [[BK,TZ0+.3,TZ1-.3],[NZ,TX0+.3,TX1-.3]].forEach(([F,a,b])=>{ for(let i=0;i<TN;i++) glaze(F,a,b,i*TL+.55,(i+1)*TL+.2,4,1,{warm:.1,fr:0}); });
    // crown: silver box, letter board, beacon
    const cy0=TE+.2,cy1=TE+TC; block(TX0-.2,TX1+.2,TZ0-.2,TZ1+.2,cy0,cy1,m.slab); [[FX,TZ0-.2,TZ1+.2],[FZ,TX0-.2,TX1+.2],[BK,TZ0-.2,TZ1+.2],[NZ,TX0-.2,TX1+.2]].forEach(([F,a,b])=>silver(F===FX||F===FZ?face(F.ax,F.p+.2):flip(face(F.ax,F.p-.2)),a+.05,b-.05,cy0+.05,cy1-.05));
    { const F=face('x',TX1+.2); bb(K,TX1+.2,TX1+.5,cy0+.35,cy1-.35,TZ0+.2,TZ1-.2,[30,34,38]); mesh(K); word(F,'CARS',(TZ0+TZ1)/2,cy0+.55,1.35,1.4,.35,.3,.44,[250,246,236]); }
    { const F=face('z',TZ1+.2),L2=[]; F.bb(L2,TX0+.4,TX1-.4,cy0+.35,cy1-.35,0,.3,[30,34,38]); mesh(L2); const G=[]; carSign(F,(TX0+TX1)/2,cy0+.55,.8,G); mesh(G,m.sign); }
    trim(face('x',TX1+.2),TZ0-.2,TZ1+.2,cy1+.25,.3); trim(face('z',TZ1+.2),TX0-.2,TX1+.2,cy1+.25,.3); flat(TX0-.2,TX1+.2,TZ0-.2,TZ1+.2,cy1,{p:.5,o:.1});
    { const Q=[]; Q.push([at(cy(.35,.35,.6,10),TX1-.9,cy1+.8,TZ1-.9),[255,200,120]]); mesh(Q,m.sign); const P=[]; P.push([bg([TX1-.9,cy1+.1,TZ1-.9],[TX1-.9,cy1+.5,TZ1-.9],.12,.12,6),DK],[bg([TX0+1,cy1,TZ0+1],[TX0+1,cy1+3.2,TZ0+1],.06,.04,5),[190,196,200]]); mesh(P); } }
  // ---------- display ramp: white wedge holding a car up to the street ----------
  { const L=[]; const zm=(RZ[0]+RZ[1])/2,len=RZ[1]-RZ[0],ang=Math.atan2(RH[0]-RH[1],len);
    H.frustum([[RX[0],RZ[0]+.5],[RX[1],RZ[0]+.5],[RX[1],RZ[1]],[RX[0],RZ[1]]],[[RX[0]+.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.6],[RX[0]+.1,RZ[0]+.6]],0,RH[0]-.15,m.white);
    L.push([at(GEO(RX[1]-RX[0]+.1,.22,Math.hypot(len,RH[0]-RH[1])),(RX[0]+RX[1])/2,(RH[0]+RH[1])/2-.05,zm,ang,0,0),[60,64,68]]);
    bb(L,RX[0]-.1,RX[1]+.1,0,.25,RZ[0]+.3,RZ[1]+.2,[180,178,172]); for(let i=0;i<9;i++){ const z=RZ[0]+.6+i*.85; bb(L,RX[0]-.08,RX[0]+.04,.25,rampY(z)-.3,z-.06,z+.06,[214,218,220]); }
    mesh(L); trim(face('x',RX[1]),RZ[0]+.5,RZ[1],.6,.12);
    auto((RX[0]+RX[1])/2,(RH[0]+RH[1])/2+.06,zm,-PI/2,CARS[5],{tilt:-ang}); }
},
// 1: slabs, the tower's footing and first columns, materials on site
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL}=H;
  block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab); block(AX1-8,AX1,AZ0,AZ1,0,.4,m.slab);
  steelframe(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,VE,{nx:4,nz:4,floors:1,upto:.14,brace:0}); steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TE,{nx:1,nz:1,floors:TN,upto:.13,brace:0});
  const L=[]; for(let k=0;k<3;k++) for(let j=0;j<3;j++) bb(L,-14,-4,.4+k*.38,.75+k*.38,-6+j*.7,-5.55+j*.7,shade(pick(PRIMER),.2));
  for(let k=0;k<5;k++) bb(L,2,8,.35+k*.12,.45+k*.12,2,4.4,shade([150,196,200],.2)); for(let k=0;k<6;k++) bb(L,-14,-8,.4+k*.14,.52+k*.14,4,6,shade([196,200,202],.2));
  [[SX1+.3,SZ1+.3],[SX1+.3,SZ0-.3],[VX0-.3,VZ1+.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL)); mesh(L); siteboard(11,5,.35);
},
// 2: every frame up; the tower already stands to full height
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,mesh,bb,shade,pick,PRIMER}=H, {conc}=kit(H), P=()=>shade(pick(PRIMER),.2);
  block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab); block(AX1-8,AX1,AZ0,AZ1,0,.4,m.slab);
  steelframe(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,VE,{nx:4,nz:4,floors:1}); steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:3,nz:3,floors:2}); steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TE+TC,{nx:1,nz:1,floors:TN+1});
  const L=[]; for(let i=1;i<=TN;i++) bb(L,TX0+.3,TX1-.3,i*TL+.1,i*TL+.4,TZ0+.3,TZ1-.3,[176,176,170]); bb(L,SX0+.3,SX1-.3,SG,SG+.3,SZ0+.3,SZ1-.3,[176,176,170]); mesh(L);
  conc(face('z',VZ1),VX0+.1,VX1-.1,.05,1.5); scaffold(face('x',TX1),TZ0+.2,TZ1-.2,TE-2); siteboard(11,5,.35);
},
// 3: shop and showroom closed in, glass going in, tower glazed half way, crown missing
build3(H){
  const {m,PI,face,block,flat,steelframe,siteboard,scaffold,mesh,bb,shade,pick,PRIMER,glaze,trim,shutter,STEEL}=H, {flip,clear,clad,conc,silver,auto,arch}=kit(H);
  const FZ=face('z',VZ1); block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); flat(VX0,VX1,VZ0,VZ1,VE,{p:.8,deck:DECK(m)}); conc(FZ,VX0+.1,VX1-.1,.05,1.5,{holes:[[-16.6,-1.4,0,4.6]]}); clad(FZ,VX0+.1,-8,1.5,VE-.1,{holes:[[-16.6,-8,0,4.6]]}); FZ.bx(-8,VX1,1.5,VE-.3,-.3,.02,m.black);
  [-16.6,-12.6].forEach(a=>shutter(FZ,a,a+3.2,.1,4.6,[204,208,210])); clad(flip(face('x',VX0)),VZ0+.1,VZ1-.1,.05,VE-.1); trim(FZ,VX0,-8,VE-.45,.45);
  block(AX1-8,AX1,AZ0,AZ1,0,AE,m.slab); flat(VX1,AX1,AZ0,AZ1,AE,{p:.6});
  // showroom: roof on, glass only on the street end
  block(SX0,SX1,SZ0,SZ1,0,.42,m.slab); block(SX0,SX0+.3,SZ0,SZ1,.35,SE,m.slab); steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:3,nz:3,floors:2,brace:0,cols:[[92,102,110],[78,88,96]]}); block(SX0,SX1,SZ0,SZ1,SG+.2,SE,m.inW);
  H.roof([SX0-.3,roofY(SX0-.3),.4],[0,0,SZ0-.3-.4],[CF+.5-SX0,(CF+.5-SX0)*RK,0],m.sheetX,1.5,1.9);
  { const R=[],P=()=>shade(pick(PRIMER),.2); for(let i=0;i<=4;i++){ const z=.4+i*(CZ-.4)/4; R.push([H.bg([SX0,roofY(SX0),z],[CF,roofY(CF),z],.16,.16,4),P()]); } [SX0+.2,SX1,CF-.2].forEach(x=>R.push([H.bg([x,roofY(x)-.1,.4],[x,roofY(x)-.1,CZ],.16,.16,4),P()])); [[SX1,SZ1-.3],[CF-.4,CZ-.4]].forEach(([x,z])=>bb(R,x-.15,x+.15,.4,roofY(x),z-.15,z+.15,STEEL[1])); mesh(R); }
  clear(face('x',SX1),SZ0+.3,.2,.4,SG,4,2); glaze(face('x',SX1),SZ0+.3,.2,SG+.45,roofY(SX1)-.6,6,2,{warm:.05});
  { const z0=PZ[0]-.8,z1=PZ[1]+.8,x0=SX1-.2,x1=SX1+PD; block(x0,x1,z0,PZ[0],0,PS,m.slab); block(x0,x1,PZ[1],z1,0,PS*.6,m.slab); silver(face('x',x1),z0+.05,PZ[0],.05,PS); }
  auto(6.6,.42,-4.4,.15,CARS[1]);
  // tower: levels and frame, glass up to level four, top open, no crown
  const L=[]; block(TX0,TX1,TZ0,TZ1,0,.4,m.slab); for(let i=0;i<=TN;i++) bb(L,TX0,TX1,i*TL+.2,i*TL+.55,TZ0,TZ1,[206,208,206]); [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,TE+.6,z-.3,z+.3,[60,66,72])); bb(L,TX0+.5,TX0+2.0,.4,TE,TZ0+2.2,TZ1-2.2,[150,156,160]); mesh(L);
  [[face('x',TX1),TZ0+.3,TZ1-.3],[face('z',TZ1),TX0+.3,TX1-.3]].forEach(([F,a,b])=>{ for(let i=0;i<4;i++) clear(F,a,b,i*TL+.55,(i+1)*TL+.2,4,1,{mull:[180,186,190]}); });
  scaffold(face('z',TZ1),TX0+.2,TX1-.2,TE-1,.6); siteboard(11,5,.35);
  // crane jib over the tower top lifting the crown frame
  const C=[]; bb(C,TX0+.3,TX1-.3,TE+.6,TE+1.0,TZ0+.3,TZ1-.3,shade(PRIMER[0],.2)); mesh(C);
},
// 1: glass blown out, showroom roof down at one end, tower top fallen, cars burnt
destroyed1(H){
  const {m,PI,face,block,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,flat,glaze}=H, {flip,auto,clad,arch}=kit(H);
  scorch(VX0,CF,VZ0,VZ1); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.42,m.slab); block(TX0,TX1,TZ0,TZ1,0,.4,m.slab);
  // service shop: ragged walls, one door still in its frame
  broken(face('z',VZ1),VX0,VX1,s=>s<-12?6.4:s<-6?3.0+Math.sin(s)*1.2:5.2); broken(flip(face('x',VX0)),VZ0,VZ1,s=>5.6); broken(face('z',VZ0+.5),VX0,VX1,s=>6.2-Math.abs(s+9)*.2); broken(face('x',VX1),SZ1,VZ1,s=>4.6);
  steelframe(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,VE,{nx:4,nz:4,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0}); trim(face('z',VZ1),-18,-13,5.2,.3);
  // showroom: frame bent, roof slab dropped on the +Z side, two burnt cars
  const L=[]; [[SX1,SZ0+.3,9.0],[SX1,SZ1-.3,5.4],[SX0+.3,SZ1-.3,6.2],[SX1,-2,7.4]].forEach(([x,z,h])=>bb(L,x-.2,x+.2,.4,h,z-.2,z+.2,[64,60,58])); 
  for(let i=0;i<9;i++){ const z=SZ0+.4+i*2.0,h=i<4?SG-(i%2)*1.8:1.2+(i%3)*1.1; bb(L,SX1-.1,SX1+.12,.4,h,z-.09,z+.09,[40,40,42]); } bb(L,SX1-.1,SX1+.12,SG-.1,SG+.2,SZ0,-1.2,[40,40,42]); mesh(L);
  broken(face('x',SX0+.3),SZ0,SZ1,z=>z<0?7.4-Math.abs(z+4)*.3:3.2+Math.sin(z)*1.2,{cols:[[120,92,68],[96,74,56],[80,64,52],[110,104,98]],w:.9});
  // wing roof: the -Z half still up and scorched, the +Z half folded down onto the floor
  H.roof([SX0-.3,roofY(SX0-.3)-.4,-.6],[0,0,SZ0-.3+.6],[CF-1+.5-SX0,(CF-1+.5-SX0)*RK-.8,0],m.sheetX,1.5,1.9,'slate');
  H.roof([SX0+.6,.8,CZ-.6],[0,0,-6.8],[SX1-1.6-SX0,0,0].map((v,k)=>k===1?5.2:v),m.sheetX,1.5,1.9,'slate');
  auto(6.6,.42,-4.4,.25,0,{burnt:1}); auto(10.6,.42,4.2,.9,0,{burnt:1});
  // tower: four levels left with burnt cars, upper frame snapped and leaning
  const T=[]; for(let i=0;i<=4;i++) bb(T,TX0,TX1,i*TL+.2,i*TL+.55,TZ0,TZ1,shade([150,146,140],.15)); [[TX0,TZ0,TE*.75],[TX1,TZ0,TE*.62],[TX0,TZ1,TE*.55],[TX1,TZ1,4*TL+.5]].forEach(([x,z,h])=>bb(T,x-.3,x+.3,0,h,z-.3,z+.3,[56,58,60]));
  for(let k=0;k<3;k++) T.push([H.at(H.GEO(TX1-TX0,.35,TZ1-TZ0),(TX0+TX1)/2-.4*k,4*TL+1.6+k*1.4,(TZ0+TZ1)/2,0,0,.28+k*.12),shade([130,126,120],.2)]);
  T.push([bg([TX1,4*TL+.5,TZ1],[TX1-1.6,TE*.7,TZ1-.4],.3,.3,4),[56,58,60]]); mesh(T);
  for(let i=0;i<4;i++) auto((TX0+TX1)/2+.9,i*TL+.55,(TZ0+TZ1)/2,.1*i,0,{burnt:1});
  glaze(flip(face('x',TX0)),TZ0+.3,TZ1-.3,.55,2*TL,4,2,{warm:0,fr:0});
  // portal: one leg and part of the lintel left
  const P=[],BS=[[150,152,154],[128,130,132],[110,112,114]]; bb(P,SX1-.2,SX1+PD,0,PS,PZ[0]-.8,PZ[0],shade([150,154,156],.2)); bb(P,SX1-.2,SX1+PD,0,4.2,PZ[1],PZ[1]+.8,shade([140,144,146],.2)); mesh(P); arch(0,PI*.42,{cols:BS,edge:[120,118,114]});
  P.length=0; P.push([H.at(H.GEO(PD,.8,3.4),SX1+1.6,.6,PZ[1]+1.6,.25,.4,0),shade([130,132,134],.2)]); mesh(P);
  rubble(VX0+.6,VX1-.6,VZ0+.6,VZ1-.6,3.2,170,{ember:.1}); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,2.0,90,{ember:.08});
  // ramp still standing, car slid off and burnt at its foot
  H.frustum([[RX[0],RZ[0]+.5],[RX[1],RZ[0]+.5],[RX[1],RZ[1]],[RX[0],RZ[1]]],[[RX[0]+.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.6],[RX[0]+.1,RZ[0]+.6]],0,RH[0]-.4,m.dark);
  auto((RX[0]+RX[1])/2-.4,0,RZ[1]-2.6,-PI/2+.35,0,{burnt:1});
},
// 2: low heap; the tower's stub with one burnt car and a car shell on the ramp wedge
destroyed2(H){
  const {m,PI,face,block,broken,rubble,scorch,mesh,bb,shade}=H, {auto,flip}=kit(H);
  scorch(VX0,CF,VZ0,VZ1); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.4,m.slab); block(TX0,TX1,TZ0,TZ1,0,.4,m.slab);
  broken(flip(face('x',VX0)),VZ0,VZ1,s=>1.8); broken(face('z',VZ0+.5),VX0,VX1,s=>2.2-Math.max(0,s+6)*.1); broken(face('x',SX0+.3),SZ0,SZ1,s=>1.6);
  rubble(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,2.4,240); rubble(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,1.6,140);
  const L=[]; L.push([H.at(H.GEO(TX1-TX0,.35,TZ1-TZ0),(TX0+TX1)/2,TL-.4,(TZ0+TZ1)/2,.12,0,-.14),shade([120,116,110],.15)]); [[TX0,TZ0,4.6],[TX1,TZ0,3.9],[TX0,TZ1,4.2],[TX1,TZ1,3.6]].forEach(([x,z,h])=>bb(L,x-.3,x+.3,0,h,z-.3,z+.3,[56,58,60])); mesh(L);
  auto((TX0+TX1)/2+.9,.4,(TZ0+TZ1)/2,.2,0,{burnt:1}); rubble(TX0,TX1,TZ0,TZ1,1.4,40);
  H.frustum([[RX[0],RZ[0]+.5],[RX[1],RZ[0]+.5],[RX[1],RZ[1]],[RX[0],RZ[1]]],[[RX[0]+.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.6],[RX[0]+.1,RZ[0]+.6]],0,1.6,m.dark);
  auto((RX[0]+RX[1])/2-.4,0,RZ[1]-2.6,-PI/2+.35,0,{burnt:1});
}});
}
