// British artillery factory (gb-works), 4 × 4 tiles, finished building only: the same plan as `works`. Kept: the long boring hall with its barrel door in the sun, the tall
// heat-treatment tower with a barrel hanging in its slot, the low shell shop, the assembly pad with the howitzer under the yellow gantry (groups `hoist` and `chain`).
// British: an arsenal gun foundry. Yellow London brick with round white-ringed arches, pedimented gables with coping under slate, and an eight-sided shot tower
// with a battlemented head.
{
const VX0=-20, VX1=6, VZ0=-6, VZ1=8, VE=13, VR=7;          // boring hall: box, eaves, vault rise
const VC=(VZ0+VZ1)/2, VHW=(VZ1-VZ0)/2+.4;                  // hall centre line and vault half span
const DZ0=VC-3.4, DZ1=VC+3.4, DH=9;                         // barrel door in the +X end
const TX0=-6, TX1=2, TZ0=-15, TZ1=-7, TH=32;                // heat-treatment tower
const SX0=-19, SX1=-.5, SZ0=VZ1, SZ1=15.5, SE=8.5;          // shell shop
const PX0=7.0, PX1=20.0, PZ0=-9.0, PZ1=9.6;                   // assembly pad
const GK=1.6, GX=13.5, GZ=.8, SY=1.4, CY=3.4, BY=4.5, DROP=.6, GAX=3.4, GBY=8.2;   // gun: drawn at 1.6 x real size about its centre, saddle bottom, cradle top, barrel axis (raised), hoist travel, gantry half span, gantry beam
const RIBX=[-18,-14,-10,-6,-2,2,5.6];                         // vault rib positions

registerBuilding({ id:'gb-works', name:'British Artillery Factory', role:'Builds artillery · 4 × 4 tiles', dist:116, ty:14, seed:147,
anim:{ frames:16, fps:5, run(root,t){ const d=DROP*(1-Math.cos(2*Math.PI*t))/2, h=root.getObjectByName('hoist'), c=root.getObjectByName('chain'); if(!h) return; h.position.y=h.userData.y0-d; c.scale.y=c.userData.len+d; } },

build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,hazard,shutter,unit,mesh,GEO,block,YEL,BLU,RED,drum,rounds,tufts}=H;
  const W=C.PORT[2], DK=[52,60,66], LT=[255,226,160], L=[],Q=[], ST={cols:C.STOCK,ring:C.PORT};
  const lamp=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  const pier=(F,S,y0,y1,w=1)=>S.forEach(s=>{ C.wall(F,s-w/2,s+w/2,y0,y1,'stock',{len:.95,d0:.05,d1:.5}); F.bb(L,s-w/2-.12,s+w/2+.12,y1-.05,y1+.3,0,.68,shade(W,.06)); });

  // ---------- boring hall: round-arched walls, slate roof with a glazed ridge lantern, pedimented gable to the sun ----------
  { block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); const FZ=face('z',VZ1), NZ=flip(face('z',VZ0)), EX=face('x',VX1), WX=flip(face('x',VX0)), S=RIBX.slice(0,-1).map((x,i)=>(x+RIBX[i+1])/2);
    const P=S.map(s=>[s,SE+.5]), P2=[[2.6,2.2]]; C.archwins(FZ,P,2.3,3.4,ST); C.archwins(FZ,P2,2.3,4.6,ST); C.wall(FZ,VX0,VX1,0,VE,'stock',{holes:[...C.archholes(P,2.3,3.4),...C.archholes(P2,2.3,4.6)]}); const PN=S.map(s=>[s,2.4]); C.archwins(NZ,PN,2.3,8,ST); C.wall(NZ,VX0,VX1,0,VE,'stock',{holes:C.archholes(PN,2.3,8)});
    const PW=[-2.6,1,4.6].map(s=>[s,2.4]); C.archwins(WX,PW,2.2,7.6,ST); C.wall(WX,VZ0,VZ1,0,VE,'stock',{holes:C.archholes(PW,2.2,7.6)}); pier(FZ,RIBX,SE,VE-.7); pier(NZ,RIBX,0,VE-.7); [FZ,NZ].forEach(F=>C.cornice(F,VX0,VX1,VE,{h:.7,d:.55,bs:.9}));
    // sunlit end: the barrel door under a round arch
    const hr=5.9,hw=DZ1-VC,arch=o=>hr+(DH-hr+.5)*Math.sqrt(Math.max(0,1-(o/hw)**2)); shutter(EX,DZ0,DZ1,.1,hr,C.DGREEN); { const K=[],n=14; EX.bb(K,DZ0,DZ1,hr,DH+.5,0,.06,[14,16,18]); for(let i=0;i<n;i++){ const a=-hw+2*hw*i/n,b=a+2*hw/n,t=arch((a+b)/2); EX.bb(K,VC+a,VC+b,t,DH+1.1,0,.3,shade(pick(C.STOCK),.2)); if(i%2===0) EX.bb(K,VC+a+.05,VC+a+2*hw/n*2-.05,hr+.2,t,.06,.14,shade(pick(H.GLASS),.3)); EX.bar(K,[VC+a,arch(a)+.2],[VC+b,arch(b)+.2],.62,.6,shade(i%2?C.PORT[1]:C.PORT[2],.08)); } for(let i=1;i<7;i++){ const a=i/7*PI; EX.bar(K,[VC,hr],[VC-Math.cos(a)*hw,hr+Math.sin(a)*(DH-hr+.4)],.16,.3,C.IRONW); } EX.bb(K,DZ0-.3,DZ1+.3,hr-.1,hr+.25,0,.4,C.IRONW); mesh(K); }
    hazard(EX,DZ0-.6,DZ0,0,hr,0,.6,1); hazard(EX,DZ1,DZ1+.6,0,hr,0,.6,1);
    C.wall(EX,VZ0,VZ1,0,VE,'stock',{holes:[[DZ0-.6,DZ1+.6,0,DH+1]]}); pier(EX,[VZ0+.6,VZ1-.6],0,VE-.7,1.2); C.teamline(EX,VZ0+1.3,VZ1-1.3,VE-1.5,{h:.4,d:.36});
    { const X=VX1+.75,h=VZ1-VC+.1,y0=VE-.6,y1=VE+2.5; block(VX1-.9,X,VC-h,VC+h,y0,y1,m.slab); [[face('x',X),VC-h,VC+h],[face('z',VC+h),VX1-.9,X],[flip(face('z',VC-h)),VX1-.9,X],[flip(face('x',VX1-.9)),VC-h,VC+h]].forEach(([F,a,b])=>C.wall(F,a,b,y0,y1,'stock')); const K=[]; for(let i=0;i<8;i++) bb(K,VX1-1.1,X+.25,y1,y1+.35,VC-h-.2+i*(2*h+.4)/8+.02,VC-h-.2+(i+1)*(2*h+.4)/8-.02,shade(W,.06)); mesh(K); C.hsign(face('x',X),VC,VE+1.0,'GUN FOUNDRY',{size:1.26,pad:.4}); C.ovale(EX,[[VC,VE+4.3]],1.7,1.7,{q:W}); }
    const RF={x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VE,h:VR-.6,over:.3,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.STOCK}; C.seamroof(RF); [EX,WX].forEach((F,i)=>C.gablend(F,VC,VZ1-VZ0,VE,VR-.6,{over:.4,n:1,round:i*2.3}));
    // ridge lantern: white frame, small panes, slate cap
    const x0=VX0+3,x1=VX1-3.4,y=VE+VR-2.2; block(x0,x1,VC-1.5,VC+1.5,y,y+2.2,m.black); const G=[],K=[]; [[face('z',VC+1.5),x0,x1],[flip(face('z',VC-1.5)),x0,x1],[face('x',x1),VC-1.5,VC+1.5],[flip(face('x',x0)),VC-1.5,VC+1.5]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/1.2); for(let i=0;i<n;i++) F.bb(G,a+(b-a)*i/n+.08,a+(b-a)*(i+1)/n-.08,y+.5,y+2,.02,.1,shade(pick(C.GLASSC),.3)); for(let i=0;i<=n;i++) F.bb(K,a+(b-a)*i/n-.09,a+(b-a)*i/n+.09,y,y+2.1,0,.2,C.IRONW); F.bb(K,a-.1,b+.1,y+1.95,y+2.25,0,.3,C.IRONW); }); mesh(G,m.pane); mesh(K); C.seamroof({x0,x1,z0:VC-1.5,z1:VC+1.5,y:y+2.2,h:1.2,over:.4,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.STUC,band:0,fine:.8}); }

  // ---------- heat-treatment tower: eight-sided shot tower, white courses, the barrel in its glazed slot, battlemented head ----------
  { const x=(TX0+TX1)/2,z=(TZ0+TZ1)/2,R0=4.85,R1=4.45,H1=TH-1,ap=Math.cos(PI/8); C.ringwall(x,z,R0,R0,0,3,{n:8,kind:C.PORT,len:1.5,h:.75,v:.12}); C.ringwall(x,z,R0,R1,3,H1,{n:8,kind:'stock',bands:[8,8.5,14,14.5,20,20.5,26,26.5],len:1.05}); C.oct(x,z,5.05,H1,H1+4.6,{kind:'stock',cap:'cren',slits:0,band:1}); const K=[];
    for(let k=0;k<8;k++){ const a=k/8*2*PI; if(k!==2) [5,11,17,23].forEach(yy=>{ const q=(R0+(R1-R0)*(yy-3)/(H1-3))*ap+.1; K.push([at(GEO(1.5,3,.14),x+Math.sin(a)*q,yy+.6,z+Math.cos(a)*q,0,a,0),shade(C.PORT[1],.08)],[at(GEO(.95,2.4,.2),x+Math.sin(a)*q,yy+.6,z+Math.cos(a)*q,0,a,0),shade(pick(H.GLASS),.3)],[at(GEO(.1,2.4,.28),x+Math.sin(a)*q,yy+.6,z+Math.cos(a)*q,0,a,0),C.IRONW],[at(GEO(.95,.1,.28),x+Math.sin(a)*q,yy+.6,z+Math.cos(a)*q,0,a,0),C.IRONW]); }); const q=5.05*ap+.08; K.push([at(GEO(2.4,1.7,.12),x+Math.sin(a)*q,H1+2.1,z+Math.cos(a)*q,0,a,0),C.IRONW]); [-.55,.55].forEach(o=>K.push([at(GEO(.95,1.35,.2),x+Math.sin(a)*q+Math.cos(a)*o,H1+2.1,z+Math.cos(a)*q-Math.sin(a)*o,0,a,0),shade(pick(R()<.3?H.WARM:H.GLASS),.3)])); }
    [[.35,-.7],[.2,-1.1]].forEach(([e,o])=>K.push([at(cy(5.05+e-.3,R1+.1,.45,8),x,H1+o+.4,z,0,PI/8,0),shade(W,.06)]));
    // slot: white iron frame standing off the wall, the glowing barrel behind it
    const F=face('x',x+R0*ap),y0=8.6,y1=TH-3,p=x+R0*ap; F.bb(K,z-1.25,z+1.25,y0,y1,-1,.12,[20,20,22]); [-1.35,1.35].forEach(o=>F.bb(K,z+o-.2,z+o+.2,y0-.3,y1+.3,-1,1.25,C.IRONW)); for(let i=0;i<=8;i++){ const yy=y0+(y1-y0)*i/8; F.bb(K,z-1.4,z+1.4,yy-.12,yy+.12,1.0,1.25,C.IRONW); } F.bb(K,z-1.7,z+1.7,y1,y1+.6,-1,1.4,shade(W,.05)); F.bb(K,z-1.7,z+1.7,y0-.6,y0,-1,1.4,shade(W,.05));
    add(cy(.5,.5,y1-y0-5.5,14),m.dark,p+.55,(y0+y1)/2+1,z); add(cy(.56,.6,2.6,14),m.flame,p+.55,y0+2.6,z); add(cy(.62,.62,.5,14),m.steel,p+.55,y1-2,z); [-.25,.25].forEach(o=>bar([p+.55,y1-1.8,z+o],[p+.55,y1,z+o],.05,m.dark));
    // hoist beam at the head, warning light, whip
    const xb=x+5.05*ap; bb(K,xb-1,xb+2.6,H1+.35,H1+.95,z-2.0,z-1.4,[222,160,38]); [-.15,.15].forEach(o=>K.push([bg([xb+2.1,H1+.4,z-1.7+o],[xb+2.1,H1-4,z-1.7+o],.05,.05,4),[40,40,40]])); bb(K,xb+1.8,xb+2.4,H1-4.6,H1-4,z-2,z-1.4,[222,160,38]); K.push([bg([x,H1+4.6,z],[x,H1+9.5,z],.1,.05,6),[196,204,208]]); mesh(K); add(new THREE.SphereGeometry(.28,8,6),m.lamp,x,H1+9.6,z);
    C.millstack(TX0-2.6,TZ0+2.2,TH+5.5,1.9,{kind:'stock',taper:.8});
    // furnace annex at its foot
    const o={x0:TX1+.2,x1:VX1-.4,z0:TZ0+.6,z1:VZ0},A=face('x',o.x1),PA=[[-11.6,1],[-8.4,1]]; block(o.x0,o.x1,o.z0,o.z1,0,6.2,m.slab); C.archwins(A,PA,2.1,3.9,{...ST,warm:.7}); C.wall(A,o.z0,o.z1,0,6.2,'stock',{holes:C.archholes(PA,2.1,3.9)}); C.wall(flip(face('z',o.z0)),o.x0,o.x1,0,6.2,'stock'); C.leadroof(o,6.2,{par:{kind:'stock',w:.95,g:.65,h:.7,cap:W}}); }

  // ---------- shell shop: a row of three coped gables over round arches ----------
  { const E=SE-1.5,FZ=face('z',SZ1),FX=face('x',SX1),n=3,w=(SX1-SX0)/n; block(SX0,SX1,SZ0,SZ1,0,E,m.slab); const P=[-17.4,-14.6,-11.2,-5,-2.2].map(s=>[s,1.5]); C.archwins(FZ,P,1.9,4.2,{...ST,warm:.25}); C.fandoor(FZ,-8.2,{w:1.5,h:2.6,q:C.DGREEN}); C.wall(FZ,SX0,SX1,0,E,'stock',{holes:[...C.archholes(P,1.9,4.2),[-9.5,-6.9,0,4.4]]}); pier(FZ,[SX0+.4,SX0+w,SX0+2*w,SX1-.4],0,E-.4,.8);
    const c=(SZ0+SZ1)/2; shutter(FX,c-2.3,c+2.3,.1,4.8,C.DGREEN); hazard(FX,c-2.8,c-2.3,0,4.8,0,.55,1); hazard(FX,c+2.3,c+2.8,0,4.8,0,.55,1); FX.bb(L,c-3,c+3,4.8,5.5,0,.6,shade(W,.06)); C.wall(FX,SZ0,SZ1,0,E,'stock',{holes:[[c-2.8,c+2.8,0,5.4]]}); C.wall(flip(face('x',SX0)),SZ0,SZ1,0,E,'stock',{bands:[3.5]}); C.teamline(FX,SZ0,SZ1,E-.5,{h:.36}); C.teamline(FZ,SX0,SX1,E-.35,{h:.36,d:.56});
    for(let i=0;i<n;i++){ const x0=SX0+i*w,x1=x0+w; C.seamroof({x0:x0+.25,x1:x1-.25,z0:SZ0-.1,z1:SZ1,y:E,h:3,over:.25,kind:'gable',ax:'z',mat:'welsh',gable:'brick',gcols:C.STOCK,band:0}); C.gablend(FZ,(x0+x1)/2,w-.5,E,3,{over:.25,n:0,round:1.3}); } lamp(FZ,-9.9,4.9); }

  // ---------- assembly pad ----------
  piece(H,'full');
  [[VX1,VZ0-.0,VZ1]].forEach(([p])=>[DZ0-1.1,DZ1+1.1].forEach(s=>lamp(face('x',p),s,8.2)));
  { const P=[]; rounds(P,SX1+2.4,SZ1-1.6); rounds(P,SX1+4.8,SZ1-1.6,1.2); drum(P,PX0+.8,PZ0-.9,BLU); drum(P,PX0+2,PZ0-.8,RED); drum(P,SX1+1.2,SZ1-.8,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign); tufts([[VX0-.6,VZ1+.4],[PX1+.4,PZ0-.6],[TX0-1,TZ1+1],[SX0-.4,SZ1+.4]]);
  function R(){ return H.R(); }
  function bar(a,b,r,mt=m.steel){ add(bg(a,b,r,r,8),mt); }
} });

// The gun on the assembly pad: a towed howitzer along z, muzzle toward -z. st: b2 stands only, b3 bare carriage under
// the gantry, full: barrel hanging from the hoist over the cradle (group 'hoist', chain 'chain'), d1 knocked down.
function piece(H,st){ const {m,add,bx,mesh,bb,bg,at,cy,GEO,group,shade,pick,PRIMER,YEL,THREE,PI,c8,wheel,block}=H;
  const OL=[104,116,76], OD=[86,96,62], DK=[52,58,62], ST=[150,156,160], burnt=st==='d1', q=c=>burnt?shade([74,70,66],.15):shade(c,.08);
  block(PX0,PX1,PZ0,PZ1,0,burnt?.3:.4,burnt?m.rub:m.slab); const y0=burnt?.3:.4, Yt=y0;
  if(!burnt){ const L=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(L,PX0+i*(PX1-PX0)/5+.04,PX0+(i+1)*(PX1-PX0)/5-.04,y0,y0+.1,PZ0+j*(PZ1-PZ0)/6+.04,PZ0+(j+1)*(PZ1-PZ0)/6-.04,shade([166,164,158],.15)); 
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
