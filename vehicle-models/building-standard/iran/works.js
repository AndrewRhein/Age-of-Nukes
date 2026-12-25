// Iranian artillery factory (ir-works), 4 × 4 tiles: the same plan as `works`. Kept: the long vaulted boring hall, the tall heat-treatment tower
// with a barrel glowing behind the glazed slot, the low shop on the shaded side, the assembly pad in the sun with a towed gun under a yellow
// gantry hoist that lowers the barrel.
// Iranian: one great pointed vault in turquoise glazed tile over red earth walls, its gable a tiled arch, the barrel door a tiled portal with the
// board توپ سازی (gun making); the tower is a giant red wind tower with bands of tile and rows of tall slots at the top; the shop is sand
// concrete with pointed windows, merlons and three plain earth domes; round brick stacks.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const VX0=-20, VX1=6, VZ0=-6, VZ1=8, VE=13, VR=7;          // boring hall: box, eaves, vault rise
const VC=(VZ0+VZ1)/2, VHW=(VZ1-VZ0)/2+.4;                  // hall centre line and vault half span
const DZ0=VC-3.4, DZ1=VC+3.4, DH=9;                         // barrel door in the +X end
const TX0=-6, TX1=2, TZ0=-15, TZ1=-7, TH=32, TS=6.4;        // heat-treatment tower, top of its stone foot
const SX0=-19, SX1=-.5, SZ0=VZ1, SZ1=15.5, SE=8.5;          // shell shop
const PX0=7.0, PX1=20.0, PZ0=-9.0, PZ1=9.6;                   // assembly pad
const GK=1.6, GX=13.5, GZ=.8, SY=1.4, CY=3.4, BY=4.5, DROP=.6, GAX=3.4, GBY=8.2;   // gun: drawn at 1.6 x real size about its centre, saddle bottom, cradle top, barrel axis (raised), hoist travel, gantry half span, gantry beam
const RIBX=[-19.6,-15.4,-11.2,-7,-2.8,1.4,5.6];               // frame positions
const G2=[9.5,2.6], PO={d:1,bk:.6,yb:VE,b:.75,aw:DZ1-DZ0,ah:8.4,open:1,glaze:0}, PW=12.8, PHT=12.9;   // upper windows of the hall: sill, height; tiled portal
const SLOT=[TZ0+1.9,TZ1-2.5,8,TH-2.6];                          // glazed slot of the tower
const shop={x0:SX0,x1:SX1,z0:SZ0,z1:SZ1}, tow={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, annex={x0:TX1,x1:VX1-.4,z0:TZ0+.6,z1:VZ0};
const RF={ hall:{kind:'vault',x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VE,h:VR+.6,ax:'x',n:1,lights:6,ends:'tile',pattern:0,ov:.5}, shop:{kind:'flat',...shop,y:SE,over:.35,p:.8,merlons:{w:1.5,h:1.05}}, tow:{kind:'flat',...tow,y:TH,over:.2,p:.4,band:0}, annex:{kind:'flat',...annex,y:6.4,over:.15,p:.6} };
const DK=[52,60,66], LT=[255,226,160], HEAD={w:8.7,y0:TH,kind:'redmud',head:.98,slots:5,k:1.3};

const kit=H=>{
  const C=IR(H), {flip}=C, {m,PI,at,cy,bg,bb,bx,shade,pick,face,mesh,GEO,block,R,J,glaze,hazard,shutter}=H, FZ=face('z',VZ1), EX=face('x',VX1), NZ=flip(face('z',VZ0)), WX=flip(face('x',VX0));
  RF.hall.cols=C.TURQ; RF.shop.cols=C.CONCS;
  // the great vault: turquoise tiles, hoops of cream and ochre lattice over the frames. x1 = how far it is closed
  const VM=(()=>{ const N=40,w=VZ1-VZ0,h=RF.hall.h,rise=h*.985,yy=o=>{ const t=Math.min(1,Math.abs(o)/(w/2)); return h-rise+rise*(1-.44*t-.56*(1-Math.sqrt(Math.max(0,1-t*t)))); }, P=[...Array(N+1)].map((_,i)=>{ const o=-Math.cos(PI*i/N)*w/2; return [o,yy(o)]; }), S=[0]; for(let i=1;i<=N;i++) S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); const l=S[N];
    return {l,map:(u,s,k)=>{ s=Math.max(0,Math.min(l,s)); let i=1; while(i<N&&S[i]<s) i++; const f=(s-S[i-1])/((S[i]-S[i-1])||1),a=P[i-1],b=P[i],q=Math.hypot(b[0]-a[0],b[1]-a[1])||1; return [u,VE+a[1]+(b[1]-a[1])*f+(b[0]-a[0])/q*k,VC+a[0]+(b[0]-a[0])*f-(b[1]-a[1])/q*k]; }}; })();
  const vaulted=(x1=VX1,o={})=>{ C.seamroof({...RF.hall,x1,...o}); RIBX.filter(x=>x<=x1).forEach((x,i)=>{ const u=Math.max(VX0-.3,Math.min(VX1+.3-1.3,x-.65)); C.tiles(VM.map,[u,u+1.3,.1,VM.l-.1],{pat:'diamond',size:1.3,k:.2,nx:1}); }); };
  // long wall: red earth between sand concrete frames, a row of pointed windows under the tile frieze. x1 = how far finished
  const longwall=(x1=VX1,{glass=1}={})=>{ const W=[]; RIBX.slice(0,-1).forEach((x,i)=>{ if(RIBX[i+1]>x1+.5) return; [.29,.71].forEach(t=>W.push([x+(RIBX[i+1]-x)*t,G2[0]])); if(x>-1) W.push([(x+RIBX[i+1])/2,1.4]); }); const up=W.filter(w=>w[1]>5), lo=W.filter(w=>w[1]<5), hs=[...C.archholes(up,1.35,G2[1]),...C.archholes(lo,2.2,5.6)]; C.archwins(FZ,up,1.35,G2[1],{glass,warm:.2}); if(lo.length) C.archwins(FZ,lo,2.2,5.6,{glass,ny:3,warm:.25});
    C.wall(FZ,VX0,x1,.02,1,'base',{holes:hs}); C.wall(FZ,VX0,x1,1,VE,'redmud',{holes:hs}); const L=[]; RIBX.filter(x=>x<=x1).forEach(x=>{ for(let y=0;y<VE-1.3;y+=1.6) FZ.bb(L,x-.35,x+.35,y+.015,Math.min(VE-1.2,y+1.6)-.015,0,.6,shade(pick(C.CONCS),.08)); }); mesh(L); if(glass) C.frieze(FZ,VX0,x1,VE-.62,{h:.95,d:.5}); };
  // sunlit end: tiled portal round the barrel door, tiled gable over it
  const portal=(o={})=>C.iwan(EX,VC,PW,PHT,{...PO,...o}), endwall=(done=1)=>{ if(done){ portal(); shutter(EX,DZ0,DZ1,.1,DH-.7,[196,140,72]); const G=face('x',VX1+PO.d); hazard(G,DZ0-.6,DZ0-.04,0,4.2,-.05,.35,1); hazard(G,DZ1+.04,DZ1+.6,0,4.2,-.05,.35,1); } C.wall(EX,VZ0,VZ1,.02,VE,'redmud',{holes:[[DZ0-1,DZ1+1,0,DH]]}); C.wall(WX,VZ0,VZ1,.02,VE,'redmud',{}); C.wall(NZ,VX0,VX1,.02,VE,'redmud',{}); };
  // tower shaft to height T: big blocks at the foot, red earth, bands of tile, the slot open
  const shaft=(T=TH,{slot=1,solid=1}={})=>{ const FX=face('x',TX1),F2=face('z',TZ1),hx=slot?[[SLOT[0]-.1,SLOT[1]+.1,SLOT[2]-.1,Math.min(T,SLOT[3]+.1)]]:[]; if(solid) block(TX0,TX1,TZ0,TZ1,0,T,m.slab); [[FX,TZ0,TZ1,hx],[F2,TX0,TX1,[]],[flip(face('x',TX0)),TZ0,TZ1,[]],[flip(face('z',TZ0)),TX0,TX1,[]]].forEach(([F,a,b,holes],k)=>{ C.wall(F,a,b,.02,Math.min(TS,T),'base',{}); if(T>TS) C.wall(F,a,b,TS,T,'redmud',{holes}); if(slot) for(let y=TS+.4;y<T-1;y+=6.3){ const segs=k||y<SLOT[2]?[[a-.1,b+.1]]:[[a-.1,SLOT[0]-.3],[SLOT[1]+.3,b+.1]]; segs.forEach(([p,q])=>C.frieze(F,p,q,y,{h:1,d:.2})); } }); };
  // shop in sand concrete: pointed windows, a pointed shell door, tile frieze
  const DS=[SZ0+1.3,SZ1-2.0], shopwalls=(glass=1)=>{ C.solid(shop,0,SE,m.black,-.05); const c=(DS[0]+DS[1])/2,w=DS[1]-DS[0],W=[-16.9,-13.9,-10.9,-4.9,-2.2].map(s=>[s,1.2]),F=face('z',SZ1),X=face('x',SX1),hz=[...C.archholes(W,1.9,4.4),[-8.9,-6.7,0,3.1]]; C.archwins(F,W,1.9,4.4,{glass,ny:3,warm:.2}); C.archwins(X,[[c,.02]],w,6,{fill:'dark',sill:0,rw:.42}); [[F,SX0,SX1,hz],[X,SZ0,SZ1,[[DS[0],DS[1],0,6.1]]]].forEach(([G,a,b,holes])=>{ C.wall(G,a,b,.02,.9,'base',{holes}); C.wall(G,a,b,.9,SE,'conc',{holes}); if(glass) C.frieze(G,a,b,SE-1.05,{h:.95,d:.25}); });
    if(glass){ shutter(X,DS[0]+.05,DS[1]-.05,.1,4,[196,140,72]); hazard(X,DS[0]-.55,DS[0]-.04,0,4,0,.5,1); hazard(X,DS[1]+.04,DS[1]+.55,0,4,0,.5,1); C.doors(F,-7.8,1.9,2.9,{}); C.brow(F,-9.4,-6.2,3.15,{d:1.3}); } else F.bx(-8.9,-6.7,.05,3.1,0,.05,m.black); C.wall(flip(face('x',SX0)),SZ0,SZ1,.02,SE,'conc',{}); };
  const annexwalls=()=>{ block(annex.x0,annex.x1,annex.z0,annex.z1,0,6.4,m.slab); const AX=face('x',annex.x1), h=[annex.z0+1,annex.z0+5.4,1.4,5.0]; C.louvres(AX,...h,{step:.5,post:2.2}); C.wall(AX,annex.z0,annex.z1,.02,6.4,'conc',{holes:[h]}); C.wall(flip(face('z',annex.z0)),annex.x0,annex.x1,.02,6.4,'conc',{}); };
  const slabs=()=>{ block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); C.solid(shop,0,.5,m.slab); };
  // concrete frames of the hall: columns and eaves beams; the vault itself comes from the roof calls
  const cr=(X,q=C.CONCS,h=VE)=>{ const L=[]; X.forEach((x,i)=>{ [VZ0+.3,VZ1-.3].forEach(z=>bb(L,x-.3,x+.3,.1,h-(q===C.CONCS?0:(i%3)*2.2),z-.3,z+.3,shade(pick(q),.15))); }); if(h===VE) [VZ0+.3,VZ1-.3].forEach(z=>bb(L,X[0],X[X.length-1],VE-.6,VE,z-.3,z+.3,shade(pick(q),.12))); mesh(L); };
  const fallen=(fn,p,r,k=.5)=>C.lay(fn,p,r).traverse(o=>{ const a=o.geometry&&o.geometry.attributes.color; if(a){ for(let i=0;i<a.array.length;i++) a.array[i]*=k; a.needsUpdate=true; } });
  return {C,flip,FZ,EX,vaulted,longwall,endwall,shaft,shopwalls,annexwalls,slabs,cr,portal,fallen};
};

