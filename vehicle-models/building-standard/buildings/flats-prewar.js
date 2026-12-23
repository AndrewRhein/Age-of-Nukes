// Pre-war Apartments (city style `flats-prewar`), 4 × 4 tiles. Housing.
// Shape comes from the type: a U-shaped brick apartment house around a planted entrance court open to the
// sunlit street (+X). A taller nine-storey back range carries a timber water tank on a steel stand, the two
// seven-storey wings carry black fire escapes on their court and street walls. Limestone base, sills and
// cornices, brick laid as small lapped panels, all freshly repointed and painted.
{
// ---------- shared by every state (metres) ----------
const X0=-20, X1=20, Z0=-20, Z1=20;
const SX1=-7;                         // back range: x X0..SX1, full depth
const WZN=-7.5, WZS=7.5;              // wings: north z Z0..WZN, south z WZS..Z1, x SX1..X1
const GB=4.6, FH=3.4;                 // stone ground storey, upper storey height
const EW=GB+6*FH, ES=GB+8*FH;         // wing and back-range roof levels (7 and 9 storeys)
const TX=-13.4, TZ=-12.6, TY=ES+5.2, TR=2.7, THT=4.8;   // water tank: centre, stand top, radius, height
const LOB=[-7,-1.6,-4.2,4.2], LH=5.4; // lobby pavilion in the court
const FLOORS=n=>Array.from({length:n},(_,i)=>GB+i*FH);   // upper floor levels from the first floor up

const BRICK=[[156,84,62],[146,76,56],[166,94,70],[138,72,54],[152,88,66]];
const BURNTB=[[120,86,72],[100,74,64],[134,98,82],[86,66,58]];
const LIME=[[208,200,182],[196,188,170],[216,210,194],[188,182,166]];
const IRON=[40,42,44], WT=[226,222,210], DK=[52,60,66], LT=[255,226,160];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
// world point on a face: s along it, y up, d out from it
const PT=(F,s,y,d,sg=1)=>F.ax==='x'?[F.p+sg*d,y,s]:[s,y,F.p+sg*d];
// window centres along a wall
const bays=(s0,s1,w=3.4)=>{ const n=Math.max(1,Math.round((s1-s0)/w)),e=(s1-s0)/n; return Array.from({length:n},(_,i)=>s0+(i+.5)*e); };

// parts shared by the states
function kit(H){
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,win,glaze,mesh,GEO,block,pipe,silo,unit,bush,tufts,stairs}=H;
  const brick={tw:1.2,th:1.05,cols:BRICK,mt:m.any}, lime={tw:2.3,th:1.5,cols:LIME,mt:m.any};
  const L=[],Q=[],I=[];   // pale trims, lamps, ironwork, merged by flush()
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.28,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };

  // a brick facade: stone base, string course, punched windows with limestone frames, quoins
  const facade=(F,s0,s1,yTop,{base=1,from=0,skip=[],gw=1}={})=>{ const B=bays(s0+.4,s1-.4), holes=[], hb=[];
    FLOORS(Math.round((yTop-GB)/FH)).forEach(y=>{ if(y<from-.1) return; B.forEach(s=>{ if(skip.some(([a,b,c,d])=>s>a&&s<b&&y+1.7>c&&y+1.7<d)) return; win(F,s,y+1.75,1.3,2.1,{nx:1,ny:2,warm:.12,q:[214,206,188]}); holes.push([s-.95,s+.95,y+.35,y+3.15]); }); });
    if(from<GB) { skin(F,s0+.05,s1-.05,GB,yTop-.05,{...brick,holes}); }
    else skin(F,s0+.05,s1-.05,from,yTop-.05,{...brick,holes});
    if(base&&from<GB){ if(gw) B.forEach(s=>{ if(skip.some(([a,b,c,d])=>s>a&&s<b&&2<d)) return; win(F,s,2.5,1.5,2.2,{nx:2,ny:2,warm:.2,q:[226,220,206]}); hb.push([s-1.1,s+1.1,1.1,3.9]); });
      skip.forEach(q=>hb.push(q)); skin(F,s0+.05,s1-.05,.05,GB-.05,{...lime,holes:hb}); F.bb(L,s0-.2,s1+.2,GB-.1,GB+.35,0,.55,shade(LIME[0],.1)); F.bb(L,s0-.2,s1+.2,0,.55,0,.4,shade(LIME[3],.1)); }
    // quoins up both corners
    [s0,s1].forEach((c,k)=>{ for(let y=GB+.3,i=0;y<yTop-.6;y+=.95,i++){ const w=i%2?.6:1.05; k?F.bb(L,c-w,c+.02,y,y+.8,0,.28,shade(LIME[1],.12)):F.bb(L,c-.02,c+w,y,y+.8,0,.28,shade(LIME[1],.12)); } });
    // string course above the second floor
    if(from<GB+FH) F.bb(L,s0-.1,s1+.1,GB+FH*2-.15,GB+FH*2+.15,0,.36,shade(LIME[0],.1)); };

  // cornice: frieze with the team band, dentils, projecting slab, brick parapet with stone coping
  const cornice=(F,s0,s1,y,team=1)=>{ if(team) trim(F,s0+.2,s1-.2,y-.75,.34); F.bb(L,s0-.6,s1+.6,y-.3,y+.05,0,.55,shade(LIME[0],.08));
    for(let s=s0+.2;s<s1-.2;s+=.62) F.bb(L,s,s+.3,y-.62,y-.3,0,.42,shade(LIME[2],.08)); F.bb(L,s0-.9,s1+.9,y+.05,y+.5,0,.95,shade(LIME[2],.08));
    skin(F,s0-.4,s1+.4,y+.5,y+1.5,{...brick,th:1.0}); F.bb(L,s0-.6,s1+.6,y+1.5,y+1.78,-.2,.25,shade(LIME[0],.08)); };
  const roofdeck=(x0,x1,z0,z1,y)=>{ bx(x0,x1,y-.2,y+.12,z0,z1,m.deck); const G=[]; for(let x=x0+.6;x<x1-1.2;x+=2.4) for(let z=z0+.6;z<z1-1.2;z+=2.4) bb(G,x,x+2.3,y+.12,y+.2,z,z+2.3,shade([96,98,100],.25)); mesh(G); [[x0,x1,z0,z0+.4],[x0,x1,z1-.4,z1],[x0,x0+.4,z0,z1],[x1-.4,x1,z0,z1]].forEach(q=>bx(q[0],q[1],y,y+1.5,q[2],q[3],m.slab)); };

  // fire escape: a landing at each floor, rails, and a stair zig-zagging between them
  const escape=(F,s0,s1,ys)=>{ const d0=.1,d1=1.45; ys.forEach((y,i)=>{ const yl=y+.1; F.bb(I,s0,s1,yl-.14,yl,d0,d1,IRON); for(let s=s0+.15;s<s1;s+=.3) F.bb(I,s,s+.12,yl-.2,yl-.12,d0,d1,[64,66,68]);
      F.bb(I,s0,s1,yl+1.0,yl+1.08,d1-.08,d1,IRON); F.bb(I,s0,s1,yl+.5,yl+.56,d1-.06,d1,IRON); [s0,s1].forEach(s=>F.bb(I,s-.04,s+.04,yl+.5,yl+1.08,d0,d1,IRON)); for(let s=s0;s<=s1+.01;s+=(s1-s0)/4) F.bb(I,s-.04,s+.04,yl,yl+1.08,d1-.08,d1,IRON);
      [s0+.2,s1-.2].forEach(s=>I.push([bg(PT(F,s,yl,d0+.1),PT(F,s,yl-.6,d1-.1),.05,.05,4),IRON]));
      if(i<ys.length-1){ const a=i%2?s1-.4:s0+.4,b=i%2?s0+2.4:s1-2.4,y1=ys[i+1]+.1; [.55,1.25].forEach(d=>I.push([bg(PT(F,a,yl,d),PT(F,b,y1,d),.06,.06,4),IRON])); for(let k=1;k<9;k++){ const t=k/9; I.push([bg(PT(F,a+(b-a)*t,yl+(y1-yl)*t,.55),PT(F,a+(b-a)*t,yl+(y1-yl)*t,1.25),.05,.05,4),[70,72,74]]); } } });
    const y0=ys[0]+.1; [s1-.9,s1-.5].forEach(s=>I.push([bg(PT(F,s,y0-.1,1.3),PT(F,s,y0-2.6,1.3),.04,.04,4),IRON])); };

  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(I.length) mesh(I); L.length=Q.length=I.length=0; };
  return {brick,lime,L,Q,I,lampAt,facade,cornice,roofdeck,escape,flush};
}

