// French artillery factory (fr-works), 4 × 4 tiles: the same plan as `works`. Kept: the long barrel-vaulted boring hall, the tall
// heat-treatment tower with a gun barrel hanging behind glass, the low shell shop on the shaded side, and the assembly pad in the sun where
// a towed howitzer is put together under a yellow gantry hoist.
// French: an old gun foundry. Grey-beige rubble stone with orange brick piers, floor courses and window arches, the vault in weathered zinc with a glazed
// lantern on its crown, orange interlocking clay tiles on the tower and the shell shop, a round brick stack with cream rings, a riveted iron rim round the
// arch window, the sign ARTILLERIE, and a green howitzer with a two-disc muzzle brake.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const VX0=-20, VX1=6, VZ0=-6, VZ1=8, VE=13, VR=7;          // boring hall: box, eaves, vault rise
const VC=(VZ0+VZ1)/2, VHW=(VZ1-VZ0)/2+.4;                  // hall centre line and vault half span
const DZ0=VC-3.4, DZ1=VC+3.4, DH=9;                         // barrel door in the +X end
const TX0=-6, TX1=2, TZ0=-15, TZ1=-7, TH=32, HH=4.2;        // heat-treatment tower and its crane house
const SX0=-19, SX1=-.5, SZ0=VZ1, SZ1=15.2, SE=7.4, SR=2.0;  // shell shop: walls, eave, rise of its lean-to roof
const PX0=7.0, PX1=20.0, PZ0=-9.0, PZ1=9.6;                   // assembly pad
const GK=1.6, GX=13.5, GZ=.8, SY=1.4, CY=3.4, BY=4.5, DROP=.6, GAX=3.4, GBY=8.2;   // gun: drawn at 1.6 x real size about its centre, saddle bottom, cradle top, barrel axis (raised), hoist travel, gantry half span, gantry beam
const RIBX=[-18,-14,-10,-6,-2,2,5.6];                         // vault rib positions
const NA=14;                                                 // flats round the vault
const BANDS=[3.4,8.35,12.2], BUFF=[[190,180,158],[172,162,142],[204,194,172],[156,147,130],[196,180,152]], DRED=[[206,126,88],[192,112,78],[216,138,100]], FOOT=1.8, ZD=[[118,127,134],[109,118,126],[128,136,142],[102,111,119]], TL=[[186,118,90],[172,104,78],[198,132,102],[160,95,72],[192,126,98]];   // rubble stone, brick, weathered zinc, clay tiles
const WINX=[-16,-12,-8,-4,0,3.8];                            // arched windows of the hall, between the piers
const SLOT=[TZ0+1.9,TZ1-2.5,4.5,TH-2.6];                      // glazed slot in the tower
const roofs=C=>({ house:{x0:TX0-.4,x1:TX1+.4,z0:TZ0-.4,z1:TZ1+.4,y:TH+HH,h:2.7,over:.75,kind:'hip',mat:'tile',cols:TL,fine:.9,band:0},
  shop:(x1=SX1)=>({kind:'lean',A:[SX0-.5,SE,SZ1+.7],B:[x1+.5,SE,SZ1+.7],C:[x1+.5,SE+SR,SZ0+.05],D:[SX0-.5,SE+SR,SZ0+.05],mat:'tile',cols:TL,band:1}) });