registerBuilding({ id:'ir-works', name:'Iranian Artillery Factory', role:'Builds artillery · 4 × 4 tiles', dist:116, ty:14, seed:147,
// in the game the gantry hoist lowers the barrel toward the cradle and lifts it again, the chain paying out with it
anim:{ frames:16, fps:5, run(root,t){ const d=DROP*(1-Math.cos(2*Math.PI*t))/2, h=root.getObjectByName('hoist'), c=root.getObjectByName('chain'); if(!h) return; h.position.y=h.userData.y0-d; c.scale.y=c.userData.len+d; } },

build(H){
  const K=kit(H), {C,FZ,EX}=K, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,unit,mesh,GEO,block,YEL,RED,drum,rounds,tufts}=H, L=[], Q=[], lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- boring hall ----------
  { block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); K.vaulted(); K.longwall(); K.endwall(); C.hsign(face('x',VX1+.55),VC,15.35,'توپ سازی',{size:1.62,pad:.42}); C.teamline(face('x',VX1+PO.d),VZ0+.7,VZ1-.7,PHT+.16,{d:.3}); [DZ0-1.6,DZ1+1.6].forEach(s=>lampAt(face('x',VX1+PO.d),s,6.6)); C.teamline(FZ,VX0+.6,VX1-.6,9.05,{d:.66}); }

  // ---------- heat-treatment tower: red earth shaft, glazed slot with a barrel hanging inside, slotted head ----------
  { const [s0,s1,y0,y1]=SLOT, RX=TX1-1.8, zc=(s0+s1)/2, FX=face('x',TX1), F2=face('z',TZ1); block(TX0,RX,TZ0,TZ1,0,TH,m.slab); block(RX,TX1,TZ0,s0,0,TH,m.slab); block(RX,TX1,s1,TZ1,0,TH,m.slab); block(RX,TX1,s0,s1,0,y0,m.slab); block(RX,TX1,s0,s1,y1,TH,m.slab); bx(RX,RX+.2,y0,y1,s0,s1,m.inC); bx(RX,TX1,y0,y0+.15,s0,s1,m.inC); K.shaft(TH,{solid:0});
    { const G=[]; [s0,s1].forEach(s=>{ for(let y=y0;y<y1-.1;y+=(y1-y0)/8) FX.bb(G,s-.24,s+.24,y+.01,y+(y1-y0)/8-.01,0,.5,C.CREAM[1]); }); for(let i=0;i<=6;i++){ const y=y0+(y1-y0)*i/6; FX.bb(G,s0,s1,y-.1,y+.1,0,.42,C.WHITEB[2]); } FX.bb(G,zc-.06,zc+.06,y0,y1,0,.3,C.WHITEB[2]); mesh(G); }
    add(cy(.55,.55,y1-y0-5.4,14),m.dark,TX1-.9,(y0+y1)/2+1.4,zc); add(cy(.62,.66,2.6,14),m.flame,TX1-.9,y0+2.7,zc); add(cy(.68,.68,.5,14),m.steel,TX1-.9,y1-2.4,zc); [-.25,.25].forEach(o=>add(bg([TX1-.9,y1-2.2,zc+o],[TX1-.9,y1+.2,zc+o],.05,.05,8),m.dark)); bb(Q,RX+.3,RX+.5,y0+.3,y0+1.4,s0+.2,s1-.2,[255,150,60]); for(let yy=y0+5;yy<y1;yy+=6) bb(Q,RX+.2,RX+.6,yy,yy+.2,s0+.3,s1-.3,[255,236,190]);
    { const P=[16.4,22.8,29.1].flatMap(y=>[[-3.8,y],[-.2,y]]).filter(p=>p[1]>18); C.windows(F2,P,1.3,2.2,{warm:.2}); }
    K.annexwalls(); { const ff=C.seamroof(RF.annex).top; C.bstack(TX1+1.6,TZ0+2.2,12.4,.7,{y0:ff-.1,band:0,rings:[.5]}); C.evapcoolers(annex.x1-1.1,annex.z1-2.6,ff,{n:2,k:1.05}); }
    // the slotted head of the wind tower in place of the crane house
    const y=TH, yt=TH+6.9; C.badgir((TX0+TX1)/2,(TZ0+TZ1)/2,yt,HEAD); C.teamline(FX,TZ0,TZ1,TH-.6,{h:.46,d:.3}); C.teamline(F2,TX0,TX1,TH-.6,{h:.46,d:.3}); C.aerials(-4.6,-14,yt-.1,{n:1,h:3.4}); { const o={x0:TX0-.35,x1:TX1+.35,z0:TZ0-.35,z1:TZ1+.35}; C.merlons(o,yt,{cols:C.REDMUD,w:1.4,h:1}); C.evapcoolers(-.4,-10.8,yt,{n:2,k:1.35}); C.watertanks(-4.2,-9.4,yt,{n:1,k:1.2}); }
    { const z=-13.4; bb(L,TX1-1,TX1+3.2,y+3.4,y+4.1,z-.35,z+.35,YEL); bb(L,TX1+2.2,TX1+3.0,y+2.7,y+3.4,z-.5,z+.5,[60,64,66]); [-.2,.2].forEach(o=>L.push([bg([TX1+2.6,y+2.7,z+o],[TX1+2.6,y-3.2,z+o],.05,.05,4),[40,40,40]])); bb(L,TX1+2.3,TX1+2.9,y-3.8,y-3.2,z-.3,z+.3,YEL); add(new THREE.SphereGeometry(.3,8,6),m.lamp,TX1+.2,yt+.2,TZ1+.2); }
    C.bstack(TX0-1.4,TZ0+2.2,TH+3.6,1.15,{rings:[.3,.55]}); [8,16,24,TH-1].forEach(yy=>bb(L,TX0-1.2,TX0,yy,yy+.3,TZ0+2,TZ0+2.4,DK)); for(let yy=.5;yy<TH-.4;yy+=.55) FX.bb(L,TZ1-1.6,TZ1-.8,yy,yy+.09,.46,.56,DK); [TZ1-1.65,TZ1-.8].forEach(s=>FX.bb(L,s,s+.1,.3,TH-.3,.44,.6,DK)); [6,12,18,24,30].forEach(yy=>FX.bb(L,TZ1-1.9,TZ1-.5,yy,yy+.12,.2,1.1,YEL)); }

  // ---------- shell shop ----------
  { K.shopwalls(); const y=C.seamroof(RF.shop).top; [-3.7,-8.6,-13.5].forEach(x=>C.skydome(x,11.9,y,2.2,{cols:'mud'})); C.evapcoolers(-17,11.9,y,{n:2,k:1.35}); lampAt(face('z',SZ1),-7.8,3.7); }

  // ---------- assembly pad: the towed gun being put together under the gantry ----------
  piece(H,'full');
  { const P=[]; rounds(P,SX1+2.8,SZ1-1.6); rounds(P,SX1+5.2,SZ1-1.6,1.2); drum(P,PX0+.8,PZ0-.9,[150,142,112]); drum(P,PX0+2.0,PZ0-.8,RED); drum(P,SX1+1.2,SZ1-.8,[150,142,112]); mesh(P); }
  mesh(L); mesh(Q,m.sign); tufts([[VX0-.6,VZ1+.4],[PX1+.4,PZ0-.6],[TX0-1,TZ1+1],[SX0-.4,SZ1+.4]]);
},