registerBuilding({ id:'flats-prewar', name:'Pre-war Apartments', role:'Houses citizens · 4 × 4 tiles', dist:120, ty:18, seed:199,

build(H){
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,win,glaze,mesh,GEO,block,pipe,silo,unit,bush,tufts,stairs}=H;
  const {brick,lime,L,Q,I,lampAt,facade,cornice,roofdeck,escape,flush}=kit(H);
  // ---------- back range: nine storeys, full depth ----------
  { block(X0,SX1,Z0,Z1,0,ES,m.slab); const FX=face('x',SX1), FZ=face('z',Z1), BX=flip(face('x',X0)), BZ=flip(face('z',Z0));
    facade(FX,WZN,WZS,ES,{skip:[[LOB[2]-.2,LOB[3]+.2,0,LH+.2]],gw:1}); facade(FX,Z0,WZN,ES,{from:EW+1.8,base:0}); facade(FX,WZS,Z1,ES,{from:EW+1.8,base:0});
    facade(FZ,X0,SX1,ES); facade(BX,Z0,Z1,ES); facade(BZ,X0,SX1,ES);
    [[FX,Z0,Z1],[FZ,X0,SX1]].forEach(([F,a,b])=>cornice(F,a,b,ES)); [[BX,Z0,Z1],[BZ,X0,SX1]].forEach(([F,a,b])=>cornice(F,a,b,ES,0));
    roofdeck(X0,SX1,Z0,Z1,ES+.5);
    // stair and lift bulkhead in brick, two chimney stacks, skylights, vents
    { const x0=-17.2,x1=-10.4,z0=4.2,z1=10.4,y=ES+.6,h=4.6; block(x0,x1,z0,z1,y,y+h,m.slab); const F1=face('x',x1),F2=face('z',z1);
      skin(F1,z0+.05,z1-.05,y,y+h,{...brick,holes:[[z0+1.4,z0+3,y,y+2.6]]}); skin(F2,x0+.05,x1-.05,y,y+h,brick); skin(flip(face('x',x0)),z0+.05,z1-.05,y,y+h,brick); skin(flip(face('z',z0)),x0+.05,x1-.05,y,y+h,brick);
      F1.bb(L,z0+1.5,z0+2.9,y,y+2.5,0,.18,[70,92,80]); lampAt(F1,z0+2.2,y+2.8); win(F2,(x0+x1)/2,y+2.6,1.2,1.4,{nx:2,ny:1,warm:.3});
      bx(x0-.4,x1+.4,y+h,y+h+.4,z0-.4,z1+.4,m.slab); F1.bb(L,z0-.4,z1+.4,y+h,y+h+.42,0,.42,shade(LIME[0],.08)); F2.bb(L,x0-.4,x1+.4,y+h,y+h+.42,0,.42,shade(LIME[0],.08)); unit((x0+x1)/2,y+h+.4,(z0+z1)/2,2.4,1.0,2.6); }
    [[-18.6,15.6],[-8.6,-1.4]].forEach(([x,z])=>{ const y=ES+.6; block(x-.8,x+.8,z-1.4,z+1.4,y,y+3.4,m.slab); skin(face('x',x+.8),z-1.35,z+1.35,y,y+3.4,{...brick,tw:.95,th:.9}); skin(face('z',z+1.4),x-.75,x+.75,y,y+3.4,{...brick,tw:.8,th:.9}); bb(L,x-.95,x+.95,y+3.4,y+3.75,z-1.55,z+1.55,shade(LIME[0],.08)); [-.7,0,.7].forEach(o=>L.push([at(cy(.2,.24,.7,8),x,y+4.1,z+o),[150,90,66]])); });
    { const G=[]; [[-17.6,-6],[-12.6,-1]].forEach(([x,z])=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(G,x+i*1.25,x+i*1.25+1.15,ES+.7,ES+1.3,z+j*1.25,z+j*1.25+1.15,shade([96,142,150],.3)); bb(L,x-.2,x+2.7,ES+.5,ES+.8,z-.2,z+3.9,[150,150,146]); }); mesh(G,m.pane); }
    pipe(L,[[-9.6,ES+.6,13],[-9.6,ES+1.8,13]],.22,[170,172,166]); pipe(L,[[-17.8,ES+.6,-3],[-17.8,ES+1.6,-3]],.2,[170,172,166]);
    // downpipes on the back corners
    pipe(L,[[SX1+.3,ES+.4,Z1+.3],[SX1+.3,EW+.4,Z1+.3]],.13,WT); pipe(L,[[SX1+.3,ES+.4,Z0-.3],[SX1+.3,EW+.4,Z0-.3]],.13,WT); }

  // ---------- the wings: seven storeys, fire escapes on the court and street walls ----------
  const wing=(z0,z1,n)=>{ block(SX1,X1,z0,z1,0,EW,m.slab); const FX=face('x',X1), FZ=face('z',z1), BZ=flip(face('z',z0));
    // street end: entrance door with a stone surround in the middle bay
    const mid=(z0+z1)/2; facade(FX,z0,z1,EW,{skip:[[mid-1.4,mid+1.4,0,4.4]]}); { FX.bb(L,mid-1.6,mid+1.6,0,4.2,0,.5,shade(LIME[2],.08)); FX.bx(mid-1.0,mid+1.0,.3,3.3,.45,.6,m.black); const G=[]; FX.bb(G,mid-.9,mid-.05,.35,3.25,.55,.68,[70,92,80]); FX.bb(G,mid+.05,mid+.9,.35,3.25,.55,.68,[66,88,76]); mesh(G); glaze(FX,mid-.9,mid+.9,3.35,4.05,3,1,{warm:.5,fr:0,d:.55}); FX.bb(L,mid-1.9,mid+1.9,4.2,4.6,0,1.1,shade(LIME[0],.08)); lampAt(FX,mid-1.9,3.2); lampAt(FX,mid+1.9,3.2); stairs(FX,mid-1.6,mid+1.6,.6,2,.16,.45,LIME[1]); }
    facade(FZ,SX1,X1,EW); facade(BZ,SX1,X1,EW,{gw:0});
    cornice(FX,z0,z1,EW); cornice(FZ,SX1,X1,EW,n?1:0); cornice(BZ,SX1,X1,EW,n?0:1);
    // raised parapet over the street end with a stone medallion
    { const y=EW; block(X1-.7,X1-.05,mid-3.4,mid+3.4,y+1.5,y+3.3,m.slab); skin(FX,mid-3.4,mid+3.4,y+1.5,y+3.3,{...brick,th:.9}); FX.bb(L,mid-3.7,mid+3.7,y+3.3,y+3.6,-.8,.3,shade(LIME[0],.08)); FX.bb(L,mid-1.6,mid+1.6,y+3.6,y+4.2,-.6,.2,shade(LIME[0],.08)); L.push([at(cy(.75,.75,.3,14),X1+.3,y+2.4,mid,0,0,PI/2),shade(LIME[2],.08)]); }
    roofdeck(SX1,X1,z0,z1,EW+.5);
    // fire escape on the visible long wall
    if(!n){ const F=face('z',z1); escape(F,5.6,9.4,FLOORS(6).slice(1)); escape(F,-4.6,-.8,FLOORS(6).slice(1)); }
    // roof: water heater flue, skylight, two units, hatch, chimney on the party wall
    { const y=EW+.6,G=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(G,6+i*1.25,7.15+i*1.25,y,y+.55,mid-1.3+j*1.3,mid-.15+j*1.3,shade([96,142,150],.3)); mesh(G,m.pane); bb(L,5.8,11.2,y-.1,y+.2,mid-1.5,mid+1.5,[150,150,146]);
      unit(15.2,y,mid-1.8,2.4,1.1,2.6,1); unit(1.6,y,mid+2,2.0,1.0,2.2,1); bb(L,-3.4,-2,y,y+.8,mid-2.6,mid-1.2,[120,122,120]);
      const cx=17.4,cz=n?z0+2.2:z1-2.2; block(cx-.8,cx+.8,cz-1.2,cz+1.2,y,y+2.8,m.slab); skin(face('x',cx+.8),cz-1.15,cz+1.15,y,y+2.8,{...brick,tw:.8,th:.9}); skin(face('z',cz+1.2),cx-.75,cx+.75,y,y+2.8,{...brick,tw:.8,th:.9}); bb(L,cx-.95,cx+.95,y+2.8,y+3.1,cz-1.35,cz+1.35,shade(LIME[0],.08)); [-.5,.5].forEach(o=>L.push([at(cy(.2,.24,.6,8),cx,y+3.4,cz+o),[150,90,66]])); }
    pipe(L,[[X1+.3,EW+.4,n?z0+.4:z1-.4],[X1+.3,.3,n?z0+.4:z1-.4]],.13,WT); };
  wing(Z0,WZN,1); wing(WZS,Z1,0);
  // roof terrace on the south wing: timber deck, planters, a steel pergola
  { const y=EW+.62,D=[],P=[]; for(let x=8.4;x<18.8;x+=1.3) for(let z=9.2;z<18.4;z+=1.5) bb(D,x,x+1.24,y,y+.14,z,z+1.44,shade([190,146,98],.25)); mesh(D);
    [[8.4,18.8,9,9.6],[8.4,18.8,18,18.6],[18.2,18.8,9.6,18]].forEach(([a,b,c,d])=>{ bb(P,a,b,y,y+.8,c,d,shade(LIME[1],.08)); }); mesh(P); const B=[]; bush(B,13.6,y+.9,9.3,9.8,.3,.4,16); bush(B,13.6,y+.9,18.3,9.8,.3,.4,16); bush(B,18.5,y+.9,13.8,.4,.3,7.6,10); mesh(B,m.leaf);
    const S=[]; [[9,10.2],[9,17.4],[14,10.2],[14,17.4]].forEach(([x,z])=>S.push([at(GEO(.18,2.8,.18),x,y+1.4,z),[52,58,62]])); [10.2,17.4].forEach(z=>bb(S,8.9,14.1,y+2.8,y+3.0,z-.1,z+.1,[52,58,62])); for(let x=9.1;x<14.1;x+=.55) bb(S,x,x+.14,y+3.0,y+3.16,10,17.6,[182,140,94]); mesh(S); }
  // court-facing wall of the north wing: fire escape in the sun
  { const F=face('z',WZN); escape(F,3.4,7.2,FLOORS(6).slice(1)); escape(F,12.6,16.4,FLOORS(6).slice(1)); }

  // ---------- lobby pavilion in the court: limestone, bronze doors, dark canopy ----------
  { const [x0,x1,z0,z1]=LOB; block(x0,x1,z0,z1,0,LH,m.slab); const FX=face('x',x1),FZ=face('z',z1);
    glaze(FX,z0+.7,z1-.7,.25,3.6,6,2,{warm:.45}); skin(FX,z0+.05,z1-.05,.05,LH-.05,{...lime,holes:[[z0+.5,z1-.5,0,3.9]]}); skin(FZ,x0+.05,x1-.05,.05,LH-.05,lime); win(FZ,(x0+x1)/2,2.4,1.6,2,{nx:2,ny:2,warm:.4});
    bx(x0,x1+.5,LH,LH+.5,z0-.3,z1+.3,m.slab); FX.bb(L,z0-.3,z1+.3,LH,LH+.55,.45,.6,shade(LIME[2],.08)); trim(FX,z0,z1,LH-.6,.3);
    // canopy on two bronze posts, lamps under it
    bx(x1,x1+3.4,3.9,4.25,-1.9,1.9,m.dark); FX.bb(L,-1.95,1.95,4.15,4.45,3.3,3.5,[150,120,70]); [-1.7,1.7].forEach(z=>add(cy(.09,.09,3.9,8),m.steel,x1+3.2,1.95,z)); bx(x1+.6,x1+2.8,3.8,3.9,-.5,.5,m.lamp);
    stairs(FX,-1.9,1.9,0,2,.14,.5,LIME[1]); add(new THREE.SphereGeometry(.12,6,4),m.lamp,x1+.1,3.7,z0+.3); }

  // ---------- court: path, planted beds, street railing with stone piers and an iron gate ----------
  { const P=[],G=[]; for(let x=LOB[1]+3.6;x<X1-.2;x+=1.2) for(let k=-1;k<1;k++) bb(P,x,x+1.14,0,.08,k*1.2+.03,k*1.2+1.17,shade([196,190,176],.2)); mesh(P);
    [[-1,1],[1,1]].forEach(([s])=>{ const z0=s>0?2.6:-6.6,z1=s>0?6.6:-2.6; bb(G,LOB[1]+.6,X1-1.4,0,.42,z0,z1,shade(LIME[1],.1)); bb(G,LOB[1]+.9,X1-1.7,.3,.5,z0+.3,z1-.3,[86,72,56]); mesh(G); const B=[]; for(let x=LOB[1]+1.6;x<X1-2;x+=2.4) bush(B,x,.6,(z0+z1)/2,1.6,.5,2.6,7); mesh(B,m.leaf); G.length=0; });
    // piers and railing at the street line
    [-6.9,-1.6,1.6,6.9].forEach(z=>{ bb(L,X1-.5,X1+.5,0,3.1,z-.5,z+.5,shade(LIME[0],.08)); bb(L,X1-.65,X1+.65,3.1,3.4,z-.65,z+.65,shade(LIME[2],.08)); add(new THREE.SphereGeometry(.32,10,8),m.lamp,X1,3.75,z); });
    [[-6.4,-2.1],[2.1,6.4]].forEach(([a,b])=>{ bb(I,X1-.25,X1+.25,0,.6,a,b,shade(LIME[1],.1)); for(let z=a+.15;z<b;z+=.3) bb(I,X1-.04,X1+.04,.6,2.5,z,z+.06,IRON); [1.1,2.4].forEach(y=>bb(I,X1-.06,X1+.06,y,y+.08,a,b,IRON)); });
    for(let z=-1.0;z<1.1;z+=.26) bb(I,X1-.04,X1+.04,.1,2.7-Math.abs(z)*.4+.4,z,z+.06,IRON); [.4,1.6,2.5].forEach(y=>bb(I,X1-.06,X1+.06,y,y+.08,-1.1,1.1,IRON)); bb(I,X1-.06,X1+.06,0,2.9,-.04,.04,IRON);
    tufts([[X1+.6,-8.6],[X1+.6,8.6],[-6.6,20.6],[19,20.6],[X1+.6,-14]]); }
  // ---------- water tank on its steel stand, the skyline feature ----------
  { const S=[],y0=ES+.6; [[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>[TX+a*1.9,TZ+b*1.9]).forEach(([x,z])=>{ S.push([bg([x,y0,z],[x,TY,z],.16,.16,6),[60,64,66]],[at(GEO(.7,.3,.7),x,y0+.15,z),[150,148,142]]); });
    [[-1.9,-1.9,1.9,-1.9],[1.9,-1.9,1.9,1.9],[1.9,1.9,-1.9,1.9],[-1.9,1.9,-1.9,-1.9]].forEach(([a,b,c,d])=>{ S.push([bg([TX+a,y0+.4,TZ+b],[TX+c,TY-.4,TZ+d],.07,.07,4),[70,74,76]],[bg([TX+a,TY-.4,TZ+b],[TX+c,y0+.4,TZ+d],.07,.07,4),[70,74,76]]); });
    bb(S,TX-3.1,TX+3.1,TY-.25,TY,TZ-3.1,TZ+3.1,[84,86,86]); for(let i=0;i<10;i++) bb(S,TX-3.1+i*.62,TX-2.7+i*.62,TY,TY+.08,TZ-3.1,TZ+3.1,[120,108,90]);
    [[TX+3.05,1],[TX-3.05,1]].forEach(([x])=>{ S.push([bg([x,TY,TZ-3.1],[x,TY,TZ+3.1],.05,.05,4),[60,64,66]],[bg([x,TY+1,TZ-3.1],[x,TY+1,TZ+3.1],.05,.05,4),[60,64,66]]); [-3,0,3].forEach(o=>S.push([bg([x,TY,TZ+o],[x,TY+1,TZ+o],.05,.05,4),[60,64,66]])); });
    for(let y=y0+.3;y<TY;y+=.45) S.push([at(GEO(.08,.08,.8),TX+2.3,y,TZ),[60,64,66]]); [-.4,.4].forEach(o=>S.push([bg([TX+2.3,y0,TZ+o],[TX+2.3,TY+1,TZ+o],.05,.05,4),[60,64,66]])); mesh(S);
    silo(TX,TZ,TR,THT,{y0:TY+.05,q:[188,140,92],rows:3,n:18,band:.6});
    const H2=[]; [.5,1.3,2.1,2.9,3.7,4.4].forEach(h=>H2.push([at(cy(TR+.32,TR+.32,.12,20),TX,TY+h,TZ),[54,58,60]])); mesh(H2); }

  flush();
},

// 1: foundation slabs, stone footings, the first columns, brick and steel on site
build1(H){
  const {m,block,face,skin,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL,at,cy,bg,GEO}=H, {lime,L,flush}=kit(H);
  block(X0,SX1,Z0,Z1,0,.5,m.slab); block(SX1,X1,Z0,WZN,0,.5,m.slab); block(SX1,X1,WZS,Z1,0,.5,m.slab);
  // limestone footing course started on the street walls
  [[face('x',X1),Z0,WZN],[face('x',X1),WZS,Z1],[face('z',Z1),SX1,X1-9],[face('x',SX1),WZN,WZS]].forEach(([F,a,b])=>{ block(F.ax==='x'?F.p-.6:a,F.ax==='x'?F.p:b,F.ax==='x'?a:F.p-.6,F.ax==='x'?b:F.p,.5,1.6,m.slab); skin(F,a+.05,b-.05,.5,1.6,{...lime,th:1.1}); });
  steelframe(X0+.4,SX1-.4,Z0+.4,Z1-.4,ES,{nx:3,nz:8,floors:9,upto:.15}); steelframe(SX1+.4,X1-.5,Z0+.4,WZN-.4,EW,{nx:6,nz:2,floors:7,upto:.2}); steelframe(SX1+.4,X1-.5,WZS+.4,Z1-.4,EW,{nx:6,nz:2,floors:7,upto:.12});
  const P=[]; // pallets of brick, stone blocks, steel beams, the crane footing in the court
  [[4,-3],[4,-.6],[6.6,-3],[12,3.6]].forEach(([x,z])=>{ bb(P,x-1,x+1,0,.18,z-1,z+1,[170,130,82]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(P,x-.95+i*.48,x-.5+i*.48,.18,1.25,z-.95+j*.48,z-.5+j*.48,shade(pick(BRICK),.2)); });
  for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(P,14+i*1.3,15.2+i*1.3,0,.8,-4.6+j*1.1,-3.6+j*1.1,shade(LIME[i%4],.1));
  for(let k=0;k<5;k++) bb(P,-1+k*.05,9,.0+(k>>1)*.42,.4+(k>>1)*.42,4.8+(k%2)*.7,5.25+(k%2)*.7,shade(pick(PRIMER),.2));
  bb(P,8.2,11.8,0,.7,-1.8,1.8,[150,148,142]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>P.push([at(cy(.12,.12,.5,6),10+a*1.2,.95,b*1.2),[70,70,70]])); bb(P,9.2,10.8,.7,3.6,-.8,.8,YEL);
  [[X1-.4,Z0+.4],[X1-.4,Z1-.4],[X0+.4,Z1-.4],[X1-.4,WZN-.4],[X1-.4,WZS+.4]].forEach(([x,z])=>bb(P,x-.12,x+.12,.4,1.7,z-.12,z+.12,YEL)); mesh(P);
  siteboard(17.4,0); flush();
},
// 2: the whole steel frame floor by floor, stone ground storey going on, scaffold, a tower crane in the court
build2(H){
  const {m,block,face,skin,steelframe,siteboard,scaffold,mesh,bb,shade,pick,lattice,YEL,add,cy,bg,win,glaze}=H, {brick,lime,L,flush,facade}=kit(H);
  block(X0,SX1,Z0,Z1,0,.5,m.slab); block(SX1,X1,Z0,WZN,0,.5,m.slab); block(SX1,X1,WZS,Z1,0,.5,m.slab);
  steelframe(X0+.4,SX1-.4,Z0+.4,Z1-.4,ES,{nx:3,nz:8,floors:9}); steelframe(SX1+.4,X1-.5,Z0+.4,WZN-.4,EW,{nx:6,nz:3,floors:7}); steelframe(SX1+.4,X1-.5,WZS+.4,Z1-.4,EW,{nx:6,nz:3,floors:7});
  for(let k=1;k<=9;k++){ const y=ES*k/9; bx3(X0+.5,SX1-.5,Z0+.5,Z1-.5,y); } for(let k=1;k<=7;k++){ const y=EW*k/7; if(k<6) bx3(SX1+.5,X1-.6,Z0+.5,WZN-.5,y); if(k<4) bx3(SX1+.5,X1-.6,WZS+.5,Z1-.5,y); }
  function bx3(x0,x1,z0,z1,y){ H.bx(x0,x1,y-.42,y-.12,z0,z1,m.deck); }
  // ground storey: stone base and the first brick on the street walls of the south wing and court
  { const FX=face('x',X1), FZ=face('z',Z1); block(X1-.6,X1,WZS,Z1,.5,GB+FH,m.slab); facade(FX,WZS,Z1,GB+FH); block(SX1,X1,Z1-.6,Z1,.5,GB,m.slab); skin(FZ,SX1+.05,X1-.05,.5,GB,{...lime}); [2,6,10,14,18].forEach(x=>win(FZ,x-2,2.5,1.5,2.2,{nx:2,ny:2,warm:0}));
    block(X1-.6,X1,Z0,WZN,.5,GB,m.slab); skin(FX,Z0+.05,WZN-.05,.5,GB,lime); }
  scaffold(face('x',X1),Z0+.2,WZN-.2,EW*.62,.4); scaffold(face('z',Z1),SX1+.3,X1-.3,GB+FH*2.2,.4); scaffold(face('x',SX1),WZN+.4,WZS-.4,ES*.45,.4);
  // tower crane in the court, jib over the street wings, lifting a pallet of brick
  { const C=[],X=6,Z=0,top=ES+12,Yq=[222,160,38]; lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); lattice(C,[X-5.6,top+1,Z],[X+14.6,top+1,Z],[0,1,0],[0,0,1],.62,Yq,.11);
    bb(C,X-1.6,X+1.6,0,.6,Z-1.6,Z+1.6,[150,148,142]); bb(C,X-5.8,X-3.4,top-.6,top+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,top-1.4,top-.4,Z+.9,Z+2.3,[84,128,140]);
    [[X+13,top+1.6],[X-5,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,top+1.6,Z],[X,top+5.4,Z],.14,.14,4),Yq]));
    const hx=X+11.2,hy=EW+6; C.push([bg([hx,top+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); bb(C,hx-.4,hx+.4,hy+1,hy+1.5,Z-.3,Z+.3,Yq); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.push([bg([hx+a*.9,hy+.2,Z+b*.9],[hx,hy+1,Z],.04,.04,4),[40,40,40]]));
    bb(C,hx-1,hx+1,hy-.2,hy,Z-1,Z+1,[170,130,82]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(C,hx-.95+i*.48,hx-.5+i*.48,hy,hy+.9,Z-.95+j*.48,Z-.5+j*.48,shade(pick(BRICK),.2)); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
  siteboard(17.4,0); flush();
},
// 3: closed in to the seventh floor, the top two floors of the back range and one cornice still open, tank stand up
build3(H){
  const {m,block,face,skin,steelframe,siteboard,scaffold,mesh,bb,bg,at,cy,shade,pick,GEO,silo,trim,win}=H, {brick,lime,L,I,flush,facade,cornice,roofdeck,escape}=kit(H);
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  // back range: brick to the seventh floor, steel and part of the brick above
  block(X0,SX1,Z0,Z1,0,EW,m.slab); { const FX=face('x',SX1),FZ=face('z',Z1);
    facade(FX,WZN,WZS,EW,{skip:[[LOB[2]-.2,LOB[3]+.2,0,LH+.2]]}); facade(FZ,X0,SX1,EW); facade(flip(face('x',X0)),Z0,Z1,EW); facade(flip(face('z',Z0)),X0,SX1,EW);
    steelframe(X0+.3,SX1-.3,Z0+.3,Z1-.3,ES-EW,{nx:3,nz:8,floors:2}); H.root.children.slice(-1)[0].position.y=EW; H.bx(X0+.4,SX1-.4,EW+FH-.4,EW+FH-.1,Z0+.4,Z1-.4,m.deck);
    block(X0,SX1,Z1-.6,Z1,EW,EW+FH,m.slab); skin(FZ,X0+.05,SX1-.05,EW,EW+FH,{...brick,holes:[-17.1,-13.7,-10.3].map(s=>[s-.95,s+.95,EW+.35,EW+3.15])}); [-17.1,-13.7,-10.3].forEach(s=>win(FZ,s,EW+1.75,1.3,2.1,{nx:1,ny:2,warm:0}));
    scaffold(FZ,X0+.3,SX1-.3,ES-1,.4); }
  // the wings are closed; the south wing still waits for its cornice and fire escapes
  const wing=(z0,z1,n)=>{ block(SX1,X1,z0,z1,0,EW,m.slab); const FX=face('x',X1),FZ=face('z',z1),BZ=flip(face('z',z0)); facade(FX,z0,z1,EW); facade(FZ,SX1,X1,EW); facade(BZ,SX1,X1,EW,{gw:0});
    if(n){ cornice(FX,z0,z1,EW); cornice(FZ,SX1,X1,EW); roofdeck(SX1,X1,z0,z1,EW+.5); escape(FZ,3.4,7.2,FLOORS(6).slice(1)); escape(FZ,12.6,16.4,FLOORS(6).slice(1)); }
    else { H.bx(SX1,X1,EW-.2,EW+.1,z0,z1,m.deck); scaffold(FX,z0+.3,z1-.3,EW-1,.4); const P=[]; for(let k=0;k<6;k++) bb(P,4+k*.1,12,EW+.1+(k>>1)*.4,EW+.45+(k>>1)*.4,10+(k%2)*.8,10.6+(k%2)*.8,shade(LIME[0],.1)); mesh(P); } };
  wing(Z0,WZN,1); wing(WZS,Z1,0);
  // lobby walls up, no canopy yet
  { const [x0,x1,z0,z1]=LOB; block(x0,x1,z0,z1,0,LH,m.slab); skin(face('x',x1),z0+.05,z1-.05,.05,LH-.05,lime); skin(face('z',z1),x0+.05,x1-.05,.05,LH-.05,lime); }
  // water tank stand on the back range, staves stacked beside it
  { const S=[],y0=EW+FH; [[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>[TX+a*1.9,TZ+b*1.9]).forEach(([x,z])=>S.push([bg([x,y0,z],[x,y0+5.2,z],.16,.16,6),[60,64,66]])); bb(S,TX-3.1,TX+3.1,y0+4.95,y0+5.2,TZ-3.1,TZ+3.1,[84,86,86]);
    for(let k=0;k<12;k++) bb(S,TX+3.6,TX+3.9+(k%4)*0,y0+.1+(k>>2)*.3,y0+.38+(k>>2)*.3,TZ-2+(k%4)*.5,TZ-1.6+(k%4)*.5,shade([188,140,92],.2)); mesh(S); }
  flush(); siteboard(17.4,0);
},
// 1: burnt out: roofs and floors gone, ragged brick walls with black window holes, the water tank down in the court
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,at,cy,shade,pick,GEO,silo,trim,THREE,add,group,merge,J,PI}=H, {L,I,flush}=kit(H);
  scorch(X0,X1,Z0,Z1);
  const holes=(F,s0,s1,hf,sg=1)=>{ const R=[]; bays(s0+.4,s1-.4).forEach(s=>{ [1,...FLOORS(8)].forEach((y,k)=>{ const yy=k?y+.8:1.3; if(yy+2.6<hf(s)-.3) { F.bb(R,s-.7,s+.7,yy,yy+2.3,.08,.2,shade([20,18,16],.3)); F.bb(R,s-.55,s+.55,yy+2.3,yy+3.2,.06,.14,shade([44,38,34],.3)); } }); }); mesh(R); };
  const shell=(F,s0,s1,hf,sg)=>{ broken(F,s0,s1,hf,{cols:BURNTB,t:.6}); holes(F,s0,s1,hf); };
  const hB=s=>22-Math.abs(s-4)*.45+Math.sin(s*1.3)*1.6, hW=s=>15-Math.abs(s-7)*.6+Math.sin(s*1.7)*1.4;
  block(X0+.6,SX1-.6,Z0+.6,Z1-.6,0,1.5,m.dark); block(SX1,X1-.6,Z0+.6,WZN-.6,0,1.2,m.dark); block(SX1,X1-.6,WZS+.6,Z1-.6,0,1.2,m.dark);
  shell(face('x',SX1),WZN,WZS,s=>Math.min(hB(s),20)); shell(face('z',Z1),X0,SX1,s=>24-(s+20)*.35); shell(face('x',X0+.6),Z0,Z1,s=>25-Math.abs(s+6)*.4); shell(face('z',Z0+.6),X0,SX1,s=>27-(s+20)*.2);
  shell(face('x',X1),Z0,WZN,s=>17-(s+20)*.4); shell(face('x',X1),WZS,Z1,s=>s<13?6+(s-7.5)*.8:12-(s-13)*.3); shell(face('z',Z1),SX1,X1,s=>s<3?16-(s+7)*.2:11-Math.abs(s-10)*.5); shell(face('z',WZN),SX1,X1,hW);
  shell(face('z',Z0+.6),SX1,X1,s=>14-(s+7)*.25); broken(face('z',WZS+.6),SX1,X1,s=>9,{cols:BURNTB});
  // a few floor plates and beams hanging inside the back range
  { const P=[]; [GB+FH,GB+FH*3].forEach((y,k)=>{ for(let x=X0+.6;x<SX1-1-k*3;x+=2.3) for(let z=Z0+.6;z<Z1-6-k*8;z+=2.3) if((x*3+z*7+k)%5>1.2) bb(P,x,x+2.2,y-.3+J(.2),y,z,z+2.2,shade(pick([[86,82,78],[70,66,62],[100,94,88]]),.2)); }); for(let i=0;i<4;i++) P.push([bg([X0+2+i*3,GB+FH*3,Z0+2],[X0+3+i*3,GB+FH*4+1,Z0+4+i],.18,.18,4),[84,70,62]]); mesh(P); }
  // fire escapes: the court ones hang on, twisted at the top
  { const F=face('z',WZN),R=[]; [3.4,12.6].forEach((s0,k)=>{ FLOORS(4-k).slice(1).forEach(y=>{ F.bb(R,s0,s0+3.8,y-.04,y+.1,.1,1.45,[34,32,30]); F.bb(R,s0,s0+3.8,y+1.0,y+1.08,1.37,1.45,[34,32,30]); }); R.push([bg([s0,FLOORS(5)[4-k],WZN+1.2],[s0+3.4,FLOORS(5)[4-k]-3.2,WZN+2.2],.07,.07,4),[34,32,30]]); }); mesh(R); }
  // water tank down in the court on its side, two legs of its stand with it
  { const g=group(13.4,2.75,.6); g.rotation.set(0,.25,PI/2-.12); const T=[]; for(let j=0;j<3;j++) for(let i=0;i<18;i++){ if((i*5+j*3)%13===0) continue; const t=(i+(j%2)/2)/18*2*PI; T.push([at(GEO(2*TR*Math.tan(PI/18)-.05,THT/3-.1,.24),Math.sin(t)*TR,(j+.5)*THT/3-THT/2,Math.cos(t)*TR,0,t,0),shade(pick([[150,110,74],[118,88,62],[166,124,84],[92,72,56]]),.3)]); }
    [-1.6,0,1.6].forEach(h=>T.push([at(new THREE.CylinderGeometry(TR+.3,TR+.3,.12,20),0,h,0),[40,38,36]])); add(merge(T),m.any,0,0,0,g); add(new THREE.CylinderGeometry(TR-.1,TR-.1,THT-.2,18),m.black,0,0,0,g);
    const S=[]; S.push([bg([9,.2,-3.2],[7.6,4.2,-5.4],.16,.16,6),[56,58,60]],[bg([9.4,.2,3.6],[8.2,3.6,5.6],.16,.16,6),[56,58,60]],[bg([9,.2,-3.2],[9.4,.2,3.6],.07,.07,4),[64,62,60]]); mesh(S); }
  // the street railing and piers survive, gate burst open
  { [-6.9,-1.6,1.6,6.9].forEach(z=>{ bb(L,X1-.5,X1+.5,0,3.1,z-.5,z+.5,shade([150,144,132],.1)); bb(L,X1-.65,X1+.65,3.1,3.4,z-.65,z+.65,shade([164,158,146],.1)); });
    [[-6.4,-2.1],[2.1,6.4]].forEach(([a,b])=>{ bb(I,X1-.25,X1+.25,0,.6,a,b,[140,136,126]); for(let z=a+.15;z<b;z+=.45) bb(I,X1-.04,X1+.04,.6,2.5-(z%1)*.6,z,z+.06,[34,32,30]); }); I.push([bg([X1-.2,.2,-1.1],[X1-2.2,.3,-.2],.05,.05,4),[34,32,30]],[bg([X1-.3,.2,-1.1],[X1-2.4,1.8,-.4],.05,.05,4),[34,32,30]]); }
  trim(face('x',X1),Z0+1,Z0+5.4,EW-9.5,.32);
  const pile=[...BURNTB,[150,146,138],[90,86,82],[176,168,150]]; rubble(X0+.6,SX1-.6,Z0+.6,Z1-.6,6.5,260,{ember:.1,cols:pile}); rubble(SX1,X1-.6,Z0+.6,WZN-.6,5,170,{ember:.1,cols:pile}); rubble(SX1,X1-.6,WZS+.6,Z1-.6,5,170,{ember:.1,cols:pile}); rubble(SX1+1,X1-1,WZN+1,WZS-1,1.6,60);
  flush();
},
// 2: a low heap of brick and stone; the wooden tank and the gate piers are what is left to see
destroyed2(H){
  const {m,face,broken,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,GEO,THREE,add,group,merge,PI}=H;
  scorch(X0,X1,Z0,Z1);
  broken(face('x',SX1),WZN,WZS,s=>3.4+Math.sin(s)*.8,{cols:BURNTB,t:.6}); broken(face('x',X1),Z0,WZN,s=>2.4,{cols:BURNTB}); broken(face('z',Z1),X0,X1,s=>s<-7?4.6:1.8+Math.sin(s*.8)*.6,{cols:BURNTB}); broken(face('x',X0+.6),Z0,Z1,s=>4.2,{cols:BURNTB}); broken(face('z',Z0+.6),X0,X1,s=>3.8,{cols:BURNTB}); broken(face('z',WZN),SX1,X1,s=>2.6,{cols:BURNTB});
  const pile=[...BURNTB,[150,146,138],[132,120,106],[134,80,62],[120,72,56]];
  rubble(X0+.4,SX1,Z0+.4,Z1-.4,6.4,260,{cols:pile}); rubble(SX1-1,X1-.4,Z0+.4,WZN+.6,4.4,170,{cols:pile}); rubble(SX1-1,X1-.4,WZS-.6,Z1-.4,4.4,170,{cols:pile});
  // the timber tank, staves sprung, lying in the court
  { const g=group(12.6,2.5,.4); g.rotation.set(0,.5,PI/2-.2); const T=[]; for(let j=0;j<3;j++) for(let i=0;i<18;i++){ if((i*7+j*5)%6===0) continue; const t=(i+(j%2)/2)/18*2*PI; T.push([at(GEO(2*TR*Math.tan(PI/18)-.05,THT/3-.1,.24),Math.sin(t)*TR,(j+.5)*THT/3-THT/2,Math.cos(t)*TR,0,t,0),shade(pick([[140,104,72],[110,84,62],[160,120,82]]),.3)]); }
    [-1.6,1.6].forEach(h=>T.push([at(new THREE.CylinderGeometry(TR+.3,TR+.3,.12,20),0,h,0),[40,38,36]])); add(merge(T),m.any,0,0,0,g); }
  const L=[]; [-6.9,-1.6,1.6,6.9].forEach((z,k)=>{ const h=k===1?1.4:3.1; bb(L,X1-.5,X1+.5,0,h,z-.5,z+.5,shade([150,144,132],.1)); if(h>3) bb(L,X1-.65,X1+.65,h,h+.3,z-.65,z+.65,shade([164,158,146],.1)); });
  [[-6.4,-2.1]].forEach(([a,b])=>{ for(let z=a+.15;z<b;z+=.45) bb(L,X1-.04,X1+.04,.2,1.9,z,z+.06,[34,32,30]); bb(L,X1-.06,X1+.06,1.8,1.88,a,b,[34,32,30]); });
  // a fire-escape landing leaning on the heap
  { const F=[]; bb(F,0,3.8,-.07,.07,0,1.35,[34,32,30]); for(let s=.2;s<3.8;s+=.3) bb(F,s,s+.1,.07,.12,0,1.35,[54,52,50]); bb(F,0,3.8,1.0,1.08,1.27,1.35,[34,32,30]); const q=group(10,1.6,17.6); q.rotation.set(-.4,.2,.5); add(merge(F),m.any,0,0,0,q); }
  mesh(L);
}
}); }
