// British hospital (gb-hospital), 3 × 3 tiles, finished building only: the same plan as `hospital`. Kept: tall ward block with the raised helipad (padLamp0..3), lift core,
// low emergency wing with ambulance canopy and ambulance (barOn, barOff), glazed entrance hall, plant block with flue, oxygen tank, green plus on white.
// British: a Victorian pavilion hospital. Wards in deep red brick with white courses and sashes, open white iron balconies on every floor, two eight-sided
// corner turrets with slate caps, the lift core a brick tower with a clock and a slate pyramid, a white iron glasshouse as entrance; the emergency wing is new and white.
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
const WHITE=[[222,227,228],[232,235,235],[213,219,221],[238,240,239],[226,231,232]];
const GREEN=[46,156,98], WT=[236,240,240], DK=[52,60,66], LT=[255,226,160];
const WE=[70,120,96];

registerBuilding({ id:'gb-hospital', name:'British Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes blue
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const C=GB(H), {flip}=C, {skin,CONC,STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,GEO,block,flat,pipe,silo,YEL,drum,tufts,wheels,place}=H;
const panels={tw:2.3,th:1.5,cols:WHITE,mt:m.any}, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const plus=(F,c,y,s,d=.3)=>{ const L=[],G=[]; F.bb(L,c-s/2,c+s/2,y-s/2,y+s/2,d,d+.2,WT); F.bb(L,c-s/2-.15,c+s/2+.15,y-s/2-.15,y+s/2+.15,d-.05,d+.12,[160,168,170]); mesh(L); const a=s*.17,b=s*.4; F.bb(G,c-a,c+a,y-b,y+b,d+.2,d+.34,GREEN); F.bb(G,c-b,c+b,y-a,y+a,d+.2,d+.34,GREEN); mesh(G,m.sign); };
  const L=[],Q=[];   // trims and lamps, merged at the end
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // ---------- ward block: banded brick, sashes, white balconies on every floor, corner turrets, coped parapet ----------
  { const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0)), q={bands:FL.map(y=>y-.05).concat([5])}, o={head:'seg',nx:2,ny:4,warm:.16}, w=1.35, h=2.3, TR=1.65;
    block(WX0,WX1,WZ0,WZ1,0,WH,m.slab);
    const front=(F,a,b,y0,S,cut,low=[])=>{ const P=FL.filter(y=>y>=y0-.1).flatMap(y=>S.filter(s=>!(cut&&y>22&&s<cut)).map(s=>[s,y+1.75])).concat(low); C.sash(F,P,w,h,o); C.wall(F,a,b,y0,WH,'red',{...q,holes:C.holes(P,w,h)}); C.cornice(F,a,b,WH+.1,{h:.9,d:.5}); };
    const BSX=[-5.7,-3,-.3,2.4,5.1], BSZ=[-5.6,-2.7]; front(FX,WZ0,WZ1,EH-.6,[-11,-8.4,...BSX],-7.4); front(FZ,WX0,WX1,0,[-11,-8.4,...BSZ],-7.2,[-13,-10.4,-5.6,-2.8].map(s=>[s,3])); front(BX,WZ0,WZ1,0,C.spread(WZ0+1,WZ1-1,7),0,C.spread(WZ0+1,WZ1-1,7).flatMap(s=>[[s,2.6],[s,7]])); front(BZ,WX0,WX1,0,C.spread(WX0+1,WX1-1,5),0,C.spread(WX0+1,WX1-1,5).flatMap(s=>[[s,2.6],[s,7]]));
    plus(FX,-9.7,27.6,4.7); plus(FZ,-9.7,27.6,4.7);
    // open iron balconies: slab, posts with brackets, fine railings
    const K=[], balc=(F,a,b,Y,d,n)=>{ const top=Y[Y.length-1]+3.7; for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; F.bb(K,s-.11,s+.11,Y[0]-.3,top,d-.2,d,WT); Y.forEach(y=>[-1,1].forEach(e=>{ if((i||e>0)&&(i<n||e<0)) F.bar(K,[s,y+2.9],[s+e*.75,y+3.65],.1,d-.03,WT); })); } Y.forEach(y=>{ for(let i=0;i<n*2;i++) F.bb(K,a+(b-a)*i/n/2+.02,a+(b-a)*(i+1)/n/2-.02,y-.32,y-.04,0,d+.1,shade(C.PORT[2],.08)); F.bb(K,a,b,y+1.1,y+1.2,d-.14,d,WT); F.bb(K,a,b,y+.12,y+.2,d-.12,d-.02,WT); for(let s=a+.2;s<b;s+=.36) F.bb(K,s-.035,s+.035,y+.1,y+1.15,d-.1,d-.03,WE); [a,b].forEach(s=>F.bb(K,s-.05,s+.05,y+1.1,y+1.2,0,d,WT)); }); for(let i=0;i<n*2;i++) F.bb(K,a-.1+(b-a+.2)*i/n/2+.02,a-.1+(b-a+.2)*(i+1)/n/2-.02,top,top+.22,0,d+.3,shade(C.LEAD[i%3],.08)); mesh(K); K.length=0; };
    balc(FX,-7.05,6.5,FL,1.7,5); balc(FZ,-6.95,-1.35,FL,1.5,2);
    // parapet with white coping and team line, lead deck
    C.faces({x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}).forEach(([F,a,b],i)=>{ F.bx(a,b,WH,WH+1.1,-.4,-.02,m.slab); C.wall(F,a,b,WH+.1,WH+1.1,'red'); F.bb(L,a-.1,b+.1,WH+1.05,WH+1.28,-.5,.25,C.PORT[2]); if(i<2) C.teamline(F,a,b,WH-.95,{h:.42,d:.4}); }); { const S=[]; for(let i=0;i<8;i++) for(let j=0;j<8;j++) bb(S,WX0+.4+i*1.65+.03,WX0+.4+(i+1)*1.65-.03,WH-.05,WH+.1,WZ0+.4+j*2.65+.03,WZ0+.4+(j+1)*2.65-.03,shade(pick(C.LEAD),.12)); mesh(S); }
    [[WX0+1.45,WZ1-1.45],[WX1-1.45,WZ0+1.45]].forEach(([x,z])=>C.oct(x,z,TR,0,WH+3.2,{kind:'red',bands:FL.concat([WH+.4]),cap:'spire',ch:5,capc:C.WELSH})); unit(-11.6,WH+.1,-12.8,3,1.4,2.8,2); unit(-5.6,WH+.1,-12.9,2.4,1.2,2.4); [[-14.3,-8],[-14.3,0]].forEach(([x,z])=>C.chim(x,z,WH,WH+4.6,{w:1,d:2.6,kind:'red',pots:5}));
    pipe(L,[[WX1+.45,WH-.6,-7.7],[WX1+.45,PH+.2,-7.7]],.12,DK); }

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
    { const x=-14.2,z=-14.2; add(bg([x,WH+.9,z],[x,WH+7,z],.08,.08,6),m.steel); const W=[]; for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2+i*.0,0,0,-PI/2-.1),i%2?[240,240,236]:[226,104,40]]); } mesh(W); } }

  // ---------- lift and stair core: brick tower with a clock and a slate pyramid ----------
  { const o={x0:LX0,x1:LX1,z0:LZ0,z1:LZ1}, FX=face('x',LX1), FZ=face('z',LZ1), zc=(LZ0+LZ1)/2, xc=(LX0+LX1)/2; C.box(o,WH,LH,'red',{bands:[WH+2]}); [[FX,LZ0,LZ1,zc],[FZ,LX0,LX1,xc]].forEach(([F,a,b,c])=>{ C.dial(F,c,WH+3.75,1.15); C.cornice(F,a,b,LH+.05,{h:.6,d:.35,bs:.7}); C.teamline(F,a,b,WH+1.6,{h:.36,d:.3}); });
    C.seamroof({kind:'tent',x:xc,z:zc,r:2.1*Math.SQRT2,n:4,y:LH,h:4,over:.4,mat:'welsh',fine:.8,band:0,finial:0}); const Fn=flip(face('z',LZ0)); Fn.bb(L,LX0+1,LX1-1,HPY,HPY+2.6,0,.3,C.DGREEN); add(bg([xc,LH+3.7,zc],[xc,44.4,zc],.09,.05,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,xc,44.5,zc); }

// ---------- emergency wing: low white block, ambulance canopy and bay on the sunlit side ----------
  { block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); const FX=face('x',EX1), FZ=face('z',EZ1);
    // sliding doors under the canopy, windows either side and above
    const door=[0,4.2];
    glaze(FX,door[0],door[1],.1,3.3,4,1,{warm:.45}); FX.bb(L,door[0]-.3,door[1]+.3,3.3,3.7,0,.4,WT);
    glaze(FX,-5.6,-1.2,1.2,3.4,4,1,{warm:.3}); glaze(FX,5.4,EZ1-.8,1.2,3.4,8,1,{warm:.2}); glaze(FX,EZ0+.8,EZ1-.8,6.4,8.6,17,1,{warm:.18});
    skin(FX,EZ0+.05,EZ1-.05,.05,EH-.05,{...panels,holes:[[door[0]-.3,door[1]+.3,0,3.7],[-5.6,-1.2,.9,3.7],[5.4,EZ1-.8,.9,3.7],[EZ0+.8,EZ1-.8,6.1,8.9]]});
    glaze(FZ,EX0+.8,EX1-.8,1.2,3.4,7,1,{warm:.2}); glaze(FZ,EX0+.8,EX1-.8,6.4,8.6,7,1,{warm:.2}); skin(FZ,EX0+.05,EX1-.05,.05,EH-.05,{...panels,holes:[[EX0+.8,EX1-.8,.9,3.7],[EX0+.8,EX1-.8,6.1,8.9]]});
    const y=flat(EX0,EX1,EZ0,EZ1,EH,{p:.9,o:.3}); trim(FX,EZ0-.3,EZ1+.3,EH+.45,.4); trim(FZ,EX0-.3,EX1+.3,EH+.45,.4);
    FX.bb(L,EZ0,EZ1,5.0,5.3,0,.5,C.PORT[1]); FZ.bb(L,EX0,EX1,5.0,5.3,0,.5,C.PORT[1]); FX.bb(L,EZ1-.15,EZ1+.25,0,EH,0,.3,WT);
    pipe(L,[[EX1+.35,EH,EZ1-.5],[EX1+.35,.2,EZ1-.5]],.13,WT); pipe(L,[[EX0+.5,EH,EZ1+.35],[EX0+.5,.2,EZ1+.35]],.13,WT);
    lampAt(FX,EZ1-3,4.2); lampAt(FZ,EX1-3,4.2);
    // roof: skylight cells and two units
    { const G=[]; for(let i=0;i<3;i++) for(let j=0;j<6;j++) bb(G,EX0+1.8+i*1.3,EX0+2.95+i*1.3,y,y+.5,1.4+j*1.25,2.5+j*1.25,shade([96,142,150],.3)); mesh(G,m.pane); bb(L,EX0+1.6,EX0+6,y,y+.3,1.2,9.2,[150,152,150]); }
    unit(5.6,y,-3.6,2.6,1.3,3.0,2); unit(6.4,y,11.8,2.2,1.1,2.2);
    // canopy: slab on round columns, fascia with the plus sign, lamps under it
    { const Cc=[]; for(let i=0;i<Math.round((CX1-EX1)/1.2);i++) for(let j=0;j<Math.round((CZ1-CZ0)/1.5);j++){ const a=EX1+i*(CX1-EX1)/Math.round((CX1-EX1)/1.2), b=CZ0+j*(CZ1-CZ0)/Math.round((CZ1-CZ0)/1.5); bb(Cc,a+.04,a+(CX1-EX1)/Math.round((CX1-EX1)/1.2)-.04,CH+.6,CH+.72,b+.04,b+(CZ1-CZ0)/Math.round((CZ1-CZ0)/1.5)-.04,shade([206,212,212],.2)); } mesh(Cc);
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
      { const a=[],b=[]; bb(a,-2.2,-1.0,3.0,3.2,-.6,.6,[90,170,255]); bb(b,-2.2,-1.0,3.0,3.2,-.6,.6,[40,110,180]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } } }
  C.hsign(face('x',EX1+.35),4.6,EH+1.85,'HOSPITAL',{size:1.55,pad:.4,bg:C.SIGNGRN}); { const S=[]; [-.6,4.6,9.8].forEach(z=>bb(S,EX1-.5,EX1+.3,EH+.4,EH+2.6,z-.1,z+.1,DK)); mesh(S); }

  // ---------- entrance hall: white iron glasshouse on a brick foot, columned door ----------
  { block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); C.conservatory({x0:AX0+.3,x1:AX1-.3,z0:AZ0,z1:AZ1-.5},6,2.7,{kind:'red',skip:['z-'],bay:1.15}); const F=face('z',AZ1+.1); F.bx(-9.8,-6.2,0,5.2,-1.2,0,m.white); C.fandoor(F,-8,{w:1.7,h:2.8,q:C.DGREEN,steps:2}); F.bb(L,-10,-6,4.9,5.3,-1.2,.7,C.PORT[2]); C.teamline(F,-9.8,-6.2,4.65,{h:.3,d:.3}); }

  // ---------- boiler house: brick with louvred arches, goods door, chillers, square chimney ----------
  { block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); const FX=face('x',PX1), FZ=face('z',PZ1), ax=[-13,-10.75,-8.5].map(s=>[s,7]), az=[1.2,4.1,7,9.9].map(s=>[s,10.9]), g={ring:C.PORT,warm:0,q:DK}, bands=[6.1,11.9];
    shutter(FX,-13.4,-9.6,.1,4.4,C.DGREEN); hazard(FX,-14,-13.4,0,4.5,0,.55,1); hazard(FX,-9.6,-9,0,4.5,0,.55,1); FX.bx(-14.2,-8.8,4.4,4.9,0,.9,m.steel); C.archwins(FX,ax,1.6,4,g); C.wall(FX,PZ0,PZ1,.02,PH,'red',{bands,holes:[[-14.2,-8.8,0,4.9],...C.archholes(ax,1.6,4)]}); C.wall(FZ,PX0,PX1,EH-.4,PH,'red',{bands:[11.9]}); C.wall(FZ,EX1,PX1,.02,EH-.4,'red',{bands}); C.wall(flip(face('z',PZ0)),PX0,PX1,.02,PH,'red',{bands});
    C.faces({x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}).forEach(([F,a,b],i)=>{ if(i===2) return; F.bx(a,b,PH,PH+.9,-.4,-.02,m.slab); C.wall(F,a,b,PH,PH+.85,'red'); F.bb(L,a-.1,b+.1,PH+.8,PH+1.05,-.5,.35,C.PORT[2]); }); C.teamline(FX,PZ0,PZ1,PH-.6,{h:.4,d:.3}); const y=PH; bx(PX0,PX1,PH-.1,PH+.05,PZ0,PZ1,m.deck);
    unit(3.6,y,-10.8,3.6,1.6,5.0,2); C.millstack(9.4,-12.6,26,2,{y0:PH,kind:'red',taper:.74,band:0,bands:[.5]}); pipe(L,[[PX1+.35,PH,PZ1-.6],[PX1+.35,.2,PZ1-.6]],.13,DK); lampAt(FX,-11.5,5.4); }

