// German artillery factory (de-works), 4 × 4 tiles: the same plan as `works`. Kept: the long boring hall with its barrel door, the tall
// heat-treatment tower with a barrel hanging in a glazed slot under the crane house, the furnace annex, the low shell shop, the stack, and in the sun
// the assembly pad with a howitzer under a yellow gantry hoist (the hoist moves).
// German: an old gun works of the north. Boring hall in dark clinker with a tall stepped gable, cream blind arches and the yellow board GESCHÜTZBAU,
// a steep roof of anthracite pantiles with small dormers; the shell shop in buff brick with a row of tall arched windows; the tower in clinker with
// cream niches, a glazed crane house in black steel under a pointed tiled roof, one tall round clinker stack.
{
// ---------- every number (metres) ----------
const VX0=-20, VX1=6, VZ0=-6, VZ1=8, VE=12.6, VR=7.6, VC=(VZ0+VZ1)/2, VG=15.5, VT=24.8;     // boring hall: box, eave, rise, middle, foot and top of its stepped gable
const DZ0=VC-3.4, DZ1=VC+3.4, DH=8.6;                                             // barrel door in the +X end
const TX0=-6, TX1=2, TZ0=-15, TZ1=-7, TH=31;                                      // heat-treatment tower
const SX0=-19, SX1=-.5, SZ0=VZ1, SZ1=15.5, SE=8.5;                                // shell shop
const PX0=7.0, PX1=20.0, PZ0=-9.0, PZ1=9.6;                                       // assembly pad
const GK=1.6, GX=13.5, GZ=.8, SY=1.4, CY=3.4, BY=4.5, DROP=.6, GAX=3.4, GBY=8.2;  // gun: drawn at 1.6 x real size about its centre, saddle bottom, cradle top, barrel axis, hoist travel, gantry half span, gantry beam
const DK=[48,52,56], LT=[255,226,160], BUFF=[[222,188,132],[210,176,120],[232,200,148],[200,166,112]];

registerBuilding({ id:'de-works', name:'German Artillery Factory', role:'Builds artillery · 4 × 4 tiles', dist:116, ty:14, seed:147,
// in the game the gantry hoist lowers the barrel toward the cradle and lifts it again, the chain paying out with it
anim:{ frames:16, fps:5, run(root,t){ const d=DROP*(1-Math.cos(2*Math.PI*t))/2, h=root.getObjectByName('hoist'), c=root.getObjectByName('chain'); if(!h) return; h.position.y=h.userData.y0-d; c.scale.y=c.userData.len+d; } },

build(H){
  const C=DE(H), {flip}=C, {THREE,add,m,cy,bg,bb,bx,shade,pick,face,trim,hazard,shutter,unit,mesh,block,flat,YEL,drum,rounds,tufts}=H, L=[], Q=[], W=[214,220,222], GR=C.QUADER[2];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); }, KL=C.KLINKER;
  const bar=(a,b,r,mt)=>add(bg(a,b,r,r,8),mt);

  // ---------- boring hall: clinker, stepped gable to the sun, steep pantile roof with dormers ----------
  { block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); const FZ=face('z',VZ1), NZ=flip(face('z',VZ0)), EX=face('x',VX1), WX=flip(face('x',VX0)), RF={kind:'gable',mat:'pfanne',x0:VX0,x1:VX1-.85,z0:VZ0,z1:VZ1,y:VE,h:VR,over:.5,overl:0,verge:0,gable:'klinker',ends:[-1],ax:'x'};
    const P=C.spread(VX0+.6,VX1-.6,9).map(s=>[s,10.6]); C.fenster(FZ,P,1.5,2.2,{rahmen:C.ZIEGEL[2],style:'seg',k:1}); C.wall(FZ,VX0,VX1,.02,VE-.05,'klinker',{holes:C.holes(P,1.5,2.2)}); C.bogenfries(FZ,VX0,VX1,VE-.1,{h:.8,w:1,q:KL[2],q2:C.CREMEF[1]}); const PN=C.spread(VX0+.6,-7,5).map(s=>[s,8]); C.fenster(NZ,PN,1.6,4,{rahmen:C.ZIEGEL[2],style:'seg'}); C.wall(NZ,VX0,VX1,.02,VE-.05,'klinker',{bands:[4.2],holes:C.holes(PN,1.6,4)}); C.wall(WX,VZ0,VZ1,.02,VE-.05,'klinker',{bands:[4.2,8.4]});
    C.seamroof(RF); C.gauben(RF,'z+',[-17,-12.6,-8.2,-3.8,.6],{t:.14,w:2.1,h:1.35}); C.gauben(RF,'z+',[-14.8,-10.4,-6,-1.6],{t:.55,w:1.7,h:.9,kind:'fleder'}); C.gauben(RF,'z-',[-17,-12.6,-8.6],{t:.14,w:2.1,h:1.35});
    // gable end: striped barrel door under a flat brick arch, the board, steps with cream blind arches
    const hs=[[DZ0-.7,DZ1+.7,0,DH+.7]]; C.wall(EX,VZ0,VZ1,.02,1.2,'tuff',{h:.55,holes:hs}); block(VX1-.8,VX1,VZ0,VZ1,VE,VG,m.slab); C.wall(flip(face('x',VX1-.8)),VZ0,VZ1,VE,VG,'klinker',{}); [face('z',VZ1),flip(face('z',VZ0))].forEach(F=>C.wall(F,VX1-.8,VX1,VE,VG,'klinker',{})); C.wall(EX,VZ0,VZ1,1.2,VG,'klinker',{bands:[4.6],holes:hs}); C.giebel(EX,VZ0,VZ1,VG,VT,{n:4,win:1.5}); shutter(EX,DZ0,DZ1,.1,DH,C.MOOS); hazard(EX,DZ0-.6,DZ0,0,DH+.1,0,.6,1); hazard(EX,DZ1,DZ1+.6,0,DH+.1,0,.6,1); EX.bx(DZ0-.9,DZ1+.9,DH,DH+.6,0,.95,m.steel); C.blenden(EX,[[VC-5.6,3.2],[VC+5.6,3.2]],1.5,4.6);
    C.hsign(EX,VC+.35,14.05,'GESCHÜTZBAU',{size:1.08,pad:.4}); trim(EX,VZ0,VZ1,11.6,.42); [DZ0-1.5,DZ1+1.5].forEach(s=>lampAt(EX,s,8.7)); }

  // ---------- heat-treatment tower: clinker shaft, glazed slot with the barrel, crane house in steel and glass under a pointed roof ----------
  { const slot=[TZ0+1.9,TZ1-2.5,4.5,TH-2.6], RX=TX1-1.8, zc=(slot[0]+slot[1])/2, FX=face('x',TX1), FZ=face('z',TZ1), B=flip(face('x',TX0)), N=flip(face('z',TZ0));
    block(TX0,RX,TZ0,TZ1,0,TH,m.slab); block(RX,TX1,TZ0,slot[0],0,TH,m.slab); block(RX,TX1,slot[1],TZ1,0,TH,m.slab); block(RX,TX1,slot[0],slot[1],0,slot[2],m.slab); block(RX,TX1,slot[0],slot[1],slot[3],TH,m.slab);
    bx(RX,RX+.2,slot[2],slot[3],slot[0],slot[1],m.inC); bx(RX,TX1,slot[2],slot[2]+.15,slot[0],slot[1],m.inC);
    const bands=[10.8,17,23.2]; C.wall(FX,TZ0,TZ1,.02,TH,'klinker',{bands,holes:[[slot[0]-.1,slot[1]+.1,slot[2]-.1,slot[3]+.1]]}); [[FZ,TX0,TX1],[B,TZ0,TZ1],[N,TX0,TX1]].forEach(([F,a,b],i)=>{ const c=(a+b)/2; C.wall(F,a,b,.02,TH,'klinker',{bands}); C.blenden(F,[-2.4,0,2.4].map(o=>[c+o,20.6]),1.5,7.6,{win:i?0:1.6}); if(i) C.blenden(F,[-2.4,0,2.4].map(o=>[c+o,9]),1.5,8.6); });
    { const G=[]; [slot[0],slot[1]].forEach(s=>FX.bb(G,s-.22,s+.22,slot[2],slot[3],0,.5,GR)); for(let i=0;i<=7;i++){ const y=slot[2]+(slot[3]-slot[2])*i/7; FX.bb(G,slot[0],slot[1],y-.1,y+.1,0,.4,i%7?C.STAHL:GR); } FX.bb(G,zc-.06,zc+.06,slot[2],slot[3],0,.3,C.STAHL); mesh(G); }
    C.blenden(FX,[[TZ1-1.2,11.8,4.6],[TZ1-1.2,18,4.6],[TZ1-1.2,24.2,4.6],[TZ1-1.2,5,5]],1.1,4.6,{});
    // the hanging barrel, glowing at its lower end where it leaves the furnace, on a two-fall hook
    add(cy(.5,.5,slot[3]-slot[2]-6,14),m.dark,TX1-.9,(slot[2]+slot[3])/2+1.4,zc); add(cy(.56,.6,2.4,14),m.flame,TX1-.9,slot[2]+2.9,zc); add(cy(.62,.62,.5,14),m.steel,TX1-.9,slot[3]-2.6,zc);
    [-.25,.25].forEach(o=>bar([TX1-.9,slot[3]-2.4,zc+o],[TX1-.9,slot[3]+.2,zc+o],.05,m.dark)); { const Q=[]; bb(Q,RX+.3,RX+.5,slot[2]+.3,slot[2]+1.4,slot[0]+.2,slot[1]-.2,[255,150,60]); for(let yy=slot[2]+5;yy<slot[3];yy+=6) bb(Q,RX+.2,RX+.6,yy,yy+.2,slot[0]+.3,slot[1]-.3,[255,236,190]); mesh(Q,m.sign); }
    // furnace annex at its foot
    { const x0=TX1,x1=VX1-.4,z0=TZ0+.6,z1=VZ0,h=6.4,AX=face('x',x1),an=[[z0+.9,z0+4.7,1.3,5.3]]; block(x0,x1,z0,z1,0,h,m.slab); const ff=flat(x0,x1,z0,z1,h,{p:.6}); C.wall(AX,z0,z1,.02,h,'klinker',{cols:BUFF,holes:an}); C.wall(flip(face('z',z0)),x0,x1,.02,h,'klinker',{cols:BUFF}); for(let i=0;i<7;i++) AX.bb(L,z0+1,z0+4.6,1.5+i*.53,1.8+i*.53,.1,.5,[150,156,158]); AX.bx(z0+.9,z0+4.7,1.3,5.3,0,.15,m.black); trim(AX,z0,z1,h-.2,.42); unit(x0+1.8,ff,z0+2,2.0,1.0,2.0,1); unit(x1-1.3,ff,z1-1.8,1.8,1.0,2.0,1); }
    // crane house
    const y=TH, a0=TX0-.6, a1=TX1+.6, b0=TZ0-.6, b1=TZ1+.6; block(a0,a1,b0,b1,y,y+4.2,m.slab); [[face('x',a1),b0,b1],[face('z',b1),a0,a1],[flip(face('x',a0)),b0,b1],[flip(face('z',b0)),a0,a1]].forEach(([F,a,b],i)=>{ C.stahlfach(F,a,b,y+.95,y+4.15,{nx:4,ny:1,cell:()=>'g',warm:.25}); C.bogenfries(C.off(F,-.35),a,b,y+.1,{h:1,w:1.05,d:.4,q:GR}); F.bb(L,a-.1,b+.1,y,y+.45,0,.3,GR); trim(F,a,b,y+.68,.4); });
    C.seamroof({kind:'tent',mat:'pfanne',x:(TX0+TX1)/2,z:(TZ0+TZ1)/2,r:7.0,y:y+4.2,h:6.4,n:4,finial:0}); C.knauf((TX0+TX1)/2,y+10.4,(TZ0+TZ1)/2,.9);
    { const L=[],zc=(TZ0+TZ1)/2-.6; bb(L,TX1-1,TX1+3.2,y+2.9,y+3.7,zc-.35,zc+.35,[222,160,38]); bb(L,TX1+2.2,TX1+3.0,y+2.2,y+2.9,zc-.5,zc+.5,[60,64,66]); [-.2,.2].forEach(o=>L.push([bg([TX1+2.6,y+2.2,zc+o],[TX1+2.6,y-3.2,zc+o],.05,.05,4),[40,40,40]])); bb(L,TX1+2.3,TX1+2.9,y-3.8,y-3.2,zc-.3,zc+.3,[222,160,38]); L.push([bg([TX1-1,y+3.7,zc],[TX1+3.2,y+3.7,zc],.08,.08,4),[30,28,26]]); mesh(L); }
    C.schlot(TX0-1.5,TZ0+2.2,TH+8,1.15,{}); [8,16,24,TH-1].forEach(yy=>bb(L,TX0-1.2,TX0,yy,yy+.3,TZ0+2,TZ0+2.4,C.STAHL)); }

  // ---------- shell shop: buff brick, tall arched windows between piers, solar rows ----------
  { block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); const yy=flat(SX0,SX1,SZ0,SZ1,SE,{p:.8}), FZ=face('z',SZ1), FX=face('x',SX1), WX=flip(face('x',SX0)), S=[-17.2,-14.2,-11.2,-5.2,-2.4], A=S.map(s=>[s,1.5]), D=[[-9.5,-6.9,0,3.2]], U=[[-8.2,5.6]], o={cols:BUFF,len:.9,h:.42};
    C.archwins(FZ,A,2.0,5.4,{warm:.3,nx:3,ny:5,cols:KL,ring:KL}); C.fenster(FZ,U,1.9,1.9,{rahmen:KL[2],style:'seg',warm:.5}); C.wall(FZ,SX0,SX1,.02,1.1,'klinker',{holes:D}); C.wall(FZ,SX0,SX1,1.1,SE,'klinker',{...o,holes:[...D,...C.archholes(A,2.0,5.4),...C.holes(U,1.9,1.9)]}); C.doors(FZ,-8.2,1.9,2.9,{q:C.TANNE}); FZ.bb(L,-9.7,-6.7,3.25,3.45,0,1.5,DK);
    const dr=[[SZ0+.7,SZ1-.7,0,6]]; C.wall(FX,SZ0,SZ1,.02,SE,'klinker',{...o,holes:dr}); C.wall(WX,SZ0,SZ1,.02,SE,'klinker',o); shutter(FX,SZ0+1.4,SZ1-1.4,.1,5.4,C.MOOS); hazard(FX,SZ0+.8,SZ0+1.4,0,5.5,0,.55,1); hazard(FX,SZ1-1.4,SZ1-.8,0,5.5,0,.55,1); FX.bx(SZ0+.6,SZ1-.6,5.4,6.0,0,.9,m.steel); [[FZ,SX0,SX1],[FX,SZ0,SZ1]].forEach(([F,a,b])=>{ C.bogenfries(F,a,b,SE+.1,{h:.7,w:.9,q:KL[2]}); trim(F,a,b,SE+.45,.45); });
    C.pvreihen(SX0+.9,SX1-1,SZ0+1.2,SZ1-.9,yy,{step:2.4,d:1.6,w:1.2}); [-9.8,-6.6].forEach(s=>lampAt(FZ,s,4.0)); }

  // ---------- assembly pad: a towed howitzer being put together under a gantry hoist ----------
  piece(H);

  // ---------- finish: downpipes, shells, drums ----------
  C.downpipe(face('z',VZ1),[VX1-.9],.1,VE-.4,{q:[92,98,102]}); C.downpipe(face('z',SZ1),[SX0+.3],.1,SE-.4,{q:[92,98,102]});
  const P=[]; rounds(P,SX1+2.4,SZ1-1.6); rounds(P,SX1+4.8,SZ1-1.6,1.2); drum(P,PX0+.8,PZ0-.9,C.MOOS); drum(P,PX0+2.0,PZ0-.8,[168,60,40]); drum(P,SX1+1.2,SZ1-.8,YEL); mesh(P); mesh(L); mesh(Q,m.sign);
  tufts([[VX0-.6,VZ1+.4],[PX1+.4,PZ0-.6],[TX0-1,TZ1+1],[SX0-.4,SZ1+.4]]);
} });