const kit=H=>{
  const C=FR(H), {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,face,add,extrude,root,BURNT,PRIMER,STEEL,GLASS,WARM,bx,THREE}=H, flip=C.flip, V=(x,y,z)=>new THREE.Vector3(x,y,z);
  // rubble stone with brick courses set in at the given heights; narrow piers (d1 over .4) are all brick
  const brick=(F,a,b,y0,y1,o={})=>{ const bands=(o.bands||[]).filter(y=>y>y0+.3&&y<y1-.3); const pier=(o.d1||0)>.4; C.brick(F,a,b,y0,y1,pier?{cols:C.NBRICK,...o,bands:[]}:{cols:BUFF,h:.62,gap:.075,v:.3,...o,len:o.len||1.25,bands:[]}); if(pier) return; const L=[]; bands.forEach(y=>{ const n=Math.max(1,Math.round((b-a)/1.1)); for(let i=0;i<n;i++){ const s0=a+(b-a)*i/n,s1=a+(b-a)*(i+1)/n,mid=(s0+s1)/2; if((o.holes||[]).some(h=>mid>h[0]-.1&&mid<h[1]+.1&&y+.2>h[2]&&y-.2<h[3])) continue; if(o.top&&o.top(mid)<y+.3) continue; F.bb(L,s0+.02,s1-.02,y-.24,y+.24,0,(o.d1||.14)+.1,shade(pick(DRED),.14)); } }); if(L.length) mesh(L); };
  const arches=(F,P,w,h,o={})=>C.archwins(F,P,w,h,{cols:BUFF,ring:DRED,q:C.CREAM[2],nx:2,ny:3,...o});
  // zinc sheets bent round the vault between x0 and x1; keep(x,t) false leaves a sheet off
  const vaultroof=(x0,x1,{cols=ZD,keep=()=>1,seams=1,solid=1}={})=>{ const n=Math.round((x1-x0)/1.0),e=(x1-x0)/n,L=[],S=[],p=k=>{ const a=k/NA*PI; return [VC-Math.cos(a)*(VHW+.1),VE+.1+Math.sin(a)*(VR+.1)]; };
    for(let k=0;k<NA;k++){ const [z0,y0]=p(k),[z1,y1]=p(k+1),l=Math.hypot(z1-z0,y1-y0),an=Math.atan2(y1-y0,z1-z0); for(let i=0;i<n;i++){ const x=x0+(i+.5)*e; if(!keep(x,(k+.5)/NA)) continue; L.push([at(GEO(e-.05,.14+R()*.05,l+.03),x,(y0+y1)/2+.05,(z0+z1)/2,-an,0,0),shade(pick(cols),.22)]); if(seams) S.push([at(GEO(.12,.3,l+.06),x-e/2,(y0+y1)/2+.1,(z0+z1)/2,-an,0,0),shade(C.K(pick(cols),1.15),.1)]); } }
    mesh(L); if(S.length) mesh(S); if(solid){ const P=[[VZ0-.1,VE-.2]]; for(let k=0;k<=NA;k++){ const a=k/NA*PI; P.push([VC-Math.cos(a)*(VHW-.12),VE+Math.sin(a)*(VR-.1)]); } P.push([VZ1+.1,VE-.2]); const g=extrude(P.map(([z,y])=>[z,y]),x1-x0-1.4,m.black,0,root,0); g.rotation.y=-PI/2; g.position.x=(x0+x1)/2; } };
  // arch ribs of the hall: columns to the eaves and a curved rib over; upto cuts the curve short (for wreckage)
  const ribs=(X,cols,upto)=>{ const L=[]; X.forEach((x,i)=>{ [VZ0+.25,VZ1-.25].forEach(z=>bb(L,x-.25,x+.25,0,VE,z-.25,z+.25,shade(pick(cols),.2))); const m1=upto<1?Math.round(NA*upto*(i%2?.55:1)):NA;
    for(let k=0;k<m1;k++){ const a=k/NA*PI,b=(k+1)/NA*PI; L.push([bg([x,VE+Math.sin(a)*(VR-.2),VC-Math.cos(a)*(VHW-.4)],[x,VE+Math.sin(b)*(VR-.2),VC-Math.cos(b)*(VHW-.4)],.24,.24,4),shade(pick(cols),.2)]); } bb(L,x-.18,x+.18,VE-.5,VE-.1,VZ0,VZ1,shade(pick(cols),.2)); }); if(upto>=1){ for(const z of [VZ0+.25,VZ1-.25]) bb(L,X[0],X[X.length-1],VE-.5,VE-.1,z-.18,z+.18,shade(pick(cols),.2)); [.22,.36,.64,.78].forEach(t=>{ const a=t*PI; bb(L,X[0],X[X.length-1],VE+Math.sin(a)*(VR-.1)-.1,VE+Math.sin(a)*(VR-.1)+.1,VC-Math.cos(a)*(VHW-.3)-.1,VC-Math.cos(a)*(VHW-.3)+.1,shade(pick(cols),.2)); }); } mesh(L); };
  // long wall of the hall over the shell shop roof, arched windows between brick piers. x1 = how far it is finished
  const hallwall=(x1=VX1,{glass=1}={})=>{ const F=face('z',VZ1-.1), P=WINX.filter(s=>s+1.3<x1).map(s=>[s,9.05]); brick(F,VX0+.05,x1-.05,.1,VE-.05,{bands:BANDS,holes:C.archholes(P,2.0,3.0)}); arches(F,P,2.0,3.0,{rise:.6,glass}); [-18,-14,-10,-6,-2,2,5.55].filter(s=>s<x1).forEach(s=>brick(F,s-.42,s+.42,.1,VE-.5,{len:.84,d1:.5,bands:BANDS})); };
  // sunlit end: brick with the arch window, door opening left free
  const arch=z=>VE+VR*Math.sqrt(Math.max(0,1-((z-VC)/VHW)**2))-.3;
  const endwall=(fan=1)=>{ const F=face('x',VX1), rr=VHW-1.5, fh=VR-1.5, H1=[], n=11; if(fan) for(let i=0;i<n;i++){ const s0=VC-rr+i*2*rr/n,s1=s0+2*rr/n,lim=Math.sqrt(Math.max(0,1-(((s0+s1)/2-VC)/rr)**2))*fh; H1.push([s0,s1,VE+.55,VE+.55+lim]); }
    brick(F,VZ0+.1,VZ1-.1,.1,VE+VR,{top:arch,bands:BANDS,holes:[[DZ0-.8,DZ1+.8,0,DH+.8],...H1]}); C.rustic(F,VZ0,DZ0-.8,.02,FOOT,{cols:C.LIME,d1:.3}); C.rustic(F,DZ1+.8,VZ1,.02,FOOT,{cols:C.LIME,d1:.3}); [VZ0+.5,VZ1-.5].forEach(s=>brick(F,s-.5,s+.5,FOOT,VE-.1,{len:1,d1:.46,bands:BANDS}));
    if(fan){ const P=[],B=[]; F.bx(VC-rr+.1,VC+rr-.1,VE+.5,VE+fh*.75,.0,.1,m.black); for(let i=0;i<10;i++) for(let j=0;j<4;j++){ const s0=VC-rr+i*rr/5,s1=s0+rr/5,y0=VE+.6+j*1.32,sm=(s0+s1)/2,lim=VE+.55+Math.sqrt(Math.max(0,1-((Math.abs(sm-VC)+.3)/rr)**2))*fh,y1=Math.min(y0+1.32,lim); if(y1-y0<.3) continue; F.bb(P,s0+.07,s1-.07,y0+.06,y1-.06,.12,.2,shade(pick(R()<.14?WARM:GLASS),.35)); } mesh(P,m.pane);
      F.bx(VC-rr-.3,VC+rr+.3,VE+.25,VE+.6,.05,.55,m.white); for(let k=0;k<14;k++){ const a=k/14*PI,b=(k+1)/14*PI,q=(u,e)=>[VC-Math.cos(u)*(rr+e),VE+.5+Math.sin(u)*(fh+e)]; F.bar(B,q(a,.1),q(b,.1),.3,.34,[232,229,218]); F.bar(B,q(a,.55),q(b,.55),.56,.42,shade(pick(DRED),.14)); } [-.34,.34].forEach(o=>F.bb(B,VC+o*rr-.09,VC+o*rr+.09,VE+.5,VE+fh*.94,.1,.34,[232,229,218])); mesh(B); }
    const Q=[]; for(let k=0;k<NA;k++){ const a=k/NA*PI,b=(k+1)/NA*PI; F.bar(Q,[VC-Math.cos(a)*(VHW-.05),VE+Math.sin(a)*(VR-.05)],[VC-Math.cos(b)*(VHW-.05),VE+Math.sin(b)*(VR-.05)],.5,.62,shade(C.IRON[0],.08)); const g=[VC-Math.cos((a+b)/2)*(VHW-.05),VE+Math.sin((a+b)/2)*(VR-.05)]; F.bb(Q,g[0]-.2,g[0]+.2,g[1]-.2,g[1]+.2,.4,.72,shade(C.IRON[2],.1)); } mesh(Q); };
  // brick shaft of the tower up to y1, slot left open on +X; wood of the slot drawn by the finished model
  const shaft=(y1=TH-.1,slot=1)=>{ const FX=face('x',TX1),FZ=face('z',TZ1),b=[6.4,12.8,19.2,25.6,TH-1]; brick(FX,TZ0+.1,TZ1-.1,FOOT,y1,{bands:b,holes:slot?[[SLOT[0]-.1,SLOT[1]+.1,SLOT[2]-.1,SLOT[3]+.1]]:[]}); C.rustic(FX,TZ0,TZ1,.02,FOOT,{cols:C.LIME,d1:.3}); const P=[[-2,21.6],[-2,27.6]].filter(q=>q[1]+3<y1); if(y1>VE+VR) brick(FZ,TX0+.1,TX1-.1,VE-.4,y1,{bands:b,holes:C.archholes(P,1.7,2.9)}); if(P.length) arches(FZ,P,1.7,2.9,{rise:.8}); brick(flip(face('x',TX0)),TZ0+.1,TZ1-.1,.1,y1,{len:1.8,h:.6,bands:b}); brick(flip(face('z',TZ0)),TX0+.1,TX1-.1,.1,y1,{len:1.8,h:.6,bands:b});
    [[FX,TZ1-.45],[FX,TZ0+.45]].forEach(([F,s])=>brick(F,s-.42,s+.42,FOOT,y1,{len:.84,d1:.42,bands:b})); if(y1>VE+VR) [TX0+.45,TX1-.45].forEach(s=>brick(FZ,s-.42,s+.42,VE-.4,y1,{len:.84,d1:.42,bands:b})); };
  const fallen=(A,B,r)=>{ const L=[],n=8; for(let i=0;i<n;i++){ const a=A.map((v,j)=>v+(B[j]-v)*i/n),b=A.map((v,j)=>v+(B[j]-v)*(i+.95)/n); L.push([bg(a,b,r,r,14),shade((i%2?[188,116,84]:[166,98,70]).map(v=>v*.7),.2)]); } mesh(L); };
  const BB=C.burn(BUFF).concat([[118,70,50]]), wreck=(F,a,b,h,o={})=>C.brokenwall(F,a,b,h,{cols:BB,...o});
  return {C,flip,brick,arches,vaultroof,ribs,hallwall,endwall,shaft,fallen,wreck,RF:roofs(C)};
};

