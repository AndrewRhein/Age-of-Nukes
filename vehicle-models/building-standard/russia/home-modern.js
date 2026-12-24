// Russian country cottage (ru-home-modern), 2 × 2 tiles: the Russian counterpart of the Modern House on the same plan.
// Kept: two stacked boxes turned across each other, the upper one reaching out toward the sun with a wall of glass, the open terrace and
// the small pool in its shade, the roof terrace on the lower box, the slim stair tower as the tallest part.
// Russian: the "new cottage" of the suburbs: yellow facing brick with white corner blocks on a grey stone base, a steep-sided brown
// metal-tile mansard with white dormers, a pointed four-sided roof on the tower, white balusters, round-headed windows, paving slabs.
{
// ---------- shared by every state (metres) ----------
const GX0=-7, GX1=3, GZ0=-6, GZ1=6, GE=5.2, ST=.95;                  // lower box, stone base
const UX0=-4.5, UX1=8.3, UZ0=-7.8, UZ1=.7, UE=9.3, BX=9.35;           // upper box, balcony edge
const SX0=-7, SX1=-3.7, SZ0=1.9, SZ1=5.4, SE=12.0, SH=3.5;            // stair tower
const DX1=9.4, DZ1=6.0, PZ0=1.7, PZ1=5.2, PX0=4.1, PX1=8.9;           // terrace edge, pool
const PIER=[[7.6,-7.1],[7.6,0]], UW=[-6.0,-3.55,-1.1], UY=7.05;
const YB=[[226,186,108],[216,174,96],[235,197,122],[208,165,90]], BROWN=[[86,60,47],[78,54,42],[95,68,54],[70,48,38]], GAS=[[206,206,200],[196,196,190],[214,214,208]], SLABS=[[176,168,158],[164,156,147],[188,180,170],[170,136,122]];
const RT={cols:BROWN,tw:.55,th:.62,seam:0,s:.8,trim:[236,233,224]};
const roofs={ main:{...RT,x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,y:UE,h:3.7,run:1.1,h1:2.7,over:.6,kind:'mansard',ax:'x',dormers:{n:[1,2]}},
  tower:{...RT,x0:SX0,x1:SX1,z0:SZ0,z1:SZ1,y:SE,h:SH,over:.5,kind:'hip',tw:.5,snow:0},
  door:{...RT,kind:'lean',A:[GX1+1.5,3.35,GZ1+.1],B:[GX1+1.5,3.35,GZ1-1.9],C:[GX1,4.05,GZ1-1.9],D:[GX1,4.05,GZ1+.1],tw:.5,th:.5,s:.5,snow:0,band:0} };
const QW=[232,227,214];
// openings: [s, middle or sill], width, height
const GW=[-4.1,-.9,2.0], GWW=2.3, GWH=2.9, GY=2.75, AW=[[-2.0,.9],[1.1,.9]], AWW=2.3, AWH=3.3, ZW=[[-2.1,UY],[5.9,UY]];
const frontH=C=>[...C.holes(GW.map(s=>[s,GY]),GWW,GWH),[GZ1-1.55,GZ1-.35,0,3.2]];

const tools=(H,C)=>{ const {face,bb,mesh,shade,pick,m,bx}=H,{flip}=C, o={cols:YB,len:.95,h:.4,v:.16};
  const br=(F,a,b,y0,y1,x={})=>C.brick(F,a,b,y0,y1,{...o,...x});
  const base=(F,a,b,holes=[],cols=C.GRANITE)=>{ C.rustic(F,a,b,0,ST,{cols,h:ST/2,len:1.2,d1:.24,holes}); };
  const pave=(cols=SLABS)=>{ const L=[]; for(let x=GX1+.05,i=0;x<DX1-.1;x+=.9,i++) for(let z=UZ0+.1,j=0;z<DZ1-.05;z+=.9,j++) bb(L,x+.02,Math.min(DX1,x+.9)-.02,0,.2,z+.02,Math.min(DZ1,z+.9)-.02,shade(cols[(i+j)%2?j%3:(i%2?3:1)]||cols[0],.1)); mesh(L); };
  const pier=([x,z],y1,cols=YB)=>{ const r=.45; bx(x-r,x+r,0,y1,z-r,z+r,m.slab); [face('x',x+r),face('z',z+r),flip(face('x',x-r)),flip(face('z',z-r))].forEach(F=>{ const c=F.ax==='x'?z:x; br(F,c-r,c+r,ST,y1,{cols,len:.6}); C.rustic(F,c-r,c+r,0,ST,{h:ST/2,len:.9,d1:.2}); }); };
  return {br,base,pave,pier}; };

registerBuilding({ id:'ru-home-modern', name:'Russian Country Cottage', role:'Yellow-brick cottage with a brown mansard, glazed front and corner tower · 2 × 2 tiles', dist:52, ty:6.4, seed:94,

build(H){
  const {m,at,bb,bx,bg,shade,pick,face,mesh,block,bush,add,THREE}=H, C=RU(H), RF=roofs, T=tools(H,C), {br,base}=T, {flip}=C, L=[], Q=[], LT=[255,226,170];
  // ---------- lower box: stone base, yellow brick, white corner blocks, round-headed windows ----------
  block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); const GF=face('x',GX1), GZ=face('z',GZ1), GB=flip(face('x',GX0)), GN=flip(face('z',GZ0)), gb=[[-3.6,2.9],[-.2,2.9]], gn=[[-4.6,2.9],[-.6,2.9]];
  [[GF,GZ0,GZ1,frontH(C)],[GZ,GX0,GX1,[...C.archholes(AW,AWW,AWH),...C.archholes([[-5.35,1.6]],1.2,2.6)]],[GB,GZ0,GZ1,[...C.holes(gb,1.4,1.7),[SZ0,SZ1,ST,GE]]],[GN,GX0,GX1,C.holes(gn,1.4,1.7)]].forEach(([F,a,b,h],i)=>{ base(F,a,b,i<2?h:[]); br(F,a,b,ST,GE,{holes:h}); F.bb(L,a,b,ST-.05,ST+.12,0,.32,QW); });
  C.windows(GF,GW.map(s=>[s,GY]),GWW,GWH,{style:'plain',nx:3,ny:2,warm:.12}); C.archwins(GZ,AW,AWW,AWH,{cols:YB,ring:[QW],q:C.WHITE,nx:3,ny:2,warm:.1,rw:.36}); C.archwins(GZ,[[-5.35,1.6]],1.2,2.6,{cols:YB,ring:[QW],q:C.WHITE,nx:2,ny:2,warm:.1,rw:.3}); C.quoins(GX0,GZ1,ST+.1,GE-.4,-1,1,{q:QW,h:.72,l:.62}); C.windows(GB,gb,1.4,1.7,{style:'plain'}); C.windows(GN,gn,1.4,1.7,{style:'plain'}); C.quoins(GX1,GZ1,ST+.1,GE-.4,1,1,{q:QW,h:.72,l:.62}); C.quoins(GX1,GZ0,ST+.1,GE-.4,1,-1,{q:QW,h:.72,l:.62}); C.quoins(GX0,GZ0,ST+.1,GE-.4,-1,-1,{q:QW,h:.72,l:.62});
  C.doors(GF,GZ1-.95,1.2,2.8,{y0:.3,n:1,q:[92,54,36]}); bb(L,GX1,GX1+1.5,0,.32,GZ1-1.9,GZ1+.05,shade(C.STONE,.08)); [GZ1-1.75,GZ1-.05].forEach(z=>L.push([bg([GX1+.1,2.7,z],[GX1+1.35,3.4,z],.06,.06,5),[44,42,40]])); C.seamroof(RF.door);
  // ---------- upper box: glass wall and balcony to the sun, carried on two brick piers ----------
  bx(UX0,UX1,GE,UE+.1,UZ0,UZ1,m.slab); PIER.forEach(p=>T.pier(p,GE-.1)); { const UF=face('x',UX1), UZ=face('z',UZ1), UN=flip(face('z',UZ0)), UB=flip(face('x',UX0)), fh=C.holes(UW.map(s=>[s,UY]),2.05,2.9), un=[[-1.6,UY],[2.2,UY],[6.0,UY]], ub=[[-5.4,UY],[-1.8,UY]];
    [[UF,UZ0,UZ1,fh],[UZ,UX0,UX1,C.holes(ZW,2.3,2.1)],[UN,UX0,UX1,C.holes(un,1.5,1.8)],[UB,UZ0,UZ1,C.holes(ub,1.4,1.8)]].forEach(([F,a,b,h])=>{ br(F,a,b,GE+.35,UE+.1,{holes:h}); F.bb(L,a-.1,b+.1,GE-.05,GE+.35,0,.3,shade(QW,.05)); });
    C.windows(UF,UW.map(s=>[s,UY]),2.05,2.9,{style:'plain',nx:2,ny:2,warm:.1}); C.windows(UZ,ZW,2.3,2.1,{style:'class',nx:3,ny:2,k:.8,q:QW}); C.windows(UN,un,1.5,1.8,{style:'plain'}); C.windows(UB,ub,1.4,1.8,{style:'plain'}); [[UX1,UZ1,1,1],[UX1,UZ0,1,-1],[UX0,UZ1,-1,1],[UX0,UZ0,-1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,GE+.4,UE-.35,i,j,{q:QW,h:.72,l:.62}));
    // balcony with white balusters, brackets under it
    bb(L,UX1,BX+.05,GE-.12,GE+.32,UZ0+.3,UZ1-.3,shade(QW,.05)); C.balustrade(face('x',BX),UZ0+.45,UZ1-.45,GE+.32,{h:.95,step:2.6}); [UZ0+.45,UZ1-.3].forEach(z=>C.railing(face('z',z),UX1+.1,BX-.45,GE+.32,{h:.95})); for(let z=UZ0+1;z<UZ1;z+=1.6) L.push([bg([UX1-.1,GE-.7,z],[BX-.3,GE-.12,z],.1,.12,4),shade(QW,.06)]);
    // timber-look ceiling over the terrace with round lamps
    const S=[],D=[]; for(let z=UZ0+.1;z<UZ1-.1;z+=.36) bb(S,GX1+.3,UX1-.05,GE-.18,GE-.02,z,z+.33,shade(pick(C.LOG),.14)); [[5,-6],[5,-1.5],[7,-3.7]].forEach(([x,z])=>bb(D,x-.25,x+.25,GE-.24,GE-.18,z-.25,z+.25,LT)); mesh(S); mesh(D,m.sign); }
  C.seamroof(RF.main); C.chimney(-1.6,-5.4,UE+1.6,UE+4.7,{w:1.5,d:1.1,cols:YB,hq:BROWN}); C.downpipe(face('z',UZ1),[UX1-.7,GX1+.25],GE+.3,UE-.6,{q:[112,70,48],d:.34,r:.1}); C.satdish(face('z',UZ1),[[2.1,7.9]],{r:.5});
  // ---------- stair tower: tall round-headed window strips, pointed roof with a gilt ball ----------
  { block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); const F=[face('x',SX1),face('z',SZ1),flip(face('x',SX0)),flip(face('z',SZ0))], sp=[[SZ0,SZ1],[SX0,SX1],[SZ0,SZ1],[SX0,SX1]]; F.forEach((f,i)=>{ const [a,b]=sp[i],c=(a+b)/2,y0=i===2?ST:GE,h=i<2?[[c,GE+1.4]]:[]; if(i===2) base(f,a,b); br(f,a,b,y0,SE,{holes:h.map(([s,y])=>[s-.6,s+.6,y,y+(y>GE?5:2.6)])}); h.forEach(([s,y])=>C.archwins(f,[[s,y]],1.2,y>GE?5:2.6,{cols:YB,ring:[QW],q:C.WHITE,nx:2,ny:y>GE?5:2,warm:.12,rw:.24})); f.bb(L,a,b,GE,GE+.3,0,.24,QW); f.bb(L,a-.1,b+.1,SE-.55,SE-.2,0,.3,QW); });
    [[SX1,SZ1,1,1],[SX0,SZ1,-1,1],[SX1,SZ0,1,-1],[SX0,SZ0,-1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,GE+.4,SE-.65,i,j,{q:QW,h:.72,l:.55})); C.seamroof(RF.tower); C.finial((SX0+SX1)/2,SE+SH,(SZ0+SZ1)/2,'ball',.5); }
  // ---------- roof terrace: tiles, white balusters, two planters ----------
  { const D=[]; for(let x=SX1;x<GX1-.1;x+=.75) for(let z=UZ1;z<GZ1-.1;z+=.75) bb(D,x+.02,Math.min(GX1,x+.75)-.02,GE-.05,GE+.06,z+.02,Math.min(GZ1,z+.75)-.02,shade(SLABS[Math.round(x/.75+z/.75)%2?0:3],.1)); mesh(D); bb(L,GX0,SX1+.1,GE-.05,GE+.06,GZ0+.1,SZ0,shade(SLABS[0],.1)); GF.bb(L,UZ1,GZ1+.1,GE-.4,GE,0,.34,QW); GZ.bb(L,SX1,GX1+.1,GE-.4,GE,0,.34,QW); C.balustrade(GF,UZ1+.4,GZ1-.25,GE,{h:1.0,step:2.4}); C.balustrade(GZ,SX1+.35,GX1-.25,GE,{h:1.0,step:2.1});
    [[-2.4,GZ1-1.1],[.2,GZ1-1.1]].forEach(([x,z])=>{ bb(L,x-.7,x+.7,GE,GE+.55,z-.3,z+.3,QW); const S=[]; bush(S,x,GE+.45,z,1.0,.6,.25,6); mesh(S,m.leaf); }); }
  // ---------- terrace of paving slabs, pool, garden lamps, bushes ----------
  { T.pave(); bx(PX0,PX1,0,.24,PZ0,PZ1,m.dark); add(new THREE.BoxGeometry(PX1-PX0-.4,.06,PZ1-PZ0-.4).translate((PX0+PX1)/2,.27,(PZ0+PZ1)/2),m.signG); const E=[]; for(let i=0;i<8;i++){ const x=PX0-.3+i*(PX1-PX0+.6)/8,w=(PX1-PX0+.6)/8; [[PZ0-.3,PZ0+.05],[PZ1-.05,PZ1+.3]].forEach(([a,b])=>bb(E,x+.02,x+w-.02,.2,.34,a,b,shade(QW,.08))); } for(let i=0;i<5;i++){ const z=PZ0+i*(PZ1-PZ0)/5,w=(PZ1-PZ0)/5; [[PX0-.3,PX0+.05],[PX1-.05,PX1+.3]].forEach(([a,b])=>bb(E,a,b,.2,.34,z+.02,z+w-.02,shade(QW,.08))); } mesh(E);
    [[DX1-.3,UZ0+.5],[DX1-.3,DZ1-.3]].forEach(([x,z])=>{ bb(L,x-.1,x+.1,0,1.0,z-.1,z+.1,[46,44,42]); bb(Q,x-.16,x+.16,1.0,1.3,z-.16,z+.16,LT); bb(L,x-.2,x+.2,1.3,1.38,z-.2,z+.2,[46,44,42]); });
    const S=[]; for(let z=GZ0+.4;z<GZ1;z+=.8) bush(S,GX0-.5,0,z,.35,.7,.3,2); mesh(S,m.leaf); H.tufts([[GX1+1,GZ1+.4],[GX1+1.8,GZ1+.4],[GX1+2.6,GZ1+.4]]); }
  mesh(L); mesh(Q,m.sign);
},

// 1: precast foundation blocks, floor slabs, the first courses of pale gas-concrete block, pallets of yellow brick
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard}=H, C=RU(H), T=tools(H,C), {flip}=C, L=[], o={cols:GAS,len:1.2,h:.5,v:.08};
  block(GX0,GX1,GZ0,GZ1,0,ST-.1,m.slab); [[face('x',GX1),GZ0,GZ1],[face('z',GZ1),GX0,GX1],[flip(face('x',GX0)),GZ0,GZ1],[flip(face('z',GZ0)),GX0,GX1]].forEach(([F,a,b],i)=>{ T.base(F,a,b); C.brick(F,a,b,ST-.1,ST+(i<2?.4:1.4),{...o,holes:i===0?[[GZ1-1.55,GZ1-.35,0,9]]:[]}); });
  [[SX0,SX1,SZ1-.3,SZ1,2.4],[SX1-.3,SX1,SZ0,SZ1,2.4],[SX0,SX1,SZ0,SZ0+.3,1.9]].forEach(([a,b,c,d,h])=>{ bb(L,a,b,ST-.1,h,c,d,shade(GAS[0],.1)); }); C.brick(face('x',SX1),SZ0,SZ1,ST,2.4,o); C.brick(face('z',SZ1),SX0,SX1,ST,2.4,o); block(GX1,DX1,UZ0,UZ1,0,.12,m.slab); PIER.forEach(p=>{ block(p[0]-.8,p[0]+.8,p[1]-.7,p[1]+.8,0,.4,m.slab); for(const i of [-1,1]) for(const j of [-1,1]) bb(L,p[0]+i*.3-.04,p[0]+i*.3+.04,.3,1.8,p[1]+j*.3-.04,p[1]+j*.3+.04,[110,76,58]); });
  [[5.0,-3.4,YB],[5.0,3.2,YB],[7.6,3.2,GAS]].forEach(([x,z,q])=>{ bb(L,x-1,x+1,0,.16,z-.8,z+.8,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,x-.95+i*.48,x-.5+i*.48,.16+k*.3,.44+k*.3,z-.75+j*.76,z-.02+j*.76,shade(pick(q),.12)); });
  mesh(L); siteboard(DX1-.5,-.6,0);
},

