// Chinese hospital (cn-hospital), 3 × 3 tiles: the same plan as `hospital`. Kept: tall ward block with the raised helipad and the
// green plus, low emergency wing with the ambulance bay, glass entrance hall, grey plant block with flues and an oxygen tank.
// Chinese: grey-green tiled eaves with upturned corners round the ward and the emergency wing, a small pavilion roof on the lift core,
// a tiled ambulance porch on red columns (急诊), a gate frame at the hall doors, cream panels, tall 医院 signs, solar water heaters.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const WX0=-15, WX1=-1, WZ0=-15, WZ1=7, WH=31;                 // ward block
const FL=[10,14.2,18.4,22.6,26.8];                             // ward floor levels above the podium
const EX0=-1, EX1=9, EZ0=-6.5, EZ1=15, EH=10;                  // emergency wing
const CX1=14.7, CZ0=-5.2, CZ1=8.0, CH=6.0;                     // ambulance porch: walls line, eave height
const PX0=-1, PX1=12, PZ0=-15, PZ1=-6.5, PH=14;                // plant block
const AX0=-15, AX1=-1, AZ0=7, AZ1=13.6, AH=9;                    // entrance hall
const HPX=-8.2, HPZ=-4.2, HPR=6.2, RY=WH+1.4, HPY=WH+3.2;                 // helipad: centre, radius, roof deck and pad height
const LX0=-5.4, LX1=-1.2, LZ0=2.6, LZ1=6.8, LH=WH+6.6;         // lift and stair core, tallest mass
const OXX=14.1, OXZ=-11.6;                                     // liquid oxygen tank

const SB=6.4;                                                  // blank end bay of the ward faces, for the plus and the upright sign
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  ward:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WH,h:1.4,run:1.2,over:.75,flare:.15,lift:1.0,kind:'skirt',...g},
  core:{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LH,h:2.6,over:1.0,lift:.75,kind:'hip',tw:.8,th:.8,...g},
  er:{x0:EX0,x1:EX1,z0:EZ0,z1:EZ1,y:EH,h:1.3,run:1.3,over:.8,flare:.15,lift:.8,kind:'skirt',...g},
  porch:{x0:EX1+.3,x1:CX1,z0:CZ0,z1:CZ1,y:CH,h:2.5,over:.85,lift:.7,tg:.42,ins:2,kind:'hipgable',ax:'z',tw:.85,th:.85,...g}}; };

const WHITE=[[230,220,197],[237,228,207],[222,211,187],[242,235,217],[233,224,203]], FRAME=[84,112,97], BAND=[158,176,162], PIER=[244,238,222];
const GREEN=[46,156,98], WT=[236,240,240], DK=[52,60,66], LT=[255,226,160];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