// 1: slabs, block foot of the tower under its form, first concrete columns of the hall, barrel blanks, bricks and tile on site
build1(H){
  const K=kit(H), {C}=K, {m,block,siteboard,mesh,bb,cy,at,PI,shade,pick}=H; K.slabs(); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); K.shaft(4.2,{slot:0});
  const L=[]; bb(L,TX0-.3,TX1+.3,4.2,5.3,TZ0-.3,TZ1+.3,[222,160,38]); for(let i=0;i<6;i++) [TZ0+.4,TZ1-.4].forEach(z=>bb(L,TX0+.4+i*1.4,TX0+.48+i*1.4,5.3,6.1,z-.04,z+.04,C.REBAR)); RIBX.forEach(x=>[VZ0+.3,VZ1-.3].forEach(z=>{ const X=Math.max(VX0+.4,x); bb(L,X-.35,X+.35,.5,2.8,z-.3,z+.3,shade(pick(C.BETON),.1)); [-.2,.2].forEach(o=>bb(L,X+o-.04,X+o+.04,2.8,3.7,z-.04,z+.04,C.REBAR)); })); C.box(shop,.5,1.4,'base',{core:0,hx:[[SZ0+.7,SZ1-1.4,0,3]]});
  for(let i=0;i<3;i++) L.push([at(cy(.62,.62,9,14),11.8,1.22,PZ0+1+i*1.4,0,0,-PI/2),[150,154,150]]); [[PX0+1.8,PZ0+1],[PX0+7.8,PZ0+1]].forEach(([x,z])=>[0,1,2].forEach(i=>bb(L,x-.2,x+.2,.3,.7,z+i*1.4-.5,z+i*1.4+.5,[150,116,74]))); for(let k=0;k<5;k++) for(let i=0;i<4;i++) bb(L,-14+i*2.1,-12+i*2.1,.5+k*.3,.76+k*.3,VZ1-3.4,VZ1-1.2,shade(pick(i%2?C.TURQ:C.RAW),.1)); mesh(L); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 2: concrete columns and timber ribs of the vault, first bricks, portal in raw brick, tower half high under its form in scaffold, floors of the shop, pad with its jack stands