registerBuilding({ id:'fr-works', name:'French Artillery Factory', role:'Builds artillery · 4 × 4 tiles', dist:116, ty:14, seed:147,
// in the game the gantry hoist lowers the barrel toward the cradle and lifts it again, the chain paying out with it
anim:{ frames:16, fps:5, run(root,t){ const d=DROP*(1-Math.cos(2*Math.PI*t))/2, h=root.getObjectByName('hoist'), c=root.getObjectByName('chain'); if(!h) return; h.position.y=h.userData.y0-d; c.scale.y=c.userData.len+d; } },

build(H){
  const {STEEL,WARM,THREE,add,m,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,GEO,block,flat,YEL,BLU,RED,drum,rounds,tufts,skin}=H;
  const K=kit(H), {C,flip,brick,RF}=K, W=[232,229,218], DK=[52,60,66], LT=[255,226,160];

  // ---------- boring hall: stone walls to the eaves, zinc vault, glazed lantern on the crown ----------
  { block(VX0,VX1-.1,VZ0+.1,VZ1-.1,0,VE,m.slab); K.vaultroof(VX0-.35,VX1+.35); { const P=[]; for(let k=0;k<=NA;k++){ const a=k/NA*PI; P.push([VC-Math.cos(a)*(VHW-.3),VE-.2+Math.sin(a)*(VR-.2)]); } [VX0+.4,VX1-.15].forEach(x=>{ const g=H.extrude(P,.4,m.slab,0,H.root,0); g.rotation.y=-PI/2; g.position.x=x; }); }
    const FZ=face('z',VZ1), EX=face('x',VX1), WX=flip(face('x',VX0)), NZ=flip(face('z',VZ0)); K.hallwall(); K.endwall(); brick(NZ,VX0+.1,VX1-.1,.1,VE-.05,{len:1.8,h:.6,bands:BANDS}); brick(WX,VZ0+.1,VZ1-.1,.1,VE+VR,{len:1.8,h:.6,bands:BANDS,top:z=>VE+VR*Math.sqrt(Math.max(0,1-((z-VC)/VHW)**2))-.3});
    C.cornice(FZ,VX0,VX1,VE+.05,{h:.8,d:.55,q:C.CREAM[0],bs:.8}); trim(FZ,VX0,VX1,VE-.95,.42);
    // door, sign, team band on the lit end
    shutter(EX,DZ0,DZ1,.1,DH,[112,132,112]); hazard(EX,DZ0-.6,DZ0,0,DH+.1,0,.6,1); hazard(EX,DZ1,DZ1+.6,0,DH+.1,0,.6,1); EX.bx(DZ0-.9,DZ1+.9,DH,DH+.7,0,.95,m.steel); trim(EX,VZ0,VZ1,VE-.1,.5); C.hsign(EX,VC+.75,11.15,'ARTILLERIE',{size:1.12,pad:.45});
    // lantern along the crown: low glazed sides and a small zinc gable
    { const y=VE+VR-.25,x0=VX0+2,x1=VX1-2.2; bx(x0,x1,y-.5,y+1.15,VC-1.3,VC+1.3,m.slab); glaze(face('z',VC+1.3),x0+.2,x1-.2,y+.15,y+1.1,16,1,{warm:.12}); glaze(face('x',x1),VC-1.1,VC+1.1,y+.15,y+1.1,2,1,{warm:0}); C.seamroof({x0,x1,z0:VC-1.3,z1:VC+1.3,y:y+1.15,h:.85,over:.45,kind:'gable',ax:'x',gable:'render',gcols:C.CREAM,mat:'zinc',cols:ZD,s:.5,band:0}); } }

  // ---------- heat-treatment tower: stone shaft, glazed slot with a barrel hanging inside, crane house under a tiled roof ----------
  { const slot=SLOT, RX=TX1-1.8, zc=(slot[0]+slot[1])/2, FX=face('x',TX1), FZ=face('z',TZ1);
    block(TX0,RX,TZ0,TZ1,0,TH,m.slab); block(RX,TX1,TZ0,slot[0],0,TH,m.slab); block(RX,TX1,slot[1],TZ1,0,TH,m.slab); block(RX,TX1,slot[0],slot[1],0,slot[2],m.slab); block(RX,TX1,slot[0],slot[1],slot[3],TH,m.slab); bx(RX,RX+.2,slot[2],slot[3],slot[0],slot[1],m.inC); bx(RX,TX1,slot[2],slot[2]+.15,slot[0],slot[1],m.inC); K.shaft();
    { const G=[]; [slot[0],slot[1]].forEach(s=>FX.bb(G,s-.2,s+.2,slot[2],slot[3],0,.5,W)); for(let yy=slot[2];yy<=slot[3]+.01;yy+=(slot[3]-slot[2])/7) FX.bb(G,slot[0],slot[1],yy-.1,yy+.1,0,.4,W); FX.bb(G,zc-.06,zc+.06,slot[2],slot[3],0,.3,W); FX.bb(G,slot[0]-.4,slot[1]+.4,slot[3],slot[3]+.4,0,.62,shade(DRED[0],.1)); FX.bb(G,slot[0]-.4,slot[1]+.4,slot[2]-.4,slot[2],0,.7,W); mesh(G); }
    // the hanging barrel, glowing at its lower end where it leaves the furnace, on a two-fall hook
    add(cy(.5,.5,slot[3]-slot[2]-6,14),m.dark,TX1-.9,(slot[2]+slot[3])/2+1.4,zc); add(cy(.56,.6,2.4,14),m.flame,TX1-.9,slot[2]+2.9,zc); add(cy(.62,.62,.5,14),m.steel,TX1-.9,slot[3]-2.6,zc);
    [-.25,.25].forEach(o=>add(bg([TX1-.9,slot[3]-2.4,zc+o],[TX1-.9,slot[3]+.2,zc+o],.05,.05,8),m.dark)); { const Q=[]; bb(Q,RX+.3,RX+.5,slot[2]+.3,slot[2]+1.4,slot[0]+.2,slot[1]-.2,[255,150,60]); for(let yy=slot[2]+5;yy<slot[3];yy+=6) bb(Q,RX+.2,RX+.6,yy,yy+.2,slot[0]+.3,slot[1]-.3,[255,236,190]); mesh(Q,m.sign); }
    // furnace annex at the foot of the tower: low louvred stone block with a short flue
    { const x0=TX1,x1=VX1-.4,z0=TZ0+.6,z1=VZ0,h=6.4; block(x0,x1,z0,z1,0,h,m.slab); const ff=flat(x0,x1,z0,z1,h,{p:.6}), AX=face('x',x1); brick(AX,z0+.1,z1-.1,.1,h-.1,{bands:[1.0],holes:[[z0+.8,z0+4.8,1.4,5.4]]}); brick(flip(face('z',z0)),x0+.1,x1-.1,.1,h-.1,{len:1.8,h:.6});
      const L=[]; for(let i=0;i<7;i++) AX.bb(L,z0+1,z0+4.6,1.5+i*.53,1.8+i*.53,.1,.5,[150,156,158]); AX.bx(z0+.9,z0+4.7,1.3,5.3,0,.15,m.black); mesh(L); trim(AX,z0,z1,h-.5,.45); C.bstack(x0+1.6,z0+1.6,h+6.4,.62,{y0:ff,band:0}); unit(x1-1.8,ff,z1-1.8,2.0,1.0,2.0,1); }
    // crane house overhanging the shaft on brick corbels, team band, ribbon windows, hipped tile roof
    const y=TH, a=.4; block(TX0-a,TX1+a,TZ0-a,TZ1+a,y,y+HH,m.slab); const CX=face('x',TX1+a), CZ=face('z',TZ1+a), wq={holes:[]};
    brick(CX,TZ0-.3,TZ1+.3,y+.05,y+HH,{holes:[[TZ0+.5,TZ1-.5,y+1.5,y+3.3]]}); brick(CZ,TX0-.3,TX1+.3,y+.05,y+HH,{holes:[[TX0+.5,TX1-.5,y+1.5,y+3.3]]}); brick(flip(face('x',TX0-a)),TZ0-.3,TZ1+.3,y+.05,y+HH,{len:1.8,h:.6}); brick(flip(face('z',TZ0-a)),TX0-.3,TX1+.3,y+.05,y+HH,{len:1.8,h:.6});
    [[CX,TZ0+.6,TZ1-.6],[CZ,TX0+.6,TX1-.6]].forEach(([F,s0,s1])=>{ glaze(F,s0,s1,y+1.6,y+3.2,6,1,{warm:.2}); const L=[]; [[y+1.35,y+1.6],[y+3.2,y+3.42]].forEach(([p,q])=>F.bb(L,s0-.15,s1+.15,p,q,0,.42,W)); for(let i=0;i<=3;i++) F.bb(L,s0+(s1-s0)*i/3-.1,s0+(s1-s0)*i/3+.1,y+1.6,y+3.2,0,.36,W); mesh(L); }); trim(CX,TZ0-a,TZ1+a,y+.75,.44); trim(CZ,TX0-a,TX1+a,y+.75,.44);
    { const L=[]; [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1]].forEach(([F,s0,s1])=>{ F.bb(L,s0-.4,s1+.4,y-.25,y+.05,0,.6,W); for(let i=0;i<9;i++){ const s=s0+.45+i*(s1-s0-.9)/8; F.bb(L,s-.2,s+.2,y-.95,y-.25,0,.46,shade(pick(DRED),.12)); } }); mesh(L); } C.seamroof(RF.house); C.epi((TX0+TX1)/2,TH+HH+2.6,(TZ0+TZ1)/2,.8);
    { const L=[],zc=(TZ0+TZ1)/2-.6; bb(L,TX1-1,TX1+3.2,y+3.25,y+3.95,zc-.35,zc+.35,[222,160,38]); bb(L,TX1+2.2,TX1+3.0,y+2.55,y+3.25,zc-.5,zc+.5,[60,64,66]); [-.2,.2].forEach(o=>L.push([bg([TX1+2.6,y+2.6,zc+o],[TX1+2.6,y-3.2,zc+o],.05,.05,4),[40,40,40]])); bb(L,TX1+2.3,TX1+2.9,y-3.8,y-3.2,zc-.3,zc+.3,[222,160,38]); mesh(L); }
    C.bstack(TX0-1.4,TZ0+2.2,TH+6.6,1.1,{}); const L=[]; [8,16,24,TH-1].forEach(yy=>bb(L,TX0-1.2,TX0,yy,yy+.3,TZ0+2,TZ0+2.4,STEEL[0])); mesh(L);
    const Q=[]; for(let yy=.5;yy<TH-1;yy+=.55) FX.bb(Q,TZ1-1.9,TZ1-1.1,yy,yy+.09,.4,.52,DK); [TZ1-1.95,TZ1-1.1].forEach(s=>FX.bb(Q,s,s+.1,.3,TH-.6,.38,.54,DK)); [6,12,18,24,30].forEach(yy=>FX.bb(Q,TZ1-2.2,TZ1-.8,yy,yy+.12,.2,1.1,YEL)); mesh(Q); }

  // ---------- shell shop: low brick block on the shaded side under a tiled lean-to roof ----------
  { block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); H.extrude([[SZ0,SE],[SZ1,SE],[SZ0,SE+SR-.25]],SX1-SX0-.1,m.slab,0,H.root,0).applyMatrix4(new THREE.Matrix4().makeRotationY(-PI/2).setPosition((SX0+SX1)/2,0,0)); C.seamroof(RF.shop());
    const FZ=face('z',SZ1), FX=face('x',SX1), S=[-17,-13.8,-10.6,-4.6,-2.0], P=S.map(s=>[s,2.7]); brick(FZ,SX0+.05,SX1-.05,.1,SE-.1,{bands:[1.9,6.35],holes:[...C.archholes(P,1.8,2.6),[-8.8,-6.4,0,3.3]]}); K.arches(FZ,P,1.8,2.6,{rise:.6}); C.chaine(FZ,[SX0+.45,-15.4,-12.2,-3.3,SX1-.45],.9,SE-.7,{w:.8,h:.5,d:.3,q:C.NBRICK[0]}); C.rustic(FZ,SX0,-8.9,.02,.9,{cols:C.LIME,d1:.24}); C.rustic(FZ,-6.3,SX1,.02,.9,{cols:C.LIME,d1:.24});
    brick(FX,SZ0+.05,SZ1-.05,.1,SE+SR,{top:s=>SE+SR*(SZ1+.7-s)/(SZ1-SZ0+.7)-.25,bands:[6.6],holes:[[SZ0+1.0,SZ1-1.0,0,6]]}); shutter(FX,SZ0+1.4,SZ1-1.4,.1,5.4,[150,62,44]); hazard(FX,SZ0+.8,SZ0+1.4,0,5.5,0,.55,1); hazard(FX,SZ1-1.4,SZ1-.8,0,5.5,0,.55,1); FX.bx(SZ0+.6,SZ1-.6,5.4,6.0,0,.9,m.steel);
    brick(flip(face('x',SX0)),SZ0+.05,SZ1-.05,.1,SE+SR,{len:1.8,h:.6,top:s=>SE+SR*(SZ1+.7-s)/(SZ1-SZ0+.7)-.25});
    const L=[],Q=[]; FZ.bb(L,-8.7,-6.5,.1,3.0,0,.34,W); FZ.bb(L,-8.5,-6.7,.15,2.8,.2,.44,C.PINE); FZ.bb(L,-9.1,-6.1,3.3,3.5,0,1.5,DK); FZ.bb(L,-8.9,-6.3,0,.2,0,1.2,[170,168,160]); [-12.2,-3.3].forEach(s=>{ FZ.bb(L,s-.4,s+.4,5.6,5.9,0,.9,DK); FZ.bb(Q,s-.32,s+.32,5.48,5.6,.12,.84,LT); });
    mesh(L); mesh(Q,m.sign); C.downpipe(FZ,[SX0+.35,SX1-.35],.1,SE-.5,{d:.42});
    // two metal cowls on the slope
    { const U=[]; [-15,-6].forEach(x=>{ const yy=SE+SR*.55; U.push([at(cy(.55,.55,1.7,12),x,yy+.7,11.8),[176,184,188]],[at(cy(.3,.85,.5,12),x,yy+1.75,11.8),[140,148,152]]); }); mesh(U); } }

  // ---------- assembly pad: a towed howitzer being put together under a gantry hoist ----------
  piece(H,K,'full');

  // ---------- finish: downpipes, lamps, shell racks ----------
  { const L=[],Q=[],EX=face('x',VX1); C.downpipe(face('z',VZ1),[VX0+.4,4.75],SE+.6,VE-1.4,{d:.42}); [DZ0-1.6,DZ1+1.6].forEach(s=>{ EX.bb(L,s-.4,s+.4,8.7,9,.4,1.2,DK); EX.bb(Q,s-.32,s+.32,8.58,8.7,.5,1.14,LT); }); mesh(L); mesh(Q,m.sign);
    const P=[]; rounds(P,SX1+2.4,SZ1-1.6); rounds(P,SX1+4.8,SZ1-1.6,1.2); drum(P,PX0+.8,PZ0-.9,[96,112,84]); drum(P,PX0+2.0,PZ0-.8,RED); drum(P,SX1+1.2,SZ1-.8,[96,112,84]); mesh(P); tufts([[VX0-.6,VZ1+.4],[PX1+.4,PZ0-.6],[TX0-1,TZ1+1],[SX0-.4,SZ1+.4]]); }
},