// ---------- liquid oxygen tank in its fenced compound ----------
  { silo(OXX,OXZ,1.15,8.6,{y0:.9,q:[230,234,234],rows:5,n:14}); const T=[]; [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([a,b])=>T.push([bg([OXX+a,0,OXZ+b],[OXX+a*.6,1.1,OXZ+b*.6],.12,.12,6),[200,204,204]])); bb(T,PX1+.2,15.8,0,.18,PZ0+.2,PZ1-1.2,[160,160,156]);
    // vaporiser fins
    for(let i=0;i<4;i++) bb(T,PX1+.6,PX1+1.0,.2,4.2,-8.8+i*.55,-8.55+i*.55,[200,206,208]);
    // fence
    for(let z=PZ0+.4;z<=PZ1-1.2;z+=1.6) T.push([bg([15.6,.1,z],[15.6,2.2,z],.05,.05,4),[150,156,156]]); [.9,2.1].forEach(h=>T.push([bg([15.6,h,PZ0+.4],[15.6,h,PZ1-1.2],.04,.04,4),[150,156,156]])); mesh(T); }

  mesh(L); mesh(Q,m.sign);
{ const P=[]; [[13.3,-14.6],[13.3,-13.2]].forEach(([x,z])=>{ bb(P,x-.6,x+.6,0,.15,z-.6,z+.6,[176,140,90]); bb(P,x-.55,x+.55,.15,1.2,z-.55,z+.55,shade([214,206,186],.2)); }); drum(P,13.6,-6.2,C.DGREEN); mesh(P); }
  tufts([[15.6,12],[-15.4,15.2],[15.4,-15.2],[9.6,15.4]]);
} });
}
