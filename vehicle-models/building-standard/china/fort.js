// Chinese military base (cn-fort), 5 × 5 tiles: the same plan as `fort`. Fortified stronghold that holds infantry.
// Kept: the square of thick walls with a walk, four corner towers with glazed cabs, the gatehouse with its fighting bridge and star on the sunny side,
// the stepped keep with the remote gun turret (same named part and motion) and the tall comms mast, the barracks along the back wall, the T-walls,
// barrier, flag and stores. Same lot, walls and heights in every state.
// Chinese: walls and towers of big grey brick on a pale stone foot, true battlements with stone caps, tiled roofs with upturned corners on the corner
// towers, a red-columned tiled gate tower standing on the gatehouse, tall red gates with brass studs, a cream keep with tiled eaves round its flat
// roofs (mast, guns and plant stay on them), red window frames, a tiled barracks hall.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const W0=-22, W1=22, WT=1.7, WH=7.2;                         // wall outer line, thickness, walk height
const PH=1.3;                                               // parapet height above the walk
const T=6.6, TO=1.2, TH=13.2, TC=3.0;                        // corner tower size, how far it stands proud, height, cab height
const CORN=[[W1,W1],[W1,W0],[W0,W1],[W0,W0]];                 // corners (x,z)
const GZ=4.2, GH=5.6;                                       // gate half width, gate height
const GT0=W1-4.6, GT1=W1+1.3, GW=5.2, GTH=11.6;              // gatehouse towers: x range, width along the wall, height
const KX0=-13.0, KX1=3.4, KZ0=-9.4, KZ1=6.6, KH=12.0;        // keep
const UX0=-10.4, UX1=-.4, UZ0=-6.6, UZ1=2.6, UH=KH+4.4;      // keep upper block (command room)
const MX=-11.4, MZ=4.4, MH=29;                              // comms mast foot on the keep roof, top
const BX0=-17.6, BX1=8.6, BZ0=-20.3, BZ1=-14.6, BH=6.4;       // barracks along the back wall
const PREC=[[176,174,166],[168,166,158],[184,182,174],[162,160,152]], SC=[[112,112,108],[96,96,93],[126,124,118],[84,83,80]];
const GP={x0:GT0+1.0,x1:GT1-1.0,z0:-6.4,z1:6.4,y1:GTH+3.0}; // tiled gate tower on top of the gatehouse
const STONE=[[196,189,172],[186,179,163],[204,198,182]], FOOT=[[150,146,136],[140,136,127],[158,154,144]], RED1=[126,36,28];
// every tiled roof in one place, shared by all states
const roofs=C=>({
  tower:([a0,a1,b0,b1])=>({x0:a0,x1:a1,z0:b0,z1:b1,y:TH,h:2.7,over:.8,lift:.6,flare:.2,kind:'hip',cols:C.GREEN_TILE,tw:1.05,th:1.2,rs:.8}),
  gate:{x0:GP.x0,x1:GP.x1,z0:GP.z0,z1:GP.z1,y:GP.y1,h:2.4,over:1.2,lift:.8,flare:.25,kind:'hipgable',cols:C.GREEN_TILE,tw:.95,th:1.0,rs:.85},
  keep:{x0:KX0,x1:KX1,z0:KZ0,z1:KZ1,y:KH-1.1,h:1.22,run:1.0,over:.9,lift:.6,flare:.2,kind:'skirt',cols:C.GREEN_TILE,tw:1.05,th:1.1,rs:.8},
  room:{x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,y:UH-.75,h:1.32,run:1.1,over:.9,lift:.6,flare:.2,kind:'skirt',cols:C.GREEN_TILE,tw:1.05,th:1.1,rs:.8},
  hall:{x0:BX0,x1:BX1,z0:BZ0+1.0,z1:BZ1,y:BH,h:2.5,over:1.0,lift:.6,flare:.2,kind:'hipgable',cols:C.GREEN_TILE,tw:1.1,th:1.2,rs:.9}});
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222], GR=[[126,36,28],[114,32,26],[136,42,32]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
// the four wall runs: outer face, inner face, along-range, and the gate hole on the east wall
const RUNS=[
  {id:'E',out:H=>H.face('x',W1),inn:H=>flip(H.face('x',W1-WT)),s:[W0,W1],box:[W1-WT,W1,W0,W1],gate:1},
  {id:'S',out:H=>H.face('z',W1),inn:H=>flip(H.face('z',W1-WT)),s:[W0,W1],box:[W0,W1,W1-WT,W1]},
  {id:'W',out:H=>flip(H.face('x',W0)),inn:H=>H.face('x',W0+WT),s:[W0,W1],box:[W0,W0+WT,W0,W1]},
  {id:'N',out:H=>flip(H.face('z',W0)),inn:H=>H.face('z',W0+WT),s:[W0,W1],box:[W0,W1,W0,W0+WT]}];
const SEG=r=>r.gate?[[W0+T-TO,-GZ-GW],[GZ+GW,W1-T+TO]]:[[W0+T-TO,W1-T+TO]];   // stretches of wall between towers

registerBuilding({ id:'cn-fort', name:'Chinese Military Base', role:'Fortified stronghold, holds 12 infantry · 5 × 5 tiles', dist:122, ty:12, seed:547,
// the remote gun turret on the keep scans its arc: 35 degrees either way across the gate side and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.6*Math.sin(2*Math.PI*t); } },

build(H){
  const {m,mesh,bb,shade,pick,tufts,barrier,rounds,drum,GRN,RED}=H;
  RUNS.forEach(r=>wall(H,r,{}));
  CORN.forEach(([x,z],i)=>tower(H,x,z,{}));
  gatehouse(H,{}); keep(H,{}); barracks(H,{}); yard(H);
  [[W1+2.2,-GZ-2.4,0],[W1+2.2,GZ+2.4,0]].forEach(q=>barrier(...q));
  tufts([[W1+1.6,-14],[W1+1.6,14],[-10,W1+1.4],[8,W1+1.4],[W0-1.2,4],[2,W0-1.3]]);
},

// 1: strip footings round the square, first wall panels and starter bars, tower and keep bases, panels stacked inside
build1(H){
  const {m,mesh,bb,bx,shade,pick,siteboard,steelframe,PRIMER,YEL}=H, L=[];
  RUNS.forEach(r=>{ const [x0,x1,z0,z1]=r.box; bx(x0-.3,x1+.3,0,.5,z0-.3,z1+.3,m.slab); SEG(r).forEach(([a,b],k)=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n,s1=s0+(b-a)/n, h=(i+k*3+r.id.charCodeAt(0))%5<2?2.6:.5; if(h<1) continue; r.id==='E'||r.id==='W'?bb(L,x0+.1,x1-.1,.5,h,s0+.04,s1-.04,shade(pick(PREC),.15)):bb(L,s0+.04,s1-.04,.5,h,z0+.1,z1-.1,shade(pick(PREC),.15)); }
    for(let i=0;i<Math.round((b-a)/1.2);i++){ const s=a+.6+i*1.2; r.id==='E'||r.id==='W'?bb(L,(x0+x1)/2-.05,(x0+x1)/2+.05,.5,2.0,s-.05,s+.05,[120,84,60]):bb(L,s-.05,s+.05,.5,2.0,(z0+z1)/2-.05,(z0+z1)/2+.05,[120,84,60]); } }); });
  CORN.forEach(([x,z])=>{ const [a0,a1,b0,b1]=tbox(x,z); bx(a0,a1,0,.6,b0,b1,m.slab); [[a0,b0],[a1,b0],[a0,b1],[a1,b1]].forEach(([p,q])=>bb(L,p-.25+(p===a0?.4:-.4),p+.25+(p===a0?.4:-.4),.6,3.4,q-.25+(q===b0?.4:-.4),q+.25+(q===b0?.4:-.4),shade(PRIMER[0],.2))); });
  bx(KX0,KX1,0,.5,KZ0,KZ1,m.slab); steelframe(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,KH,{nx:4,nz:4,floors:3,upto:.26,cols:PRIMER});
  for(let i=0;i<4;i++) for(let k=0;k<2;k++) bb(L,6+i*2.5,8.2+i*2.5,.05+k*.45,.45+k*.45,10,12,shade(pick(PREC),.15)); for(let i=0;i<6;i++) bb(L,6,14,.5*(i>>1)+.05,.5*(i>>1)+.4,-6+(i%2)*.6,-5.55+(i%2)*.6,shade(PRIMER[0],.3));
  mesh(L); siteboard(W1+1.6,10,0);
},

// 2: walls up to the walk with formwork and scaffold on the front, tower frames, keep frame with floors, barracks frame
build2(H){
  const {m,mesh,bb,bx,shade,pick,face,siteboard,scaffold,steelframe,PRIMER,skin}=H;
  RUNS.forEach(r=>wall(H,r,{h:r.id==='E'||r.id==='S'?WH*.7:WH,bare:1}));
  CORN.forEach(([x,z])=>{ const [a0,a1,b0,b1]=tbox(x,z); bx(a0,a1,0,.6,b0,b1,m.slab); steelframe(a0+.3,a1-.3,b0+.3,b1-.3,TH,{nx:1,nz:1,floors:4,cols:PRIMER}); });
  [[-GZ-GW,-GZ],[GZ,GZ+GW]].forEach(([a,b])=>steelframe(GT0+.3,GT1-.3,a+.3,b-.3,GTH,{nx:1,nz:1,floors:3,cols:PRIMER}));
  bx(KX0,KX1,0,.5,KZ0,KZ1,m.slab); steelframe(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,KH,{nx:4,nz:4,floors:3,cols:PRIMER}); [KH/3,2*KH/3].forEach(y=>bx(KX0+.4,KX1-.4,y-.3,y,KZ0+.4,KZ1-.4,m.slab));
  steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:5,nz:1,floors:2,cols:PRIMER});
  { const C=CN(H),RF=roofs(C); C.roofframe(RF.hall); C.roofframe(RF.tower(tbox(W0,W0))); C.roofframe(RF.tower(tbox(W1,W0))); }
  scaffold(face('x',W1),W0+T,-GZ-GW,WH*.7+1.2); scaffold(face('z',W1),W0+T,W1-T,WH*.7+1.2);
  siteboard(W1+1.6,10,0);
},