// 1: slabs, tower foundation and first lift of its walls, first steel of the hall, barrel blanks on site
build1(H){
  const {m,block,face,siteboard,mesh,bb,cy,at,shade,pick,PRIMER}=H, K=kit(H), {C,brick}=K;
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab);
  block(TX0,TX1,TZ0,TZ1,0,4.1,m.slab); K.shaft(4.2,0); { const F=face('z',TZ1); brick(F,TX0+.1,TX1-.1,.1,4.1); }
  { const F=face('z',VZ1-.1); C.rustic(face('x',VX1),VZ0,DZ0-.8,.02,FOOT,{cols:C.LIME,d1:.3}); C.rustic(face('x',VX1),DZ1+.8,VZ1,.02,FOOT,{cols:C.LIME,d1:.3}); block(VX1-.4,VX1,VZ0,DZ0-.8,0,FOOT,m.slab); block(VX1-.4,VX1,DZ1+.8,VZ1,0,FOOT,m.slab); }
  const L=[]; RIBX.slice(0,6).forEach(x=>[VZ0+.3,VZ1-.3].forEach(z=>{ bb(L,x-.25,x+.25,.5,2.6,z-.25,z+.25,shade(pick(PRIMER),.2)); bb(L,x-.5,x+.5,.5,.75,z-.5,z+.5,[150,148,142]); }));
  for(let i=0;i<3;i++) L.push([at(cy(.62,.62,9,14),11.8,.7+i*.02,PZ0+1+i*1.4,0,0,-PI/2),[132,138,142]]); [[PX0+1.8,PZ0+1],[PX0+7.8,PZ0+1]].forEach(([x,z])=>[0,1,2].forEach(i=>bb(L,x-.2,x+.2,0,.6,z+i*1.4-.5,z+i*1.4+.5,[110,96,78])));
  // stone and brick on pallets
  [[-13,4],[-10,4.4],[-7,3.8]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.5,.7,z-.9,z+.9,[150,120,84]); for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(L,x-1+i*.68,x-.36+i*.68,.7+j*.34,1.0+j*.34,z-.8,z+.8,shade(pick(x>-9?DRED:BUFF),.16)); }); mesh(L); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 2: arch ribs of the hall up, tower shaft half height in scaffold, shop rafters on, assembly pad poured with its jack stands