registerBuilding({ id:'cn-hospital', name:'Chinese Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes blue
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const CK=CN(H), RF=roofs(CK), CONC=CK.GREYBRICK, RD=CK.RED[0], skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{cols:CK.GREYSHEET,...o});
  const {STEEL,THREE,add,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,pipe,silo,stack,YEL,BLU,c8,drum,tufts,wheels,place,stairs}=H;
  const panels={tw:2.1,th:1.4,cols:WHITE,mt:m.any}, conc={tw:1.25,th:.62,cols:CONC,mt:m.any};
  const plus=(F,c,y,s,d=.3)=>{ const L=[],G=[]; F.bb(L,c-s/2,c+s/2,y-s/2,y+s/2,d,d+.2,WT); F.bb(L,c-s/2-.15,c+s/2+.15,y-s/2-.15,y+s/2+.15,d-.05,d+.12,[160,168,170]); mesh(L); const a=s*.17,b=s*.4; F.bb(G,c-a,c+a,y-b,y+b,d+.2,d+.34,GREEN); F.bb(G,c-b,c+b,y-a,y+a,d+.2,d+.34,GREEN); mesh(G,m.sign); };
  const L=[],Q=[];   // trims and lamps, merged at the end
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- ward block: cream panels, window bays between pale piers, grey-green frames, a blank sign bay on each street face ----------
  { block(WX0,WX1,WZ0,WZ1,0,WH,m.slab);
    const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0));
    // window floors, stopping short of the sign bay
    const rib=(F,s0,s1,y0,cut)=>{ const holes=[]; FL.forEach(y=>{ if(y<y0-.1) return; const a=cut&&y>=cut[2]?cut[1]:s0+.6, b=s1-.6; glaze(F,a,b,y+1.3,y+3.4,Math.round((b-a)/1.25),1,{warm:.14,fr:0}); F.bb(L,a-.1,b+.1,y+3.4,y+3.65,0,.46,shade(FRAME,.12)); F.bb(L,a-.15,b+.15,y+1.05,y+1.3,0,.55,PIER); holes.push([a,b,y+1.0,y+3.7]); }); skin(F,s0+.05,s1-.05,y0,WH-.05,{...panels,holes}); };
    rib(FX,WZ0,WZ1,EH,[WZ0+.6,WZ0+SB,0]);          // sunlit face: sign bay at the -Z end
    rib(FZ,WX0,WX1,AH,[WX0+.6,WX0+SB,0]);          // shaded face: same, at the -X end
    [[BX,WZ0,WZ1],[BZ,WX0,WX1]].forEach(([F,a,b])=>{ [1.2,5.8].forEach(y=>glaze(F,a+1,b-1,y,y+2.2,Math.round((b-a-2)/1.25),1,{warm:.1})); });
    { const hb=(a,b)=>[[a+1,b-1,.9,3.7],[a+1,b-1,5.5,8.3]]; const holes=[]; FL.forEach(y=>{ glaze(BX,WZ0+.6,WZ1-.6,y+1.3,y+3.4,17,1,{warm:.14}); holes.push([WZ0+.6,WZ1-.6,y+1,y+3.7]); }); skin(BX,WZ0+.05,WZ1-.05,.05,WH-.05,{...panels,holes:[...holes,...hb(WZ0,WZ1)]});
      const hz=[]; FL.forEach(y=>{ glaze(BZ,WX0+.6,WX1-.6,y+1.3,y+3.4,11,1,{warm:.14}); hz.push([WX0+.6,WX1-.6,y+1,y+3.7]); }); skin(BZ,WX0+.05,WX1-.05,.05,WH-.05,{...panels,holes:[...hz,...hb(WX0,WX1)]}); }
    plus(FX,WZ0+3.3,26.7,5.0); plus(FZ,WX0+3.3,26.7,5.0); CK.vsign(FX,WZ0+3.3,23.6,'医院',{size:2.7}); CK.vsign(FZ,WX0+3.3,23.6,'医院',{size:2.7});
    // pale piers between the window bays, thin green-grey mullions, tile-green floor bands
    [[FX,WZ0+SB-.2,WZ1-.3,PH],[FZ,WX0+SB-.2,WX1-.3,AH]].forEach(([F,a,b,y0])=>{ const n=Math.round((b-a)/2.6); for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; F.bb(L,s-.32,s+.32,y0,WH-.6,0,.7,shade(PIER,.05)); if(i<n) FL.forEach(y=>{ if(y>y0-1) F.bb(L,s+(b-a)/n/2-.09,s+(b-a)/n/2+.09,y+1.3,y+3.4,.05,.36,shade(FRAME,.12)); }); }
      FL.forEach(y=>{ if(y>y0-.5) for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.34,a+(b-a)*(i+1)/n-.34,y-.35,y+.35,.05,.3,shade(BAND,.14)); }); });
    // roof: a tiled eave all round the flat deck, team strip along it
    const y=CK.tileroof(RF.ward).top;
    // corner trims and downpipes
    FX.bb(L,WZ1-.35,WZ1+.25,PH,WH-.3,0,.4,PIER); FX.bb(L,WZ0-.25,WZ0+.35,PH,WH-.3,0,.4,PIER); FZ.bb(L,WX0-.2,WX0+.35,.2,WH-.3,0,.4,PIER);
    pipe(L,[[WX1+.4,WH,-6.2],[WX1+.4,EH+.2,-6.2]],.14,WT); 
    // roof plant at the far corner, ladder up the core
    unit(-12.0,y,-12.0,3.0,1.2,3.0,2); unit(-3.8,y,-12.2,2.4,1.2,2.4);
  }

  // ---------- helipad: raised round deck on a steel table above the ward roof ----------
  { const D=[],n=20,rows=3; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t0=i/n*2*PI, r0=j*HPR/rows+.05, r1=(j+1)*HPR/rows-.05; const g=new THREE.CylinderGeometry(r1,r1,.22,2,1,false,t0+.01,2*PI/n-.02); if(r0>.1){ const h=new THREE.RingGeometry(r0,r1,2,1,t0+.01,2*PI/n-.02); } D.push([at(g,HPX,HPY,HPZ),shade([96,104,108],.2)]); } mesh(D);
    add(cy(HPR+.15,HPR+.15,.5,32),m.dark,HPX,HPY-.32,HPZ);
    // markings: white touchdown ring and a plain H
    const M=[]; for(let i=0;i<24;i++){ const t=(i+.5)/24*2*PI; M.push([at(GEO(1.3,.06,.36),HPX+Math.sin(t)*(HPR-1.3),HPY+.14,HPZ+Math.cos(t)*(HPR-1.3),0,t,0),[240,242,238]]); }
    [[-1.3,-1.0,-1.9,1.9],[1.0,1.3,-1.9,1.9],[-1.0,1.0,-.18,.18]].forEach(([a,b,c,d])=>M.push([at(GEO(b-a,.06,d-c),HPX+(c+d)/2,HPY+.15,HPZ+(a+b)/2),[240,242,238]]));
    mesh(M,m.sign);
    // perimeter lights and the sloped safety net
    for(let i=0;i<16;i++){ const t=i/16*2*PI; add(new THREE.SphereGeometry(.16,6,4),m.lamp,HPX+Math.sin(t)*(HPR+.1),HPY+.2,HPZ+Math.cos(t)*(HPR+.1)).name='padLamp'+(i%4); }
    const N=[]; for(let i=0;i<32;i++){ const t=(i+.5)/32*2*PI; N.push([at(GEO(1.18,.08,1.1),HPX+Math.sin(t)*(HPR+.55),HPY-.05,HPZ+Math.cos(t)*(HPR+.55),.28,t,0),shade([60,66,70],.2)]); } mesh(N);
    // table: legs and braces down to the ward roof
    const S=[]; [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2],[0,-5.2],[0,5.2],[-5.0,0],[5.2,0]].forEach(([a,b])=>{ S.push([bg([HPX+a,RY-.1,HPZ+b],[HPX+a,HPY-.5,HPZ+b],.22,.22,6),STEEL[1]]); }); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>{ S.push([bg([HPX+a,RY+.2,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.1,.1,4),STEEL[0]],[bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,RY+.2,HPZ+d],.1,.1,4),STEEL[0]]); }); mesh(S,m.beam);
    // ramp from the lift core to the deck
    const R=[]; bb(R,LX0+.2,LX1-.2,HPY-.2,HPY+.05,LZ0-3.4,LZ0,[120,126,130]); [LX0+.2,LX1-.2].forEach(x=>{ [.55,1.1].forEach(h=>R.push([bg([x,HPY+h,LZ0-3.2],[x,HPY+h,LZ0],.05,.05,4),YEL])); }); mesh(R);
    // windsock on its own mast at the far corner
    { const x=-13.3,z=-13.3; add(bg([x,RY-.1,z],[x,WH+7,z],.08,.08,6),m.steel); const W=[]; for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2+i*.0,0,0,-PI/2-.1),i%2?[240,240,236]:[226,104,40]]); } mesh(W); } }

  // ---------- lift and stair core: tallest mass, a small pavilion roof with a mast on it ----------
  { block(LX0,LX1,LZ0,LZ1,WH,LH,m.slab); const FX=face('x',LX1), FZ=face('z',LZ1); skin(FX,LZ0+.05,LZ1-.05,WH+.05,LH-.05,{...panels,holes:[[LZ0+.6,LZ1-.6,WH+3.1,WH+4.9]]}); skin(FZ,LX0+.05,LX1-.05,WH+.05,LH-.05,{...panels,holes:[[LX0+.6,LX1-.6,WH+3.0,WH+5.0]]}); skin(flip(face('x',LX0)),LZ0+.05,LZ1-.05,WH+.05,LH-.05,panels);
    CK.latwin(FX,LZ0+.8,LZ1-.8,WH+3.2,WH+4.8,{nx:3,ny:1}); const y=CK.tileroof(RF.core).top; CK.latwin(FZ,LX0+.8,LX1-.8,WH+3.2,WH+4.8,{nx:3,ny:1});
    // door onto the ramp
    const Fn=flip(face('z',LZ0)); Fn.bb(L,LX0+1,LX1-1,HPY,HPY+2.6,0,.2,[44,98,150]); { const x=(LX0+LX1)/2,z=(LZ0+LZ1)/2; add(bg([x,y,z],[x,44.4,z],.09,.05,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,x,44.5,z); } }

  // ---------- emergency wing: low cream block with a tiled eave, tiled ambulance porch on the sunlit side ----------
  { block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); const FX=face('x',EX1), FZ=face('z',EZ1);
    // sliding doors under the canopy, windows either side and above
    const door=[0,4.2];
    glaze(FX,door[0],door[1],.1,3.3,4,1,{warm:.45}); FX.bb(L,door[0]-.3,door[1]+.3,3.3,3.7,0,.4,WT);
    glaze(FX,-5.6,-1.2,1.2,3.4,4,1,{warm:.3}); glaze(FX,5.4,EZ1-.8,1.2,3.4,8,1,{warm:.2}); glaze(FX,EZ0+.8,EZ1-.8,6.4,8.6,17,1,{warm:.18});
    skin(FX,EZ0+.05,EZ1-.05,.05,EH-.05,{...panels,holes:[[door[0]-.3,door[1]+.3,0,3.7],[-5.6,-1.2,.9,3.7],[5.4,EZ1-.8,.9,3.7],[EZ0+.8,EZ1-.8,6.1,8.9]]});
    glaze(FZ,EX0+.8,EX1-.8,1.2,3.4,7,1,{warm:.2}); glaze(FZ,EX0+.8,EX1-.8,6.4,8.6,7,1,{warm:.2}); skin(FZ,EX0+.05,EX1-.05,.05,EH-.05,{...panels,holes:[[EX0+.8,EX1-.8,.9,3.7],[EX0+.8,EX1-.8,6.1,8.9]]});
    const y=CK.tileroof(RF.er).top;
    // floor bands, piers, green-grey frames, granite foot
    [[FX,EZ0,EZ1],[FZ,EX0,EX1]].forEach(([F,a,b])=>{ F.bb(L,a,b,4.6,5.4,0,.4,shade(BAND,.1)); const n=Math.round((b-a)/2.7); for(let i=0;i<=n;i++){ const s=Math.min(b-.35,Math.max(a+.35,a+(b-a)*i/n)); if(F===FX&&s>door[0]-.6&&s<door[1]+.6) { F.bb(L,s-.3,s+.3,5.4,EH-.6,0,.5,PIER); continue; } F.bb(L,s-.3,s+.3,0,EH-.6,0,.5,PIER); } F.bb(L,a+.4,b-.4,8.6,8.85,0,.42,FRAME); F.bb(L,a+.4,b-.4,6.1,6.35,0,.5,PIER); });
    pipe(L,[[EX1+.35,EH,EZ1-.5],[EX1+.35,.2,EZ1-.5]],.13,WT); pipe(L,[[EX0+.5,EH,EZ1+.35],[EX0+.5,.2,EZ1+.35]],.13,WT);
    lampAt(FX,EZ1-3,4.2); lampAt(FZ,EX1-3,4.2);
    // roof: skylight cells and two units
    { const G=[]; for(let i=0;i<3;i++) for(let j=0;j<6;j++) bb(G,EX0+1.8+i*1.3,EX0+2.95+i*1.3,y,y+.5,1.4+j*1.25,2.5+j*1.25,shade([96,142,150],.3)); mesh(G,m.pane); bb(L,EX0+1.6,EX0+6,y,y+.3,1.2,9.2,[150,152,150]); }
    unit(5.6,y,-3.2,2.6,1.3,3.0,2); unit(6.2,y,12.2,2.0,1.1,2.0); CK.solarheater(6.3,y,5.2,{n:4,w:2.0});
    // porch: tiled roof on red columns, painted beam, 急诊 (emergency) board, lamps under it
    { CK.tileroof(RF.porch); const zs=[CZ0+.5,(CZ0+CZ1)/2+4.0,(CZ0+CZ1)/2-3.3,CZ1-.5]; CK.pillars(zs.map(z=>[CX1-.5,z]),0,CH,.36); CK.pillars([[EX1+.75,CZ0+.5],[EX1+.75,CZ1-.5]],0,CH,.36);
      CK.painted(L,face('x',CX1-.75),CZ0+.2,CZ1-.2,CH-.85,CH-.1,0,.5); CK.painted(L,face('z',CZ1-.75),EX1,CX1-.4,CH-.85,CH-.1,0,.5);
      CK.hsign(face('x',CX1+.95),(CZ0+CZ1)/2,CH-.15,'急诊',{size:1.5});
      [CZ0+2.5,(CZ0+CZ1)/2+1.6,CZ1-2.5].forEach(z=>bx(EX1+1,CX1-1.5,CH-.42,CH-.1,z-.25,z+.25,m.lamp));
      // bay floor with yellow bay lines and a kerb
      const B=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(B,EX1+.05+i*1.2,EX1+1.2*(i+1)-.03,0,.12,CZ0-.3+j*2.3+.03,CZ0-.3+(j+1)*2.3-.03,shade([150,150,146],.2)); [CZ0+.3,1.4,CZ1-.3].forEach(z=>bb(B,EX1+.8,CX1-.4,.12,.15,z-.08,z+.08,YEL)); mesh(B); }
    // ambulance backed up to the doors
    { const A=[],x=13.0,z=2.1; bb(A,-3.0,-.1,.55,3.0,-1.15,1.15,[234,236,232]); bb(A,-.1,1.6,.55,2.2,-1.1,1.1,[234,236,232]); bb(A,.9,1.65,1.4,2.1,-1.0,1.0,[84,128,140]); bb(A,-3.05,1.7,1.1,1.5,-1.2,1.2,GREEN);  bb(A,-2.6,-1.7,1.6,2.6,1.16,1.2,[84,128,140]);
      for(let i=0;i<3;i++) bb(A,-3.0+i*.98,-2.12+i*.98,3.0,3.06,-1.1,1.1,[214,216,212]); bb(A,1.6,1.72,.7,1.0,-.9,.9,[230,220,180]); wheels(A,[[-2.2,-1.05],[-2.2,1.05],[.8,-1.05],[.8,1.05]],.5,.32); place(A,x,z,PI);
      // roof light bar on its own, lit and dark copies so the animation can flash it
      { const a=[],b=[]; bb(a,-2.2,-1.0,3.0,3.2,-.6,.6,[90,170,255]); bb(b,-2.2,-1.0,3.0,3.2,-.6,.6,[40,110,180]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } } }

  // ---------- entrance hall: glass box on the shaded side with red posts and a tiled gate frame at the doors ----------
  { block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); bx(AX0,AX0+.4,.3,AH,AZ0,AZ1,m.slab); skin(flip(face('x',AX0)),AZ0+.05,AZ1-.05,.3,AH-.05,panels); const FZ=face('z',AZ1);
    glaze(FZ,AX0+.4,AX1-.2,.4,AH-.6,12,3,{warm:.3,fr:0}); bx(AX0+.4,AX1-.2,.3,AH-.4,AZ1-.6,AZ1-.5,m.black);
    [AX0+.35,-12.2,-3.8,AX1-.35].forEach(s=>FZ.bb(L,s-.28,s+.28,0,AH-.6,0,.45,shade(RD,.1))); [-10.4,-8,-5.6].forEach(s=>FZ.bb(L,s-.12,s+.12,.3,AH-.6,.05,.3,shade(RD,.1))); FZ.bb(L,AX0,AX1,5.8,6.05,.05,.32,shade(RD,.1)); FZ.bb(L,AX0,AX1,AH-.6,AH,0,.5,WT); FZ.bb(L,AX0,AX1,.2,.5,0,.5,[170,170,166]);
    const G=[]; for(let i=0;i<10;i++) for(let j=0;j<4;j++) bb(G,AX0+.6+i*1.3,AX0+1.8+i*1.3,AH+.16,AH+.28,AZ0+.6+j*1.2,AZ0+1.7+j*1.2,shade(pick([[92,142,150],[72,120,132],[118,160,164]]),.3)); mesh(G,m.pane);
    flat(AX0,AX1,AZ0,AZ1,AH,{p:.6,o:.25,deck:m.black}); trim(FZ,AX0,AX1+.25,AH+.3,.38);
    // gate frame over the revolving door
    CK.paifang(FZ,-11.6,-4.4,4.7,{d:1.2,text:'医院',over:.75,r:.34}); add(cy(1.1,1.1,2.8,16),m.pane,-8,1.45,AZ1+.2); add(cy(1.2,1.2,.3,16),m.steel,-8,3.0,AZ1+.2); CK.lanterns(FZ,[-12.2,-3.8],4.4,{r:.4,d:.9});
    stairs(FZ,-11,-5,0,2,.14,.8); }

  // ---------- plant block: grey cladding, louvres, goods door, chillers and two flues ----------
  { block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); const FX=face('x',PX1), FZ=face('z',PZ1);
    shutter(FX,-13.4,-9.6,.1,4.4,[176,182,180]); hazard(FX,-14,-13.4,0,4.5,0,.55,1); hazard(FX,-9.6,-9,0,4.5,0,.55,1); FX.bx(-14.2,-8.8,4.4,4.9,0,.9,m.steel);
    const louv=(F,a,b,y0,y1)=>{ F.bx(a,b,y0,y1,0,.08,m.black); for(let y=y0+.1;y<y1-.1;y+=.32) F.bb(L,a+.05,b-.05,y,y+.16,.06,.3,[132,140,144]); };
    louv(FX,-14.4,-7.2,8.4,12.2); louv(FZ,1,10.6,8.4,12.2); glaze(FX,-8.4,-7.2,1.2,3.2,1,1,{fr:0});
    skin(FX,PZ0+.05,PZ1-.05,4.95,PH-.05,{holes:[[-14.4,-7.2,8.1,12.5]]}); skin(FX,PZ0+.05,PZ1-.05,.05,4.95,{...conc,holes:[[-14.2,-8.8,0,4.9],[-8.6,-7,1,3.4]]});
    skin(FZ,PX0+.05,PX1-.05,4.95,PH-.05,{holes:[[1,10.6,8.1,12.5]]}); skin(FZ,PX0+.05,PX1-.05,.05,4.95,{...conc,holes:[[EX1-.1,PX1,0,4.9]]}); skin(flip(face('z',PZ0)),PX0+.05,PX1-.05,.05,PH-.05,{});
    const y=flat(PX0,PX1,PZ0,PZ1,PH,{p:.9,o:.3}); trim(FX,PZ0-.3,PZ1+.3,PH+.45,.4);
    unit(3.2,y,-10.8,3.6,1.6,5.0,2); unit(7.8,y,-10.8,3.6,1.6,5.0,2); stack(10.6,-13.6,24,.55,{y0:y,band:0}); stack(9.2,-13.8,22,.45,{y0:y,band:0});
    FX.bb(L,PZ1-.15,PZ1+.25,0,PH,0,.3,WT); pipe(L,[[PX1+.35,PH,PZ1-.6],[PX1+.35,.2,PZ1-.6]],.13,WT); lampAt(FX,-11.5,5.4); }

  // ---------- liquid oxygen tank in its fenced compound ----------
  { silo(OXX,OXZ,1.15,8.6,{y0:.9,q:[230,234,234],rows:5,n:14}); const T=[]; [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([a,b])=>T.push([bg([OXX+a,0,OXZ+b],[OXX+a*.6,1.1,OXZ+b*.6],.12,.12,6),[200,204,204]])); bb(T,PX1+.2,15.8,0,.18,PZ0+.2,PZ1-1.2,[160,160,156]);
    // vaporiser fins
    for(let i=0;i<4;i++) bb(T,PX1+.6,PX1+1.0,.2,4.2,-8.8+i*.55,-8.55+i*.55,[200,206,208]);
    // fence
    for(let z=PZ0+.4;z<=PZ1-1.2;z+=1.6) T.push([bg([15.6,.1,z],[15.6,2.2,z],.05,.05,4),[150,156,156]]); [.9,2.1].forEach(h=>T.push([bg([15.6,h,PZ0+.4],[15.6,h,PZ1-1.2],.04,.04,4),[150,156,156]])); mesh(T); }

  mesh(L); mesh(Q,m.sign);
  // supplies on pallets by the goods door
  { const P=[]; [[13.3,-14.6],[13.3,-13.2]].forEach(([x,z])=>{ bb(P,x-.6,x+.6,0,.15,z-.6,z+.6,[176,140,90]); bb(P,x-.55,x+.55,.15,1.2,z-.55,z+.55,shade([214,206,186],.2)); }); drum(P,13.6,-6.2,BLU); mesh(P); }
  tufts([[15.6,12],[-15.4,15.2],[15.4,-15.2],[9.6,15.4]]);
},