// 3: walls and towers finished but a gap in the near wall and one cab missing; keep clad to the roof, command room and mast unfinished, no gate yet
build3(H){
  const {m,mesh,bb,bx,shade,pick,face,siteboard,scaffold,steelframe,PRIMER}=H;
  RUNS.forEach(r=>wall(H,r,{gap:r.id==='S'?[-2,8]:null}));
  CORN.forEach(([x,z],i)=>tower(H,x,z,{cab:i!==0}));
  gatehouse(H,{nogate:1}); keep(H,{part:1}); barracks(H,{part:1}); scaffold(face('z',W1),-2.4,8.4,WH-.4);
  { const L=[]; for(let i=0;i<3;i++) for(let k=0;k<2;k++) bb(L,-1+i*2.5,1.2+i*2.5,.05+k*.45,.45+k*.45,14,16,shade(pick(PREC),.15)); mesh(L); }
  siteboard(W1+1.6,10,0);
},

// 1: stormed: the near wall breached, towers shot down to stumps but one, the keep gutted with its top storey gone, mast down
destroyed1(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,trim,lattice}=H;
  scorch(W0,W1,W0,W1);
  RUNS.forEach(r=>wall(H,r,{burnt:1,gap:r.id==='S'?[-6,5]:r.id==='E'?null:null}));
  CORN.forEach(([x,z],i)=>tower(H,x,z,{burnt:1,stump:[0,7.6,4.2,10.4][i]}));
  gatehouse(H,{burnt:1}); keep(H,{burnt:1}); barracks(H,{burnt:1});
  { const L=[]; lattice(L,[KX0+2,KH-1,KZ0+1.8],[KX0-6.4,1.0,KZ0+16],[0,1,0],[1,0,0],.55,[120,120,118],.1); mesh(L); }
  rubble(-5.6,6.4,W1-5,W1-.2,2.6,90,{ember:.1}); rubble(KX0+.6,KX1-.6,KZ0+.6,KZ1-.6,3.6,140,{ember:.14}); rubble(W1-4,W1+1.4,-4,4,1.2,40);
  { const C=CN(H); C.tilefall(GT0-3,GT0,-7,7,40,C.GREEN_TILE,.8); C.tilefall(W1-T-3,W1-T,W1-T-3,W1-T,24,C.GREEN_TILE,.6); C.tilefall(BX0,BX1,BZ1,BZ1+3,40,C.GREEN_TILE,.5); }
},