build2(H){
  const K=kit(H), {C,FZ}=K, {m,block,face,siteboard,scaffold,mesh,bb,shade,pick}=H; K.slabs(); piece(H,'b2'); K.cr(RIBX.map((x,i)=>i?x:VX0+.4)); C.roofframe({...RF.hall,part:.35}); K.portal({part:'frame'});
  C.wall(FZ,VX0,VX1,.02,1,'base',{}); C.wall(FZ,VX0,VX1,1,2.2,'buff',{cols:C.RAW}); block(VX0+.05,VX1-.05,VZ1-.6,VZ1-.02,.4,2.1,m.slab); C.wall(FZ,VX0,-11,2.2,9,'buff',{cols:C.RAW}); block(VX0+.05,-11,VZ1-.6,VZ1-.02,1.9,8.9,m.slab);
  K.shaft(17,{slot:0}); { const L=[]; bb(L,TX0-.35,TX1+.35,17,19.4,TZ0-.35,TZ1+.35,[222,160,38]); for(let i=0;i<5;i++) bb(L,TX1+.35,TX1+.5,17,19.7,TZ0+.4+i*1.7,TZ0+.6+i*1.7,[60,60,60]); mesh(L); } scaffold(face('x',TX1),TZ0,TZ1,17.4); C.cframe({x0:SX0+.3,x1:SX1-.3,z0:SZ0+.3,z1:SZ1-.3},[4.1,SE-.4],{y0:.5,nx:4,nz:2}); C.roofframe({...RF.shop,merlons:0,part:.35}); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 3: vault tiled over most of the hall, bare ribs at the sunny end; tower at full height without its slotted head; shop walled but without glass and merlons; gantry up, bare carriage on its stands
build3(H){
  const K=kit(H), {C,FZ,flip}=K, {m,block,face,siteboard,scaffold,mesh,bb,shade,pick}=H, X=RIBX[4]; block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(VX0,X,VZ0,VZ1,.5,VE,m.slab); K.vaulted(X,{lights:0,ends:0}); K.cr(RIBX.slice(4)); C.roofframe({...RF.hall,x0:X,part:.4}); K.portal({tiled:.55}); K.longwall(X); C.wall(FZ,X,VX1,.02,2.0,'base',{}); block(X,VX1-.05,VZ1-.6,VZ1-.02,.4,1.95,m.slab); C.wall(FZ,X,VX1,2.0,6.4,'buff',{cols:C.RAW}); block(X,VX1-.05,VZ1-.6,VZ1-.02,1.9,6.3,m.slab); C.wall(flip(face('x',VX0)),VZ0,VZ1,.02,VE,'redmud',{}); C.wall(flip(face('z',VZ0)),VX0,X,.02,VE,'redmud',{}); scaffold(FZ,.3,VX1,VE-1);
  K.shaft(TH); { const F=face('x',TX1); F.bx(SLOT[0],SLOT[1],SLOT[2],SLOT[3],-.05,.05,m.black); } C.seamroof(RF.tow); C.badgir((TX0+TX1)/2,(TZ0+TZ1)/2,TH+6.9,{...HEAD,y0:TH+.1,part:'frame'}); K.annexwalls(); C.seamroof({...RF.annex,band:0});
  K.shopwalls(0); C.seamroof({...RF.shop,merlons:0}); C.skydome(-13.5,11.9,SE+.1,2.2,{cols:'mud'}); C.dome(-8.6,11.9,SE+.1,2.2,{h:2.1,drum:.35,part:'frame',share:.4,wins:0,tile:0}); piece(H,'b3'); siteboard(VX1+1.2,VZ1+1.6,0);
},

// hit: turquoise vault burst, red walls ragged between their frames, tower snapped with its slotted head on the hall, gantry down and the gun dropped on the pad
destroyed1(H){
  const K=kit(H), {C,FZ,EX,flip}=K, {m,block,face,broken,rubble,scorch,trim,mesh,bb,shade,pick}=H, BW=C.soot(C.WHITEB), BB=C.soot(C.BETON), BS=C.soot(C.SAND), HP={cols:[...C.HEAP,...C.soot(C.REDMUD)]}, SB='redmud';
  scorch(VX0,PX1,TZ0,SZ1); K.slabs(); K.cr([RIBX[0]+.2,RIBX[1],RIBX[2],RIBX[4],RIBX[5]],C.soot(C.CONCS)); C.brokenroof({...RF.hall,x1:-2,ends:'brick'});
  const hf=s=>s<-8?12.4-Math.abs(s+15)*.3:9-Math.abs(s-1)*.5, hs=C.archholes([[3.5,1.4]],2.2,5.6); C.archwins(FZ,[[3.5,1.4]],2.2,5.6,{glass:0,burnt:1}); C.brokenwall(FZ,VX0,VX1,hf,{kind:SB,holes:hs}); { const L=[]; RIBX.forEach((x,i)=>{ const h=[13,12.4,9,13,6,10.4,7][i]; for(let y=0;y<h-.1;y+=1.6) FZ.bb(L,x-.35,x+.35,y+.015,Math.min(h,y+1.6)-.015,0,.6,shade(pick(BB),.14)); }); mesh(L); }
  K.portal({part:'broken',yb:8}); C.sherds(VX1+1,VX1+3.4,VZ0,VZ1,30,{h:.5,k:1.3}); C.sherds(VX0+2,VX1,VZ1-5,VZ1+1,60,{h:3.2,k:1.5}); broken(flip(face('z',VZ0+.4)),VX0,VX1,s=>12,{cols:BS}); C.brokenwall(face('x',VX0+.5),VZ0,VZ1,s=>13+2.4*Math.cos((s-VC)*.25),{kind:SB}); C.teamline(FZ,VX0+.7,-13,9.05,{d:.62}); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,3.8,190,{ember:.1,...HP});
  // tower broken off with a ragged crown, stone foot whole
  block(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,0,16,m.rub); [[face('x',TX1),TZ0,TZ1,s=>19+Math.sin(s*1.3)*2.4],[face('z',TZ1),TX0,TX1,s=>18.4-Math.abs(s+2)*.6],[flip(face('x',TX0)),TZ0,TZ1,s=>21],[flip(face('z',TZ0)),TX0,TX1,s=>20]].forEach(([F,a,b,h],i)=>{ C.brokenwall(F,a,b,h,{kind:SB,y0:TS,t:.5,holes:i?[]:[[SLOT[0],SLOT[1],SLOT[2],16.4]]}); C.wall(F,a,b,.02,TS,'base',{cols:C.soot(C.BASE)}); if(i<2) C.frieze(F,a,b,TS+.4,{h:1,d:.2,burnt:1}); }); face('x',TX1).bx(SLOT[0],SLOT[1],SLOT[2],16,-.2,.02,m.black);
  // the slotted head lies burst on the vault
  { K.fallen(()=>C.badgir(0,0,7.6,{w:7.2,kind:'redmud',head:.94,slots:5}),[-3.4,9.6,6.4],[-.9,.5,.2],.5); const L=[]; bb(L,-6,-1,0,10,-1.6,3.4,[84,70,56]); mesh(L); }
  { const F=face('z',SZ1),X=face('x',SX1),W=[-16.9,-13.9,-10.9,-4.9].map(s=>[s,1.2]),c=(SZ0+1.3+SZ1-2)/2,w=SZ1-SZ0-3.3; C.archwins(F,W,1.9,4.4,{glass:0,burnt:1}); C.archwins(X,[[c,.02]],w,6,{glass:0,burnt:1,sill:0}); C.brokenwall(F,SX0,SX1,s=>s>-9.6&&s<-5.9?3:7-Math.abs(s+14)*.1,{kind:'conc',holes:C.archholes(W,1.9,4.4)}); C.brokenwall(X,SZ0,SZ1,s=>6.9,{kind:'conc',holes:[[SZ0+1.3,SZ1-2,0,6]]}); }
C.cframe({x0:SX0+.4,x1:SX1-.4,z0:SZ0+.4,z1:SZ1-.4},[6.2],{y0:.5,nx:4,nz:2,slabs:0,props:0}); C.brokenroof({...RF.shop,merlons:0,y:SE-1.8,keep:.45,over:0,drop:6}); rubble(SX0+.5,SX1-.5,SZ0+.5,SZ1-.5,2.4,90,{ember:.1,cols:C.HEAP}); C.evapcoolers(-16,11.6,SE-1.6,{n:2,k:1.35,burnt:1}); C.brokenwall(face('x',annex.x1),annex.z0,annex.z1,s=>4.6-Math.abs(s+10)*.2,{kind:'conc'});
  piece(H,'d1');
},