// 1: podium slab, ward core walls starting, first columns, materials on site
build1(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL,cy,add}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(EX0,CX1,EZ0,EZ1,0,.4,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); block(AX0,AX1,AZ0,AZ1,0,.3,m.slab);
  // concrete lift core and the first ward columns
  block(LX0,LX1,LZ0,LZ1,.6,4.6,m.slab); skin(face('x',LX1),LZ0+.05,LZ1-.05,.6,4.6,conc); skin(face('z',LZ1),LX0+.05,LX1-.05,.6,4.6,conc);
  const L=[]; for(let x=WX0+.6;x<=WX1-.5;x+=3.4) for(let z=WZ0+.6;z<=WZ1-.5;z+=3.6) bb(L,x-.3,x+.3,.6,x<-8?3.8:2.2,z-.3,z+.3,shade(pick(CONC),.2));
  // rebar starters
  for(let x=WX0+.6;x<=WX1-.5;x+=3.4) for(let z=WZ0+.6;z<=WZ1-.5;z+=3.6) [-.15,.15].forEach(o=>bb(L,x+o-.03,x+o+.03,3.8,4.6,z-.03,z+.03,[120,80,60]));
  steelframe(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PH,{nx:4,nz:2,floors:3,upto:.3});
  for(let i=0;i<6;i++) bb(L,2,9,.4+(i>>1)*.4,.75+(i>>1)*.4,4+(i%2)*.6,4.45+(i%2)*.6,shade(PRIMER[0],.3));
  for(let k=0;k<4;k++) bb(L,3,8,.4+k*.3,.66+k*.3,9.5,12.5,shade([230,232,230],.1));
  [[EX0+.4,EZ1-.4],[CX1-.3,EZ1-.4],[CX1-.3,EZ0+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); // red porch columns and pallets of roof tile waiting
  for(let i=0;i<4;i++) L.push([H.at(cy(.36,.36,6,10),12,.75+(i>>1)*.7,-3.6+(i%2)*.8,0,0,Math.PI/2),shade(CK.RED[0],.15)]); [[11,-1],[13.2,-1],[11,1.2]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,.4,.58,z-.95,z+.95,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.9+i*.46,x-.48+i*.46,.58+j*.42,.96+j*.42,z-.9,z+.9,shade(pick(CK.GREEN_TILE),.25)); }); mesh(L);
  siteboard(14.4,11.6);
},