// 2: low heap: the line of the walls as broken stubs, rubble heaps, the keep's ground floor and the mast lying across it
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,lattice}=H;
  scorch(W0,W1,W0,W1);
  RUNS.forEach(r=>{ const [x0,x1,z0,z1]=r.box; bx(x0,x1,0,.6,z0,z1,m.rub); [r.out(H),r.inn(H)].forEach(F=>broken(F,r.s[0],r.s[1],s=>(r.gate&&Math.abs(s)<GZ)?0:1.6+Math.sin(s*.6+r.id.length)*1.0,{t:.8})); rubble(x0-1,x1+1,z0-1,z1+1,1.8,60); });
  CORN.forEach(([x,z])=>{ const [a0,a1,b0,b1]=tbox(x,z); rubble(a0-.6,a1+.6,b0-.6,b1+.6,3.0,60); { const C=CN(H); C.tilefall(a0,a1,b0,b1,16,C.GREEN_TILE,2.4); } });
  bx(KX0,KX1,0,.7,KZ0,KZ1,m.rub); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>2.2+Math.sin(s)*.8,{t:.5}));
  rubble(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,3.6,200); rubble(BX0,BX1,BZ0,BZ1,1.8,90); { const C=CN(H); C.tilefall(BX0,BX1,BZ0+1,BZ1+2,60,C.GREEN_TILE,1.6); C.tilefall(GT0-3,GT1,-9,9,60,C.GREEN_TILE,1.2); C.tilefall(KX0,KX1,KZ1,KZ1+3,40,C.GREEN_TILE,.5); }
  { const L=[]; lattice(L,[KX0+1.2,1.2,KZ0+1.6],[KX0+15,.9,KZ0+22],[0,1,0],[.8,0,-.6],.5,[110,110,108],.09); mesh(L); }
}});

// ---------- parts ----------
const tbox=(x,z)=>{ const a0=x>0?x-T+TO:x-TO, b0=z>0?z-T+TO:z-TO; return [a0,a0+T,b0,b0+T]; };

// one wall run: solid core, precast panels outside and in, walk tiles, embrasured parapet, inner rail, lamps, team band.
// h: height for the stages, bare: no parapet or kit, gap: [s0,s1] left open (build3 / breach), burnt: scorched and ragged
function wall(H,r,{h=WH,bare=0,gap=null,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,skin,trim,broken,YEL,bg}=H, O=r.out(H), I=r.inn(H), C=CN(H), QB={len:1.8,h:.8,cols:burnt?SC:C.GREYBRICK}, [x0,x1,z0,z1]=r.box, ax=r.id==='E'||r.id==='W', cols=burnt?SC:PREC, P={tw:2.3,th:1.5,cols,mt:m.any};
  SEG(r).forEach(([a,b])=>{ const parts=gap&&gap[0]<b&&gap[1]>a?[[a,gap[0]],[gap[1],b]].filter(([p,q])=>q-p>.5):[[a,b]];
    parts.forEach(([p,q])=>{ ax?bx(x0,x1,0,h,p,q,burnt?m.rub:m.slab):bx(p,q,0,h,z0,z1,burnt?m.rub:m.slab);
      if(burnt){ const hf=s=>h-.6-Math.abs(Math.sin(s*.45+r.id.length))*2.4-(gap&&Math.abs(s-(gap[0]+gap[1])/2)<(gap[1]-gap[0])/2+3?2.6:0); [O,I].forEach(F=>{ skin(F,p+.05,q-.05,.05,Math.max(.4,h-3.4),P); broken(F,p,q,s=>Math.max(0,hf(s)),{t:.3,cols:SC}); }); return; }
      C.brick(O,p+.05,q-.05,1.2,h-.05,QB); skin(O,p+.05,q-.05,.05,1.2,{tw:2.3,th:1.2,cols:FOOT,mt:m.any}); skin(I,p+.05,q-.05,.05,h-.05,{...P,cols:C.GREYBRICK});
      if(bare) return;
      // walk: precast tiles; parapet: tall blocks with low embrasure sills between; inner steel rail
      const L=[],n=Math.round((q-p)/2.3); for(let i=0;i<n;i++){ const s0=p+i*(q-p)/n,s1=s0+(q-p)/n,c=shade(pick(cols),.1); ax?bb(L,x0+.05,x1-.05,h,h+.12,s0+.04,s1-.04,c):bb(L,s0+.04,s1-.04,h,h+.12,z0+.05,z1-.05,c);
        // battlement: a merlon with a stone cap and an arrow slit, a low sill in the opening
        const e=s1-.95,q1=shade(pick(C.GREYBRICK),.15); O.bb(L,s0+.02,s1-.02,h,h+.5,-.6,.08,shade(pick(C.GREYBRICK),.1)); O.bb(L,s0+.02,e,h+.5,h+PH,-.62,.1,q1); O.bb(L,s0-.05,e+.07,h+PH,h+PH+.14,-.68,.17,shade(STONE[0],.08)); O.bb(L,(s0+e)/2-.09,(s0+e)/2+.09,h+.45,h+1.0,.05,.12,[26,26,26]); }
      { const m2=Math.max(1,Math.round((q-p)/1.8)); [.6,1.15].forEach(y=>I.bb(L,p,q,h+y,h+y+.08,-.2,-.12,[110,118,120])); for(let k=0;k<=m2;k++) I.bb(L,p+k*(q-p)/m2-.04,p+k*(q-p)/m2+.04,h,h+1.2,-.2,-.12,[110,118,120]); }
      O.bb(L,p,q,0,.35,0,.4,[136,132,122]); O.bb(L,p,q,h-.12,h+.02,0,.2,STONE[1]);
      // lamps and cameras on the outside, drain spouts
      for(let s=p+4;s<q-2;s+=9){ O.bb(L,s-.35,s+.35,h-1.3,h-1.05,0,.85,DK); O.bb(L,s+1.4,s+1.6,h-.9,h-.6,0,.6,[200,204,206]); O.bb(L,s-2.2,s-1.9,h-.4,h-.25,0,.7,[150,154,156]); }
      mesh(L); const Q=[]; for(let s=p+4;s<q-2;s+=9) O.bb(Q,s-.28,s+.28,h-1.42,h-1.3,.12,.78,LT); if(Q.length) mesh(Q,m.sign);
      if(r.id==='E'||r.id==='S') trim(O,p+.2,q-.2,h-2.2,.42); }); });
  // gate threshold slab
  if(r.gate&&!bare){ bx(W1-WT-.4,W1+2.6,0,.12,-GZ,GZ,m.slab); } }