// low heap of brick, red earth and turquoise tile; the foot of the tower, stumps of the frames and the barrel lying on the pad are what is left
destroyed2(H){
  const K=kit(H), {C,FZ,EX,flip}=K, {m,block,face,broken,rubble,scorch,mesh,bg,bb,at,GEO,R,J,shade,pick}=H, BW=C.soot(C.WHITEB), BB=C.soot(C.BETON), BS=C.soot(C.SAND), HP={cols:[...C.HEAP,...C.soot(C.REDMUD)]};
  scorch(VX0,PX1,TZ0,SZ1); rubble(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,2.8,240,HP); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,1.8,110,{cols:C.HEAP}); broken(flip(face('z',VZ0+.4)),VX0,VX1,s=>2.4,{cols:BS}); broken(flip(face('x',VX0+.4)),VZ0,VZ1,s=>2.6,{cols:BS}); C.brokenwall(face('z',SZ1),SX0,SX1,s=>1.6+Math.sin(s*.8),{kind:'conc'}); { const F=face('x',VX1+PO.d),a=VC-PW/2,b=DZ0; block(VX1-.5,VX1+PO.d-.1,a+.1,b-.1,0,4.6,m.dark); C.brokenwall(F,a,b,s=>5.8,{kind:'tile',pat:'chain',t:.5}); C.brokenwall(face('z',b),VX1-.5,VX1+PO.d,s=>4.8,{t:.5}); C.brokenwall(F,DZ1,VC+PW/2,s=>2.4,{kind:'tile',pat:'chain',t:.5}); }
  const L=[]; RIBX.forEach((x,i)=>{ const h=[4,2.4,5,3,1.8,3.6,2.6][i]; FZ.bb(L,x-.42,x+.42,0,h,-.3,.5,shade(pick(BW),.14)); }); for(let i=0;i<14;i++) L.push([at(GEO(2+R(),.3,1.8+R()),VX0+3+R()*20,1+R()*1.4,VZ0+2.5+R()*9,J(.6),R()*3,J(.6)),shade(pick(BW),.18)]); mesh(L); C.barrel(VX0+1,VX0+11,VZ0+1.5,VZ1-2,.3,{ax:'x',h:3.6,part:'broken',ends:0,cols:C.TURQ}); C.sherds(VX0+1,VX1+2,VZ0+1,VZ1,130,{h:2.8,k:1.5});
  block(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,0,4.8,m.rub); [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]].forEach(([F,a,b])=>C.brokenwall(F,a,b,s=>5.8+Math.sin(s)*1.2,{kind:'redmud',t:.6})); rubble(TX0-1,TX1+1,TZ0+.2,TZ1+1,2.4,50,HP);
  block(PX0,PX1,PZ0,PZ1,0,.3,m.rub); mesh([[bg([GX-1.2,.75,GZ+1.8],[GX+1.6,.6,GZ-5.6],.42,.32,12),[92,90,82]],[bg([GX-1.4,.85,GZ+2.4],[GX-1.1,.8,GZ+1.6],.55,.55,12),[76,72,64]]]); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,1.4,60,HP);
}});