// 2: lower box in pale block with its slab on, the upper box half walled on red props, the mansard as bare rafters, the tower climbing
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), {flip}=C, L=[], W=()=>shade(pick(C.WOOD),.22), o={cols:GAS,len:1.2,h:.5,v:.08}, slabq=[170,168,162];
  bx(GX0+.1,GX1-.1,0,GE,GZ0+.1,GZ1-.1,m.dark); [[face('x',GX1),GZ0,GZ1,frontH(C)],[face('z',GZ1),GX0,GX1,AW.map(([s,y])=>[s-1.15,s+1.15,y,y+3.3])],[flip(face('x',GX0)),GZ0,GZ1,[]],[flip(face('z',GZ0)),GX0,GX1,[]]].forEach(([F,a,b,h])=>{ T.base(F,a,b,h.filter(q=>q[2]<ST)); C.brick(F,a,b,ST,GE-.3,{...o,holes:h}); }); for(let x=GX0;x<GX1-.1;x+=1.25) bb(L,x+.02,x+1.23,GE-.3,GE,GZ0-.05,GZ1+.05,shade(slabq,.08));
  for(let x=GX1;x<UX1-.1;x+=1.32) bb(L,x+.02,Math.min(UX1,x+1.3),GE-.3,GE,UZ0,UZ1,shade(slabq,.08)); bb(L,UX0,GX1,GE-.02,GE+.05,UZ0,UZ1,slabq); PIER.forEach(p=>T.pier(p,GE-.3,GAS)); [[5.4,-7.1],[5.4,-3.6],[5.4,0],[7.6,-3.6]].forEach(([x,z])=>{ bb(L,x-.09,x+.09,.1,GE-.3,z-.09,z+.09,[176,62,44]); bb(L,x-.3,x+.3,0,.14,z-.3,z+.3,[176,62,44]); }); block(GX1,DX1,UZ0,UZ1,0,.12,m.slab);
  const lo=GE+2.0; bx(UX0+.1,UX1-.1,GE,GE+.6,UZ0+.1,UZ1-.1,m.dark); [[face('x',UX1),UZ0,UZ1,C.holes(UW.map(s=>[s,UY]),2.05,2.9)],[face('z',UZ1),UX0,UX1,C.holes(ZW,2.3,2.1)],[flip(face('z',UZ0)),UX0,UX1,[]],[flip(face('x',UX0)),UZ0,UZ1,[]]].forEach(([F,a,b,h],i)=>{ C.brick(F,a,b,GE,i===0?UE-.3:i===1?lo+1:UE-.3,{...o,holes:h}); F.bb(L,a+.02,b-.02,GE,GE+.5,-.3,0,GAS[1]); F.bb(L,a,b,UE-.3,UE,-.3,.05,W()); for(let s=a+.2;s<b;s+=(b-a-.4)/4) F.bb(L,s-.12,s+.12,GE,UE-.2,-.28,-.05,shade(GAS[1],.1)); });
  bx(SX0+.1,SX1-.1,0,SE-3,SZ0+.1,SZ1-.1,m.dark); [[face('x',SX1),SZ0,SZ1],[face('z',SZ1),SX0,SX1],[flip(face('x',SX0)),SZ0,SZ1],[flip(face('z',SZ0)),SX0,SX1]].forEach(([F,a,b],i)=>C.brick(F,a,b,i===1||i===2?ST:GE,SE-3,{...o,holes:i<2?[[(a+b)/2-.6,(a+b)/2+.6,GE+1.5,99]]:[]})); for(const x of [SX0+.2,SX1-.2]) for(const z of [SZ0+.2,SZ1-.2]) bb(L,x-.13,x+.13,SE-3.1,SE,z-.13,z+.13,W()); for(const z of [SZ0+.2,SZ1-.2]) bb(L,SX0,SX1,SE-.25,SE,z-.12,z+.12,W()); for(const x of [SX0+.2,SX1-.2]) bb(L,x-.12,x+.12,SE-.25,SE,SZ0,SZ1,W());
  C.roofframe({...RF.main,step:1.2}); C.roofframe({...RF.tower,step:1}); mesh(L); scaffold(face('z',SZ1+.7),SX0,SX1,SE-3.5,0); siteboard(DX1-.5,3.2,0);
},