// corner tower: panelled shaft proud of the walls, slit windows, armoured cab with glazing under a visor roof, searchlight, aerial
function tower(H,x,z,{cab=1,burnt=0,stump=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,broken,add,THREE,bg}=H, [a0,a1,b0,b1]=tbox(x,z), cols=burnt?SC:PREC, P={tw:2.2,th:1.5,cols,mt:m.any}, top=TH-TC, C=CN(H), RF=roofs(C);
  const F=[[face('x',a1),b0,b1],[face('z',b1),a0,a1],[flip(face('x',a0)),b0,b1],[flip(face('z',b0)),a0,a1]];
  if(burnt){ const h=stump||top; bx(a0+.3,a1-.3,0,h-1,b0+.3,b1-.3,m.rub); F.forEach(([Fc,a,b],k)=>{ skin(Fc,a+.05,b-.05,.05,Math.max(.5,h-2.6),P); broken(Fc,a,b,s=>h-.4+Math.sin(s*1.3+k)*1.6,{t:.3,cols:SC}); });
    if(!stump){ const L=[]; bb(L,a0-.3,a1+.3,top,top+.4,b0-.3,b1+.3,[90,88,84]); bb(L,a0+.2,a0+1.4,top+.4,top+2.2,b0+.2,b1-.2,[70,68,64]); mesh(L); } if(h===10.4) C.brokenroof({...RF.tower([a0,a1,b0,b1]),y:h+.3,h:2.0,keep:.35,sag:.6}); return; }
  bx(a0,a1,0,top,b0,b1,m.slab);
  const slit=(a,b)=>[[(a+b)/2-.35,(a+b)/2+.35,3.6,5.2],[(a+b)/2-.35,(a+b)/2+.35,WH+1.8,WH+3.4]];
  F.forEach(([Fc,a,b],k)=>{ C.brick(Fc,a+.05,b-.05,1.6,top-.05,{len:1.7,h:.86,cols:C.GREYBRICK,holes:slit(a,b)}); skin(Fc,a+.05,b-.05,.05,1.6,{tw:2.2,th:1.6,cols:FOOT,mt:m.any}); slit(a,b).forEach(([p,q,u,v])=>{ Fc.bx(p,q,u,v,-.3,.02,m.black); const L=[]; Fc.bb(L,p-.25,q+.25,v,v+.25,0,.3,STONE[0]); Fc.bb(L,p-.25,q+.25,u-.2,u,0,.3,STONE[0]); mesh(L); }); });
  { const L=[]; for(const px of [a0,a1]) for(const pz of [b0,b1]) for(let k=0;k*1.0<top-1.7;k++){ const w=k%2?.42:.7,v=k%2?.7:.42; bb(L,px-(px===a1?w:.16),px+(px===a1?.16:w),1.6+k,2.57+k,pz-(pz===b1?v:.16),pz+(pz===b1?.16:v),shade(pick(STONE),.1)); } mesh(L); }
  if(!cab){ const L=[]; bb(L,a0-.2,a1+.2,top,top+.3,b0-.2,b1+.2,[150,148,140]); [[a0,b0],[a1,b0],[a0,b1],[a1,b1]].forEach(([p,q])=>bb(L,p-.15,p+.15,top,top+TC,q-.15,q+.15,[168,84,52])); mesh(L); C.roofframe(RF.tower([a0,a1,b0,b1])); return; }
  // cab: concrete sill course, glazing in armoured frames, thick visor roof, roof kit
  { const L=[]; bb(L,a0-.3,a1+.3,top,top+.35,b0-.3,b1+.3,STONE[0]); mesh(L); bx(a0+.1,a1-.1,top+.35,TH,b0+.1,b1-.1,m.black);
    const G=[[face('x',a1-.1),b0+.1,b1-.1],[face('z',b1-.1),a0+.1,a1-.1],[flip(face('x',a0+.1)),b0+.1,b1-.1],[flip(face('z',b0+.1)),a0+.1,a1-.1]]; G.forEach(([Fc,a,b])=>{ C.wall(Fc,a,b,top+.35,top+.95,'cream',{tw:1.6,th:.6}); glaze(Fc,a+.2,b-.2,top+1.0,TH-.7,4,1,{warm:.2,fr:0}); const Q=[]; for(let i=0;i<=4;i++) Fc.bb(Q,a+.1+i*(b-a-.2)/4-.14,a+.1+i*(b-a-.2)/4+.14,top+.35,TH,.02,.24,shade(RED1,.12)); for(const y of [top+.92,TH-.72]) Fc.bb(Q,a,b,y,y+.14,.02,.2,shade(RED1,.12)); mesh(Q); });
    C.tileroof(RF.tower([a0,a1,b0,b1]));
    // whip aerial with a beacon on the roof finial, searchlight on a bracket at the outer corner of the cab floor
    const S=[],cx=(a0+a1)/2,cz=(b0+b1)/2,ox=x>0?1:-1,oz=z>0?1:-1,sx=(x>0?a1:a0)+ox*.35,sz=(z>0?b1:b0)+oz*.35; bb(S,sx-.5,sx+.5,top+.05,top+.3,sz-.5,sz+.5,DK); S.push([H.at(new THREE.CylinderGeometry(.22,.3,.5,10),sx,top+.5,sz),[60,66,70]],[H.at(new THREE.CylinderGeometry(.45,.36,.6,12),sx+ox*.05,top+1.0,sz+oz*.05,0,0,-1.2*ox),[200,204,206]]);
    S.push([bg([cx,TH+2.6,cz],[cx,TH+5.4,cz],.07,.04,4),[60,66,70]]); mesh(S); add(new THREE.SphereGeometry(.2,8,6),m.lamp,cx,TH+5.5,cz); }
  // ladder rungs inside on the courtyard side are hidden; a caged ladder up the outer face of the sunny towers
  if(x>0){ const L=[],Fc=face('x',a1); for(let y=.4;y<top;y+=.55) Fc.bb(L,(b0+b1)/2+1.6,(b0+b1)/2+2.4,y,y+.08,.22,.36,DK); [1.55,2.4].forEach(o=>Fc.bb(L,(b0+b1)/2+o,(b0+b1)/2+o+.08,.3,top+.6,.2,.38,DK)); for(let y=3;y<top-1;y+=2.4) Fc.bb(L,(b0+b1)/2+1.4,(b0+b1)/2+2.6,y,y+.1,.2,1.0,[110,118,120]); mesh(L); } }