build2(H){
  const {m,block,face,siteboard,steelframe,scaffold,PRIMER}=H, K=kit(H), {C,brick,RF}=K;
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); piece(H,K,'b2'); K.ribs(RIBX,PRIMER,1);
  // brick rising behind the shop, and the arch window ring waiting in the end wall
  { const top=x=>x<-10?8:x<-2?5.6:3.4; [[VX0,-10],[-10,-2],[-2,VX1]].forEach(([a,b])=>block(a,b,VZ1-.5,VZ1-.12,0,top((a+b)/2)-.15,m.black)); brick(face('z',VZ1-.1),VX0+.1,VX1-.1,.1,8,{top,bands:[3.4]}); const EX=face('x',VX1),tp=s=>s<VC?6.6:4.6; block(VX1-.45,VX1-.02,VZ0,DZ0-.8,0,6.4,m.black); block(VX1-.45,VX1-.02,DZ1+.8,VZ1,0,4.4,m.black); brick(EX,VZ0+.1,VZ1-.1,.1,6.6,{top:tp,bands:[3.4],holes:[[DZ0-.8,DZ1+.8,0,9]]}); C.rustic(EX,VZ0,DZ0-.8,.02,FOOT,{cols:C.LIME,d1:.3}); C.rustic(EX,DZ1+.8,VZ1,.02,FOOT,{cols:C.LIME,d1:.3}); }
  block(TX0,TX1,TZ0,TZ1,0,17,m.slab); K.shaft(17,0); brick(face('z',TZ1),TX0+.1,TX1-.1,.1,17,{bands:[6.4,12.8]}); scaffold(face('x',TX1),TZ0,TZ1,18.5);
  steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:5,nz:2,floors:1}); C.roofframe({...RF.shop(),wood:0}); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 3: vault sheeted over most of the hall, the sun end still open ribs; tower at full height, crane house roof still rafters; gantry up, bare carriage on its stands