// The gun on the assembly pad: a towed howitzer along z, muzzle toward -z. st: b2 stands only, b3 bare carriage under
// the gantry, full: barrel hanging from the hoist over the cradle (group 'hoist', chain 'chain'), d1 knocked down.
function piece(H,st){ const {m,add,bx,mesh,bb,bg,at,cy,GEO,group,shade,pick,PRIMER,YEL,THREE,PI,c8,wheel,block}=H;
  const OL=[164,154,122], OD=[140,132,102], DK=[52,58,62], ST=[150,156,160], burnt=st==='d1', q=c=>burnt?shade([74,70,66],.15):shade(c,.08);
  block(PX0,PX1,PZ0,PZ1,0,burnt?.3:.4,burnt?m.rub:m.slab); const y0=burnt?.3:.4, Yt=y0;
  if(!burnt){ const L=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(L,PX0+i*(PX1-PX0)/5+.04,PX0+(i+1)*(PX1-PX0)/5-.04,y0,y0+.1,PZ0+j*(PZ1-PZ0)/6+.04,PZ0+(j+1)*(PZ1-PZ0)/6-.04,shade([184,176,158],.14)); 
    // painted bay lines and hazard corners
    [[PX0+.4,PZ0+.4],[PX1-.4,PZ0+.4],[PX1-.4,PZ1-.4],[PX0+.4,PZ1-.4]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,y0+.1,y0+.14,z-.06,z+.06,YEL); bb(L,x-.06,x+.06,y0+.1,y0+.14,z-.3,z+.3,YEL); }); mesh(L); }
  const n0=H.root.children.length; core();
  // everything of the gun is drawn at real size, then scaled up about its centre on the pad
  { const r=H.root, k=r.children.slice(n0), g=new THREE.Group(); g.position.set(GX,Yt,GZ); g.scale.setScalar(GK); k.forEach(o=>{ r.remove(o); o.position.x-=GX; o.position.y-=Yt; o.position.z-=GZ; o.userData.y0=o.position.y; g.add(o); }); r.add(g); }
  finish();
  function core(){ const L=[], tz=GZ+4.4;
  // screw jack stands under the saddle and A-trestles under the trails
  const jack=(x,z,h)=>{ bb(L,x-.32,x+.32,Yt,Yt+.12,z-.32,z+.32,q(YEL)); L.push([at(cy(.13,.2,h-.3,8),x,Yt+.12+(h-.3)/2,z),q(YEL)]); bb(L,x-.22,x+.22,Yt+h-.18,Yt+h,z-.22,z+.22,q(DK)); };
  const trestle=(x,z,h)=>{ [-.55,.55].forEach(o=>L.push([bg([x+o,Yt,z-.5],[x+o*.3,Yt+h,z],.07,.07,4),q(YEL)],[bg([x+o,Yt,z+.5],[x+o*.3,Yt+h,z],.07,.07,4),q(YEL)])); bb(L,x-.4,x+.4,Yt+h-.06,Yt+h+.08,z-.12,z+.12,q(DK)); };
  if(st==='b2'){ [-.9,.9].forEach(o=>[GZ-.8,GZ+.6].forEach(z=>jack(GX+o,z,SY-Yt))); [-2.02,2.02].forEach(o=>trestle(GX+o,tz,.62));
    // carriage parts waiting on the pad
    for(let k=0;k<2;k++) L.push([bg([GX-3.0+k*.9,Yt+.3,GZ+4.6],[GX-3.0+k*.9,Yt+.3,GZ],.28,.28,4),shade(pick(PRIMER),.15)]); mesh(L); return; }
  const sad=burnt?[0,-(SY-.3)+.55,.32]:[0,0,0];   // tipped saddle: dropped off its jacks and rolled
  // saddle (lower carriage) on jacks, bare axle stubs with hubs: the wheels are off
  const S=[]; if(!burnt) [-.9,.9].forEach(o=>[GZ-.8,GZ+.6].forEach(z=>jack(GX+o,z,SY-Yt)));
  bb(S,-1.25,1.25,0,.8,-1.2,1.0,q(OL)); bb(S,-1.32,1.32,.8,.95,-1.3,1.1,q(OD)); bb(S,-.7,.7,-.25,0,-.6,.4,q(DK));
  [-1,1].forEach(s=>{ S.push([at(cy(.16,.16,.75,10),s*1.62,-.2,-.1,0,0,PI/2),q(ST)],[at(cy(.42,.42,.16,14),s*2.02,-.2,-.1,0,0,PI/2),q(DK)]); for(let k=0;k<6;k++){ const a=k/6*2*PI; S.push([at(cy(.05,.05,.1,6),s*2.12,-.2+Math.sin(a)*.28,-.1+Math.cos(a)*.28,0,0,PI/2),q(ST)]); } });
  // split trails toward +z: one painted, one still in red primer
  [-1,1].forEach(s=>{ const c=s<0?OL:PRIMER[0]; S.push([bg([s*.8,.5,.9],[s*(burnt?1.8:2.1),(burnt?-.9:-.1),4.6],.3,.24,4),q(c)]); S.push([at(GEO(.9,.7,.12),s*(burnt?1.8:2.15),(burnt?-1.0:-.3),4.95),q(DK)]); });
  if(!burnt){ [-2.02,2.02].forEach(o=>trestle(GX+o,tz,.62)); mesh(L); }
  // cheeks and cradle with recoil cylinders (not in b3)
  if(st!=='b3'){ [-1,1].forEach(s=>bb(S,s*.62-.12,s*.62+.12,.95,CY-SY+.2,-1.0,.7,q(OD))); [-1,1].forEach(s=>S.push([at(cy(.3,.3,.3,12),s*.8,CY-SY-.25,-.3,0,0,PI/2),q(DK)]));
    bb(S,-.5,.5,CY-SY-.55,CY-SY-.05,-3.6,1.2,q(DK)); [-.32,.32].forEach(o=>S.push([at(cy(.17,.17,4.0,10),o,CY-SY+.12,-1.4,PI/2,0,0),burnt?q(ST):[214,218,216]]));
    // elevating gear quadrant on the left cheek
    S.push([at(cy(.7,.7,.1,16,1),-.78,CY-SY-.6,-.1,0,0,PI/2),q(DK)]); }
  const sg=mesh(S); sg.position.set(GX,SY+sad[1],GZ); sg.rotation.z=sad[2];
  // the gantry: two A-frame legs on castors, a yellow box beam with a team band, a trolley and chain hoist
  const gz=GZ-2.3, G=[];
  if(!burnt){ [-1,1].forEach(s=>{ const x=GX+s*GAX; [-1.5,1.5].forEach(o=>G.push([bg([x,Yt+.5,gz+o],[x,GBY-.2,gz],.17,.17,6),YEL])); bb(G,x-.25,x+.25,Yt+.35,Yt+.6,gz-1.8,gz+1.8,YEL); [-1.6,1.6].forEach(o=>G.push([at(cy(.18,.18,.16,10),x,Yt+.2,gz+o,PI/2,0,0),DK])); G.push([bg([x,Yt+2.8,gz-1.0],[x,Yt+2.8,gz+1.0],.06,.06,4),YEL]); });
    bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.2,GBY+.5,gz-.3,gz+.3,YEL); bb(G,GX-GAX-.6,GX+GAX+.6,GBY+.5,GBY+.62,gz-.36,gz+.36,shade(YEL,.05)); bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.32,GBY-.2,gz-.36,gz+.36,shade(YEL,.05));
    for(let i=0;i<5;i++){ const x=GX-GAX+.4+i*(2*GAX-.8)/4; [-1,1].forEach(o=>bb(G,x-.05,x+.05,GBY-.2,GBY+.5,gz+o*.31-.03,gz+o*.31+.03,shade(YEL,.12))); }
    // trolley and chain hoist body
    bb(G,GX-.6,GX+.6,GBY-.45,GBY-.2,gz-.5,gz+.5,DK); bb(G,GX-.4,GX+.4,GBY-1.3,GBY-.45,gz-.42,gz+.42,[208,150,40]); bb(G,GX+.4,GX+.75,GBY-1.1,GBY-.6,gz-.25,gz+.25,DK);
    if(st==='b3'){ mesh(G); bx(GX-1.4,GX+1.4,GBY-.05,GBY+.35,gz+.31,gz+.36,m.team); return; }
    mesh(G); bx(GX-1.4,GX+1.4,GBY-.05,GBY+.35,gz+.31,gz+.36,m.team);
    // chain from the hoist to the hook, scaled by the anim
    const top=GBY-1.3, hookY=BY+1.5, len=top-hookY, C=[]; C.push([at(cy(.045,.045,1,5),0,-.5,0),[60,58,54]],[at(cy(.045,.045,1,5),.12,-.5,0),[60,58,54]]); const ch=mesh(C); ch.name='chain'; ch.position.set(GX,top,gz); ch.scale.y=len; ch.userData.len=len;
    // hook block, spreader bar, slings and the barrel: one group the anim lowers
    const hg=group(0,0,0); hg.name='hoist'; const B=[];
    bb(B,GX-.26,GX+.26,hookY-.5,hookY,gz-.2,gz+.2,[208,150,40]); B.push([at(new THREE.TorusGeometry(.18,.06,6,10,PI*1.4),GX,hookY-.65,gz),[60,58,54]]);
    bb(B,GX-.1,GX+.1,BY+.9,BY+1.05,gz-1.9,gz+1.9,DK); [-1.8,1.8].forEach(o=>{ B.push([bg([GX,hookY-.7,gz],[GX,BY+1.05,gz+o],.04,.04,4),[60,58,54]],[bg([GX,BY+.9,gz+o],[GX,BY+.25,gz+o],.09,.09,4),[214,140,40]]); });
    // barrel: open breech ring at the back, plain muzzle (the brake is still on the pallet)
    const z0=GZ+1.6, z1=GZ-5.4, BS=[178,184,186]; B.push([at(cy(.34,.38,z0-z1-.6,18),GX,BY,(z0+z1)/2-.3,PI/2,0,0),BS]); for(let k=0;k<3;k++) B.push([at(cy(.42,.42,.22,18),GX,BY,GZ-.6-k*1.0,PI/2,0,0),[140,146,150]]);
    B.push([at(cy(.6,.6,.8,18),GX,BY,z0-.4,PI/2,0,0),[120,126,130]],[at(cy(.32,.32,.08,14),GX,BY,z0+.02,PI/2,0,0),[18,18,18]],[at(cy(.31,.31,.1,16),GX,BY,z1+.05,PI/2,0,0),[60,62,60]]);
    B.push([at(cy(.44,.44,.14,18),GX,BY,GZ-4.6,PI/2,0,0),[222,160,38]]); // yellow inspection tag near the muzzle
    add(H.merge(B),m.any,0,0,0,hg);
  } else {
    // gantry down: one leg still up, the beam slid off it to the pad, the barrel dropped across the trails
    G.push([bg([GX+GAX,Yt,gz-1.5],[GX+GAX,GBY-.6,gz],.17,.17,6),[96,90,70]],[bg([GX+GAX,Yt,gz+1.5],[GX+GAX,GBY-.6,gz],.17,.17,6),[96,90,70]]);
    G.push([bg([GX+GAX,GBY-.4,gz],[GX-GAX-.4,Yt+.3,gz+2.4],.32,.32,4),[104,92,62]],[bg([GX-GAX,Yt+.2,gz-1.6],[GX-GAX-1.2,Yt+.4,gz+1.2],.17,.17,6),[84,80,70]]);
     G.push([bg([GX+1.6,Yt+.35,GZ+3.4],[GX-1.0,Yt+.3,GZ-3.6],.3,.27,14),[70,72,70]],[bg([GX+1.75,Yt+.4,GZ+3.9],[GX+1.6,Yt+.4,GZ+3.4],.5,.5,14),[56,56,54]]); mesh(G); }
  }
  function finish(){ const P=[]; 
    // wheels off and stacked, muzzle brake and breech block on a pallet
    if(st!=='d1') wheel(P,PX1-1.6,PZ1-1.6,2); else wheel(P,PX1-1.4,PZ1-1.8,1);
    { const px=PX1-1.9,pz=PZ1-5.0; bb(P,px-1.4,px+1.4,Yt,Yt+.25,pz-.9,pz+.9,[150,120,84]); bb(P,px-1.2,px,Yt+.25,Yt+.95,pz-.7,pz+.7,q(OD)); [-.5,.5].forEach(o=>bb(P,px-1.05,px-.15,Yt+.4,Yt+.8,pz+o-.12,pz+o+.12,q(DK))); bb(P,px+.3,px+1.1,Yt+.25,Yt+.85,pz-.5,pz+.5,q(ST)); }
    // floodlight mast on the far corner, cable reel to the hoist
    if(!burnt){ P.push([bg([PX1-.6,0,PZ0-.6],[PX1-.6,10,PZ0-.6],.17,.11,8),[196,204,208]]); bb(P,PX1-.95,PX1-.25,0,.35,PZ0-.95,PZ0-.25,[180,180,174]); bb(P,PX1-.85,PX1-.25,9.9,10.4,PZ0-1.45,PZ0+.25,[60,68,74]); }
    mesh(P); if(!burnt){ const Q=[]; bb(Q,PX1-.95,PX1-.85,9.98,10.32,PZ0-1.35,PZ0+.15,[255,240,200]); mesh(Q,m.sign); } }
}
}