// gatehouse: two towers flanking the gate, a fighting bridge over it, heavy sliding gate, posts with stripes, lifting barrier
function gatehouse(H,{nogate=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,hazard,broken,add,THREE,bg,YEL}=H, cols=burnt?SC:PREC, P={tw:2.2,th:1.5,cols,mt:m.any}, C=CN(H), RF=roofs(C);
  [[-GZ-GW,-GZ],[GZ,GZ+GW]].forEach(([b0,b1],k)=>{ const F=[[face('x',GT1),b0,b1],[face('z',b1),GT0,GT1],[flip(face('x',GT0)),b0,b1],[flip(face('z',b0)),GT0,GT1]];
    if(burnt){ const h=k?GTH-3.4:GTH-1.2; bx(GT0+.3,GT1-.3,0,h-1,b0+.3,b1-.3,m.rub); F.forEach(([Fc,a,b],j)=>{ skin(Fc,a+.05,b-.05,.05,h-2.6,P); broken(Fc,a,b,s=>h-.6+Math.sin(s*1.1+j)*1.3,{t:.3,cols:SC}); }); return; }
    bx(GT0,GT1,0,GTH,b0,b1,m.slab); F.forEach(([Fc,a,b],j)=>{ C.brick(Fc,a+.05,b-.05,1.6,GTH-.05,{len:1.6,h:.83,cols:C.GREYBRICK,holes:j===0?[[(a+b)/2-.35,(a+b)/2+.35,3.0,4.6]]:[]}); skin(Fc,a+.05,b-.05,.05,1.6,{tw:2.2,th:1.6,cols:FOOT,mt:m.any}); }); { const Fc=face('x',GT1); Fc.bx((b0+b1)/2-.35,(b0+b1)/2+.35,3.0,4.6,-.3,.02,m.black); }
    const L=[]; [[face('x',GT1),b0-.2,b1+.2],[face('z',b1),GT0-.2,GT1+.2],[flip(face('x',GT0)),b0-.2,b1+.2],[flip(face('z',b0)),GT0-.2,GT1+.2]].forEach(([Fc,a,b],j)=>{ if(j===(k?3:1)) return; const n=Math.round((b-a)/1.6)|1; for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n,s1=s0+(b-a)/n; Fc.bb(L,s0+.03,s1-.03,GTH,GTH+(i%2?.55:1.25),-.5,.15,shade(pick(C.GREYBRICK),.15)); if(i%2===0) Fc.bb(L,s0-.05,s1+.05,GTH+1.25,GTH+1.4,-.56,.21,shade(STONE[0],.08)); } }); mesh(L);
  });
  if(burnt){ const L=[]; bb(L,GT0+.6,GT1-.6,0,.8,-GZ,GZ,[70,68,64]); bb(L,GT1-1.2,GT1+.4,0,.4,-GZ+.6,GZ-1.6,[70,74,64]); mesh(L); C.brokenroof({...RF.gate,y:GTH-1.0,h:1.8,keep:.32,sag:.7,drop:4}); return; }
  // fighting bridge: glazed slits under a parapet, team band
  { const y0=GH+.6, F=face('x',GT1); bx(GT0+.4,GT1,y0,GTH-.6,-GZ,GZ,m.slab); C.brick(F,-GZ+.05,GZ-.05,y0,GTH-.65,{len:1.6,h:.8,cols:C.GREYBRICK,holes:[[-3.0,3.0,y0+1.4,y0+2.4]]}); glaze(F,-3.0,3.0,y0+1.4,y0+2.4,6,1,{warm:.2}); skin(flip(face('x',GT0+.4)),-GZ+.05,GZ-.05,y0,GTH-.65,P);
    const L=[]; bb(L,GT0+.2,GT1+.3,y0-.4,y0,-GZ-.1,GZ+.1,STONE[0]); bb(L,GT0+.4,GT1+.3,GTH-.6,GTH,-GZ,GZ,shade(STONE[1],.1)); for(let i=0;i<5;i++){ const s0=-GZ+i*2*GZ/5,s1=s0+2*GZ/5; bb(L,GT1-.35,GT1+.15,GTH,GTH+(i%2?.55:1.25),s0+.03,s1-.03,shade(pick(C.GREYBRICK),.15)); if(i%2===0) bb(L,GT1-.41,GT1+.21,GTH+1.25,GTH+1.4,s0-.05,s1+.05,shade(STONE[0],.08)); } mesh(L); trim(F,-GZ,GZ,y0+.5,.45);
    // sign: a pale star on a dark board over the gate
    const S=[]; F.bb(S,-1.4,1.4,y0+3.0,y0+4.6,.1,.3,[34,38,42]); mesh(S); const G=[]; for(let k=0;k<5;k++){ const a=k/5*Math.PI*2-Math.PI/2; G.push([H.at(new THREE.BoxGeometry(.18,.9,.36),GT1+.36,y0+3.8-Math.sin(a)*.32,Math.cos(a)*.32,a+Math.PI/2,0,0),[236,236,228]]); } mesh(G,m.sign); }
  // the gate tower: red columns and lattice windows round a cream room, hip-and-gable tiled roof
  { const {x0,x1,z0,z1,y1}=GP, FX=face('x',x1), y=GTH; bx(x0,x1,y,y1,z0,z1,m.black); if(nogate){ C.roofframe({...RF.gate,part:.5}); }
    else C.tileroof({...RF.gate,brackets:1});
    [[FX,z0,z1,5],[face('z',z1),x0,x1,2],[flip(face('x',x0)),z0,z1,5],[flip(face('z',z0)),x0,x1,2]].forEach(([Fc,a,b,n],j)=>{ const w=(b-a)/n,L=[]; C.wall(Fc,a+.05,b-.05,y,y+1.0,'cream',{tw:1.3,th:1.0}); for(let i=0;i<n;i++) glaze(Fc,a+i*w+.2,a+(i+1)*w-.2,y+1.0,y1-.55,2,1,{warm:.35,fr:0});
      for(let i=0;i<=n;i++) Fc.bb(L,a+i*w-.2,a+i*w+.2,y,y1,.0,.34,shade(RED1,.12)); for(let i=0;i<n;i++) for(let u=1;u<4;u++) Fc.bb(L,a+(i+u/4)*w-.05,a+(i+u/4)*w+.05,y+1.0,y1-.5,.02,.2,shade(RED1,.12)); for(const h of [y+.95,y+1.75]) Fc.bb(L,a,b,h,h+.1,.02,.22,shade(RED1,.12)); C.painted(L,Fc,a,b,y1-.55,y1-.05,.05,.3); mesh(L); }); }
  // gate: two leaves of red steel with brass studs on a rail; posts with stripes, barrier arm out front
  bx(GT0+.4,GT1-1.2,0,GH+.6,-GZ,GZ,m.black);
  if(!nogate){ const F=face('x',GT1-1.0),L=[]; [[-GZ+.1,-.05],[.05,GZ-.1]].forEach(([a,b])=>{ F.bb(L,a,b,.1,GH,.0,.25,[72,30,26]); const n=Math.round((b-a)/.8),w=(b-a)/n; for(let i=0;i<n;i++) F.bb(L,a+i*w+.04,a+(i+1)*w-.04,.3,GH-.15,.25,.38,shade(pick(GR),.15)); for(let i=0;i<n;i++) for(let j=0;j<6;j++) F.bb(L,a+(i+.5)*w-.13,a+(i+.5)*w+.13,.7+j*.86,.96+j*.86,.38,.5,[206,164,80]); }); F.bb(L,-GZ,GZ,0,.1,-.2,.6,[90,94,96]); mesh(L); }
  hazard(face('x',GT1),-GZ-.6,-GZ,0,GH+.4,0,.6,1); hazard(face('x',GT1),GZ,GZ+.6,0,GH+.4,0,.6,1);
  { const L=[],x=W1+1.9; bb(L,x-.3,x+.3,0,1.2,-GZ-1.2,-GZ-.6,[196,194,188]); for(let i=0;i<9;i++) bb(L,x-.08,x+.08,1.0,1.18,-GZ-.6+i*.9,-GZ-.6+(i+1)*.9,i%2?[200,40,30]:[236,236,230]); bb(L,x-.3,x+.3,0,.9,GZ+.4,GZ+.9,[196,194,188]); mesh(L); } }