// 3: yellow brick on the lower box and half the upper one, metal tile half laid, windows going in, the tower faced but bare on top
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), {br,base}=T, {flip}=C, L=[], o={cols:GAS,len:1.2,h:.5,v:.08}, W=()=>shade(pick(C.WOOD),.22);
  block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); [[face('x',GX1),GZ0,GZ1,frontH(C)],[face('z',GZ1),GX0,GX1,C.archholes(AW,AWW,AWH)],[flip(face('x',GX0)),GZ0,GZ1,[]],[flip(face('z',GZ0)),GX0,GX1,[]]].forEach(([F,a,b,h])=>{ base(F,a,b,h.filter(q=>q[2]<ST)); br(F,a,b,ST,GE,{holes:h}); F.bb(L,a,b,ST-.05,ST+.12,0,.32,QW); }); C.windows(face('x',GX1),GW.map(s=>[s,GY]),GWW,GWH,{style:'plain',nx:3,ny:2}); face('x',GX1).bx(GZ1-1.55,GZ1-.35,0,3.2,0,.05,m.black); C.archwins(face('z',GZ1),AW,AWW,AWH,{cols:YB,ring:[QW],glass:0,rw:.36}); C.quoins(GX1,GZ1,ST+.1,GE-.1,1,1,{q:QW,h:.72,l:.62});
  bx(UX0,UX1,GE,UE,UZ0,UZ1,m.slab); PIER.forEach(p=>T.pier(p,GE)); const UF=face('x',UX1),UZ=face('z',UZ1); br(UF,UZ0,UZ1,GE+.35,UE,{holes:C.holes(UW.map(s=>[s,UY]),2.05,2.9)}); br(UZ,UX0,1.6,GE+.35,UE,{holes:C.holes([ZW[0]],2.3,2.1)}); C.brick(UZ,1.6,UX1,GE+.35,UE,{...o,holes:C.holes([ZW[1]],2.3,2.1)}); br(flip(face('z',UZ0)),UX0,UX1,GE+.35,UE); br(flip(face('x',UX0)),UZ0,UZ1,GE+.35,UE); [[UF,UZ0,UZ1],[UZ,UX0,UX1]].forEach(([F,a,b])=>F.bb(L,a-.1,b+.1,GE-.05,GE+.35,0,.3,QW)); C.windows(UZ,[ZW[0]],2.3,2.1,{style:'class',nx:3,k:.8,q:QW}); UZ.bx(ZW[1][0]-1.15,ZW[1][0]+1.15,UY-1.05,UY+1.05,0,.05,m.black); UW.forEach(s=>UF.bx(s-1.02,s+1.02,UY-1.45,UY+1.45,0,.05,m.black)); C.quoins(UX1,UZ0,GE+.4,UE-.1,1,-1,{q:QW,h:.72,l:.62}); bb(L,UX1,BX,GE-.12,GE+.32,UZ0+.3,UZ1-.3,shade(QW,.05));
  C.roofframe({...RF.main,step:1.2,part:.5}); block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); [[face('x',SX1),SZ0,SZ1],[face('z',SZ1),SX0,SX1],[flip(face('x',SX0)),SZ0,SZ1],[flip(face('z',SZ0)),SX0,SX1]].forEach(([F,a,b],i)=>{ const c=(a+b)/2; br(F,a,b,i===1||i===2?ST:GE,SE,{holes:i<2?[[c-.6,c+.6,GE+1.5,GE+6.5]]:[]}); if(i<2) C.archwins(F,[[c,GE+1.5]],1.2,5,{cols:YB,ring:[QW],glass:0,rw:.3}); }); C.quoins(SX1,SZ1,GE+.4,SE-.1,1,1,{q:QW,h:.72,l:.55}); C.roofframe({...RF.tower,step:1});
  for(let x=SX1;x<GX1-.1;x+=1) bb(L,x+.02,x+.98,GE-.05,GE+.06,UZ1,GZ1,shade([150,148,142],.1)); block(GX1,DX1,UZ0,UZ1,0,.12,m.slab); bb(L,4.4,6.2,.12,.28,-5.4,-4,C.WOOD[1]); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,4.45+i*.44,4.86+i*.44,.28+k*.3,.56+k*.3,-5.3,-4.1,shade(pick(YB),.12));
  mesh(L); scaffold(UZ,GX1+.4,UX1,UE-1,.4); siteboard(DX1-.5,3.6,0);
},

