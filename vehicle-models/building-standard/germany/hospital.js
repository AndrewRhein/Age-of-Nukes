// German hospital (de-hospital), 3 × 3 tiles: the same plan as `hospital`. Kept: the tall white ward block with the raised round helipad and its rim lights,
// the stair and lift core as the tallest mass, the low emergency wing with the ambulance canopy and ambulance, the entrance hall, the plant block with two
// flues and the oxygen tank.
// German: a white clinic of the Bauhaus years. Long ribbon windows in black steel, balconies with round ends stacked up the sunny side, the core as a round
// glass stair tower with white bands, glass corners without posts, KLINIK in tall free letters down the wall, solar rows on the flat roofs, a green copper
// canopy over the ambulance bay, the plant block in clinker. The word stands where the US hospital has its plus sign.
{
// ---------- every number (metres) ----------
const PI=Math.PI, WX0=-15, WX1=-1, WZ0=-15, WZ1=7, WH=31, FL=[10,14.2,18.4,22.6,26.8];      // ward block, its floors above the podium
const EX0=-1, EX1=9, EZ0=-6.5, EZ1=15, EH=10, CX1=15.4, CZ0=-5.4, CZ1=8.2, CH=5.6;           // emergency wing, ambulance canopy
const PX0=-1, PX1=12, PZ0=-15, PZ1=-6.5, PH=14, AX0=-15, AX1=-1, AZ0=7, AZ1=13.6, AH=9;      // plant block, entrance hall
const HPX=-8.2, HPZ=-4.2, HPR=6.2, HPY=WH+2.6, LX0=-5.4, LX1=-1.2, LZ0=2.6;                  // helipad; ramp from the core
const SX=-2.7, SZ=5.3, SR=3.7, SH=WH+7;                                                      // round stair tower
const OXX=14.1, OXZ=-11.6, WT=[242,241,235], LT=[255,226,160];

registerBuilding({ id:'de-hospital', name:'German Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes blue
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const C=DE(H), {flip}=C, {CONC,THREE,add,m,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,GEO,block,flat,pipe,silo,YEL,RED,drum,tufts,wheels,place,stairs}=H, DK=C.STAHL, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); }, edge=(F,a,b,y)=>{ const n=Math.max(1,Math.round((b-a)/1.6)); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.015,a+(b-a)*(i+1)/n-.015,y,y+.3,-.2,.5,shade(WT,.04)); };

  // ---------- ward block: white cube, ribbon windows, balconies with round ends, the name in tall letters ----------
  { block(WX0+.05,WX1-.05,WZ0+.05,WZ1-.05,0,WH,m.slab); const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0)), rb=(F,a,b,Y,h=2.3)=>Y.map(y=>C.bandfenster(F,a,b,y+1.1,y+1.1+h,{ny:2,warm:.16}));
    C.wall(FX,WZ0,WZ1,9.5,WH-.05,'weiss',{holes:rb(FX,WZ0+.7,-2.6,FL.slice(1))}); C.wall(FZ,WX0,WX1,AH-.3,WH-.05,'weiss',{holes:rb(FZ,WX0+.7,-6.9,FL)}); C.wall(BX,WZ0,WZ1,.02,WH-.05,'weiss',{holes:rb(BX,WZ0+.7,WZ1-.7,[.6,5.4,...FL])}); C.wall(BZ,WX0,WX1,.02,WH-.05,'weiss',{holes:rb(BZ,WX0+.7,WX1-.7,[.6,5.4,...FL])});
    FL.slice(1).forEach(y=>C.rundbalkon(FX,-8.9,y+.1,{w:11.2,d:1.7})); C.wandschrift(FX,-.55,WH-.6,'KLINIK',{size:2.12,d0:.1,q:C.SCHWARZ,vert:1});
    const y=flat(WX0,WX1,WZ0,WZ1,WH,{p:.9,o:.3}); trim(FX,WZ0-.3,WZ1+.3,WH+.4,.34); trim(FZ,WX0-.3,WX1+.3,WH+.4,.34); edge(face('x',WX1+.3),WZ0-.3,WZ1+.3,WH+.8); edge(face('z',WZ1+.3),WX0-.3,WX1+.3,WH+.8); C.downpipe(FZ,[-14.6],AH+.3,WH-.3,{q:[92,98,102]}); unit(-12.6,y,-12.6,3.2,1.4,3.6,2); unit(-3.6,y,-12.8,2.4,1.2,2.6); }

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
    const S=[]; [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2],[0,-5.4],[0,5.4],[-5.4,0],[5.4,0]].forEach(([a,b])=>{ S.push([bg([HPX+a,WH+.1,HPZ+b],[HPX+a,HPY-.5,HPZ+b],.22,.22,6),DK]); }); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>{ S.push([bg([HPX+a,WH+.3,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.1,.1,4),DK],[bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,WH+.3,HPZ+d],.1,.1,4),DK]); }); mesh(S,m.beam);
    // ramp from the lift core to the deck
    const R=[]; bb(R,LX0+.2,LX1-.2,HPY-.2,HPY+.05,LZ0-3.2,LZ0+.6,[120,126,130]); [LX0+.2,LX1-.2].forEach(x=>{ [.55,1.1].forEach(h=>R.push([bg([x,HPY+h,LZ0-3.2],[x,HPY+h,LZ0],.05,.05,4),YEL])); }); mesh(R);
    // windsock on its own mast at the far corner
    { const x=-14.2,z=-14.2; add(bg([x,WH+.1,z],[x,WH+7,z],.08,.08,6),m.steel); const W=[]; for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2+i*.0,0,0,-PI/2-.1),i%2?[240,240,236]:[226,104,40]]); } mesh(W); } }

  // ---------- round stair tower of glass with white bands: tallest mass ----------
  { const n=16,hw=SR*Math.tan(PI/n),Y=[AH+.2,...FL.slice(1),WH,WH+3.6]; add(cy(SR-.06,SR-.06,SH-AH+.6,n),m.black,SX,(SH+AH-.6)/2,SZ).rotation.y=PI/n; for(let k=0;k<n;k++){ const F=C.facet(SX,SZ,SR,k*2*PI/n); Y.forEach((y0,i)=>{ const y1=i<Y.length-1?Y[i+1]:SH; glaze(F,-hw+.05,hw-.05,y0+.75,y1,1,i===4?1:2,{warm:.3,fr:0}); F.bb(L,-hw,hw,y0,y0+.75,-.05,.24,shade(WT,.05)); }); F.bb(L,-hw-.05,-hw+.07,AH+.2,SH,-.05,.2,DK); F.bb(L,-hw-.12,hw+.12,SH+.42,SH+.85,-.4,.55,shade(WT,.04)); }
    { const T=[]; C.ringbox(T,SX,SZ,SH+.2,SR+.02,{h:.42,d:.2,n:32,q:[1,1,1]}); mesh(T.map(e=>e[0]),m.team); } add(cy(SR+.2,SR+.2,.7,32),m.slab,SX,SH+.4,SZ); C.lathe(SX,SZ,SH+.85,[[SR-.3,0],[.4,1.0]],{n:16,cols:C.PATINA,th:1.1,v:.12}); add(bg([SX,SH+1.7,SZ],[SX,SH+5.6,SZ],.09,.05,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,SX,SH+5.7,SZ); }

  // ---------- emergency wing: white, long ribbons, glass corner, solar rows ----------
  { block(EX0,EX1-.05,EZ0,EZ1-.05,0,EH,m.slab); const FX=face('x',EX1), FZ=face('z',EZ1), door=[0,4.2]; glaze(FX,door[0],door[1],.1,3.3,4,1,{warm:.45});
    const c1=C.glashaut(FX,10.4,EZ1-.05,.6,EH-1.0,{w:1.15,floor:4.2,warm:.25}), c2=C.glashaut(FZ,4.6,EX1-.05,.6,EH-1.0,{w:1.1,floor:4.2,warm:.25}); L.push([at(GEO(.22,EH-1.4,.22),EX1+.08,(EH-.2)/2,EZ1+.08),DK]);
    const hx=[c1,[door[0]-.3,door[1]+.3,0,3.6],C.bandfenster(FX,-5.8,-1.2,1.2,3.3,{ny:2,warm:.3}),C.bandfenster(FX,5.4,9.4,1.2,3.3,{ny:2,warm:.3}),C.bandfenster(FX,EZ0+.7,9.4,6.6,8.8,{ny:2,warm:.2})], hz=[c2,C.bandfenster(FZ,EX0+.7,3.7,1.2,3.3,{ny:2,warm:.3}),C.bandfenster(FZ,EX0+.7,3.7,6.6,8.8,{ny:2,warm:.2})];
    C.wall(FX,EZ0,EZ1,.02,EH,'weiss',{holes:hx}); C.wall(FZ,EX0,EX1,.02,EH,'weiss',{holes:hz}); const y=flat(EX0,EX1,EZ0,EZ1,EH,{p:.8,o:.3}); trim(FX,EZ0-.3,EZ1+.3,EH+.35,.34); trim(FZ,EX0-.3,EX1+.3,EH+.35,.34); edge(face('x',EX1+.3),EZ0-.3,EZ1+.3,EH+.7); edge(face('z',EZ1+.3),EX0-.3,EX1+.3,EH+.7); C.pvreihen(1.9,EX1-.6,EZ0+2.6,EZ1-.9,y,{step:2.3,d:1.6,w:1.2}); unit(3.2,y,-5.0,2.2,1.1,1.8,1); C.downpipe(FX,[9.9],.1,EH-.4,{q:[92,98,102]}); }
  // canopy: green copper on slim posts
  { C.seamroof({kind:'hip',mat:'kupfer',x0:EX1+.3,x1:CX1-.35,z0:CZ0+.4,z1:CZ1-.4,y:CH+.35,h:1.5,over:.35,ax:'z',ins:3.2}); bx(EX1,CX1,CH-.1,CH+.3,CZ0,CZ1,m.slab); const FC=face('x',CX1); FC.bb(L,CZ0,CZ1,CH-.15,CH+.35,0,.12,DK); face('z',CZ1).bb(L,EX1,CX1,CH-.15,CH+.35,0,.12,DK);
    [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>{ [-.16,.16].forEach(o=>L.push([at(cy(.11,.11,CH,8),CX1-.6,CH/2,z+o),DK])); bb(L,CX1-1.05,CX1-.15,0,.25,z-.45,z+.45,C.BETON[1]); }); [CZ0+2.5,(CZ0+CZ1)/2+1.6,CZ1-2.5].forEach(z=>bx(EX1+1,CX1-1.5,CH-.2,CH-.1,z-.25,z+.25,m.lamp));
      // bay floor with yellow bay lines and a kerb
      const B=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(B,EX1+.05+i*1.28,EX1+1.28*(i+1)-.03,0,.12,CZ0-.3+j*2.3+.03,CZ0-.3+(j+1)*2.3-.03,shade([150,150,146],.2)); [CZ0+.3,1.4,CZ1-.3].forEach(z=>bb(B,EX1+.8,CX1-.4,.12,.15,z-.08,z+.08,YEL)); mesh(B);
    // ambulance backed up to the doors
    { const A=[],x=13.0,z=2.1; bb(A,-3.0,-.1,.55,3.0,-1.15,1.15,[234,236,232]); bb(A,-.1,1.6,.55,2.2,-1.1,1.1,[234,236,232]); bb(A,.9,1.65,1.4,2.1,-1.0,1.0,[84,128,140]); bb(A,-3.05,1.7,1.1,1.5,-1.2,1.2,[214,52,40]);  bb(A,-2.6,-1.7,1.6,2.6,1.16,1.2,[84,128,140]);
      for(let i=0;i<3;i++) bb(A,-3.0+i*.98,-2.12+i*.98,3.0,3.06,-1.1,1.1,[214,216,212]); bb(A,1.6,1.72,.7,1.0,-.9,.9,[230,220,180]); wheels(A,[[-2.2,-1.05],[-2.2,1.05],[.8,-1.05],[.8,1.05]],.5,.32); place(A,x,z,PI);
      // roof light bar on its own, lit and dark copies so the animation can flash it
      { const a=[],b=[]; bb(a,-2.2,-1.0,3.0,3.2,-.6,.6,[90,170,255]); bb(b,-2.2,-1.0,3.0,3.2,-.6,.6,[40,110,180]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } } }

  // ---------- entrance hall: glass on black steel, round-ended roof slab over the doors ----------
  { block(AX0+.05,AX1,AZ0,AZ1-.05,0,AH,m.slab); const FZ=face('z',AZ1), BX=flip(face('x',AX0)); const g=C.glashaut(FZ,-13.2,AX1-.2,.5,AH-.9,{w:1.2,floor:4.1,warm:.32}); C.wall(FZ,AX0,AX1,.02,AH,'weiss',{holes:[g]}); C.wall(BX,AZ0,AZ1,.02,AH,'weiss',{holes:[C.bandfenster(BX,AZ0+1,AZ1-.8,5.6,7.8,{ny:2})]});
    const y=flat(AX0,AX1,AZ0,AZ1,AH,{p:.6,o:.25}); trim(FZ,AX0,AX1+.1,AH+.2,.32); edge(face('z',AZ1+.25),AX0-.25,AX1+.1,AH+.5); C.pvreihen(AX0+.8,-7.2,AZ0+.8,AZ1-.8,y,{step:2.3,d:1.6,w:1.2});
    for(let i=0;i<6;i++) bb(L,-10.4+i*.8+.02,-9.6+i*.8-.02,3.6,3.95,AZ1,AZ1+2.0,shade(WT,.04)); [-10.4,-5.6].forEach(x=>{ L.push([at(new THREE.CylinderGeometry(1,1,.35,14),x,3.775,AZ1+1.0),WT],[at(cy(.1,.1,3.6,8),x,1.8,AZ1+1.1),DK]); }); add(cy(1.1,1.1,2.8,16),m.pane,-8,1.45,AZ1+.2); add(cy(1.2,1.2,.3,16),m.steel,-8,3.0,AZ1+.2); for(let i=0;i<6;i++){ const a=i*PI/6; L.push([at(cy(.07,.07,2.8,5),-8+Math.cos(a)*1.12,1.45,AZ1+.2+Math.sin(a)*1.12),DK]); } stairs(FZ,-11,-5,0,2,.14,.8); }

  // ---------- plant block: clinker with green courses, louvres, goods door, two clinker flues ----------
  { block(PX0,PX1-.05,PZ0+.05,PZ1-.05,0,PH,m.slab); const FX=face('x',PX1), FZ=face('z',PZ1), louv=(F,a,b,y0,y1)=>{ F.bx(a,b,y0,y1,0,.08,m.black); for(let y=y0+.1;y<y1-.1;y+=.32) F.bb(L,a+.05,b-.05,y,y+.16,.06,.3,[132,140,144]); F.bb(L,a-.1,b+.1,y1,y1+.25,0,.3,C.QUADER[2]); F.bb(L,a-.1,b+.1,y0-.25,y0,0,.4,C.QUADER[2]); };
    shutter(FX,-13.4,-9.6,.1,4.4,C.MOOS); hazard(FX,-14,-13.4,0,4.5,0,.55,1); hazard(FX,-9.6,-9,0,4.5,0,.55,1); FX.bx(-14.2,-8.8,4.4,4.9,0,.9,m.steel); const v=[[-14.2,-11.2,8.2,11.8],[-10.3,-7.3,8.2,11.8]], w=[1,10.6,EH+1.4,12.4]; v.forEach(q=>louv(FX,...q)); louv(FZ,...w);
    C.wall(FX,PZ0,PZ1,.02,PH,'klinker',{holes:[...v,[-14.2,-8.8,0,4.9]],bands:[6.4]}); C.wall(FZ,PX0,PX1,.02,PH,'klinker',{holes:[w],bands:[6.4]}); C.wall(flip(face('z',PZ0)),PX0,PX1,.02,PH,'klinker',{bands:[6.4]}); const y=flat(PX0,PX1,PZ0,PZ1,PH,{p:.8,o:.3}); trim(FX,PZ0-.3,PZ1+.3,PH+.35,.34); edge(face('x',PX1+.3),PZ0-.3,PZ1+.3,PH+.7); edge(face('z',PZ1+.3),PX0,PX1+.3,PH+.7);
    unit(3.2,y,-10.8,3.6,1.6,5.0,2); unit(7.4,y,-10.8,3.2,1.6,5.0,2); C.schlot(10.4,-13.2,26,.95,{y0:PH,band:0}); C.schlot(10.4,-9.6,23.5,.8,{y0:PH,band:0}); lampAt(FX,-11.5,5.4); C.downpipe(FX,[PZ1-.4],.1,PH-.4,{q:[92,98,102]}); }

  // ---------- liquid oxygen tank in its fenced compound ----------
  { silo(OXX,OXZ,1.15,8.6,{y0:.9,q:[230,234,234],rows:5,n:14}); const T=[]; [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([a,b])=>T.push([bg([OXX+a,0,OXZ+b],[OXX+a*.6,1.1,OXZ+b*.6],.12,.12,6),[200,204,204]])); bb(T,PX1+.2,15.8,0,.18,PZ0+.2,PZ1-1.2,[160,160,156]);
    // vaporiser fins
    for(let i=0;i<4;i++) bb(T,PX1+.6,PX1+1.0,.2,4.2,-8.8+i*.55,-8.55+i*.55,[200,206,208]);
    // fence
    for(let z=PZ0+.4;z<=PZ1-1.2;z+=1.6) T.push([bg([15.6,.1,z],[15.6,2.2,z],.05,.05,4),[150,156,156]]); [.9,2.1].forEach(h=>T.push([bg([15.6,h,PZ0+.4],[15.6,h,PZ1-1.2],.04,.04,4),[150,156,156]])); mesh(T); }

  mesh(L); mesh(Q,m.sign);
  // supplies on pallets by the goods door
  { const P=[]; [[13.3,-14.6],[13.3,-13.2]].forEach(([x,z])=>{ bb(P,x-.6,x+.6,0,.15,z-.6,z+.6,[176,140,90]); bb(P,x-.55,x+.55,.15,1.2,z-.55,z+.55,shade([214,206,186],.2)); }); drum(P,13.6,-6.2,C.TANNE); mesh(P); }
  tufts([[15.6,12],[-15.4,15.2],[15.4,-15.2],[9.6,15.4]]);
} });
}