// the keep: hardened block with slit ribbons, blast-door entrance with canopy, stepped command room, gun turret, comms mast
function keep(H,{part=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,hazard,broken,add,THREE,bg,unit,flat,lattice,group,merge,YEL,dishAt,shutter}=H, cols=burnt?SC:PREC, P={tw:2.3,th:1.5,cols,mt:m.any};
  const FX=face('x',KX1), FZ=face('z',KZ1), BXf=flip(face('x',KX0)), BZf=flip(face('z',KZ0)), rows=[2.4,5.6,8.6], C=CN(H), RF=roofs(C), CR={...P,cols:C.CREAM};
  // window band behind red mullions
  const band=(F,a,b,y0,y1,n,o)=>{ glaze(F,a,b,y0,y1,n,1,{fr:0,...o}); const L=[]; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.07,a+(b-a)*i/n+.07,y0,y1,.02,.2,shade(RED1,.12)); F.bb(L,a-.1,b+.1,y0-.14,y0,.02,.3,shade(RED1,.12)); F.bb(L,a-.1,b+.1,y1,y1+.12,.02,.24,shade(RED1,.12)); mesh(L); };
  if(burnt){ bx(KX0+.4,KX1-.4,0,KH-4,KZ0+.4,KZ1-.4,m.rub); [[FX,KZ0,KZ1,s=>KH-1.5-Math.abs(s+1)*.4],[FZ,KX0,KX1,s=>KH-3.4+Math.sin(s*.5)*2],[BXf,KZ0,KZ1,s=>KH+.2],[BZf,KX0,KX1,s=>KH-.6]].forEach(([F,a,b,f])=>{ skin(F,a+.05,b-.05,.05,KH-5.2,{...P,holes:rows.slice(0,2).map(y=>[a+.8,b-.8,y,y+.9])}); rows.slice(0,2).forEach(y=>F.bx(a+.8,b-.8,y,y+.9,-.3,.02,m.black)); broken(F,a,b,s=>Math.max(KH-5.4,f(s)),{t:.3,cols:SC}); });
    const L=[]; bb(L,UX0+.4,UX0+3.6,KH-4,KH+.4,UZ0+.4,UZ0+3.2,[84,80,76]); bb(L,KX0+.6,KX1-.6,KH-4.4,KH-4,KZ0+.6,KZ0+5,[78,74,70]); mesh(L); trim(FX,KZ0+.4,KZ0+5,KH-3.0,.3); C.brokenroof({...RF.keep,y:KH-3.4,keep:.3,sag:.4,deck:0,drop:5}); return; }
  const KE=RF.keep.y-.05; bx(KX0,KX1,0,KE+.05,KZ0,KZ1,m.slab);
  const hx=[...rows.map(y=>[KZ0+.8,KZ1-.8,y,y+.9]),[-2.6,1.4,0,3.6]].map(q=>q), hz=rows.map(y=>[KX0+.8,KX1-.8,y,y+.9]);
  skin(FX,KZ0+.05,KZ1-.05,.05,KE,{...CR,holes:hx}); skin(FZ,KX0+.05,KX1-.05,.05,KE,{...CR,holes:hz}); skin(BXf,KZ0+.05,KZ1-.05,.05,KE,CR); skin(BZf,KX0+.05,KX1-.05,.05,KE,{...CR,holes:hz});
  rows.forEach(y=>{ if(y<3.6){ band(FX,KZ0+.8,-3.3,y,y+.9,4,{warm:.25}); band(FX,2.1,KZ1-.8,y,y+.9,3,{warm:.25}); } else band(FX,KZ0+.8,KZ1-.8,y,y+.9,10,{warm:.25}); band(FZ,KX0+.8,KX1-.8,y,y+.9,10,{warm:.25}); band(BZf,KX0+.8,KX1-.8,y,y+.9,10,{warm:.25}); });
  { const L=[]; [[FX,KZ0,KZ1],[FZ,KX0,KX1]].forEach(([F,a,b])=>{ F.bb(L,a,b,0,1.0,.05,.3,FOOT[0]); F.bb(L,a,b,4.55,4.8,.05,.26,STONE[0]); F.bb(L,a,b,7.6,7.85,.05,.26,STONE[0]); }); mesh(L); }
  // blast door with canopy and stripes
  shutter(FX,-2.6,1.4,.1,3.6,[118,126,118]); hazard(FX,-3.2,-2.6,0,3.7,0,.6,1); hazard(FX,1.4,2.0,0,3.7,0,.6,1); { const L=[]; FX.bb(L,-4.0,2.8,3.72,3.95,0,2.3,STONE[1]); mesh(L); C.pillars([[KX1+2.1,-3.7],[KX1+2.1,2.5]],0,3.75,.26); C.pent(FX,-4.4,3.2,3.95,2.6,{h:.9,cols:C.GREEN_TILE,tw:.8,lift:.3}); }
  const y=C.tileroof(RF.keep).top;
  { const L=[]; for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(L,KX0+1.2+i*(KX1-KX0-2.4)/6+.05,KX0+1.2+(i+1)*(KX1-KX0-2.4)/6-.05,y,y+.1,KZ0+1.2+j*(KZ1-KZ0-2.4)/6+.05,KZ0+1.2+(j+1)*(KZ1-KZ0-2.4)/6-.05,shade([132,132,128],.18)); mesh(L); }
  { const L=[],Q=[]; [-6.6,4.6].forEach(s=>{ FX.bb(L,s-.4,s+.4,4.2,4.5,0,.95,DK); FX.bb(Q,s-.32,s+.32,4.08,4.2,.12,.88,LT); }); [KZ0+.5,KZ1-.5].forEach(s=>H.pipe(L,[[KX1+.4,KH-1.4,s],[KX1+.4,.2,s]],.13,W)); mesh(L); mesh(Q,m.sign); }
  unit(KX1-2.7,y,KZ1-2.7,2.2,1.2,2.4,1);
  if(part){ const L=[]; [[UX0,UZ0],[UX1,UZ0],[UX0,UZ1],[UX1,UZ1]].forEach(([p,q])=>bb(L,p-.2,p+.2,y,UH-1,q-.2,q+.2,[168,84,52])); bb(L,UX0,UX1,UH-1.4,UH-1,UZ0,UZ0+.3,[168,84,52]); bb(L,UX0,UX1,UH-1.4,UH-1,UZ1-.3,UZ1,[168,84,52]); mesh(L); H.scaffold(face('x',UX1),UZ0,UZ1,UH-KH-1,.4); C.roofframe(RF.room); return; }
  // command room: glazed band all round under a deep roof, team band, turret and roof kit
  { bx(UX0,UX1,y,RF.room.y,UZ0,UZ1,m.slab); const U=[[face('x',UX1),UZ0,UZ1],[face('z',UZ1),UX0,UX1],[flip(face('x',UX0)),UZ0,UZ1],[flip(face('z',UZ0)),UX0,UX1]];
    U.forEach(([F,a,b])=>{ skin(F,a+.05,b-.05,y,RF.room.y-.05,{...CR,holes:[[a+.6,b-.6,y+.9,y+2.2]]}); band(F,a+.6,b-.6,y+.9,y+2.2,6,{warm:.3}); });
    C.tileroof(RF.room);
  }
  // remote weapon turret on the command room roof
  { const g=group((UX0+UX1)/2+1.6,UH+.57,(UZ0+UZ1)/2-.8); g.name='turret'; g.rotation.y=-.5; const L=[]; L.push([H.at(new THREE.CylinderGeometry(1.4,1.6,.5,16),0,.25,0),[96,104,104]]); bb(L,-1.4,1.2,.5,1.9,-1.1,1.1,[98,108,88]); bb(L,1.2,1.8,.7,1.7,-.9,.9,[90,100,80]); bb(L,-1.0,.4,1.9,2.5,-.6,.6,[84,94,76]); bb(L,.4,.7,2.0,2.4,-.5,.5,[30,40,48]);
    [-.35,.35].forEach(o=>{ L.push([H.at(new THREE.CylinderGeometry(.13,.15,4.2,10),3.8,1.2,o,0,0,-Math.PI/2),[70,76,76]]); L.push([H.at(new THREE.CylinderGeometry(.2,.2,.6,10),5.6,1.2,o,0,0,-Math.PI/2),[60,64,64]]); }); bb(L,-1.0,-.2,.6,1.6,1.1,1.5,[88,98,78]); add(merge(L),m.any,0,0,0,g); }
  // comms mast on the keep roof: lattice, guy wires to the roof, panel aerials, dish, team band, beacon
  { const L=[]; bb(L,MX-1.1,MX+1.1,y,y+.5,MZ-1.1,MZ+1.1,[176,174,168]); lattice(L,[MX,y+.5,MZ],[MX,MH,MZ],[1,0,0],[0,0,1],.55,[214,220,222],.1);
    [[KX1-.8,KZ1-.8],[KX0+.8,KZ0+.8],[KX1-.8,KZ0+4.0]].forEach(([x,z])=>{ L.push([bg([MX,MH*.68,MZ],[x,y+.3,z],.03,.03,3),[60,60,60]]); bb(L,x-.2,x+.2,y,y+.3,z-.2,z+.2,[150,148,142]); });
    [MH-6,MH-10].forEach(h=>{ bb(L,MX-.15,MX+.15,h,h+2.4,MZ+.6,MZ+.95,[230,232,230]); bb(L,MX+.6,MX+.95,h+.4,h+2.2,MZ-.15,MZ+.15,[230,232,230]); bb(L,MX-.95,MX-.6,h+.4,h+2.2,MZ-.15,MZ+.15,[230,232,230]); }); L.push([bg([MX,MH,MZ],[MX,MH+3,MZ],.08,.04,4),[60,66,70]]); mesh(L);
    add(new THREE.BoxGeometry(1.35,1.4,1.35),m.team,MX,MH-2.4,MZ); add(new THREE.SphereGeometry(.24,8,6),m.lamp,MX,MH+3.1,MZ); dishAt(MX+.9,MH-14,MZ+.7,1.1,Math.PI/4,1.2); }
  { const L=[]; bb(L,MX+.5,MX+1.0,MH-14.4,MH-13.8,MZ+.3,MZ+1.0,[60,66,70]); mesh(L); } }

