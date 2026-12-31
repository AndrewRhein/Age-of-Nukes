// Japanese hospital (jp-hospital), 3 × 3 tiles: the same plan as `hospital`. Kept: the tall ward block with the raised helipad and lift core on its roof, the
// low emergency wing with the ambulance under its canopy, the glass entrance hall, the plant block with flue and oxygen tank, the plain green plus on white.
// Japanese: small white and grey ceramic tile, long balconies with frosted rails and party screens on every ward floor, an open steel stair, cream water
// tanks and rows of white air conditioners, the big roof sign 病院 (hospital) on the emergency wing, a red and white flue, a tiled porch with a pale curtain.
{
const WX0=-15, WX1=-1, WZ0=-15, WZ1=7, WH=31;                 // ward block
const FL=[10,14.2,18.4,22.6,26.8];                             // ward floor levels above the podium
const EX0=-1, EX1=9, EZ0=-6.5, EZ1=15, EH=10;                  // emergency wing
const CX1=15.4, CZ0=-5.4, CZ1=8.2, CH=5.6;                     // ambulance canopy
const PX0=-1, PX1=12, PZ0=-15, PZ1=-6.5, PH=14;                // plant block
const AX0=-15, AX1=-1, AZ0=7, AZ1=13.6, AH=9;                    // entrance hall
const HPX=-8.2, HPZ=-4.2, HPR=6.2, HPY=WH+2.6;                 // helipad: centre, radius, deck height
const LX0=-5.4, LX1=-1.2, LZ0=2.6, LZ1=6.8, LH=WH+6.2;         // lift and stair core, tallest mass
const OXX=14.1, OXZ=-11.6;                                     // liquid oxygen tank

const GREEN=[46,156,98], WT=[236,238,233], DK=[52,60,66], LT=[255,226,160];

registerBuilding({ id:'jp-hospital', name:'Japanese Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes red
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const C=JP(H), {flip}=C, {STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,mesh,GEO,block,flat,pipe,silo,YEL,drum,tufts,wheels,place,stairs}=H;
  const plus=(F,c,y,s,d=.3)=>{ const L=[],G=[]; F.bb(L,c-s/2,c+s/2,y-s/2,y+s/2,d,d+.2,WT); F.bb(L,c-s/2-.15,c+s/2+.15,y-s/2-.15,y+s/2+.15,d-.05,d+.12,[160,168,170]); mesh(L); const a=s*.17,b=s*.4; F.bb(G,c-a,c+a,y-b,y+b,d+.2,d+.34,GREEN); F.bb(G,c-b,c+b,y-a,y+a,d+.2,d+.34,GREEN); mesh(G,m.sign); };
  const L=[],Q=[];   // trims and lamps, merged at the end
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- ward block: white tile, long frosted balconies on every floor, green plus on both faces ----------
  { block(WX0,WX1,WZ0,WZ1,0,WH,m.black); const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0)), o={fl:4.2,d:1.7,futon:0,warm:.22}, up=FL.slice(1), two=FL.slice(3);
    const hx=[...C.balconies(FX,-9.5,6.6,[14.2,18.4],{...o,div:4.02}),...C.balconies(FX,-7.7,6.6,two,{...o,div:3.57}),...C.mado(FX,[-12.4],[16.3,20.5],2,1.9,{warm:.25}),...C.mado(FX,C.spread(-6.2,6.5,5),[12.4],2,1.6,{warm:.25})]; C.exstair(FX,-14.5,-10.3,PH,4.2,2,{d1:1.8});
    const hz=[...C.balconies(FZ,-9.2,-1.6,up,{...o,div:3.8}),...C.mado(FZ,[-13.6,-11],[12.3,16.5,20.7],1.9,1.9,{warm:.25}),...C.mado(FZ,[-7.4,-3.4],[12.3],2.4,1.7,{warm:.25})]; C.wall(FX,WZ0,WZ1,EH,WH,'tile',{holes:hx}); C.wall(FZ,WX0,WX1,AH,WH,'tile',{holes:hz});
    [[BX,WZ0,WZ1,8],[BZ,WX0,WX1,5]].forEach(([F,a,b,n])=>C.wall(F,a,b,.05,WH,'tile',{holes:C.mado(F,C.spread(a+.5,b-.5,n),[2.6,7,...FL.map(y=>y+2.3)],2,1.9,{warm:.15})}));
    plus(FX,WZ0+3.9,27.6,6); plus(FZ,WX0+3.2,27.6,5.6); C.exstair(FZ,-14.6,-10.2,AH+1,4.2,3,{d1:1.7});
    const y=flat(WX0,WX1,WZ0,WZ1,WH,{p:.8,o:.3}); trim(FX,WZ0-.3,WZ1+.3,WH+.4,.4); trim(FZ,WX0-.3,WX1+.3,WH+.4,.4); FX.bb(L,WZ1-.15,WZ1+.2,EH,WH,0,.3,WT); FX.bb(L,WZ0-.2,WZ0+.15,PH,WH,0,.3,WT);
    C.acroof(-3.4,y,-9.6,5,{k:1.5}); C.watertank(-13,y,-12.9,{w:2.8,d:2.8,h:2,leg:1.4}); C.acroof(-12.8,y,4.4,3,{k:1.3}); }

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
    const S=[]; [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2],[0,-5.4],[0,5.4],[-5.4,0],[5.4,0]].forEach(([a,b])=>{ S.push([bg([HPX+a,WH+.1,HPZ+b],[HPX+a,HPY-.5,HPZ+b],.22,.22,6),STEEL[1]]); }); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>{ S.push([bg([HPX+a,WH+.3,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.1,.1,4),STEEL[0]],[bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,WH+.3,HPZ+d],.1,.1,4),STEEL[0]]); }); mesh(S,m.beam);
    // ramp from the lift core to the deck
    const R=[]; bb(R,LX0+.2,LX1-.2,HPY-.2,HPY+.05,LZ0-3.2,LZ0,[120,126,130]); [LX0+.2,LX1-.2].forEach(x=>{ [.55,1.1].forEach(h=>R.push([bg([x,HPY+h,LZ0-3.2],[x,HPY+h,LZ0],.05,.05,4),YEL])); }); mesh(R);
    // windsock on its own mast at the far corner
    { const x=-14.2,z=-14.2; add(bg([x,WH+.9,z],[x,WH+7,z],.08,.08,6),m.steel); const W=[]; for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2+i*.0,0,0,-PI/2-.1),i%2?[240,240,236]:C.ORANGE]); } mesh(W); } }

  // ---------- lift and stair core: tallest mass, team band, aerial ----------
  { block(LX0,LX1,LZ0,LZ1,WH,LH,m.slab); const FX=face('x',LX1), FZ=face('z',LZ1); C.wall(FX,LZ0,LZ1,WH+.05,LH,'tilegrey',{holes:[[LZ0+.6,LZ1-.6,WH+3.1,WH+4.9]]}); C.wall(FZ,LX0,LX1,WH+.05,LH,'tilegrey',{}); C.wall(flip(face('x',LX0)),LZ0,LZ1,WH+.05,LH,'tilegrey',{});
    glaze(FX,LZ0+.6,LZ1-.6,WH+3.2,WH+4.8,3,1,{warm:.3}); const y=flat(LX0,LX1,LZ0,LZ1,LH,{p:.7,o:.25}); trim(FX,LZ0-.25,LZ1+.25,LH-1.2,.5); trim(FZ,LX0-.25,LX1+.25,LH-1.2,.5);
    // door onto the ramp
    const Fn=flip(face('z',LZ0)); Fn.bb(L,LX0+1,LX1-1,HPY,HPY+2.6,0,.2,[176,190,190]); add(bg([LX0+1.2,y,LZ1-1],[LX0+1.2,y+7,LZ1-1],.07,.05,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,LX0+1.2,y+7.1,LZ1-1); }

  // ---------- emergency wing: low white block, ambulance canopy and bay on the sunlit side ----------
  { block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); const FX=face('x',EX1), FZ=face('z',EZ1);
    // sliding doors under the canopy, windows either side and above
    const door=[0,4.2];
    glaze(FX,door[0],door[1],.1,3.3,4,1,{warm:.45}); FX.bb(L,door[0]-.3,door[1]+.3,3.3,3.7,0,.4,WT);
    { const hx=[...C.mado(FX,[-4.6,-2.1,6.6,9,11.4,13.7],[2.3],1.9,1.9),...C.mado(FX,C.spread(EZ0+.5,EZ1-.5,8),[7.5],2,1.9,{warm:.2}),[door[0]-.3,door[1]+.3,0,3.7]], hz=C.mado(FZ,C.spread(EX0+.6,EX1-.6,3),[2.3,7.5],2.3,1.9,{warm:.2}); C.wall(FX,EZ0,EZ1,.05,EH,'tile',{holes:hx}); C.wall(FZ,EX0,EX1,.05,EH,'tile',{holes:hz}); }
    const y=flat(EX0,EX1,EZ0,EZ1,EH,{p:.9,o:.3}); trim(FX,EZ0-.3,EZ1+.3,EH+.45,.4); trim(FZ,EX0-.3,EX1+.3,EH+.45,.4);
    FX.bb(L,EZ0,EZ1,5.0,5.3,0,.5,GREEN.map(v=>v*.8)); FZ.bb(L,EX0,EX1,5.0,5.3,0,.5,GREEN.map(v=>v*.8)); FX.bb(L,EZ1-.15,EZ1+.25,0,EH,0,.3,WT);
    pipe(L,[[EX1+.35,EH,EZ1-.5],[EX1+.35,.2,EZ1-.5]],.13,WT); pipe(L,[[EX0+.5,EH,EZ1+.35],[EX0+.5,.2,EZ1+.35]],.13,WT);
    lampAt(FX,EZ1-3,4.2); lampAt(FZ,EX1-3,4.2);
    // roof: skylight cells and two units
    { const G=[]; for(let i=0;i<3;i++) for(let j=0;j<6;j++) bb(G,EX0+1.8+i*1.3,EX0+2.95+i*1.3,y,y+.5,1.4+j*1.25,2.5+j*1.25,shade([96,142,150],.3)); mesh(G,m.pane); bb(L,EX0+1.6,EX0+6,y,y+.3,1.2,9.2,[150,152,150]); }
    C.acroof(7,y,-2,4,{k:1.5}); C.acroof(4,y,12.6,3,{ax:'x',k:1.4}); C.roofsign(face('x',EX1-.1),9.6,y+.7,'病院',{size:3.9,board:1});
    // canopy: slab on round columns, fascia with the plus sign, lamps under it
    { const C=[]; for(let i=0;i<Math.round((CX1-EX1)/1.2);i++) for(let j=0;j<Math.round((CZ1-CZ0)/1.5);j++){ const a=EX1+i*(CX1-EX1)/Math.round((CX1-EX1)/1.2), b=CZ0+j*(CZ1-CZ0)/Math.round((CZ1-CZ0)/1.5); bb(C,a+.04,a+(CX1-EX1)/Math.round((CX1-EX1)/1.2)-.04,CH+.6,CH+.72,b+.04,b+(CZ1-CZ0)/Math.round((CZ1-CZ0)/1.5)-.04,shade([206,212,212],.2)); } mesh(C);
      bx(EX1,CX1,CH,CH+.6,CZ0,CZ1,m.slab); const FC=face('x',CX1); FC.bb(L,CZ0-.1,CZ1+.1,CH-.1,CH+1.0,0,.3,WT); trim(FC,CZ0,CZ1,CH+.45,.45); const Fz=face('z',CZ1); Fz.bb(L,EX1,CX1+.3,CH-.1,CH+1.0,0,.3,WT);
      plus(FC,(CZ0+CZ1)/2,CH+2.2,2.6,.0); bb(L,CX1-.15,CX1+.15,CH+.9,CH+.95,(CZ0+CZ1)/2-.2,(CZ0+CZ1)/2+.2,DK);
      const P=[]; [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>{ P.push([at(cy(.3,.3,CH,10),CX1-.6,CH/2,z),WT],[at(GEO(.9,.25,.9),CX1-.6,.12,z),[170,170,166]]); }); mesh(P);
      [CZ0+2.5,(CZ0+CZ1)/2+1.6,CZ1-2.5].forEach(z=>bx(EX1+1,CX1-1.5,CH-.12,CH,z-.25,z+.25,m.lamp));
      // bay floor with yellow bay lines and a kerb
      const B=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(B,EX1+.05+i*1.28,EX1+1.28*(i+1)-.03,0,.12,CZ0-.3+j*2.3+.03,CZ0-.3+(j+1)*2.3-.03,shade([150,150,146],.2)); [CZ0+.3,1.4,CZ1-.3].forEach(z=>bb(B,EX1+.8,CX1-.4,.12,.15,z-.08,z+.08,YEL)); mesh(B); }
    // ambulance backed up to the doors
    { const A=[],x=13.0,z=2.1; bb(A,-3.0,-.1,.55,3.0,-1.15,1.15,[234,236,232]); bb(A,-.1,1.6,.55,2.2,-1.1,1.1,[234,236,232]); bb(A,.9,1.65,1.4,2.1,-1.0,1.0,[84,128,140]); bb(A,-3.05,1.7,1.1,1.5,-1.2,1.2,GREEN);  bb(A,-2.6,-1.7,1.6,2.6,1.16,1.2,[84,128,140]);
      for(let i=0;i<3;i++) bb(A,-3.0+i*.98,-2.12+i*.98,3.0,3.06,-1.1,1.1,[214,216,212]); bb(A,1.6,1.72,.7,1.0,-.9,.9,[230,220,180]); wheels(A,[[-2.2,-1.05],[-2.2,1.05],[.8,-1.05],[.8,1.05]],.5,.32); place(A,x,z,PI);
      // roof light bar on its own, lit and dark copies so the animation can flash it
      { const a=[],b=[]; bb(a,-2.2,-1.0,3.0,3.2,-.6,.6,[255,96,74]); bb(b,-2.2,-1.0,3.0,3.2,-.6,.6,[150,40,32]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } } }

  // ---------- entrance hall: glass box on the shaded side with a canopy over the doors ----------
  { block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); bx(AX0,AX0+.4,.3,AH,AZ0,AZ1,m.slab); C.wall(flip(face('x',AX0)),AZ0,AZ1,.3,AH,'tile',{}); const FZ=face('z',AZ1);
    glaze(FZ,AX0+.4,AX1-.2,.4,AH-.6,12,3,{warm:.3,fr:0}); bx(AX0+.4,AX1-.2,.3,AH-.4,AZ1-.6,AZ1-.5,m.black);
    posts(FZ,[AX0+.3,-11,-7.5,-4,AX1-.3],0,AH,.18,.38); FZ.bb(L,AX0,AX1,AH-.6,AH,0,.5,WT); FZ.bb(L,AX0,AX1,.2,.5,0,.5,[170,170,166]);
    const G=[]; for(let i=0;i<10;i++) for(let j=0;j<4;j++) bb(G,AX0+.6+i*1.3,AX0+1.8+i*1.3,AH+.16,AH+.28,AZ0+.6+j*1.2,AZ0+1.7+j*1.2,shade(pick([[92,142,150],[72,120,132],[118,160,164]]),.3)); mesh(G,m.pane);
    flat(AX0,AX1,AZ0,AZ1,AH,{p:.6,o:.25,deck:m.black}); trim(FZ,AX0,AX1+.25,AH+.3,.38);
    // canopy over the doors, revolving door drum
    add(cy(1.1,1.1,2.8,16),m.pane,-8,1.45,AZ1+.2); add(cy(1.2,1.2,.3,16),m.steel,-8,3.0,AZ1+.2);
    stairs(FZ,-11,-5,0,2,.14,.8); }

  // ---------- plant block: grey cladding, louvres, goods door, chillers and two flues ----------
  { block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); const FX=face('x',PX1), FZ=face('z',PZ1);
    shutter(FX,-13.4,-9.6,.1,4.4,[176,182,180]); hazard(FX,-14,-13.4,0,4.5,0,.55,1); hazard(FX,-9.6,-9,0,4.5,0,.55,1); FX.bx(-14.2,-8.8,4.4,4.9,0,.9,m.steel);
    const louv=(F,a,b,y0,y1)=>{ F.bx(a,b,y0,y1,0,.08,m.black); for(let y=y0+.1;y<y1-.1;y+=.32) F.bb(L,a+.05,b-.05,y,y+.16,.06,.3,[132,140,144]); };
    louv(FX,-14.4,-7.2,8.4,12.2); louv(FZ,1,10.6,8.4,12.2); glaze(FX,-8.4,-7.2,1.2,3.2,1,1,{fr:0});
    C.wall(FX,PZ0,PZ1,4.95,PH,'tilegrey',{holes:[[-14.4,-7.2,8.1,12.5]]}); C.wall(FX,PZ0,PZ1,.05,4.95,'tilegrey',{holes:[[-14.2,-8.8,0,4.9],[-8.6,-7,1,3.4]]});
    C.wall(FZ,PX0,PX1,4.95,PH,'tilegrey',{holes:[[1,10.6,8.1,12.5]]}); C.wall(FZ,PX0,PX1,.05,4.95,'tilegrey',{holes:[[EX1-.1,PX1,0,4.9]]}); C.wall(flip(face('z',PZ0)),PX0,PX1,.05,PH,'tilegrey',{});
    const y=flat(PX0,PX1,PZ0,PZ1,PH,{p:.9,o:.3}); trim(FX,PZ0-.3,PZ1+.3,PH+.45,.4);
    C.watertank(2.2,y,-10.8,{w:3.6,d:4.4,h:2.4,leg:1.4}); C.watertank(7,y,-10.8,{w:3.6,d:4.4,h:2.4,leg:1.4}); C.rwstack(10.7,-13.4,24.5,.62,{y0:y,bands:5,bh:1.9,team:0});
    FX.bb(L,PZ1-.15,PZ1+.25,0,PH,0,.3,WT); pipe(L,[[PX1+.35,PH,PZ1-.6],[PX1+.35,.2,PZ1-.6]],.13,WT); lampAt(FX,-11.5,5.4); }

  // ---------- liquid oxygen tank in its fenced compound ----------
  { silo(OXX,OXZ,1.15,8.6,{y0:.9,q:[230,234,234],rows:5,n:14}); const T=[]; [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([a,b])=>T.push([bg([OXX+a,0,OXZ+b],[OXX+a*.6,1.1,OXZ+b*.6],.12,.12,6),[200,204,204]])); bb(T,PX1+.2,15.8,0,.18,PZ0+.2,PZ1-1.2,[160,160,156]);
    // vaporiser fins
    for(let i=0;i<4;i++) bb(T,PX1+.6,PX1+1.0,.2,4.2,-8.8+i*.55,-8.55+i*.55,[200,206,208]);
    // fence
    for(let z=PZ0+.4;z<=PZ1-1.2;z+=1.6) T.push([bg([15.6,.1,z],[15.6,2.2,z],.05,.05,4),[150,156,156]]); [.9,2.1].forEach(h=>T.push([bg([15.6,h,PZ0+.4],[15.6,h,PZ1-1.2],.04,.04,4),[150,156,156]])); mesh(T); }

  mesh(L); mesh(Q,m.sign); C.hisashi(face('z',AZ1),-12.6,-3.4,4.1,2.5,{h:.95,tw:.8,th:.66,posts:4,eave:'wood'}); C.noren(face('z',AZ1+.9),-8,5,3.9,{h:1,n:5,q:C.CLOTH,d:.1}); [-13.7,-2.3].forEach(x=>C.pot(x,AZ1+1.2,{h:2.4}));
  // supplies on pallets by the goods door
  { const P=[]; [[13.3,-14.6],[13.3,-13.2]].forEach(([x,z])=>{ bb(P,x-.6,x+.6,0,.15,z-.6,z+.6,[176,140,90]); bb(P,x-.55,x+.55,.15,1.2,z-.55,z+.55,shade([214,206,186],.2)); }); drum(P,13.6,-6.2,H.RED); mesh(P); }
  tufts([[15.6,12],[-15.4,15.2],[15.4,-15.2],[9.6,15.4]]);
}});
}
