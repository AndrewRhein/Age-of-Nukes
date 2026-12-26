// Danwei Courtyard Block (cn-flats-prewar), 4 × 4 tiles: the Chinese counterpart of the Pre-war Apartments on the same plan.
// Kept: a U round an entrance court open to the sun, a nine-storey back range with the water tank on its stand, two seven-storey wings,
// stacks of bolted-on balconies where the fire escapes hung. Chinese: a renovated work-unit compound in cream panels with red brick
// spandrels and corners, curved grey tile roofs on the wings, a tiled eave round the flat back range, glazed-in balconies with air
// conditioners and laundry, a concrete tank, solar water heaters, and a three-bay paifang with garden walls closing the court.
{
// fallen roof tiles lying on a rubble heap: height follows the dome of the heap
const tileheap=(H,C,x0,x1,z0,z1,n,cols,h)=>{ const {R,J,PI,at,GEO,THREE,shade,pick,mesh}=H,L=[],q=C.BURNTILE(cols).concat(cols,cols); for(let i=0;i<n;i++){ const u=R(),v=R(),g=R()<.5?new THREE.CylinderGeometry(.3,.32,1,5,1,false,-PI/2,PI):GEO(.9,1,.09); L.push([at(g,x0+.6+(x1-x0-1.2)*u,.16+h*.8*Math.sin(PI*u)*Math.sin(PI*v),z0+.6+(z1-z0-1.2)*v,PI/2+J(.7),J(1),R()*6),shade(pick(q),.3)]); } mesh(L); };
// ---------- shared by every state (metres) ----------
const X0=-20, X1=20, Z0=-20, Z1=20;
const SX1=-7;                         // back range: x X0..SX1, full depth
const WZN=-7.5, WZS=7.5;              // wings: north z Z0..WZN, south z WZS..Z1, x SX1..X1
const GB=4.6, FH=3.4;                 // stone ground storey, upper storey height
const EW=GB+6*FH, ES=GB+8*FH;         // wing and back-range roof levels (7 and 9 storeys)
const TX=-13.4, TZ=-12.6, TY=ES+5.2, TR=2.7, THT=4.8;   // water tank: centre, stand top, radius, height
const LOB=[-7,-1.6,-4.2,4.2], LH=5.4; // lobby pavilion in the court
const FLOORS=n=>Array.from({length:n},(_,i)=>GB+i*FH);   // upper floor levels from the first floor up

const BRICK=[[222,212,186],[214,203,176],[229,220,196],[208,197,171],[219,208,182]], REDB=[[150,72,54],[138,64,48],[160,82,62],[144,68,52]];
const BURNTB=[[140,130,114],[128,119,105],[118,109,97],[133,122,106],[122,100,86]];
const LIME=[[162,161,154],[150,149,143],[172,171,163],[142,141,136]];
const IRON=[40,42,44], WT=[226,222,210], DK=[52,60,66], LT=[255,226,160];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const gate=C=>{ C.paifang(C.gateF,-4.4,4.4,5,{d:.9,bays:3,text:'福安',cols:C.GREY_TILE,over:.6}); [[-7.4,-4.9],[4.9,7.4]].forEach(([a,b])=>C.courtwall(X1-.7,a,X1-.7,b,2.6)); };
// what is left of the gate: posts broken at different heights, stubs of garden wall
const gateRuin=(C,L,H,hs)=>{ [-4.4,-2.29,2.29,4.4].forEach((z,i)=>{ const h=hs[i]; for(let y=0;y<h;y+=1.2) L.push([H.at(H.cy(.33,.33,Math.min(1.2,h-y)-.03,10),X1-.65,y+Math.min(1.2,h-y)/2,z),H.shade([92,40,32].map(v=>v*(1-.4*y/6)),.14)]); H.bb(L,X1-1.25,X1-.05,0,.8,z-.55,z+.55,H.shade([140,136,126],.12)); });
  [[-7.4,-4.9],[4.9,7.4]].forEach(([a,b],k)=>{ for(let z=a;z<b-.1;z+=.62) for(let y=0,h=.7+1.5*Math.abs(Math.sin(z*1.7+k));y<h;y+=.45) H.bb(L,X1-.95,X1-.45,y+.02,Math.min(h,y+.45),z+.02,z+.6,H.shade([[132,130,122],[106,104,98],[84,82,78]][(y/.9|0)%3],.14)); }); };
// world point on a face: s along it, y up, d out from it
const PT=(F,s,y,d,sg=1)=>F.ax==='x'?[F.p+sg*d,y,s]:[s,y,F.p+sg*d];
// window centres along a wall
const bays=(s0,s1,w=3.4)=>{ const n=Math.max(1,Math.round((s1-s0)/w)),e=(s1-s0)/n; return Array.from({length:n},(_,i)=>s0+(i+.5)*e); };

// the curved roofs, one place for every state
const roofs=C=>{ const w={x0:SX1-1.6,x1:X1,y:EW,h:4.4,over:1.05,lift:.9,kind:'hipgable',ax:'x',cols:C.GREY_TILE,tw:.9,th:.95,band:1}; return {n:{...w,z0:Z0,z1:WZN}, s:{...w,z0:WZS,z1:Z1},
  back:{x0:X0,x1:SX1,z0:Z0,z1:Z1,y:ES,h:1.3,run:1.9,over:1.05,lift:.7,kind:'skirt',cols:C.GREY_TILE,tw:.9,th:.95,band:1}, lob:{x0:LOB[0]-1.2,x1:LOB[1],z0:LOB[2],z1:LOB[3],y:LH,h:2.2,over:.8,lift:.6,kind:'hipgable',ax:'z',cols:C.GREY_TILE,tw:.65,th:.7,band:1},
  head:{x0:-17.2,x1:-10.4,z0:4.2,z1:10.4,y:ES+5.2,h:2.4,over:.8,lift:.6,kind:'hipgable',ax:'z',cols:C.GREY_TILE,tw:.65,th:.7,band:0}}; };
// parts shared by the states
function kit(H){ const C=CN(H), RF=roofs(C); C.gateF=H.face('x',X1-1.1);
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,win,glaze,mesh,GEO,block,pipe,silo,unit,bush,tufts,stairs}=H;
  const brick={tw:1.7,th:1.13,cols:BRICK,mt:m.any}, lime={tw:2.3,th:1.5,cols:LIME,mt:m.any};
  const L=[],Q=[],I=[];   // pale trims, lamps, ironwork, merged by flush()
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.28,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };

  // a brick facade: stone base, string course, punched windows with limestone frames, quoins
  const facade=(F,s0,s1,yTop,{base=1,from=0,skip=[],gw=1}={})=>{ const B=bays(s0+.4,s1-.4), holes=[], hb=[];
    FLOORS(Math.round((yTop-GB)/FH)).forEach(y=>{ if(y<from-.1) return; B.forEach(s=>{ if(skip.some(([a,b,c,d])=>s>a&&s<b&&y+1.7>c&&y+1.7<d)) return; win(F,s,y+1.75,1.3,2.1,{nx:1,ny:2,warm:.12,q:[214,206,188]}); holes.push([s-.95,s+.95,y+.35,y+3.15]); if(y>GB+.1) for(let j=0;j<2;j++) for(let k=0;k<3;k++) F.bb(L,s-1+k*.667+.02,s-1+(k+1)*.667-.02,y-.3+j*.34+.02,y+.04+j*.34-.02,0,.25,shade(pick(REDB),.16)); }); });
    if(from<GB) { skin(F,s0+.05,s1-.05,GB,yTop-.05,{...brick,holes}); }
    else skin(F,s0+.05,s1-.05,from,yTop-.05,{...brick,holes});
    if(base&&from<GB){ if(gw) B.forEach(s=>{ if(skip.some(([a,b,c,d])=>s>a&&s<b&&2<d)) return; win(F,s,2.5,1.5,2.2,{nx:2,ny:2,warm:.2,q:[226,220,206]}); hb.push([s-1.1,s+1.1,1.1,3.9]); });
      skip.forEach(q=>hb.push(q)); skin(F,s0+.05,s1-.05,.05,GB-.05,{...lime,holes:hb}); F.bb(L,s0-.2,s1+.2,GB-.1,GB+.35,0,.55,shade(LIME[0],.1)); F.bb(L,s0-.2,s1+.2,0,.55,0,.4,shade(LIME[3],.1)); }
    // quoins up both corners
    [s0,s1].forEach((c,k)=>{ for(let y=GB+.3,i=0;y<yTop-.6;y+=.95,i++){ const w=i%2?.6:1.05; k?F.bb(L,c-w,c+.02,y,y+.9,0,.28,shade(pick(REDB),.16)):F.bb(L,c-.02,c+w,y,y+.9,0,.28,shade(pick(REDB),.16)); } });
    // string course above the second floor
    if(from<GB+FH) F.bb(L,s0-.1,s1+.1,GB+FH*2-.15,GB+FH*2+.15,0,.36,shade(LIME[0],.1)); };

  // stone band closing the wall under the tile eaves
  const cornice=(F,s0,s1,y)=>F.bb(L,s0-.1,s1+.1,y-.35,y,0,.3,shade(LIME[2],.08));
  const roofdeck=(x0,x1,z0,z1,y)=>{ bx(x0,x1,y-.2,y+.12,z0,z1,m.deck); const G=[]; for(let x=x0+.6;x<x1-1.2;x+=2.4) for(let z=z0+.6;z<z1-1.2;z+=2.4) bb(G,x,x+2.3,y+.12,y+.2,z,z+2.3,shade([96,98,100],.25)); mesh(G); [[x0,x1,z0,z0+.4],[x0,x1,z1-.4,z1],[x0,x0+.4,z0,z1],[x1-.4,x1,z0,z1]].forEach(q=>bx(q[0],q[1],y,y+1.5,q[2],q[3],m.slab)); };

  // stack of glazed-in balconies: slab, tiled parapet, sliding panes in white frames, a tiled cap on top; air conditioners beside, laundry below some
  const escape=(F,s0,s1,ys)=>{ const d=1.35,P=[],n=4,w=(s1-s0)/n,WH=[232,233,228]; ys.forEach((y,i)=>{ F.bb(L,s0-.08,s1+.08,y-.12,y+.12,0,d+.08,shade(LIME[2],.08)); F.bb(P,s0+.05,s1-.05,y+1.1,y+3.1,.1,d-.08,[38,48,50]);
      for(let k=0;k<n;k++){ F.bb(L,s0+k*w+.02,s0+(k+1)*w-.02,y+.12,y+1.05,.1,d,shade(pick(i%2?BRICK:REDB),.12)); F.bb(P,s0+k*w+.06,s0+(k+1)*w-.06,y+1.15,y+2.95,d-.08,d-.02,shade(pick(H.R()<.16?H.WARM:H.GLASS),.35)); }
      for(let k=0;k<=n;k++) F.bb(L,s0+k*w-.05,s0+k*w+.05,y+1.05,y+3.05,d-.1,d+.03,WH); [1.05,2.4,3.0].forEach(o=>F.bb(L,s0-.03,s1+.03,y+o,y+o+.1,d-.1,d+.05,WH)); [s0,s1-.06].forEach(s=>{ F.bb(L,s,s+.06,y+.12,y+1.05,.1,d,shade(BRICK[1],.1)); F.bb(P,s,s+.06,y+1.15,y+2.95,.2,d-.1,shade(pick(H.GLASS),.3)); }); F.bb(L,s0-.05,s1+.05,y+3.06,y+3.28,.05,d+.05,shade(LIME[2],.08));
      if(i%2){ F.bb(L,s1+.12,s1+1.05,y+.55,y+1.2,.12,.62,shade([222,223,218],.06)); F.bb(L,s1+.22,s1+.72,y+.65,y+1.1,.62,.66,[70,76,78]); F.bb(L,s1+.08,s1+1.1,y+.45,y+.55,0,.66,[90,96,98]); }
      if(i%3===0){ F.bb(L,s0,s1,y+1.3,y+1.36,d+.42,d+.48,[150,154,154]); [s0+.05,s1-.05].forEach(s=>F.bb(L,s-.03,s+.03,y+1.3,y+1.36,d-.05,d+.48,[150,154,154])); for(let k=0;k<5;k++) F.bb(L,s0+.3+k*.66,s0+.82+k*.66,y+.5+(k%2)*.2,y+1.34,d+.43,d+.47,shade([[224,222,214],[176,70,58],[92,128,104],[214,176,98],[200,196,186]][k],.1)); } });
    mesh(P,m.pane); C.pent(F,s0-.1,s1+.1,ys[ys.length-1]+3.2,1.75,{h:.55,cols:C.GREY_TILE,tw:.65,th:.6,lift:.2}); };

  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(I.length) mesh(I); L.length=Q.length=I.length=0; };
  return {C,RF,brick,lime,L,Q,I,lampAt,facade,cornice,roofdeck,escape,flush};
}