// burnt out: the front half of the upper box snapped off its piers and lies on the terrace, the mansard is rafters, the tower stands
destroyed1(H){
  const {m,bb,bx,mesh,face,rubble,scorch,add,at,GEO,shade,pick,block}=H, C=RU(H), RF=roofs, T=tools(H,C), {flip}=C, L=[], SY=C.burn(YB), o={cols:SY,rough:1.1};
  scorch(GX0,DX1,UZ0,GZ1); block(GX0,GX1,GZ0,GZ1,0,.5,m.dark); T.pave(SLABS.map(q=>C.K(q,.62)));
  C.brokenwall(face('x',GX1),GZ0,GZ1,s=>s<.7?GE-.3:3.6-(s-1)*.3,{...o,holes:frontH(C)}); C.brokenwall(face('z',GZ1),GX0,GX1,s=>s<-3?GE:3.9-(s+3)*.35,{...o,holes:C.archholes(AW,AWW,AWH)}); C.brokenwall(flip(face('x',GX0)),GZ0,GZ1,s=>GE,o); C.brokenwall(flip(face('z',GZ0)),GX0,GX1,s=>GE,o); bb(L,GX0,GX1-.2,GE-.35,GE,GZ0,UZ1+.4,[92,88,84]);
  const h=s=>UE-.4-Math.max(0,s+1)*.5; bx(UX0+.1,GX1-.4,GE-.3,GE+.1,UZ0,UZ1,m.dark); C.brokenwall(face('z',UZ1),UX0,GX1,h,{...o,y0:GE,holes:C.holes([ZW[0]],2.3,2.1)}); C.brokenwall(flip(face('z',UZ0)),UX0,GX1,h,{...o,y0:GE}); C.brokenwall(flip(face('x',UX0)),UZ0,UZ1,s=>UE-.6,{...o,y0:GE}); C.brokenroof({...RF.main,x1:2.4,y:UE-1.0,keep:.45,drop:3.2}); bb(L,UX0,GX1,GE-.3,GE,UZ0-.05,UZ0+.4,[84,80,76]);
  { const g=H.group(GX1,GE-.1,0), len=UX1-GX1; g.rotation.z=-.72; const P=[], mk=(x0,x1,y0,y1,z0,z1,q)=>P.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]); for(let x=0;x<len-.1;x+=1.32) mk(x+.02,Math.min(len,x+1.3),-.35,0,UZ0,UZ1,shade([112,108,102],.12)); for(const z of [UZ0,UZ1-.35]) for(let j=0;j<8;j++) for(let x=(j%2)*.45;x<len-.6;x+=.92){ if(j*.42>1.2+Math.abs(Math.sin(x*1.4+z))*2.3) continue; mk(x,x+.89,j*.42,j*.42+.39,z,z+.35,shade(pick(SY),.2)); } for(let z=UZ0;z<UZ1-.3;z+=.92) for(let j=0;j<3;j++) if(Math.abs(Math.sin(z*2+j))>.35) mk(len-.35,len,j*.42,j*.42+.39,z,z+.89,shade(pick(SY),.2)); add(H.merge(P),m.any,0,0,0,g); }
  T.pier(PIER[0],2.2,SY); T.pier(PIER[1],1.7,SY);
  { bx(SX0+.25,SX1-.25,0,SE-2.2,SZ0+.25,SZ1-.25,m.dark); [[face('x',SX1),SZ0,SZ1],[face('z',SZ1),SX0,SX1],[flip(face('x',SX0)),SZ0,SZ1],[flip(face('z',SZ0)),SX0,SX1]].forEach(([F,a,b],i)=>{ const c=(a+b)/2; C.brokenwall(F,a,b,s=>SE-.9-(i<2?(s-a)*.35:0),{...o,rough:.7,holes:i<2?[[c-.6,c+.6,GE+1.5,GE+6.2]]:[]}); if(i<2) [-1,1].forEach(e=>F.bb(L,c+e*.72-.13,c+e*.72+.13,GE+1.5,GE+5.6,0,.32,shade([168,162,148],.15))); }); C.brokenroof({...RF.tower,y:SE-1.4,h:SH-.6,keep:.35,drop:2}); const B=[]; for(let z=SZ0+.1;z<SZ0+2;z+=.9) face('x',SX1).bb(B,z+.04,z+.86,GE+.05,GE+.3,.16,.32,[255,255,255]); mesh(B,m.team); }
  mesh(L); C.sheetfall(GX1+.4,DX1-.2,.8,5.6,12,BROWN); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,130,{ember:.08}); rubble(PX0,PX1,PZ0,PZ1,.9,30,{cols:SY});
},