// 2: ward frame up floor by floor, podium frames, tower crane, first white panels
build2(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,shade,pick,lattice,trim,YEL,add,cy}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any}, panels={tw:2.3,th:1.5,cols:WHITE,mt:m.any};
  block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(EX0,CX1,EZ0,EZ1,0,.4,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); block(AX0,AX1,AZ0,AZ1,0,.3,m.slab);
  // concrete frame: columns and floor plates all the way up
  const L=[]; for(let x=WX0+.4;x<=WX1-.3;x+=3.4) for(let z=WZ0+.4;z<=WZ1-.3;z+=3.6){ if(x>WX0+1&&x<WX1-1&&z>WZ0+1&&z<WZ1-1) continue; bb(L,x-.3,x+.3,.6,x<-8?FL[4]+1.2:FL[4],z-.3,z+.3,shade(pick(CONC),.15)); }
  [5,...FL.slice(0,4)].forEach(y=>{ for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(L,WX0+i*3.5+.03,WX0+(i+1)*3.5-.03,y-.35,y,WZ0+j*(WZ1-WZ0)/6+.03,WZ0+(j+1)*(WZ1-WZ0)/6-.03,shade([168,166,160],.1)); });
  for(let i=0;i<4;i++) bb(L,WX0+i*3.5+.03,WX0+(i+1)*3.5-.03,FL[4]-.35,FL[4],WZ0+.03,-4,shade([168,166,160],.1)); mesh(L);
  block(LX0,LX1,LZ0,LZ1,.6,FL[4]+2.4,m.slab); skin(face('x',LX1),LZ0+.05,LZ1-.05,.6,FL[4]+2.4,conc); skin(face('z',LZ1),LX0+.05,LX1-.05,.6,FL[4]+2.4,conc);
  // first white panels on the lower floors
  skin(face('x',WX1),WZ0+.05,WZ1-.05,PH,FL[2],{...panels,holes:FL.slice(0,2).map(y=>[WZ0+SB,WZ1-.6,y+1,y+3.7])}); skin(face('z',WZ1),WX0+.05,WX1-.05,AH,FL[2],{...panels,holes:FL.slice(0,2).map(y=>[WX0+SB,WX1-.6,y+1,y+3.7])});
  FL.slice(0,2).forEach(y=>{ H.glaze(face('x',WX1),WZ0+SB,WZ1-.6,y+1.3,y+3.4,12,1,{warm:.05}); H.glaze(face('z',WZ1),WX0+SB,WX1-.6,y+1.3,y+3.4,6,1,{warm:.05}); });
  block(WX1-.5,WX1,WZ0,WZ1,.6,PH,m.slab); block(WX0,WX1,WZ1-.5,WZ1,.6,AH,m.slab); skin(face('z',WZ1),WX0+.05,WX1-.05,.6,AH,panels);
  { const P=[];  for(let k=0;k<4;k++) bb(P,10.5,14,.4+k*.3,.66+k*.3,-13,-9,shade([230,232,230],.1)); mesh(P); }
  // podium steel
  steelframe(EX0+.3,EX1-.3,EZ0+.3,EZ1-.3,EH,{nx:3,nz:4,floors:2}); steelframe(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PH,{nx:4,nz:2,floors:3}); block(EX0+.3,EX1-.3,EZ0+.3,EZ1-.3,4.9,5.2,m.deck);
  // porch columns and the roof carpentry: eave frames show where the tiles will go
  CK.pillars([[CX1-.5,CZ0+.5],[CX1-.5,CZ1-.5],[CX1-.5,(CZ0+CZ1)/2],[EX1+.75,CZ0+.5],[EX1+.75,CZ1-.5]],.4,CH,.36); CK.roofframe(RF.porch); CK.roofframe({...RF.er,deck:0,wood:0});
  // tower crane on the far side, jib over the ward
  { const C=[],X=-13.6,Z=11.6,top=WH+9; lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(C,[X,top+1,Z+3],[X,top+1,Z-19],[1,0,0],[0,1,0],.6,[222,160,38],.11); bb(C,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); bb(C,X-1,X+1,top+.2,top+1.8,Z+1.5,Z+3.8,[200,200,196]); bb(C,X-.5,X+.5,top-.4,top+1.2,Z-1.2,Z-.2,[222,160,38]);
    C.push([bg3(X,top+.5,Z-12,X,WH+2.5,Z-12),[40,40,40]]); bb(C,X-.9,X+.9,WH+1.2,WH+2.5,Z-12.8,Z-11.2,shade([230,232,230],.1)); mesh(C); add(cy(.24,.24,.4,8),m.team,X,top+1.95,Z+2.6); }
  scaffold(face('z',EZ1),EX0+.3,EX1-.3,EH-1); siteboard(14.4,11.6);
  function bg3(a,b,c,d,e,f){ return H.bg([a,b,c],[d,e,f],.06,.06,4); }
},