build3(H){
  const {m,block,face,siteboard,scaffold,trim,PRIMER}=H, K=kit(H), {C,brick,flip,RF}=K;
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(VX0,-2,VZ0+.1,VZ1-.1,.5,VE,m.slab); K.vaultroof(VX0-.35,-1.6); K.ribs([-2,2,5.6],PRIMER,1);
  K.hallwall(-2); { const F=face('z',VZ1-.1); block(-2,VX1,VZ1-.5,VZ1-.12,0,7.2,m.black); brick(F,-2,VX1-.1,.1,7.3,{bands:[3.4]}); } brick(flip(face('x',VX0)),VZ0+.1,VZ1-.1,.1,VE,{len:1.8,h:.6,bands:BANDS}); brick(flip(face('z',VZ0)),VX0+.1,-2,.1,VE-.05,{len:1.8,h:.6,bands:BANDS});
  { const EX=face('x',VX1); block(VX1-.45,VX1-.02,VZ0,DZ0-.8,0,9.4,m.black); block(VX1-.45,VX1-.02,DZ1+.8,VZ1,0,7,m.black); brick(EX,VZ0+.1,VZ1-.1,.1,9.6,{top:s=>s<VC?9.6:7.2,bands:BANDS,holes:[[DZ0-.8,DZ1+.8,0,10]]}); C.rustic(EX,VZ0,DZ0-.8,.02,FOOT,{cols:C.LIME,d1:.3}); C.rustic(EX,DZ1+.8,VZ1,.02,FOOT,{cols:C.LIME,d1:.3}); scaffold(face('z',VZ1),1.2,VX1,VE-1); }
  block(TX0,TX1,TZ0,TZ1,0,TH,m.slab); K.shaft(TH-.1,0); face('x',TX1).bx(SLOT[0],SLOT[1],SLOT[2],SLOT[3],.1,.36,m.black); block(TX0-.4,TX1+.4,TZ0-.4,TZ1+.4,TH,TH+HH,m.slab); { const CX=face('x',TX1+.4),CZ=face('z',TZ1+.4); brick(CX,TZ0-.3,TZ1+.3,TH+.05,TH+HH); brick(CZ,TX0-.3,TX1+.3,TH+.05,TH+HH); CX.bx(TZ0+.5,TZ1-.5,TH+1.5,TH+3.3,.05,.3,m.black); CZ.bx(TX0+.5,TX1-.5,TH+1.5,TH+3.3,.05,.3,m.black); } C.roofframe({...RF.house,part:.4});
  block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); const FZ=face('z',SZ1), P=[-17,-13.8,-10.6,-4.6,-2.0].map(s=>[s,2.7]); brick(FZ,SX0+.05,SX1-.05,.1,SE-.1,{bands:[1.9,6.35],holes:C.archholes(P,1.8,2.6)}); K.arches(FZ,P,1.8,2.6,{rise:.6,glass:0}); brick(face('x',SX1),SZ0+.05,SZ1-.05,.1,SE-.1,{holes:[[SZ0+1.4,SZ1-1.4,0,5.5]]}); face('x',SX1).bx(SZ0+1.4,SZ1-1.4,.1,5.5,0,.06,m.black); C.roofframe({...RF.shop(),wood:0,part:.7});
  piece(H,K,'b3'); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 1: vault blown off down to bent ribs with scraps of sheet, walls ragged, tower snapped, stack across the shop, the gantry down and the half-built gun dropped
