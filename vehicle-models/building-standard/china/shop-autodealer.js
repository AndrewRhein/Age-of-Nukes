// Chinese car dealership (cn-shop-autodealer), 4 × 4 tiles: the counterpart of the Car Dealership on the same plan.
// Kept: the double-height glass showroom with cars on the floor, the glass car tower stacking one car per floor, the ramp holding a car up
// to the street, the solar-roofed service shop with four bay doors, a tall gate at the entrance.
// Chinese: a charcoal hip-and-gable tile roof on red columns over the showroom, a tiled gate frame (汽车, cars) for the entry portal, an
// upswept tiled cap on the car tower, a tiled eave round the service shop, 修车 (car repairs) and 展厅 (showroom) signs.
{
// ---------- shared by every state (metres) ----------
const SX0=-1, SX1=14, SZ0=-8, SZ1=9, SE=9.0, SG=6.6, CF=16, CZ=10.4;     // showroom box, roof at the back wall, glass head, canopy front and side
const RK=0, roofY=x=>SE;                                                  // head of the showroom walls
const TX0=6.4, TX1=14.4, TZ0=-16, TZ1=-8, TL=3.3, TN=7, TC=3.3;         // car tower plan, level height, levels, crown height
const TE=TL*TN;                                                           // top of the last level
const VX0=-18, VX1=SX0, VZ0=-15, VZ1=11.2, VE=7.6;                       // service shop
const AX1=TX0, AZ0=-15, AZ1=SZ0, AE=6.0;                                 // parts store annex behind the tower
const PZ=[-4.6,.2], PH=14.2, PD=1.6;                                     // entry portal: span (z), height, projection
const PS=PH-3.3;                                                         // portal arch springs here
const RX=[14.7,17.3], RZ=[1.6,9.6], RH=[2.7,.35];                        // display ramp: x span, z span, height at each z end
const SILVER=[[230,215,182],[221,205,170],[237,224,194],[213,196,161]], CLADG=[[150,166,156],[162,177,167],[139,155,146],[170,184,175]], RDC=[124,34,27];
const W=[236,238,236], DK=[44,48,52], LT=[255,226,160], YEL=[224,170,40];
// every tiled roof, shared by all states
const roofs=CK=>{ const g={cols:CK.GREY_TILE}; return {
  show:{x0:SX0,x1:SX1-.4,z0:SZ0+.9,z1:SZ1+.2,y:SE-.3,h:4.0,over:.95,lift:1.0,flare:.25,tg:.45,kind:'hipgable',ax:'z',tw:.95,th:1.0,...g},
  tower:{x0:TX0-.2,x1:TX1+.2,z0:TZ0-.2,z1:TZ1+.2,y:TE+TC,h:2.7,over:.85,lift:1.0,flare:.3,kind:'hip',ax:'x',ins:4.2,tw:.85,th:.9,...g},
  shop:{x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VE-.3,h:.95,run:.55,over:.5,lift:.7,flare:.12,kind:'skirt',tw:.85,th:.8,...g}}; };
const GP=SX1+.95, GH=7.7, gate=(H,o={})=>CN(H).paifang(H.face('x',GP),PZ[0]-.7,PZ[1]+.7,GH,{d:1.0,text:'汽车',cols:CN(H).GREY_TILE,over:.75,rh:1.1,r:.42,...o});
const POSTS=[[SX1+.15,SZ1+.35],[SX1+.15,SZ0+1.0],[SX1+.15,(PZ[1]+SZ1)/2+.6],[SX0+.4,SZ1+.35],[6.4,SZ1+.35]], posts2=(CK,sel=[0,1,2,3,4],h=SE-.35)=>CK.pillars(sel.map(i=>POSTS[i]),0,h,.27);
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
const DECK=m=>DECK.q||(DECK.q=m.W(0x63676c,{t:'deckM',gain:1.05}));
const CARS=[0xb8261c,0xe8e8e4,0x1d2226,0x9aa4aa,0x22508c,0xd8a020,0x2f6a4c,0x7a1e24];

const kit=H=>{ const {THREE,m,PI,R,J,cy,at,bg,shade,pick,mesh,GEO,bb,face,skin,add,merge,group,frustum,glaze}=H, CK=CN(H);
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
  const silver=(F,s0,s1,y0,y1,o={})=>skin(F,s0,s1,y0,y1,{tw:1.5,th:1.0,cols:SILVER,mt:m.any,...o});
  const conc=(F,s0,s1,y0,y1,o={})=>CK.brick(F,s0,s1,y0,y1,{len:.95,h:.42,...o});
  // ramp deck height along z
  const rampY=z=>RH[0]+(RH[1]-RH[0])*(z-RZ[0])/(RZ[1]-RZ[0]);
  return {flip,clear,auto,word,carSign,clad,silver,conc,rampY};
};

registerBuilding({ id:'cn-shop-autodealer', name:'Chinese Car Dealership', role:'Glass showroom with a car tower and display ramp · 4 × 4 tiles', dist:96, ty:9.5, seed:122,
build(H){
  const {m,PI,THREE,add,cy,at,bg,shade,pick,mesh,GEO,bb,bx,face,skin,block,flat,glaze,trim,posts,unit,pipe,shutter,hazard,STEEL,CONC}=H, {flip,clear,auto,word,carSign,clad,silver,conc,rampY}=kit(H), CK=CN(H), RF=roofs(CK);
  // ---------- service shop: grey panels, four bay doors on the street side ----------
  { const FZ=face('z',VZ1), FX=face('x',VX1), BK=flip(face('x',VX0)), NZ=flip(face('z',VZ0)), DOORS=[-16.6,-12.6,-8.6,-4.6];
    block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); const dk=CK.tileroof(RF.shop), y=dk.top; bx(dk.x0-.3,dk.x1+.3,y-.02,y+.04,dk.z0-.3,dk.z1+.3,DECK(m)); CK.roofsign(face('z',dk.z1-.2),-9.6,y,'修车',{size:2.1});
    const holes=DOORS.map(a=>[a,a+3.2,0,4.6]); conc(FZ,VX0+.1,VX1-.1,.05,1.5,{holes}); clad(FZ,VX0+.1,VX1-.1,1.5,VE-.1,{holes:[...holes,[-17.6,-1.6,5.4,6.6]]});
    clad(BK,VZ0+.1,VZ1-.1,1.5,VE-.1); conc(BK,VZ0+.1,VZ1-.1,.05,1.5); clad(NZ,VX0+.1,VX1-.1,1.5,VE-.1); conc(NZ,VX0+.1,VX1-.1,.05,1.5); clad(FX,SZ1,VZ1-.1,.05,VE-.1);
    DOORS.forEach((a,i)=>{ shutter(FZ,a,a+3.2,.1,4.6,[204,208,210]); glaze(FZ,a+.1,a+3.1,2.7,3.5,4,1,{warm:.3,d:.3,fr:0}); hazard(FZ,a-.35,a,0,4.7,0,.45,1); hazard(FZ,a+3.2,a+3.55,0,4.7,0,.45,1); FZ.bx(a-.5,a+3.7,4.6,5.0,0,.7,m.steel);
      const L=[],Q=[]; FZ.bb(L,a+1.1,a+2.1,5.15,5.5,0,.32,[140,40,30]); for(let k=0;k<=i;k++) FZ.bb(Q,a+1.25+k*.22,a+1.37+k*.22,5.2,5.45,.32,.38,[240,244,244]); mesh(L); mesh(Q); });
    CK.latwin(FZ,-17.4,-1.8,5.55,6.45,{nx:14,ny:1,warm:.3});
    { const L=[],Q=[]; [-17.95,-1.05].forEach(x=>FZ.bb(L,x-.2,x+.2,0,VE,0,.36,W)); [-14.6,-6.6].forEach(x=>pipe(L,[[x,VE-.3,VZ1+.3],[x,.2,VZ1+.3]],.13,W)); DOORS.forEach(a=>{ FZ.bb(L,a+1.2,a+2.0,5.9,6.0,.0,.0,DK); }); [-10.6,-2.6].forEach(s=>{ FZ.bb(L,s-.35,s+.35,4.75,4.95,0,.8,DK); FZ.bb(Q,s-.28,s+.28,4.65,4.75,.1,.75,LT); }); mesh(L); mesh(Q,m.sign); }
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
    block(SX0,SX1,SZ0,SZ1,SG+.2,SE-.1,m.inW);
    clear(FX,SZ0+.3,PZ[0]-.2,.4,SG,3,2); clear(FX,PZ[1]+.2,SZ1-.3,.4,SG,5,2); clear(FZ,SX0+.4,SX1-.3,.4,SG,8,2);
    CK.latwin(FX,SZ0+.3,SZ1-.3,SG+.55,SE-.55,{nx:14,ny:1,warm:.3}); CK.latwin(FZ,SX0+.4,SX1-.3,SG+.55,SE-.55,{nx:12,ny:1,warm:.3});
    skin(flip(face('z',SZ0)),SX0+.1,TX0,.05,roofY(TX0),{tw:1.25,th:1.7,cols:CLADG,top:x=>roofY(x)-.2}); block(SX0,TX0,SZ0,SZ0+.3,0,SE,m.slab);
    { const L=[]; CK.painted(L,FX,SZ0,SZ1,SG+.02,SG+.42,0,.4); CK.painted(L,FZ,SX0,SX1,SG+.02,SG+.42,0,.4); mesh(L); }
    CK.tileroof(RF.show); posts2(CK); CK.lanterns(face('x',SX1+.3),[-6.0,3.4],5.6,{r:.46,d:.7}); CK.vsign(face('z',SZ1+.62),-.4,6.4,'展厅',{size:1.3});
    // cars on the floor
    auto(10.2,.42,4.6,.5,CARS[0]); auto(4.2,.42,5.2,-.2,CARS[4],{suv:1}); auto(6.6,.42,-4.4,.15,CARS[1]); auto(11.0,.42,-1.2,-.6,CARS[2],{suv:1}); }
  // ---------- entry gate: tiled frame on red posts ----------
  { gate(H);
    clear(face('x',SX1+.1),PZ[0],PZ[1],3.4,SG,3,1); glaze(face('x',SX1+.1),PZ[0]+.6,PZ[1]-.6,.4,3.3,4,1,{warm:.4,fr:0}); { const L=[]; face('x',SX1+.1).bb(L,PZ[0],PZ[1],3.3,3.5,0,.3,W); face('x',SX1+.1).bb(L,PZ[0],PZ[0]+.6,.35,3.3,0,.3,W); face('x',SX1+.1).bb(L,PZ[1]-.6,PZ[1],.35,3.3,0,.3,W); bb(L,SX1,SX1+2.6,0,.16,PZ[0]-.4,PZ[1]+.4,[190,188,182]); mesh(L); } }
  // ---------- car tower: glass box, one car per level, crown with letters ----------
  { const FX=face('x',TX1), FZ=face('z',TZ1), BK=flip(face('x',TX0)), NZ=flip(face('z',TZ0)), L=[],K=[];
    block(TX0,TX1,TZ0,TZ1,0,.4,m.slab);
    for(let i=0;i<=TN;i++){ const y=i*TL; bb(L,TX0,TX1,y+.2,y+.55,TZ0,TZ1,[120,124,128]); bb(L,TX0-.05,TX1+.05,y+.3,y+.55,TZ0-.05,TZ1+.05,[214,218,220]); }
    [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,TE+TC,z-.3,z+.3,RDC));
    // central lift guides and shaft behind the cars
    bb(L,TX0+.5,TX0+2.0,.4,TE,TZ0+2.2,TZ1-2.2,[150,156,160]); [-1,1].forEach(o=>bb(L,TX0+2.0,TX0+2.2,.4,TE,(TZ0+TZ1)/2+o*1.6-.1,(TZ0+TZ1)/2+o*1.6+.1,YEL));
    mesh(L);
    { const Q=[]; for(let i=1;i<=TN;i++) [-2.2,0,2.2].forEach(o=>bb(Q,TX0+2.6,TX1-.6,i*TL+.05,i*TL+.2,(TZ0+TZ1)/2+o-.15,(TZ0+TZ1)/2+o+.15,[255,236,196])); mesh(Q,m.sign); }
    for(let i=0;i<TN;i++){ const y=i*TL+.55; auto((TX0+TX1)/2+.9,y,(TZ0+TZ1)/2,(i%2?.06:-.06)+PI*0,CARS[(i+1)%CARS.length],{suv:i%3===1}); }
    [[FX,TZ0+.3,TZ1-.3],[FZ,TX0+.3,TX1-.3]].forEach(([F,a,b])=>{ for(let i=0;i<TN;i++) clear(F,a,b,i*TL+.55,(i+1)*TL+.2,4,1,{mull:[60,66,72]}); });
    [[BK,TZ0+.3,TZ1-.3],[NZ,TX0+.3,TX1-.3]].forEach(([F,a,b])=>{ for(let i=0;i<TN;i++) glaze(F,a,b,i*TL+.55,(i+1)*TL+.2,4,1,{warm:.1,fr:0}); });
    // crown: silver box, letter board, beacon
    const cy0=TE+.2,cy1=TE+TC; block(TX0-.2,TX1+.2,TZ0-.2,TZ1+.2,cy0,cy1,m.slab); [[FX,TZ0-.2,TZ1+.2],[FZ,TX0-.2,TX1+.2],[BK,TZ0-.2,TZ1+.2],[NZ,TX0-.2,TX1+.2]].forEach(([F,a,b])=>silver(F===FX||F===FZ?face(F.ax,F.p+.2):flip(face(F.ax,F.p-.2)),a+.05,b-.05,cy0+.05,cy1-.05));
    { const F=face('x',TX1+.2); CK.hsign(F,(TZ0+TZ1)/2,cy0+.98,'汽车',{size:1.42}); }
    { const F=face('z',TZ1+.2),L2=[]; F.bb(L2,TX0+1,TX1-1,cy0+.1,cy0+1.95,0,.3,RDC); mesh(L2); const G=[]; carSign(F,(TX0+TX1)/2,cy0+.35,.95,G); mesh(G,m.sign); }
    CK.tileroof(RF.tower); }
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
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL}=H, CK=CN(H); posts2(CK,[0,1,2,3,4],1.8);
  block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab); block(AX1-8,AX1,AZ0,AZ1,0,.4,m.slab);
  steelframe(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,VE,{nx:4,nz:4,floors:1,upto:.14,brace:0}); steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TE,{nx:1,nz:1,floors:TN,upto:.13,brace:0});
  const L=[]; for(let k=0;k<3;k++) for(let j=0;j<3;j++) bb(L,-14,-4,.4+k*.38,.75+k*.38,-6+j*.7,-5.55+j*.7,shade(pick(PRIMER),.2));
  for(let k=0;k<5;k++) bb(L,2,8,.35+k*.12,.45+k*.12,2,4.4,shade([150,196,200],.2)); for(let k=0;k<6;k++) bb(L,-14,-8,.4+k*.14,.52+k*.14,4,6,shade([196,200,202],.2));
  [[SX1+.3,SZ1+.3],[SX1+.3,SZ0-.3],[VX0-.3,VZ1+.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL)); [[4,-4],[6.4,-4],[4,-1.6]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,.35,.53,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.53+j*.36,.86+j*.36,z-.85,z+.85,shade(pick(CK.GREY_TILE),.22)); }); mesh(L); siteboard(11,5,.35);
},
// 2: every frame up; the tower already stands to full height
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,mesh,bb,shade,pick,PRIMER}=H, CK=CN(H), RF=roofs(CK), {conc}=kit(H), P=()=>shade(pick(PRIMER),.2);
  block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab); block(AX1-8,AX1,AZ0,AZ1,0,.4,m.slab);
  steelframe(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,VE,{nx:4,nz:4,floors:1}); steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:3,nz:3,floors:2}); steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TE+TC,{nx:1,nz:1,floors:TN+1});
  const L=[]; for(let i=1;i<=TN;i++) bb(L,TX0+.3,TX1-.3,i*TL+.1,i*TL+.4,TZ0+.3,TZ1-.3,[176,176,170]); bb(L,SX0+.3,SX1-.3,SG,SG+.3,SZ0+.3,SZ1-.3,[176,176,170]); mesh(L);
  conc(face('z',VZ1),VX0+.1,VX1-.1,.05,1.5); CK.roofframe({...RF.show}); posts2(CK); CK.roofframe({...RF.tower}); CK.roofframe({...RF.shop,deck:0,wood:0}); scaffold(face('x',TX1),TZ0+.2,TZ1-.2,TE-2); siteboard(16,3.6,0);
},
// 3: shop and showroom closed in, glass going in, tower glazed half way, crown missing
build3(H){
  const {m,PI,face,block,flat,steelframe,siteboard,scaffold,mesh,bb,shade,pick,PRIMER,glaze,trim,shutter,STEEL}=H, {flip,clear,clad,conc,silver,auto}=kit(H), CK=CN(H), RF=roofs(CK);
  const FZ=face('z',VZ1); block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); CK.roofframe({...RF.shop,part:.6}); conc(FZ,VX0+.1,VX1-.1,.05,1.5,{holes:[[-16.6,-1.4,0,4.6]]}); clad(FZ,VX0+.1,-8,1.5,VE-.1,{holes:[[-16.6,-8,0,4.6]]}); FZ.bx(-8,VX1,1.5,VE-.3,-.3,.02,m.black);
  [-16.6,-12.6].forEach(a=>shutter(FZ,a,a+3.2,.1,4.6,[204,208,210])); clad(flip(face('x',VX0)),VZ0+.1,VZ1-.1,.05,VE-.1); 
  block(AX1-8,AX1,AZ0,AZ1,0,AE,m.slab); flat(VX1,AX1,AZ0,AZ1,AE,{p:.6});
  // showroom: roof on, glass only on the street end
  block(SX0,SX1,SZ0,SZ1,0,.42,m.slab); block(SX0,SX0+.3,SZ0,SZ1,.35,SE,m.slab); steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:3,nz:3,floors:2,brace:0,cols:[[92,102,110],[78,88,96]]}); block(SX0,SX1,SZ0,SZ1,SG+.2,SE,m.inW);
  CK.roofframe({...RF.show,part:.5}); posts2(CK);
  clear(face('x',SX1),SZ0+.3,.2,.4,SG,4,2); CK.latwin(face('x',SX1),SZ0+.3,.2,SG+.55,SE-.55,{nx:7,ny:1,warm:.05});
  { const Q=[]; CK.pillars([PZ[0]-.7,PZ[1]+.7].map(z=>[GP+.5,z]),0,GH+.8,.42); CK.painted(Q,face('x',GP+.1),PZ[0]-.7,PZ[1]+.7,GH,GH+.8,0,.8); mesh(Q); }
  auto(6.6,.42,-4.4,.15,CARS[1]);
  // tower: levels and frame, glass up to level four, top open, no crown
  const L=[]; block(TX0,TX1,TZ0,TZ1,0,.4,m.slab); for(let i=0;i<=TN;i++) bb(L,TX0,TX1,i*TL+.2,i*TL+.55,TZ0,TZ1,[206,208,206]); [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,TE+TC,z-.3,z+.3,RDC)); CK.roofframe({...RF.tower}); bb(L,TX0+.5,TX0+2.0,.4,TE,TZ0+2.2,TZ1-2.2,[150,156,160]); mesh(L);
  [[face('x',TX1),TZ0+.3,TZ1-.3],[face('z',TZ1),TX0+.3,TX1-.3]].forEach(([F,a,b])=>{ for(let i=0;i<4;i++) clear(F,a,b,i*TL+.55,(i+1)*TL+.2,4,1,{mull:[180,186,190]}); });
  siteboard(16,3.6,0);
  // crown ring beam
  const C=[]; bb(C,TX0+.3,TX1-.3,TE+.6,TE+1.0,TZ0+.3,TZ1-.3,shade(PRIMER[0],.2)); mesh(C); clean(H);
},
// 1: glass blown out, showroom roof down at one end, tower top fallen, cars burnt
destroyed1(H){
  const {m,PI,face,block,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,flat,glaze}=H, CK=CN(H), RF=roofs(CK), {flip,auto,clad}=kit(H);
  scorch(VX0,CF,VZ0,VZ1); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.42,m.slab); block(TX0,TX1,TZ0,TZ1,0,.4,m.slab);
  // service shop: ragged walls, one door still in its frame
  broken(face('z',VZ1),VX0,VX1,s=>s<-12?6.4:s<-6?3.0+Math.sin(s)*1.2:5.2); broken(flip(face('x',VX0)),VZ0,VZ1,s=>5.6); broken(face('z',VZ0+.5),VX0,VX1,s=>6.2-Math.abs(s+9)*.2); broken(face('x',VX1),SZ1,VZ1,s=>4.6);
  steelframe(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,VE,{nx:4,nz:4,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0}); trim(face('z',VZ1),-18,-13,5.2,.3);
  // showroom: frame bent, roof slab dropped on the +Z side, two burnt cars
  const L=[]; [[SX1,SZ0+.3,9.0],[SX1,SZ1-.3,5.4],[SX0+.3,SZ1-.3,6.2],[SX1,-2,7.4]].forEach(([x,z,h])=>bb(L,x-.2,x+.2,.4,h,z-.2,z+.2,[64,60,58])); 
  for(let i=0;i<9;i++){ const z=SZ0+.4+i*2.0,h=i<4?SG-(i%2)*1.8:1.2+(i%3)*1.1; bb(L,SX1-.1,SX1+.12,.4,h,z-.09,z+.09,[40,40,42]); } bb(L,SX1-.1,SX1+.12,SG-.1,SG+.2,SZ0,-1.2,[40,40,42]); mesh(L);
  broken(face('x',SX0+.3),SZ0,SZ1,z=>z<0?7.4-Math.abs(z+4)*.3:3.2+Math.sin(z)*1.2,{cols:[[120,92,68],[96,74,56],[80,64,52],[110,104,98]],w:.9});
  // wing roof: the -Z half still up and scorched, the +Z half folded down onto the floor
  CK.brokenroof({...RF.show,x0:-.4,x1:13,z0:-6.6,z1:1.6,y:7.2,h:3.6,sag:1.2,keep:.6,drop:7}); posts2(CK,[1],7.6);
  CK.brokenroof({...RF.show,x0:.4,x1:12.4,z0:2.6,z1:9,y:3.0,h:2.4,sag:1.3,keep:.55,drop:2.8}); posts2(CK,[0,4],3.8); CK.brokenroof({...RF.shop,x0:-17.4,x1:-1.6,z0:-14.4,z1:10.6,y:6.0,sag:.6,keep:.45,drop:5.8}); CK.brokenroof({...RF.tower,x0:.2,x1:5.4,z0:-14.2,z1:-9.4,ins:2.4,y:1.8,h:2.2,over:.7,sag:.6,keep:.65,drop:1.7}); CK.tilefall(SX1+.3,RX[0]+.8,-7,9,50,CK.GREY_TILE);
  auto(6.6,.42,-4.4,.25,0,{burnt:1}); auto(10.6,.42,4.2,.9,0,{burnt:1});
  // tower: four levels left with burnt cars, upper frame snapped and leaning
  const T=[]; for(let i=0;i<=4;i++) bb(T,TX0,TX1,i*TL+.2,i*TL+.55,TZ0,TZ1,shade([150,146,140],.15)); [[TX0,TZ0,TE*.75],[TX1,TZ0,TE*.62],[TX0,TZ1,TE*.55],[TX1,TZ1,4*TL+.5]].forEach(([x,z,h])=>bb(T,x-.3,x+.3,0,h,z-.3,z+.3,[56,58,60]));
  for(let k=0;k<3;k++) T.push([H.at(H.GEO(TX1-TX0,.35,TZ1-TZ0),(TX0+TX1)/2-.4*k,4*TL+1.6+k*1.4,(TZ0+TZ1)/2,0,0,.28+k*.12),shade([130,126,120],.2)]);
  T.push([bg([TX1,4*TL+.5,TZ1],[TX1-1.6,TE*.7,TZ1-.4],.3,.3,4),[56,58,60]]); mesh(T);
  for(let i=0;i<4;i++) auto((TX0+TX1)/2+.9,i*TL+.55,(TZ0+TZ1)/2,.1*i,0,{burnt:1});
  glaze(flip(face('x',TX0)),TZ0+.3,TZ1-.3,.55,2*TL,4,2,{warm:0,fr:0});
  // portal: one leg and part of the lintel left
  CK.pillars([[GP+.5,PZ[0]-.7]],0,6.4,.42); CK.pillars([[GP+.5,PZ[1]+.7]],0,2.6,.42); { const P=[]; P.push([H.at(H.GEO(.8,.8,5.2),SX1+2,.5,PZ[0]+2,.12,.5,0),[84,36,30]]); mesh(P); }
  rubble(VX0+.6,VX1-.6,VZ0+.6,VZ1-.6,3.2,170,{ember:.1}); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,2.0,90,{ember:.08});
  // ramp still standing, car slid off and burnt at its foot
  H.frustum([[RX[0],RZ[0]+.5],[RX[1],RZ[0]+.5],[RX[1],RZ[1]],[RX[0],RZ[1]]],[[RX[0]+.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.6],[RX[0]+.1,RZ[0]+.6]],0,RH[0]-.4,m.dark);
  auto((RX[0]+RX[1])/2-.4,0,RZ[1]-2.6,-PI/2+.35,0,{burnt:1}); clean(H);
},
// 2: low heap; the tower's stub with one burnt car and a car shell on the ramp wedge
destroyed2(H){
  const {m,PI,face,block,broken,rubble,scorch,mesh,bb,shade}=H, CK=CN(H), RF=roofs(CK), {auto,flip}=kit(H); CK.brokenroof({...RF.show,x0:1.4,x1:11.4,z0:-5,z1:4,y:1.0,h:2.4,sag:1.2,keep:.5,drop:.8}); CK.tilefall(SX0,SX1,SZ0,SZ1,130,CK.GREY_TILE,1.4); CK.tilefall(VX0,VX1,VZ1-3,VZ1,50,CK.GREY_TILE,.8);
  scorch(VX0,CF,VZ0,VZ1); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(SX0,SX1,SZ0,SZ1,0,.4,m.slab); block(TX0,TX1,TZ0,TZ1,0,.4,m.slab);
  broken(flip(face('x',VX0)),VZ0,VZ1,s=>1.8); broken(face('z',VZ0+.5),VX0,VX1,s=>2.2-Math.max(0,s+6)*.1); broken(face('x',SX0+.3),SZ0,SZ1,s=>1.6);
  rubble(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,2.4,240); rubble(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,1.6,140);
  const L=[]; L.push([H.at(H.GEO(TX1-TX0,.35,TZ1-TZ0),(TX0+TX1)/2,TL-.4,(TZ0+TZ1)/2,.12,0,-.14),shade([120,116,110],.15)]); [[TX0,TZ0,4.6],[TX1,TZ0,3.9],[TX0,TZ1,4.2],[TX1,TZ1,3.6]].forEach(([x,z,h])=>bb(L,x-.3,x+.3,0,h,z-.3,z+.3,[56,58,60])); mesh(L);
  auto((TX0+TX1)/2+.9,.4,(TZ0+TZ1)/2,.2,0,{burnt:1}); rubble(TX0,TX1,TZ0,TZ1,1.4,40);
  H.frustum([[RX[0],RZ[0]+.5],[RX[1],RZ[0]+.5],[RX[1],RZ[1]],[RX[0],RZ[1]]],[[RX[0]+.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.5],[RX[1]-.1,RZ[0]+.6],[RX[0]+.1,RZ[0]+.6]],0,1.6,m.dark);
  auto((RX[0]+RX[1])/2-.4,0,RZ[1]-2.6,-PI/2+.35,0,{burnt:1}); clean(H);
}});
}