// 3: closed in except the top floor and the sunlit end, helipad table up but no deck, canopy frame without roof
build3(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,glaze,mesh,bb,bg,shade,pick,flat,trim,STEEL,lattice,unit}=H, panels={tw:2.3,th:1.5,cols:WHITE,mt:m.any}, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(WX0,WX1,WZ0,WZ1,0,FL[4],m.slab); block(WX0,WX1,WZ0,WZ1,FL[4],WH-.4,m.black);
  const FX=face('x',WX1), FZ=face('z',WZ1);
  const holes=FL.slice(0,4).map(y=>[WZ0+SB,WZ1-.6,y+1,y+3.7]); skin(FX,WZ0+.05,WZ1-.05,PH,FL[4],{...panels,holes}); FL.slice(1,4).forEach(y=>glaze(FX,WZ0+SB,WZ1-.6,y+1.3,y+3.4,12,1,{warm:.05}));
  skin(FZ,WX0+.05,WX1-.05,AH,FL[4],{...panels,holes:FL.slice(0,4).map(y=>[WX0+SB,WX1-.6,y+1,y+3.7])}); FL.slice(0,4).forEach(y=>glaze(FZ,WX0+SB,WX1-.6,y+1.3,y+3.4,6,1,{warm:.05}));
  // top floor still open: columns, slab, scaffold up the shaded face
  const L=[]; for(let x=WX0+.4;x<=WX1-.3;x+=3.4) [WZ0+.4,WZ1-.4].forEach(z=>bb(L,x-.3,x+.3,FL[4],WH,z-.3,z+.3,shade(pick(CONC),.15))); for(let z=WZ0+.4;z<=WZ1-.3;z+=3.6) bb(L,WX1-.7,WX1-.1,FL[4],WH,z-.3,z+.3,shade(pick(CONC),.15)); for(let i=0;i<6;i++) for(let j=0;j<9;j++) bb(L,WX0+i*(WX1-WX0)/6+.03,WX0+(i+1)*(WX1-WX0)/6-.03,WH-.4,WH,WZ0+j*(WZ1-WZ0)/9+.03,WZ0+(j+1)*(WZ1-WZ0)/9-.03,shade([168,166,160],.12));
  // helipad table without its deck
  [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2]].forEach(([a,b])=>L.push([bg([HPX+a,WH,HPZ+b],[HPX+a,HPY-.5,HPZ+b],.22,.22,6),STEEL[1]])); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>L.push([bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.16,.16,4),STEEL[0]]));
  mesh(L); CK.roofframe({...RF.ward,deck:0,part:.35}); scaffold(FZ,WX0+.4,WX1-.4,WH-1.4);
  block(LX0,LX1,LZ0,LZ1,WH,LH,m.slab); skin(face('x',LX1),LZ0+.05,LZ1-.05,WH,LH-.05,panels); skin(face('z',LZ1),LX0+.05,LX1-.05,WH,LH-.05,conc); CK.roofframe({...RF.core,part:.4});
  // emergency wing clad, canopy columns standing, roof deck missing
  block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); { const F=face('x',EX1); skin(F,EZ0+.05,EZ1-.05,.05,EH-.05,{...panels,holes:[[-.3,4.5,0,3.7]]}); F.bx(-.3,4.5,.05,3.6,0,.1,m.black); glaze(F,EZ0+.8,EZ1-.8,6.4,8.6,17,1,{warm:.1}); const G=face('z',EZ1); skin(G,EX0+.05,EX1-.05,.05,EH-.05,{...panels,holes:[[EX0+.8,EX1-.8,6.1,8.9]]}); CK.tileroof(RF.er); }
  { const P=[]; CK.pillars([[CX1-.5,CZ0+.5],[CX1-.5,CZ1-.5],[CX1-.5,(CZ0+CZ1)/2+4],[CX1-.5,(CZ0+CZ1)/2-3.3],[EX1+.75,CZ0+.5],[EX1+.75,CZ1-.5]],0,CH,.36); CK.roofframe({...RF.porch,part:.45}); CK.painted(P,face('x',CX1-.75),CZ0+.2,CZ1-.2,CH-.85,CH-.1,0,.5); block(EX1,CX1,EZ0+1,CZ1,0,.12,m.slab); mesh(P); }
  block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); skin(face('x',PX1),PZ0+.05,PZ1-.05,.05,PH-.05,{cols:CK.GREYSHEET}); skin(face('z',PZ1),PX0+.05,PX1-.05,.05,PH-.05,{cols:CK.GREYSHEET}); flat(PX0,PX1,PZ0,PZ1,PH,{p:.9,o:.3}); unit(3.2,PH+.12,-10.8,3.6,1.6,5.0,2);
  // entrance hall: frame, half the glass, gate posts up
  block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AH,{nx:4,nz:2,floors:1,brace:0}); glaze(face('z',AZ1-.3),AX0+.6,-8,.5,AH-.6,6,3,{warm:.1});
  CK.pillars([[-11.6,AZ1+.6],[-4.4,AZ1+.6]],0,6.2,.34); { const Q=[]; CK.painted(Q,face('z',AZ1),-11.6,-4.4,4.7,5.4,.2,1); mesh(Q); }
  siteboard(14.4,11.6,0);
},