destroyed1(H){
  const {m,block,face,rubble,scorch,trim}=H, K=kit(H), {C,flip,wreck,RF}=K, S=[-17,-13.8,-10.6,-4.6,-2.0].map(s=>[s,2.7]), W1=WINX.map(s=>[s,9.05]);
  scorch(VX0,PX1,TZ0,SZ1); K.ribs([-14,-6,2],[[70,62,56],[58,52,48]],.72); C.sheetfall(VX0+1,VX1-1,VZ0+1,VZ1-1,22,C.ZINC,3.2);
  wreck(face('z',VZ1),VX0,VX1,s=>12.6-Math.abs(s+9)*.42,{holes:C.archholes(W1.slice(0,4),2,3)}); wreck(flip(face('z',VZ0+.4)),VX0,VX1,s=>11); wreck(flip(face('x',VX0+.4)),VZ0,VZ1,s=>13.5); wreck(face('x',VX1),VZ0,VZ1,s=>s<VC?11-Math.abs(s+4)*.6:8,{holes:[[DZ0-.6,DZ1+.6,0,DH]]});
  trim(face('z',VZ1),VX0+.2,-15,8.5,.3); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,3.8,150,{ember:.1});
  block(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,0,15,m.rub); wreck(face('x',TX1),TZ0,TZ1,s=>19+Math.sin(s*1.3)*2.4,{holes:[[SLOT[0],SLOT[1],SLOT[2],30]]}); face('x',TX1).bx(SLOT[0],SLOT[1],SLOT[2],15,-.5,-.3,m.black); wreck(face('z',TZ1),TX0,TX1,s=>18-Math.abs(s+2)*.8); wreck(flip(face('x',TX0)),TZ0,TZ1,s=>21.5); wreck(flip(face('z',TZ0)),TX0,TX1,s=>20.5);
  wreck(face('z',SZ1),SX0,SX1,s=>6.4-Math.abs(s+12)*.12,{holes:C.archholes(S,1.8,2.6)}); wreck(face('x',SX1),SZ0,SZ1,s=>4.4,{holes:[[SZ0+1.4,SZ1-1.4,0,9]]}); C.brokenroof({...RF.shop(),A:[SX0,SE-1.4,SZ1-.1],B:[SX1,SE-1.4,SZ1-.1],C:[SX1,SE+.4,SZ0+.4],D:[SX0,SE+.4,SZ0+.4],keep:.42}); rubble(SX0+.5,SX1-.5,SZ0+.5,SZ1-.5,2.4,70,{ember:.1});
  C.bstack(TX0-1.4,TZ0+2.2,12,1.1,{part:'broken'}); K.fallen([TX0-2.6,1.6,TZ0+4],[TX0-11.5,.94,TZ0+3],.95);
  piece(H,K,'d1');
},

// 2: low heap; the tower stump and the barrel lying in the rubble are what is left
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bg,BURNT}=H, K=kit(H), {C,flip,wreck}=K, cols=[...BURNT,[138,130,114],[108,102,90],[126,78,56]];
  scorch(VX0,PX1,TZ0,SZ1); rubble(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,2.2,190,{cols}); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,1.6,80,{cols}); wreck(flip(face('z',VZ0+.4)),VX0,VX1,s=>2.2); wreck(flip(face('x',VX0+.4)),VZ0,VZ1,s=>2.4); C.sheetfall(VX0+1,VX1-1,VZ0+1,VZ1-1,16,C.ZINC,1.4);
  block(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,0,4.5,m.rub); wreck(face('x',TX1),TZ0,TZ1,s=>6+Math.sin(s)*1.2); wreck(face('z',TZ1),TX0,TX1,s=>5.6); wreck(flip(face('x',TX0)),TZ0,TZ1,s=>6); rubble(TX0-1,TX1+1,TZ0-1,TZ1+1,2.4,50,{cols}); K.fallen([TX0-3,1.0,TZ0+4],[TX0-11.5,1.0,TZ0+3],.9);
  block(PX0,PX1,PZ0,PZ1,0,.3,m.rub); const L=[]; L.push([bg([GX-1.2,.75,GZ+1.8],[GX+1.9,.6,GZ-7.0],.42,.32,12),[70,76,68]],[bg([GX+1.9,.6,GZ-7.0],[GX+2.4,.58,GZ-8.4],.5,.5,12),[56,58,54]],[bg([GX-1.4,.85,GZ+2.4],[GX-1.1,.8,GZ+1.6],.55,.55,12),[60,60,58]]); mesh(L); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,1.4,55,{cols});
}});