// barracks: two-storey panelled block along the back wall, windows to the courtyard, doors, roof units, solar
function barracks(H,{burnt=0,part=0}={}){ const C=CN(H), RF=roofs(C); const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,pdoor,broken,unit,flat,win}=H, F=face('z',BZ1), X=face('x',BX1), P={tw:1.6,th:.9,cols:burnt?SC:C.GREYBRICK,mt:m.any};
  if(burnt){ bx(BX0+.3,BX1-.3,0,.5,BZ0+.3,BZ1-.3,m.rub); broken(F,BX0,BX1,s=>BH-1.6+Math.sin(s*.4)*1.4,{t:.3}); broken(X,BZ0,BZ1,s=>BH-2,{t:.3}); C.brokenroof({...RF.hall,y:BH-1.6,h:2.0,keep:.35,sag:.8,drop:5}); return; }
  bx(BX0,BX1,0,BH,BZ0,BZ1,m.slab); const ws=[]; for(let s=BX0+2.2;s<BX1-1;s+=3.2) ws.push(s);
  skin(F,BX0+.05,BX1-.05,.05,BH-.05,{...P,holes:[...ws.map(s=>[s-.7,s+.7,3.5,4.9]),...ws.filter((s,i)=>i%3!==1).map(s=>[s-.7,s+.7,1.0,2.4]),...ws.filter((s,i)=>i%3===1).map(s=>[s-.8,s+.8,0,2.7])]});
  skin(X,BZ0+.05,BZ1-.05,.05,BH-.05,{...P,holes:[[BZ0+1.6,BZ1-1.4,3.5,4.9]]});
  ws.forEach((s,i)=>{ C.latwin(F,s-.7,s+.7,3.5,4.9,{nx:2,ny:1}); if(i%3!==1) C.latwin(F,s-.7,s+.7,1.0,2.4,{nx:2,ny:1}); else C.reddoors(F,s,1.4,2.5); }); C.latwin(X,BZ0+1.6,BZ1-1.4,3.5,4.9,{nx:3,ny:1});
  if(part) C.roofframe({...RF.hall,part:.6}); else C.tileroof(RF.hall); }