// low heap of yellow brick, block and brown sheets, the tower stump, the fallen floor slab tilted on the terrace
destroyed2(H){
  const {m,bb,bx,mesh,face,rubble,scorch,add,GEO,block,at,shade}=H, C=RU(H), T=tools(H,C), {flip}=C, SY=C.burn(YB), o={cols:SY,rough:.8}, HEAP={cols:[...SY,...YB.map(q=>C.K(q,.8)),[168,166,160],[140,136,130],[108,68,48],[84,54,40],[56,50,46]]};
  scorch(GX0,DX1,UZ0,GZ1); block(GX0,GX1,GZ0,GZ1,0,.5,m.dark); T.pave(SLABS.map(q=>C.K(q,.6))); C.brokenwall(flip(face('x',GX0)),GZ0,GZ1,s=>2.3,o); C.brokenwall(flip(face('z',GZ0)),GX0,GX1,s=>2.5-Math.abs(s)*.1,o); C.brokenwall(face('z',GZ1),GX0,GX1,s=>1.6,o); C.brokenwall(face('x',GX1),GZ0,GZ1,s=>1.3,o); bx(SX0+.3,SX1-.3,0,2.6,SZ0+.3,SZ1-.3,m.dark); C.brokenwall(face('x',SX1),SZ0,SZ1,s=>3.3,o); C.brokenwall(face('z',SZ1),SX0,SX1,s=>3.6,o); C.brokenwall(flip(face('z',SZ0)),SX0,SX1,s=>3.0,o);
  { const g=H.group(GX1+.3,0,0),P=[]; g.rotation.z=-.13; for(let x=0;x<UX1-GX1-1;x+=1.32) P.push([at(GEO(1.28,.35,UZ1-UZ0-1),x+.66,1.05,(UZ0+UZ1)/2),shade([116,112,106],.12)]); add(H.merge(P),m.any,0,0,0,g); } T.pier(PIER[0],1.8,SY);
  rubble(GX0+.2,GX1+1.4,GZ0+.2,GZ1-.2,2.8,300,HEAP); rubble(GX1,UX1,UZ0+.4,UZ1,1.7,130,HEAP); C.sheetfall(GX0+.6,DX1-1,UZ0+.8,GZ1-.6,34,BROWN,1.9);
}});
}