// The gun on the assembly pad: a towed howitzer along z, muzzle toward -z. st: b2 stands only, b3 bare carriage under
// the gantry, full: barrel hanging from the hoist over the cradle (group 'hoist', chain 'chain'), d1 knocked down.
function piece(H,K,st){ const {m,add,bx,mesh,bb,bg,at,cy,GEO,group,shade,pick,PRIMER,YEL,THREE,c8,wheel,block}=H;
  const OL=[96,116,72], OD=[76,96,58], DK=[52,58,62], ST=[150,156,160], burnt=st==='d1', q=c=>burnt?shade([74,70,66],.15):shade(c,.08);
  block(PX0,PX1,PZ0,PZ1,0,burnt?.3:.4,burnt?m.rub:m.slab); const y0=burnt?.3:.4, Yt=y0;
  if(!burnt){ const L=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(L,PX0+i*(PX1-PX0)/5+.04,PX0+(i+1)*(PX1-PX0)/5-.04,y0,y0+.1,PZ0+j*(PZ1-PZ0)/6+.04,PZ0+(j+1)*(PZ1-PZ0)/6-.04,shade([166,164,158],.15)); 
    // painted bay lines and hazard corners
    [[PX0+.4,PZ0+.4],[PX1-.4,PZ0+.4],[PX1-.4,PZ1-.4],[PX0+.4,PZ1-.4]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,y0+.1,y0+.14,z-.06,z+.06,YEL); bb(L,x-.06,x+.06,y0+.1,y0+.14,z-.3,z+.3,YEL); }); mesh(L); }
  const n0=H.root.children.length; core();
  // everything of the gun is drawn at real size, then scaled up about its centre on the pad
  { const r=H.root, k=r.children.slice(n0), g=new THREE.Group(); g.position.set(GX,Yt,GZ); g.scale.setScalar(GK); k.forEach(o=>{ r.remove(o); o.position.x-=GX; o.position.y-=Yt; o.position.z-=GZ; o.userData.y0=o.position.y; g.add(o); }); r.add(g); }
  finish();
  // two-disc muzzle brake: dark core between two thick collars, two side cheeks
  function slots(B,x,y,z,c=[88,106,66]){ const l=1.5; B.push([at(cy(.24,.24,l,14),x,y,z-l/2,PI/2,0,0),[22,22,20]]); [[.06,.4,.2],[.72,.52,.3],[1.4,.52,.3]].forEach(([o,r0,t])=>B.push([at(cy(r0,r0,t,16),x,y,z-o-t/2,PI/2,0,0),c.map(v=>v*1.08)])); [1,-1].forEach(a=>B.push([at(GEO(.14,.36,l-.2),x+a*.38,y,z-l/2-.1),c])); B.push([at(cy(.2,.2,.06,12),x,y,z-1.72,PI/2,0,0),[12,12,12]]); }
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
    bb(S,-.5,.5,CY-SY-.55,CY-SY-.05,-3.6,1.2,q(DK)); [-.32,.32].forEach(o=>S.push([at(cy(.17,.17,4.0,10),o,CY-SY+.12,-1.4,PI/2,0,0),burnt?q(ST):[196,200,198]]));
    if(!burnt) [-1,1].forEach(s=>S.push([at(GEO(.95,1.5,.09),s*1.28,CY-SY-.35,-1.25,-.22,s*.12,0),q(OL)],[at(GEO(.8,.1,.12),s*1.28,CY-SY+.1,-1.4,-.22,s*.12,0),q(OD)]));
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
    const z0=GZ+1.6, z1=GZ-5.6, BS=[104,124,80], RIM=[70,86,54], ST2=[176,182,184]; B.push([at(cy(.34,.38,z0-z1-.6,18),GX,BY,(z0+z1)/2-.3,PI/2,0,0),BS]); for(let k=0;k<3;k++) B.push([at(cy(.42,.42,.22,18),GX,BY,GZ-.6-k*1.0,PI/2,0,0),RIM]);
    B.push([at(cy(.6,.6,.8,18),GX,BY,z0-.4,PI/2,0,0),ST2],[at(cy(.32,.32,.08,14),GX,BY,z0+.02,PI/2,0,0),[18,18,18]],[at(cy(.36,.36,.16,16),GX,BY,z1+.05,PI/2,0,0),RIM]); slots(B,GX,BY,z1);
    B.push([at(cy(.43,.43,.14,18),GX,BY,GZ-4.6,PI/2,0,0),[232,228,214]]); // white paint ring near the muzzle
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
    { const px=PX1-1.9,pz=PZ1-5.0; bb(P,px-1.4,px+1.4,Yt,Yt+.25,pz-.9,pz+.9,[150,120,84]); bb(P,px-1.2,px,Yt+.25,Yt+.8,pz-.6,pz+.6,q(ST)); bb(P,px-1.0,px-.2,Yt+.8,Yt+1.0,pz-.4,pz+.4,q(DK)); bb(P,px+.3,px+1.1,Yt+.25,Yt+.85,pz-.5,pz+.5,q(ST)); }
    // floodlight mast on the far corner, cable reel to the hoist
    if(!burnt){ P.push([bg([PX1-.6,0,PZ0-.6],[PX1-.6,10,PZ0-.6],.17,.11,8),[196,204,208]]); bb(P,PX1-.95,PX1-.25,0,.35,PZ0-.95,PZ0-.25,[180,180,174]); bb(P,PX1-.85,PX1-.25,9.9,10.4,PZ0-1.45,PZ0+.25,[60,68,74]); }
    mesh(P); if(!burnt){ const Q=[]; bb(Q,PX1-.95,PX1-.85,9.98,10.32,PZ0-1.35,PZ0+.15,[255,240,200]); mesh(Q,m.sign); } }
}
}