// courtyard: blast T-walls screening the keep door, a flag mast, ammunition and fuel by the keep, a light mast
function yard(H){ const {bb,mesh,shade,pick,bg,add,m,THREE,rounds,drum,GRN,RED,flag}=H, L=[];
  const tw=(x0,x1,z,alongX=1)=>{ const n=Math.round((x1-x0)/1.55); for(let i=0;i<n;i++){ const a=x0+i*(x1-x0)/n+.05,b=a+(x1-x0)/n-.1,q=shade(pick(PREC),.16); if(alongX){ bb(L,a,b,0,.45,z-.75,z+.75,q); bb(L,a,b,.45,1.3,z-.36,z+.36,q); bb(L,a,b,1.3,3.6,z-.26,z+.26,q); } else { bb(L,z-.75,z+.75,0,.45,a,b,q); bb(L,z-.36,z+.36,.45,1.3,a,b,q); bb(L,z-.26,z+.26,1.3,3.6,a,b,q); } } };
  tw(-6.4,4.4,KX1+5.6,0); tw(KX1+.6,KX1+5.0,-6.8,1); tw(KX1+.6,KX1+5.0,4.4,1);
  tw(-18.6,-10.6,12.8,1); tw(6,14,13.6,1);
  mesh(L); flag(12.0,-11.0,11,0,1.1); const P=[]; rounds(P,KX1+2.2,-4.6); rounds(P,KX1+2.2,-2.4); drum(P,KX1+3.0,2.0,GRN); drum(P,KX1+3.0,3.2,GRN); drum(P,KX1+1.8,2.6,RED); mesh(P);
  const Q=[]; Q.push([bg([16,0,16],[16,12,16],.18,.12,8),[196,202,206]]); bb(Q,15.2,16.8,12,12.4,15.2,16.8,DK); mesh(Q); add(new THREE.BoxGeometry(1.4,.14,1.4),m.lamp,16,11.94,16); }
}