// the pad: carriage on jack stands, trails on trestles, the barrel hanging from the hoist
function piece(H){ const {m,add,bx,mesh,bb,bg,at,cy,GEO,group,shade,pick,PRIMER,YEL,THREE,PI,wheel,block}=H;
  const OL=[104,116,76], OD=[86,96,62], DK=[52,58,62], ST=[150,156,160], q=c=>shade(c,.08), y0=.4, Yt=y0;
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab);
  { const L=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(L,PX0+i*(PX1-PX0)/5+.04,PX0+(i+1)*(PX1-PX0)/5-.04,y0,y0+.1,PZ0+j*(PZ1-PZ0)/6+.04,PZ0+(j+1)*(PZ1-PZ0)/6-.04,shade([166,164,158],.15)); 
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
  // saddle (lower carriage) on jacks, bare axle stubs with hubs: the wheels are off
  const S=[]; [-.9,.9].forEach(o=>[GZ-.8,GZ+.6].forEach(z=>jack(GX+o,z,SY-Yt)));
  bb(S,-1.25,1.25,0,.8,-1.2,1.0,q(OL)); bb(S,-1.32,1.32,.8,.95,-1.3,1.1,q(OD)); bb(S,-.7,.7,-.25,0,-.6,.4,q(DK));
  [-1,1].forEach(s=>{ S.push([at(cy(.16,.16,.75,10),s*1.62,-.2,-.1,0,0,PI/2),q(ST)],[at(cy(.42,.42,.16,14),s*2.02,-.2,-.1,0,0,PI/2),q(DK)]); for(let k=0;k<6;k++){ const a=k/6*2*PI; S.push([at(cy(.05,.05,.1,6),s*2.12,-.2+Math.sin(a)*.28,-.1+Math.cos(a)*.28,0,0,PI/2),q(ST)]); } });
  // split trails toward +z: one painted, one still in red primer
  [-1,1].forEach(s=>{ const c=s<0?OL:PRIMER[0]; S.push([bg([s*.8,.5,.9],[s*2.1,-.1,4.6],.3,.24,4),q(c)]); S.push([at(GEO(.9,.7,.12),s*2.15,-.3,4.95),q(DK)]); });
  { [-2.02,2.02].forEach(o=>trestle(GX+o,tz,.62)); mesh(L); }
  // cheeks and cradle with recoil cylinders
  { [-1,1].forEach(s=>bb(S,s*.62-.12,s*.62+.12,.95,CY-SY+.2,-1.0,.7,q(OD))); [-1,1].forEach(s=>S.push([at(cy(.3,.3,.3,12),s*.8,CY-SY-.25,-.3,0,0,PI/2),q(DK)]));
    bb(S,-.5,.5,CY-SY-.55,CY-SY-.05,-3.6,1.2,q(DK)); [-.32,.32].forEach(o=>S.push([at(cy(.17,.17,4.0,10),o,CY-SY+.12,-1.4,PI/2,0,0),[214,218,216]]));
    // elevating gear quadrant on the left cheek
    S.push([at(cy(.7,.7,.1,16,1),-.78,CY-SY-.6,-.1,0,0,PI/2),q(DK)]); }
  const sg=mesh(S); sg.position.set(GX,SY,GZ);
  // the gantry: two A-frame legs on castors, a yellow box beam with a team band, a trolley and chain hoist
  const gz=GZ-2.3, G=[];
  { [-1,1].forEach(s=>{ const x=GX+s*GAX; [-1.5,1.5].forEach(o=>G.push([bg([x,Yt+.5,gz+o],[x,GBY-.2,gz],.17,.17,6),YEL])); bb(G,x-.25,x+.25,Yt+.35,Yt+.6,gz-1.8,gz+1.8,YEL); [-1.6,1.6].forEach(o=>G.push([at(cy(.18,.18,.16,10),x,Yt+.2,gz+o,PI/2,0,0),DK])); G.push([bg([x,Yt+2.8,gz-1.0],[x,Yt+2.8,gz+1.0],.06,.06,4),YEL]); });
    bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.2,GBY+.5,gz-.3,gz+.3,YEL); bb(G,GX-GAX-.6,GX+GAX+.6,GBY+.5,GBY+.62,gz-.36,gz+.36,shade(YEL,.05)); bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.32,GBY-.2,gz-.36,gz+.36,shade(YEL,.05));
    for(let i=0;i<5;i++){ const x=GX-GAX+.4+i*(2*GAX-.8)/4; [-1,1].forEach(o=>bb(G,x-.05,x+.05,GBY-.2,GBY+.5,gz+o*.31-.03,gz+o*.31+.03,shade(YEL,.12))); }
    // trolley and chain hoist body
    bb(G,GX-.6,GX+.6,GBY-.45,GBY-.2,gz-.5,gz+.5,DK); bb(G,GX-.4,GX+.4,GBY-1.3,GBY-.45,gz-.42,gz+.42,[208,150,40]); bb(G,GX+.4,GX+.75,GBY-1.1,GBY-.6,gz-.25,gz+.25,DK);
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
  }
  }
  function finish(){ const P=[]; 
    // wheels off and stacked, muzzle brake and breech block on a pallet
    wheel(P,PX1-1.6,PZ1-1.6,2);
    { const px=PX1-1.9,pz=PZ1-5.0; bb(P,px-1.4,px+1.4,Yt,Yt+.25,pz-.9,pz+.9,[150,120,84]); bb(P,px-1.2,px,Yt+.25,Yt+.95,pz-.7,pz+.7,q(OD)); [-.5,.5].forEach(o=>bb(P,px-1.05,px-.15,Yt+.4,Yt+.8,pz+o-.12,pz+o+.12,q(DK))); bb(P,px+.3,px+1.1,Yt+.25,Yt+.85,pz-.5,pz+.5,q(ST)); }
    // floodlight mast on the far corner, cable reel to the hoist
    { P.push([bg([PX1-.6,0,PZ0-.6],[PX1-.6,10,PZ0-.6],.17,.11,8),[196,204,208]]); bb(P,PX1-.95,PX1-.25,0,.35,PZ0-.95,PZ0-.25,[180,180,174]); bb(P,PX1-.85,PX1-.25,9.9,10.4,PZ0-1.45,PZ0+.25,[60,68,74]); }
    mesh(P); { const Q=[]; bb(Q,PX1-.95,PX1-.85,9.98,10.32,PZ0-1.35,PZ0+.15,[255,240,200]); mesh(Q,m.sign); } }
}
}