// 1: hit: ward torn open from the top, helipad deck tipped off its table, canopy down on the bay
destroyed1(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,at,cy,shade,pick,BURNT,trim,THREE,add,PI,GEO,STEEL}=H;
  scorch(-15.6,15.6,-15.6,15.6);
  const burntW=[[140,132,114],[122,114,98],[152,143,124],[104,96,84]];
  block(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,0,9,m.dark);
  broken(face('x',WX1),WZ0,WZ1,s=>s<-8?28-Math.abs(s+12)*.8:s<0?19+(s+8)*.4:14-s*.5,{cols:burntW,t:.6}); broken(face('z',WZ1),WX0,WX1,s=>s<-9?26:16+Math.abs(s+5)*.7,{cols:burntW,t:.6});
  { const R=[]; const rib=(F,s0,s1,hf)=>{ for(let q=s0+.6;q<s1-1.2;q+=1.2){ const h=hf(q+.6)-1.4; [0,5,...FL].forEach(y=>{ if(y+3.4<h) F.bb(R,q,q+1.1,y+1.3,y+3.4,.04,.12,shade([34,32,30],.3)); }); } };
    rib(face('x',WX1),WZ0,WZ1,s=>s<-8?28-Math.abs(s+12)*.8:s<0?19+(s+8)*.4:14-s*.5); rib(face('z',WZ1),WX0,WX1,s=>s<-9?26:16+Math.abs(s+5)*.7); mesh(R); }
  broken(face('x',WX0+.6),WZ0,WZ1,s=>27-Math.abs(s+4)*.5,{cols:burntW}); broken(face('z',WZ0+.6),WX0,WX1,s=>29-Math.abs(s+8)*.6,{cols:burntW});
  // charred floor plates sticking out of the shell
  const L=[]; [FL[0],FL[1],FL[2]].forEach((y,k)=>bb(L,WX0+.4,WX1-.4-k*2,y-.35,y,WZ0+.4,WZ1-.4-k*3,shade([90,86,82],.2))); for(let i=0;i<5;i++) L.push([bg([WX0+1+i*2.6,FL[2],WZ0+1],[WX0+2+i*2.6,FL[3]+1.5,WZ0+2+i*.7],.18,.18,4),[84,70,62]]);
  // helipad deck lying tipped against the ward roof edge, two legs still up
  [[-4.2,-4.2],[-4.2,4.2]].forEach(([a,b])=>L.push([bg([HPX+a,26,HPZ+b],[HPX+a+.6,HPY-2.6,HPZ+b],.22,.22,6),[70,72,74]]));
  mesh(L);
  { const g=H.group(HPX+1.6,24.5,HPZ+1); g.rotation.set(.18,0,-.62); const D=[]; for(let i=0;i<16;i++){ const t=i/16*2*PI; D.push([new THREE.CylinderGeometry(HPR,HPR,.25,2,1,false,t+.01,2*PI/16-.03),i===5?[60,58,56]:shade([84,88,90],.2)]); } add(H.merge(D),m.any,0,0,0,g); const M=[]; [[-1.3,-1.0,-1.9,1.9],[1.0,1.3,-1.9,1.9],[-1.0,1.0,-.18,.18]].forEach(([a,b,c,d])=>M.push([at(GEO(d-c,.06,b-a),(c+d)/2,.15,(a+b)/2),[220,220,214]])); add(H.merge(M),m.any,0,0,0,g); }
  // emergency wing ragged, canopy fallen on one side, burnt ambulance shell
  block(EX0,EX1,EZ0,EZ1,0,.5,m.slab); broken(face('x',EX1),EZ0,EZ1,s=>s<0?7.5:s<5?3:8.4-Math.abs(s-11)*.5,{cols:burntW}); broken(face('z',EZ1),EX0,EX1,s=>6.8-Math.abs(s-4)*.5,{cols:burntW}); broken(face('x',EX0+.6),EZ0,WZ0+30,s=>8.2,{cols:burntW});
  // the porch roof has dropped on its broken columns, tiles all over the bay
  CK.brokenroof({...RF.porch,y:2.9,h:2.2,sag:.9,keep:.5,drop:2.9}); CK.brokenroof({...RF.er,y:6.8,h:1.2,sag:.4,keep:.32,drop:6.6}); CK.tilefall(EX1,15,8,14,40,CK.GREEN_TILE); CK.tilefall(EX1,15,-6,8,40,CK.GREEN_TILE);
  { const C=[]; C.push([at(cy(.36,.36,3.4,10),CX1-.5,1.7,CZ0+.5),[96,34,28]]); C.push([at(cy(.36,.36,5.2,10),CX1-1.6,.4,9.6,0,.3,1.45),[104,36,30]]);
    bb(C,10.2,15.6,.4,2.4,1,3.2,[60,58,56]); bb(C,13.6,15.4,.4,1.9,1.1,3.1,[48,46,44]); mesh(C); }
  // plant block shell, one flue standing
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); broken(face('x',PX1),PZ0,PZ1,s=>s<-11?10.5:6,{}); broken(face('z',PZ1),PX0,PX1,s=>9-Math.abs(s-5)*.6,{}); broken(face('z',PZ0+.6),PX0,PX1,s=>11,{}); H.stack(10.6,-13.6,19,.55,{band:0,q:[100,98,94]});
  // entrance hall: twisted frame and broken glass
  block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AH,{nx:4,nz:2,floors:1,upto:.6,cols:[[84,70,62],[70,60,54]],brace:0});
  H.silo(OXX,OXZ,1.15,5.2,{y0:0,q:[120,118,114],rows:3,n:14,dome:0});
  // one upright sign still hangs on its bay, a strip of eave below the break
  CK.vsign(face('x',WX1),WZ0+3.3,23.4,'医院',{size:2.7,bg:[84,32,26],q:[164,136,80]}); trim(face('z',WZ1),WX0+.2,WX0+6,20,.3); CK.brokenroof({...RF.ward,x1:-9.4,z1:-6,y:26.4,h:1.3,run:1.2,sag:.3,keep:.5,drop:8});
  rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,13,170,{ember:.1}); rubble(EX0+.4,EX1-.4,EZ0+.4,EZ1-.4,3.2,110,{ember:.08}); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,3,80); rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,1.6,60);
},