registerBuilding({ id:'cn-flats-prewar', name:'Danwei Courtyard Block', role:'Houses citizens · 4 × 4 tiles', dist:120, ty:18, seed:1199,

build(H){
  const KT=kit(H), {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,win,glaze,mesh,GEO,block,pipe,silo,unit,bush,tufts,stairs}=H;
  const {brick,lime,L,Q,I,lampAt,facade,cornice,roofdeck,escape,flush}=KT;
  // ---------- back range: nine storeys, full depth ----------
  { block(X0,SX1,Z0,Z1,0,ES,m.slab); const FX=face('x',SX1), FZ=face('z',Z1), BX=flip(face('x',X0)), BZ=flip(face('z',Z0));
    facade(FX,WZN,WZS,ES,{skip:[[LOB[2]-.2,LOB[3]+.2,0,LH+.2]],gw:1}); facade(FX,Z0,WZN,ES,{from:EW,base:0,skip:[[-99,99,EW,EW+3.3]]}); facade(FX,WZS,Z1,ES,{from:EW,base:0,skip:[[-99,99,EW,EW+3.3]]});
    facade(FZ,X0,SX1,ES); facade(BX,Z0,Z1,ES); facade(BZ,X0,SX1,ES);
    [[FX,Z0,Z1],[FZ,X0,SX1]].forEach(([F,a,b])=>cornice(F,a,b,ES)); [[BX,Z0,Z1],[BZ,X0,SX1]].forEach(([F,a,b])=>cornice(F,a,b,ES,0));
    KT.C.tileroof(KT.RF.back);
    // stair and lift head with its own tiled roof, solar water heaters, vents
    { const x0=-17.2,x1=-10.4,z0=4.2,z1=10.4,y=ES+.6,h=4.6; block(x0,x1,z0,z1,y,y+h,m.slab); const F1=face('x',x1),F2=face('z',z1);
      skin(F1,z0+.05,z1-.05,y,y+h,{...brick,holes:[[z0+1.4,z0+3,y,y+2.6]]}); skin(F2,x0+.05,x1-.05,y,y+h,brick); skin(flip(face('x',x0)),z0+.05,z1-.05,y,y+h,brick); skin(flip(face('z',z0)),x0+.05,x1-.05,y,y+h,brick);
      F1.bb(L,z0+1.5,z0+2.9,y,y+2.5,0,.18,[70,92,80]); lampAt(F1,z0+2.2,y+2.8); win(F2,(x0+x1)/2,y+2.6,1.2,1.4,{nx:2,ny:1,warm:.3});
      KT.C.tileroof(KT.RF.head); }
    [-7.2,-4.4,-1.6].forEach(z=>[-16.6,-12.4].forEach(x=>KT.C.solarheater(x,ES+1.3,z,{w:2.4}))); [13.2,16].forEach(z=>KT.C.solarheater(-14.6,ES+1.3,z,{w:2.4})); unit(-11.6,ES+1.3,14.6,2.2,1,2.4,1);
    pipe(L,[[-9.6,ES+.6,13],[-9.6,ES+2.4,13]],.22,[170,172,166]); pipe(L,[[-10.2,ES+.6,-1],[-10.2,ES+2.4,-1]],.2,[170,172,166]);
    // downpipes on the back corners
    pipe(L,[[SX1+.3,ES+.4,Z1+.3],[SX1+.3,EW+.4,Z1+.3]],.13,WT); pipe(L,[[SX1+.3,ES+.4,Z0-.3],[SX1+.3,EW+.4,Z0-.3]],.13,WT); }

  // ---------- the wings: seven storeys, fire escapes on the court and street walls ----------
  const wing=(z0,z1,n)=>{ block(SX1,X1,z0,z1,0,EW,m.slab); const FX=face('x',X1), FZ=face('z',z1), BZ=flip(face('z',z0));
    // street end: entrance door with a stone surround in the middle bay
    const mid=(z0+z1)/2; facade(FX,z0,z1,EW,{skip:[[mid-1.4,mid+1.4,0,4.4]]}); { FX.bb(L,mid-1.6,mid+1.6,0,4.2,0,.5,shade(LIME[2],.08)); FX.bx(mid-1.0,mid+1.0,.3,3.3,.45,.6,m.black); const G=[]; FX.bb(G,mid-.9,mid-.05,.35,3.25,.55,.68,[126,40,30]); FX.bb(G,mid+.05,mid+.9,.35,3.25,.55,.68,[118,36,28]); mesh(G); glaze(FX,mid-.9,mid+.9,3.35,4.05,3,1,{warm:.5,fr:0,d:.55}); KT.C.pent(FX,mid-2.4,mid+2.4,4.35,1.9,{h:.95,cols:KT.C.GREY_TILE,tw:.65,th:.6}); KT.C.lanterns(FX,[mid-1.95,mid+1.95],3.1,{r:.36,d:.9}); stairs(FX,mid-1.6,mid+1.6,.6,2,.16,.45,LIME[1]); }
    facade(FZ,SX1,X1,EW); facade(BZ,SX1,X1,EW,{gw:0});
    cornice(FX,z0,z1,EW); cornice(FZ,SX1,X1,EW,n?1:0); cornice(BZ,SX1,X1,EW,n?0:1);
    KT.C.tileroof(n?KT.RF.n:KT.RF.s);
    // glazed balcony stacks on the visible long wall
    if(!n){ const F=face('z',z1); [-4.8,4.9,14.5].forEach(s=>escape(F,s,s+3.8,FLOORS(6).slice(1,5))); }
    pipe(L,[[X1+.3,EW+.4,n?z0+.4:z1-.4],[X1+.3,.3,n?z0+.4:z1-.4]],.13,WT); };
  wing(Z0,WZN,1); wing(WZS,Z1,0);
  // court-facing wall of the north wing: glazed balconies in the sun
  { const F=face('z',WZN); [4.9,14.5].forEach(s=>escape(F,s,s+3.8,FLOORS(6).slice(1,5))); }

  // ---------- lobby pavilion in the court: stone, red columns, tiled roof ----------
  { const [x0,x1,z0,z1]=LOB; block(x0,x1,z0,z1,0,LH,m.slab); const FX=face('x',x1),FZ=face('z',z1);
    glaze(FX,z0+.7,z1-.7,.25,3.6,6,2,{warm:.45}); skin(FX,z0+.05,z1-.05,.05,LH-.05,{...lime,holes:[[z0+.5,z1-.5,0,3.9]]}); skin(FZ,x0+.05,x1-.05,.05,LH-.05,lime); win(FZ,(x0+x1)/2,2.4,1.6,2,{nx:2,ny:2,warm:.4});
    KT.C.tileroof(KT.RF.lob);
    KT.C.pillars([[x1+.3,-3.7],[x1+.3,-1.9],[x1+.3,1.9],[x1+.3,3.7]],0,LH-.2,.2);
    stairs(FX,-1.9,1.9,0,2,.14,.5,LIME[1]); }

  // ---------- court: path, planted beds, street railing with stone piers and an iron gate ----------
  { const P=[],G=[]; for(let x=LOB[1]+3.6;x<X1-.2;x+=1.2) for(let k=-1;k<1;k++) bb(P,x,x+1.14,0,.08,k*1.2+.03,k*1.2+1.17,shade([196,190,176],.2)); mesh(P);
    [[-1,1],[1,1]].forEach(([s])=>{ const z0=s>0?2.6:-6.6,z1=s>0?6.6:-2.6; bb(G,LOB[1]+.6,X1-1.4,0,.42,z0,z1,shade(LIME[1],.1)); bb(G,LOB[1]+.9,X1-1.7,.3,.5,z0+.3,z1-.3,[86,72,56]); mesh(G); const B=[]; for(let x=LOB[1]+1.6;x<X1-2;x+=2.4) bush(B,x,.6,(z0+z1)/2,1.6,.5,2.6,7); mesh(B,m.leaf); G.length=0; });
    // three-bay paifang and tiled garden walls at the street line
    gate(KT.C);
    tufts([[X1+.6,-8.6],[X1+.6,8.6],[-6.6,20.6],[19,20.6],[X1+.6,-14]]); }
  // ---------- water tank on its steel stand, the skyline feature ----------
  { const S=[],y0=ES+.6; [[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>[TX+a*1.9,TZ+b*1.9]).forEach(([x,z])=>{ S.push([bg([x,y0,z],[x,TY,z],.16,.16,6),[60,64,66]],[at(GEO(.7,.3,.7),x,y0+.15,z),[150,148,142]]); });
    [[-1.9,-1.9,1.9,-1.9],[1.9,-1.9,1.9,1.9],[1.9,1.9,-1.9,1.9],[-1.9,1.9,-1.9,-1.9]].forEach(([a,b,c,d])=>{ S.push([bg([TX+a,y0+.4,TZ+b],[TX+c,TY-.4,TZ+d],.07,.07,4),[70,74,76]],[bg([TX+a,TY-.4,TZ+b],[TX+c,y0+.4,TZ+d],.07,.07,4),[70,74,76]]); });
    bb(S,TX-3.1,TX+3.1,TY-.25,TY,TZ-3.1,TZ+3.1,[84,86,86]); for(let i=0;i<10;i++) bb(S,TX-3.1+i*.62,TX-2.7+i*.62,TY,TY+.08,TZ-3.1,TZ+3.1,[128,128,124]);
    [[TX+3.05,1],[TX-3.05,1]].forEach(([x])=>{ S.push([bg([x,TY,TZ-3.1],[x,TY,TZ+3.1],.05,.05,4),[60,64,66]],[bg([x,TY+1,TZ-3.1],[x,TY+1,TZ+3.1],.05,.05,4),[60,64,66]]); [-3,0,3].forEach(o=>S.push([bg([x,TY,TZ+o],[x,TY+1,TZ+o],.05,.05,4),[60,64,66]])); });
    for(let y=y0+.3;y<TY;y+=.45) S.push([at(GEO(.08,.08,.8),TX+2.3,y,TZ),[60,64,66]]); [-.4,.4].forEach(o=>S.push([bg([TX+2.3,y0,TZ+o],[TX+2.3,TY+1,TZ+o],.05,.05,4),[60,64,66]])); mesh(S);
    silo(TX,TZ,TR,THT,{y0:TY+.05,q:[204,203,194],rows:3,n:18,band:.6}); KT.C.hsign(face('x',TX+TR-.05),TZ,TY+1.8,'水',{size:1.7,bg:[214,212,202],q:[130,38,28],frame:0});
    const H2=[]; [.2,4.5].forEach(h=>H2.push([at(cy(TR+.32,TR+.32,.12,20),TX,TY+h,TZ),[54,58,60]])); mesh(H2); }

  flush();
},

// 1: foundation slabs, stone footings, the first columns, brick and steel on site
build1(H){
  const KT=kit(H), {m,block,face,skin,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL,at,cy,bg,GEO}=H, {lime,L,flush}=KT;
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
  const KT=kit(H), {m,block,face,skin,steelframe,siteboard,scaffold,mesh,bb,shade,pick,lattice,YEL,add,cy,bg,win,glaze}=H, {brick,lime,L,flush,facade}=KT;
  block(X0,SX1,Z0,Z1,0,.5,m.slab); block(SX1,X1,Z0,WZN,0,.5,m.slab); block(SX1,X1,WZS,Z1,0,.5,m.slab);
  steelframe(X0+.4,SX1-.4,Z0+.4,Z1-.4,ES,{nx:3,nz:8,floors:9}); steelframe(SX1+.4,X1-.5,Z0+.4,WZN-.4,EW,{nx:6,nz:3,floors:7}); steelframe(SX1+.4,X1-.5,WZS+.4,Z1-.4,EW,{nx:6,nz:3,floors:7});
  for(let k=1;k<=9;k++){ const y=ES*k/9; bx3(X0+.5,SX1-.5,Z0+.5,Z1-.5,y); } for(let k=1;k<=7;k++){ const y=EW*k/7; if(k<6) bx3(SX1+.5,X1-.6,Z0+.5,WZN-.5,y); if(k<4) bx3(SX1+.5,X1-.6,WZS+.5,Z1-.5,y); }
  function bx3(x0,x1,z0,z1,y){ H.bx(x0,x1,y-.42,y-.12,z0,z1,m.deck); }
  // ground storey: stone base and the first brick on the street walls of the south wing and court
  { const FX=face('x',X1), FZ=face('z',Z1); block(X1-.6,X1,WZS,Z1,.5,GB+FH,m.slab); facade(FX,WZS,Z1,GB+FH); block(SX1,X1,Z1-.6,Z1,.5,GB,m.slab); skin(FZ,SX1+.05,X1-.05,.5,GB,{...lime}); [2,6,10,14,18].forEach(x=>win(FZ,x-2,2.5,1.5,2.2,{nx:2,ny:2,warm:0}));
    block(X1-.6,X1,Z0,WZN,.5,GB,m.slab); skin(FX,Z0+.05,WZN-.05,.5,GB,lime); }
  KT.C.roofframe(KT.RF.n); KT.C.roofframe(KT.RF.s); KT.C.roofframe({...KT.RF.back,deck:0});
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
  const KT=kit(H), {m,block,face,skin,steelframe,siteboard,scaffold,mesh,bb,bg,at,cy,shade,pick,GEO,silo,trim,win}=H, {brick,lime,L,I,flush,facade,cornice,roofdeck,escape}=KT;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  // back range: brick to the seventh floor, steel and part of the brick above
  block(X0,SX1,Z0,Z1,0,EW,m.slab); { const FX=face('x',SX1),FZ=face('z',Z1);
    facade(FX,WZN,WZS,EW,{skip:[[LOB[2]-.2,LOB[3]+.2,0,LH+.2]]}); facade(FZ,X0,SX1,EW); facade(flip(face('x',X0)),Z0,Z1,EW); facade(flip(face('z',Z0)),X0,SX1,EW);
    steelframe(X0+.3,SX1-.3,Z0+.3,Z1-.3,ES-EW,{nx:3,nz:8,floors:2}); H.root.children.slice(-1)[0].position.y=EW; H.bx(X0+.4,SX1-.4,EW+FH-.4,EW+FH-.1,Z0+.4,Z1-.4,m.deck);
    block(X0,SX1,Z1-.6,Z1,EW,EW+FH,m.slab); skin(FZ,X0+.05,SX1-.05,EW,EW+FH,{...brick,holes:[-17.1,-13.7,-10.3].map(s=>[s-.95,s+.95,EW+.35,EW+3.15])}); [-17.1,-13.7,-10.3].forEach(s=>win(FZ,s,EW+1.75,1.3,2.1,{nx:1,ny:2,warm:0}));
    scaffold(FZ,X0+.3,SX1-.3,ES-1,.4); }
  // the wings are closed; the south wing is half tiled and waits for its balconies
  const wing=(z0,z1,n)=>{ block(SX1,X1,z0,z1,0,EW,m.slab); const FX=face('x',X1),FZ=face('z',z1),BZ=flip(face('z',z0)); facade(FX,z0,z1,EW); facade(FZ,SX1,X1,EW); facade(BZ,SX1,X1,EW,{gw:0});
    if(n){ cornice(FX,z0,z1,EW); cornice(FZ,SX1,X1,EW); KT.C.tileroof(KT.RF.n); [4.9,14.5].forEach(s=>escape(FZ,s,s+3.8,FLOORS(6).slice(1,5))); }
    else { H.bx(SX1,X1,EW-.2,EW+.1,z0,z1,m.deck); scaffold(FX,z0+.3,z1-.3,EW-1,.4); KT.C.roofframe({...KT.RF.s,part:.5}); } };
  wing(Z0,WZN,1); wing(WZS,Z1,0);
  // lobby walls up, no canopy yet
  { const [x0,x1,z0,z1]=LOB; block(x0,x1,z0,z1,0,LH,m.slab); skin(face('x',x1),z0+.05,z1-.05,.05,LH-.05,lime); skin(face('z',z1),x0+.05,x1-.05,.05,LH-.05,lime); KT.C.roofframe(KT.RF.lob); }
  // water tank stand on the back range, staves stacked beside it
  { const S=[],y0=EW+FH; [[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>[TX+a*1.9,TZ+b*1.9]).forEach(([x,z])=>S.push([bg([x,y0,z],[x,y0+5.2,z],.16,.16,6),[60,64,66]])); bb(S,TX-3.1,TX+3.1,y0+4.95,y0+5.2,TZ-3.1,TZ+3.1,[84,86,86]);
    for(let k=0;k<12;k++) bb(S,TX+3.6,TX+3.9+(k%4)*0,y0+.1+(k>>2)*.3,y0+.38+(k>>2)*.3,TZ-2+(k%4)*.5,TZ-1.6+(k%4)*.5,shade([190,189,181],.12)); mesh(S); } KT.C.roofframe({...KT.RF.back,deck:0});
  flush(); siteboard(17.4,0);
},
// 1: burnt out: roofs and floors gone, ragged brick walls with black window holes, the water tank down in the court
destroyed1(H){
  const KT=kit(H), {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,at,cy,shade,pick,GEO,silo,trim,THREE,add,group,merge,J,PI}=H, {L,I,flush}=KT;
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
  { const g=group(13.4,2.75,.6); g.rotation.set(0,.25,PI/2-.12); const T=[]; for(let j=0;j<3;j++) for(let i=0;i<18;i++){ if((i*5+j*3)%13===0) continue; const t=(i+(j%2)/2)/18*2*PI; T.push([at(GEO(2*TR*Math.tan(PI/18)-.05,THT/3-.1,.24),Math.sin(t)*TR,(j+.5)*THT/3-THT/2,Math.cos(t)*TR,0,t,0),shade(pick([[150,148,140],[118,114,106],[168,165,156],[92,88,82]]),.3)]); }
    [-1.6,0,1.6].forEach(h=>T.push([at(new THREE.CylinderGeometry(TR+.3,TR+.3,.12,20),0,h,0),[40,38,36]])); add(merge(T),m.any,0,0,0,g); add(new THREE.CylinderGeometry(TR-.1,TR-.1,THT-.2,18),m.black,0,0,0,g);
    const S=[]; S.push([bg([9,.2,-3.2],[7.6,4.2,-5.4],.16,.16,6),[56,58,60]],[bg([9.4,.2,3.6],[8.2,3.6,5.6],.16,.16,6),[56,58,60]],[bg([9,.2,-3.2],[9.4,.2,3.6],.07,.07,4),[64,62,60]]); mesh(S); }
  // the street railing and piers survive, gate burst open
  { gateRuin(KT.C,L,H,[5.2,3.1,5.6,1.8]);
    KT.C.beam(L,[X1-.65,4.9,-4.4],[X1-.65,5.3,2.1],.5,.6,[70,34,28]); }
  trim(face('x',X1),Z0+1,Z0+5.4,EW-9.5,.32);
  KT.C.brokenroof({...KT.RF.n,y:14.4,h:3.8,keep:.45,sag:1.4,drop:7}); KT.C.tilefall(SX1,X1-1,WZN,WZN+3,70,KT.C.GREY_TILE,.4); tileheap(H,KT.C,SX1,X1,WZS+.6,Z1-.6,90,KT.C.GREY_TILE,4);
  const pile=[...BURNTB,[150,146,138],[90,86,82],[176,168,150]]; rubble(X0+.6,SX1-.6,Z0+.6,Z1-.6,6.5,260,{ember:.1,cols:pile}); rubble(SX1,X1-.6,Z0+.6,WZN-.6,5,170,{ember:.1,cols:pile}); rubble(SX1,X1-.6,WZS+.6,Z1-.6,5,170,{ember:.1,cols:pile}); rubble(SX1+1,X1-1,WZN+1,WZS-1,1.6,60);
  flush();
},
// 2: a low heap of brick and stone; the wooden tank and the gate piers are what is left to see
destroyed2(H){
  const KT=kit(H), {m,face,broken,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,GEO,THREE,add,group,merge,PI}=H;
  scorch(X0,X1,Z0,Z1);
  broken(face('x',SX1),WZN,WZS,s=>3.4+Math.sin(s)*.8,{cols:BURNTB,t:.6}); broken(face('x',X1),Z0,WZN,s=>2.4,{cols:BURNTB}); broken(face('z',Z1),X0,X1,s=>s<-7?4.6:1.8+Math.sin(s*.8)*.6,{cols:BURNTB}); broken(face('x',X0+.6),Z0,Z1,s=>4.2,{cols:BURNTB}); broken(face('z',Z0+.6),X0,X1,s=>3.8,{cols:BURNTB}); broken(face('z',WZN),SX1,X1,s=>2.6,{cols:BURNTB});
  const pile=[...BURNTB,[150,146,138],[132,120,106],[134,80,62],[120,72,56]];
  rubble(X0+.4,SX1,Z0+.4,Z1-.4,6.4,260,{cols:pile}); rubble(SX1-1,X1-.4,Z0+.4,WZN+.6,4.4,170,{cols:pile}); rubble(SX1-1,X1-.4,WZS-.6,Z1-.4,4.4,170,{cols:pile});
  // the timber tank, staves sprung, lying in the court
  { const g=group(12.6,2.5,.4); g.rotation.set(0,.5,PI/2-.2); const T=[]; for(let j=0;j<3;j++) for(let i=0;i<18;i++){ if((i*7+j*5)%6===0) continue; const t=(i+(j%2)/2)/18*2*PI; T.push([at(GEO(2*TR*Math.tan(PI/18)-.05,THT/3-.1,.24),Math.sin(t)*TR,(j+.5)*THT/3-THT/2,Math.cos(t)*TR,0,t,0),shade(pick([[146,143,134],[112,108,100],[162,158,148]]),.3)]); }
    [-1.6,1.6].forEach(h=>T.push([at(new THREE.CylinderGeometry(TR+.3,TR+.3,.12,20),0,h,0),[40,38,36]])); add(merge(T),m.any,0,0,0,g); }
  const L=[]; gateRuin(KT.C,L,H,[1.4,4.2,.9,2.6]); tileheap(H,KT.C,X0,X1,Z0,WZN,120,KT.C.GREY_TILE,2.6); tileheap(H,KT.C,X0,X1,WZS,Z1,120,KT.C.GREY_TILE,2.6);
  // a balcony frame leaning on the heap
  { const F=[]; bb(F,0,3.8,-.07,.07,0,1.35,[34,32,30]); for(let s=.2;s<3.8;s+=.3) bb(F,s,s+.1,.07,.12,0,1.35,[54,52,50]); bb(F,0,3.8,1.0,1.08,1.27,1.35,[34,32,30]); const q=group(10,1.6,17.6); q.rotation.set(-.4,.2,.5); add(merge(F),m.any,0,0,0,q); }
  mesh(L);
}
}); }