// 2: low heap; the helipad disc lies on top, the green plus board in the rubble
destroyed2(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,broken,rubble,scorch,mesh,bb,at,GEO,THREE,PI,add}=H;
  scorch(-15.6,15.6,-15.6,15.6);
  broken(face('x',WX0+.6),WZ0,WZ1,s=>5.2-Math.abs(s+4)*.15); broken(face('z',WZ0+.6),WX0,PX1,s=>s<0?5.6:3.2); broken(face('x',EX1),EZ0,EZ1,s=>1.6);
  CK.tilefall(EX0,14.8,EZ0,EZ1,70,CK.GREEN_TILE,1.6); CK.tilefall(AX0,AX1,AZ0,AZ1,30,CK.GREEN_TILE,.9);
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,5.8,230); rubble(EX0,15.4,EZ0,EZ1,2.4,140); rubble(PX0,PX1,PZ0,PZ1,2.2,90); rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,1.4,60);
  { const g=H.group(HPX+.5,4.4,HPZ+1.5); g.rotation.set(.12,0,-.22); const D=[]; for(let i=0;i<14;i++){ const t=i/16*2*PI; D.push([new THREE.CylinderGeometry(HPR*.9,HPR*.9,.25,2,1,false,t+.01,2*PI/16-.03),[78,80,82]]); } add(H.merge(D),m.any,0,0,0,g); const M=[]; [[-1.3,-1.0,-1.9,1.9],[1.0,1.3,-1.9,1.9],[-1.0,1.0,-.18,.18]].forEach(([a,b,c,d])=>M.push([at(GEO(d-c,.06,b-a),(c+d)/2,.15,(a+b)/2),[214,214,208]])); add(H.merge(M),m.any,0,0,0,g); }
  { const L=[]; L.push([at(GEO(.3,4,4),8,2.2,9,0,.3,.5),[236,240,240]],[at(GEO(.34,.9,3.2),8.1,2.28,9.05,0,.3,.5),GREEN],[at(GEO(.34,3.2,.9),8.1,2.28,9.05,0,.3,.5),GREEN]); L.push([at(H.cy(.36,.36,5,10),11.6,1.3,-1.5,0,.5,1.4),[100,34,28]],[at(H.cy(.36,.36,4,10),12.6,1.0,4.4,0,-.6,1.5),[96,34,28]]); mesh(L); }
}});
}
