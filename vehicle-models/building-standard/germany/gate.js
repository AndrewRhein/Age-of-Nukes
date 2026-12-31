// German gates, 1 × 6 tiles, same plan as `gate`: `de-gate` (closed), `de-gate-open` (leaves run back into the towers), `de-wall-gate` and `de-wall-gate-open`
// (lighter gate between two piers in a concrete wall run). Kept: opening of the middle four tiles, solid end tiles, flat apron with its rail and hazard edges,
// heavy sliding leaves and their pockets, signal lights that go green, telescopic palisade, the concrete wall stubs, both faces alike.
// German: a Hanse town gate. Two round clinker towers with cream corbel arches and tall slate cones, a brick bridge between them with cream blind arches and a
// stepped gable in the middle, leaves in fir green. The lighter gate has square clinker piers with blind arches under pointed slate caps.
{
// ---------- every number (metres): the same as `gate` ----------
const GL=14.4, OP=9.6;                           // half length; half width of the opening (inner face of the towers)
const TX=2.05, TOE=.72, TB=6.2, CAPY=6.46;       // tower half depth, plinth top, top of the armoured base, top of its cap
const CB0=CAPY+.04, CBT=9.35, CX=TX-.3;          // guard cab: floor, roof, half depth
const CZ0=OP+.25, CZ1=GL-.72;                    // guard cab z range (on the +z tower)
const SILL=.1, LT=.15, LY0=.42, LY1=5.9, LL=9.6, LS=4.4; // sill height; leaf half thickness, bottom, top, length shut and length run back (telescoped)
const PY0=7.35, PY1=8.65, PXH=.55;               // portal truss: bottom and top chord heights, half depth
const ROWS=4, RY0=.8, RY1=6.1;                   // armour plate rows on the tower base (same as the reinforced wall)
// concrete wall parts (same profile as wall.js, so the wall gate joins a concrete wall run)
const WPB=.62, WCW=1.5, WPT=WPB+3*WCW, WCT=WPT+.2, WPOST=WPT+.44, WPX=.84, WPZ=.36, WPN=.3, WPLX=1.2, WCPX=.62, WCY=WCT+.5, WCR=.3, WCXO=.36;
const JZ0=9.6, JZ1=12, PL=5, PB=4.7, PO=4.75, JX=1.6, JH=7.3;          // wall gate: jamb pier z range, half depth, height (opening is |z| < 9.6); palisade section shut, second section start, section run back

const TZ=12, TR=1.95, SH=8.5, RR=2.12, RT=10.5;              // round tower: middle, radius, top of the shaft, radius and eave of the lookout
const BW=.75, BB=6.75, BT=9.2, GW=4.4, GTOP=13.9;             // bridge: half depth, underside, top; stepped gable: half width, top
const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg,face,CLAD,CONC,STEEL,GLASS,WARM,YEL}=H;
  const PLTx=[[120,128,132],[112,120,125],[128,135,138],[106,114,119],[124,131,134]], PILQ=[74,82,90], CAPQ=[88,96,104], DK=[52,58,62], GV=[176,184,188], WT=[222,226,226];
  const HZ=i=>i%2?[26,24,22]:[226,170,38], LAMP=[255,226,160];
  const S=()=>({c:[],t:[],k:[],g:[],p:[]});
  // box with its z range mirrored by sz (the -z tower is the +z tower mirrored; x is symmetric anyway)
  const B=(l,sz,x0,x1,y0,y1,z0,z1,q)=>bb(l,x0,x1,y0,y1,Math.min(sz*z0,sz*z1),Math.max(sz*z0,sz*z1),q);
  const B2=(l,sz,x0,x1,y0,y1,z0,z1,q)=>{ B(l,sz,x0,x1,y0,y1,z0,z1,q); B(l,sz,-x1,-x0,y0,y1,z0,z1,q); };
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const Fz=(z,dir)=>dir>0?face('z',z):flip(face('z',z)), Fx=(x,dir)=>dir>0?face('x',x):flip(face('x',x));
  const flush=s=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); if(s.p.length) mesh(s.p,m.pane); };

  // the pocket the leaf runs into: dark slot, guide rollers, kerb fenders and hazard stripes on the corners
  const pocket=(s,sz,{signal='red'}={})=>{ B(s.k,sz,-.3,.3,SILL,LY1+.25,OP-.03,OP+.02); for(const x of [-.36,.36]) B(s.c,sz,x-.06,x+.06,SILL,LY1+.3,OP-.08,OP+.02,GV);
    for(const y of [1.1,LY1-.2]) for(const x of [-.24,.24]){ B(s.c,sz,x-.07,x+.07,y-.17,y+.17,OP-.22,OP-.06,DK); }
    for(const x of [-1,1]){ for(let i=0;i<6;i++) B(s.c,sz,x>0?TX-.42:-TX-.12,x>0?TX+.12:-TX+.42,TOE+i*.48,TOE+(i+1)*.48,OP-.12,OP-.02,HZ(i));
      for(let i=0;i<3;i++) B(s.c,sz,x>0?TX-.7+i*.3:-TX+.4-i*.3,x>0?TX-.4+i*.3:-TX+.7-i*.3,0,.55,OP-.55,OP-.15,HZ(i)); }
    // signal heads either side of the slot on the inner face
    for(const x of [-1.2,1.2]){ B(s.c,sz,x-.2,x+.2,3.0,3.9,OP-.24,OP-.04,DK); B(s.g,sz,x-.12,x+.12,3.55,3.77,OP-.27,OP-.22,signal==='red'?[230,40,28]:[60,60,56]); B(s.g,sz,x-.12,x+.12,3.13,3.35,OP-.27,OP-.22,signal==='green'?[60,230,90]:[52,60,56]); B(s.c,sz,x-.24,x+.24,3.9,3.97,OP-.36,OP-.04,DK); } };
  // ---- heavy sliding leaf: steel frame, armour infill, hazard stripes on the bottom rail and the leading stile ----
  // runs from z = sz*a to sz*(a+LL); lead: which end meets the other leaf (the end nearer z = 0)
  const leaf=(s,sz,a,{plates=1,LL:LQ=LL}={})=>{ const LL=LQ,b=a+LL,cols=Math.round(LL/1.2),FR=[44,50,54],LP=[[50,88,66],[44,78,58],[56,96,72],[48,84,62]];
    B(s.c,sz,-LT,LT,LY0,LY0+.32,a,b,FR); B(s.c,sz,-LT,LT,LY1-.3,LY1,a,b,FR); B(s.c,sz,-LT,LT,LY0,LY1,a,a+.22,FR); B(s.c,sz,-LT,LT,LY0,LY1,b-.22,b,FR); B(s.c,sz,-LT+.03,LT-.03,LY0,LY1,a,b,[44,48,52]);
    for(const y of [2.3,4.1]) B(s.c,sz,-LT,LT,y-.1,y+.1,a,b,FR);
    const ys=[LY0+.32,2.2,2.4,4.0,4.2,LY1-.3]; if(plates) for(let r=0;r<3;r++) for(let i=0;i<cols;i++){ const z0=a+.22+i*(LL-.44)/cols,z1=z0+(LL-.44)/cols,q=shade(pick(LP),.16); B2(s.c,sz,LT-.02,LT+.05,ys[r*2]+.04,ys[r*2+1]-.04,z0+.04,z1-.04,q);
      for(const f of [.25,.75]) B2(s.c,sz,LT+.05,LT+.08,ys[r*2+1]-.2,ys[r*2+1]-.13,z0+(z1-z0)*f-.03,z0+(z1-z0)*f+.03,q.map(v=>v*.62)); }
    const n=Math.round(LL/.6); for(let i=0;i<n;i++) B2(s.c,sz,LT,LT+.04,LY0+.04,LY0+.28,a+i*LL/n,a+(i+1)*LL/n,HZ(i));
    for(let i=0;i<9;i++) B2(s.c,sz,LT,LT+.04,LY0+.32+i*(LY1-LY0-.62)/9,LY0+.32+(i+1)*(LY1-LY0-.62)/9,a+.02,a+.2,HZ(i));
    B2(s.k,sz,LT,LT+.03,LY1-.27,LY1-.03,a+.3,b-.3); B2(s.t,sz,LT+.02,LT+.05,LY1-.23,LY1-.07,a+.34,b-.34);
    for(const z of [a+.7,b-.7]){ s.c.push([at(new THREE.CylinderGeometry(.2,.2,.18,12),0,SILL+.2,sz*z,0,0,PI/2),[40,42,44]]); B(s.c,sz,-.12,.12,SILL+.2,LY0+.05,z-.25,z+.25,DK); } };

  // ---- sill: concrete apron in panels, ground rail into both pockets, painted hazard edges, road studs ----
  const sill=(s,op,{rail=1,paint=1}={})=>{ const n=8; for(let i=0;i<n;i++) for(const x of [-1,1]){ const za=-op+i*2*op/n,zb=za+2*op/n; bb(s.c,x>0?.03:-TX-.16,x>0?TX+.16:-.03,0,SILL,za+.03,zb-.03,shade([160,158,152],.08)); }
    if(rail){ bb(s.c,-.22,.22,SILL,SILL+.03,-op-.3,op+.3,[96,104,110]); bb(s.c,-.06,.06,SILL+.03,SILL+.13,-op-.3,op+.3,GV); }
    if(paint) for(const x of [-1,1]){ const m2=Math.round(2*op/.6); for(let i=0;i<m2;i++) bb(s.c,x>0?TX-.36:-TX+.06,x>0?TX-.06:-TX+.36,SILL,SILL+.02,-op+i*2*op/m2,-op+(i+1)*2*op/m2,HZ(i));
      for(let i=0;i<9;i++){ const z=-op+.9+i*(2*op-1.8)/8; bb(s.g,x*.75-.08,x*.75+.08,SILL,SILL+.04,z-.05,z+.05,[255,230,150]); } } };
  // ---- concrete wall stub (same parts and sizes as wall.js) ----
  const WPO=[[180,179,174],[172,171,166],[186,185,180]], WC=[[160,158,152],[170,168,162],[150,149,144],[176,174,167],[155,154,150]];
  // courses: panel courses set (0..3); post: top of the posts when the stub is unfinished; cope: coping and razor wire
  const wallStub=(s,sz,{courses=3,cope=1,post=WPOST,burnt=0}={})=>{ // from the jamb face (z = 12) to the tile edge (z = 14.4), with half a post at the edge
    const f=burnt?.5:1, sh=q=>q.map(v=>v*f);
    B(s.c,sz,-WPLX,WPLX,0,WPB-.07,JZ1,GL,sh([140,138,132])); B(s.c,sz,-WPLX-.02,WPLX+.02,WPB-.07,WPB,JZ1,GL,sh([162,160,154]));
    B(s.c,sz,-WPX,WPX,WPB-.08,post,GL-WPZ,GL,sh(shade(pick(WPO),.08))); if(cope) B(s.c,sz,-WPX-.05,WPX+.05,WPOST,WPOST+.12,GL-WPZ-.05,GL,DK); B2(s.c,sz,WPX,WPX+.04,WPB,Math.min(WPOST,post)-.14,GL-WPZ,GL-WPZ+.09,sh(WT));
    const za=JZ1,zb=GL-WPZ; if(courses) B(s.k,sz,-WPN+.04,WPN-.04,WPB,WPB+courses*WCW-.02,za-.06,zb+.06);
    for(let j=0;j<courses;j++){ const y0=WPB+j*WCW,q=sh(shade(pick(WC),.16)); B(s.c,sz,-WPN,WPN,y0+.03,y0+WCW-.03,za+.03,zb-.03,q); for(const z of [za+.42,zb-.42]) B2(s.c,sz,WPN,WPN+.012,y0+WCW-.32,y0+WCW-.2,z-.06,z+.06,q.map(a=>a*.55)); }
    if(courses<3) return;
    B2(s.k,sz,WPN,WPN+.02,WPT-.64,WPT-.32,za+.12,zb-.12); B2(s.t,sz,WPN+.01,WPN+.035,WPT-.59,WPT-.37,za+.16,zb-.16);
    if(!cope) return;
    B(s.c,sz,-WCPX,WCPX,WPT,WCT,za,zb,shade([190,188,182],.06)); const zm=(za+zb)/2;
    B(s.c,sz,-.06,.06,WCT,WCT+.3,zm-.05,zm+.05,GV); s.c.push([bg([0,WCT+.26,sz*zm],[WCXO+.3,WCY+.24,sz*zm],.04,.04,4),GV],[bg([0,WCT+.26,sz*zm],[-WCXO-.3,WCY+.24,sz*zm],.04,.04,4),GV]);
    const n=Math.round((GL-za)/.2); for(const xo of [-WCXO,WCXO]){ for(let i=0;i<n;i++) s.c.push([at(new THREE.TorusGeometry(WCR,.018,4,14),xo,WCY,sz*(za+(i+.5)*(GL-za)/n),(i%2?1:-1)*.24,0,0),shade(GV,.1)]);
      for(const [x,y] of [[xo+WCR,WCY],[xo-WCR,WCY],[xo,WCY-WCR]]) s.c.push([bg([x,y,sz*za],[x,y,sz*GL],.018,.018,4),GV]); } };
  // telescopic palisade leaf: two sections side by side in x, the leading one at x = side*.17
  const palisade=(s,sz,a,len,side)=>{ const b=a+len,x=side*.17,FR=[40,46,50],P=[[56,94,72],[48,82,62],[62,102,78]];
    B(s.c,sz,x-.07,x+.07,LY0,LY0+.26,a,b,FR); B(s.c,sz,x-.07,x+.07,4.45,4.65,a,b,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,a,a+.14,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,b-.14,b,FR); B(s.c,sz,x-.06,x+.06,2.4,2.55,a,b,FR);
    const n=Math.round(len/.26); for(let i=1;i<n;i++){ const z=a+i*len/n; B(s.c,sz,x-.05,x+.05,LY0+.26,4.45,z-.045,z+.045,shade(pick(P),.1)); B(s.c,sz,x-.05,x+.05,4.65,4.95,z-.03,z+.03,shade(pick(P),.1)); }
    for(let i=0;i<6;i++){ const za=a+i*len/6; B(s.c,sz,x-.09,x+.09,LY0+.03,LY0+.23,za,za+len/6,HZ(i)); }
    B(s.k,sz,x-.09,x+.09,4.48,4.62,a+.2,b-.2); B(s.t,sz,x-.1,x+.1,4.5,4.6,a+.24,b-.24);
    for(const z of [a+.5,b-.5]) s.c.push([at(new THREE.CylinderGeometry(.16,.16,.14,12),x,SILL+.16,sz*z,0,0,PI/2),[40,42,44]]); };
  return {S,B,B2,Fz,Fx,flush,pocket,leaf,sill,wallStub,palisade,DK,WT};
};

const gateModel=(H,open)=>{ const K=kit(H), s=K.S(), C=DE(H), {m,mesh,bx,bb,shade,pick,glaze,add,cy,at,GEO,THREE,PI,bg,face}=H, KL=C.KLINKER, CR=C.CREMEF, L=[], N=[];
  K.sill(s,OP); for(const sz of [1,-1]){ K.pocket(s,sz,{signal:open?'green':'red'}); open?K.leaf(s,sz,OP,{LL:LS}):K.leaf(s,sz,0); }
  for(const sz of [1,-1]){ const z0=sz>0?OP:-GL,z1=sz>0?GL:-OP,z=sz*TZ,X=1.55;
    // brick body that fills the end tile, stone foot, cream coping
    bx(-X+.02,X-.02,0,TB,z0+.02,z1-.02,m.slab); [face('x',X),C.flip(face('x',-X))].forEach(G=>{ C.wall(G,z0,z1,0,TOE,'tuff',{k:.6}); C.wall(G,z0,z1,TOE,TB,'klinker',{k:.75}); }); [[z0,-1],[z1,1]].forEach(([q,e])=>{ const G=e>0?face('z',q-.14):C.flip(face('z',q+.14)), slot=q===sz*OP?[[-.45,.45,0,LY1+.35]]:[]; C.wall(G,-X,X,0,TOE,'tuff',{k:.6,holes:slot}); C.wall(G,-X,X,TOE,TB,'klinker',{k:.75,holes:slot}); }); for(let i=0;i<5;i++) bb(L,-X-.12,X+.12,TB,TB+.24,z0+i*.96+.01,z0+(i+1)*.96-.01,shade(CR[1],.08));
    // round tower: stone foot, clinker with green courses, corbels, lookout, cone
    C.rundturm(0,z,TR+.2,0,TOE,{cols:C.TUFF,h:.36,len:.8}); C.rundturm(0,z,TR,TOE,SH,{cols:KL,h:.4,len:.85}); { const R=[]; [2.4,6.7].forEach(y=>C.ringbox(R,0,z,y,TR-.02,{h:.3,d:.12,n:18,q:C.GLASUR[0],v:.3})); C.ringbox(R,0,z,TB+.2,TR-.04,{h:.26,d:.22,n:18,q:CR[1]}); C.ringbox(R,0,z,SH+.42,TR,{h:.3,d:.3,n:20,q:CR[2]}); for(let k=0;k<16;k++){ const F=C.facet(0,z,TR,(k+.5)*PI/8); F.bb(R,-.14,.14,SH-.55,SH+.3,-.02,.24,shade(KL[2],.15)); F.bb(R,-.38,.38,SH-.1,SH+.28,-.02,.1,shade(CR[0],.08)); } mesh(R); }
    [0,PI].forEach(a=>{ const F=C.facet(0,z,TR+.08,a); C.blenden(F,[[-.42,3.1],[.42,3.1]],.6,2.9,{cols:CR,ring:C.ZIEGEL,win:1.0,rw:.12}); C.fenster(F,[[0,7.55]],.7,.85,{rahmen:C.ZIEGEL[2],k:.6,warm:.3}); }); { const F=C.facet(0,z,TR+.08,sz>0?PI/2:-PI/2); C.fenster(F,[[0,7.5]],.7,.85,{rahmen:C.ZIEGEL[2],k:.6}); }
    add(cy(RR-.03,RR-.03,RT-SH,24),m.black,0,(RT+SH)/2,z); for(let k=0;k<10;k++){ const F=C.facet(0,z,RR-.02,k*PI/5),w=RR*Math.tan(PI/10); F.bb(L,-w,w,SH+.5,SH+.85,-.05,.06,shade(pick(KL),.2)); glaze(F,-w+.12,w-.12,SH+.9,RT-.2,2,1,{warm:.35,fr:0}); [-w,w].forEach(e=>F.bb(L,e-.15,e+.15,SH+.5,RT,-.05,.12,shade(pick(KL),.2))); F.bb(L,-w,w,RT-.2,RT,-.05,.14,shade(CR[1],.08)); }
    C.kegel(0,z,RT+.12,RR+.1,4.15,{mat:'schiefer',n:18,fine:.72,ball:.55}); }
  // bridge: flat brick arch with stepped haunches, cream frieze, blind arches in a stepped gable, slate coping roofs either side
  { const z1=TZ-TR+.25; bx(-BW+.03,BW-.03,BB+.05,BT,-z1,z1,m.slab); [face('x',BW),C.flip(face('x',-BW))].forEach(F=>{ C.wall(F,-z1,z1,BB,BT,'klinker',{k:.8,bands:[BB+.5]}); C.bogenfries(F,-z1,-GW,BT,{h:.75,w:.72,d:.26,q:KL[2],q2:CR[1]}); C.bogenfries(F,GW,z1,BT,{h:.75,w:.72,d:.26,q:KL[2],q2:CR[1]}); F.bb(L,-z1,z1,BB-.2,BB+.02,-.2,.18,shade(CR[1],.08)); H.trim(F,-GW,GW,BB+1.15,.24); [-8.2,-5.6,5.6,8.2].forEach(q=>{ F.bb(L,q-.28,q+.28,BB-.42,BB-.2,-.2,.5,K.DK); F.bb(N,q-.22,q+.22,BB-.48,BB-.42,-.1,.44,[255,226,160]); }); });
    [1,-1].forEach(e=>[[9.75,.95],[9.0,.62],[8.2,.3]].forEach(([a,h])=>bb(L,-BW+.04,BW-.04,BB-h,BB,Math.min(e*(a-.8),e*(a+.3)),Math.max(e*(a-.8),e*(a+.3)),shade(pick(KL),.2)))); for(let i=0;i<18;i++) bb(L,-BW,BW,BB-.06,BB+.04,-z1+i*2*z1/18+.02,-z1+(i+1)*2*z1/18-.02,shade(KL[1],.2));
    C.giebel(face('x',.42),-GW,GW,BT,GTOP,{n:4,win:1.0,t:.84,bands:[BT+.6]}); { const F=C.flip(face('x',-.42)); C.blenden(F,[-3,-2,-1,0,1,2,3].map(i=>[i*2*GW/9,BT+.4,(4.6-Math.abs(i))*(GTOP-BT)/5-.9]),.52,1,{cols:CR,ring:KL,win:1,rw:.12}); }
    [[-z1,-GW-.1],[GW+.1,z1]].forEach(([a,b])=>C.seamroof({kind:'gable',mat:'schiefer',x0:-BW+.1,x1:BW-.1,z0:a,z1:b,y:BT+.05,h:.95,over:.28,overl:0,verge:0,ax:'z',gable:0,fine:.7,s:.55,band:0})); }
  // aerial on the +z tower, staff door on both faces of the bodies
  for(const sz of [1,-1]) for(const e of [1,-1]){ const G=e>0?face('x',1.55):C.flip(face('x',-1.55)), z=sz*(OP+.62); G.bb(L,z-.18,z+.18,3.3,3.95,0,.3,K.DK); G.bb(N,z-.12,z+.12,3.36,3.9,.3,.34,[255,226,160]); }
  mesh(L); mesh(N,m.sign); K.flush(s); };
const wallGateModel=(H,open)=>{ const K=kit(H), s=K.S(), C=DE(H), {m,bx,face}=H, KL=C.KLINKER, CR=C.CREMEF;
  K.sill(s,JZ0);
  for(const sz of [1,-1]){ const side=sz, z0=sz>0?JZ0:-JZ1, z1=sz>0?JZ1:-JZ0, zc=(z0+z1)/2, T=6.6; K.wallStub(s,sz);
    bx(-JX+.02,JX-.02,0,T,z0+.02,z1-.02,m.slab); [[face('x',JX-.12),z0,z1,1],[C.flip(face('x',-JX+.12)),z0,z1,1],[face('z',z1-.12),-JX,JX],[C.flip(face('z',z0+.12)),-JX,JX]].forEach(([F,a,b,fr])=>{ const inner=!fr&&Math.abs(Math.abs(F.p)-JZ0)<.2, ho=inner?[[-.5,.5,0,LY1-.7]]:[]; C.wall(F,a,b,0,WPB,'tuff',{k:.6,holes:ho}); C.wall(F,a,b,WPB,T,'klinker',{k:.72,bands:[1.4,5.4],holes:ho}); if(fr) C.blenden(F,[[zc-.52,1.9],[zc+.52,1.9]],.66,3.0,{cols:CR,ring:C.ZIEGEL,win:0,rw:.12}); C.bogenfries(F,a,b,T+.05,{h:.62,w:.6,d:.24,q:KL[2],q2:CR[1]}); });
    C.seamroof({kind:'hip',mat:'schiefer',x0:-JX+.1,x1:JX-.1,z0,z1,y:T+.08,h:2.3,over:.28,ax:'x',ins:1.55,fine:.62,s:.6}); C.knauf(0,T+2.25,zc,.4);
    // pocket, rollers, hazard corners, signals, lamps
    const B=K.B; B(s.k,sz,-.42,.42,SILL,LY1-.8,JZ0-.03,JZ0+.1); for(const x of [-.48,.48]) B(s.c,sz,x-.06,x+.06,SILL,LY1-.75,JZ0-.08,JZ0+.02,K.DK); for(const x of [-1,1]) for(let i=0;i<6;i++) B(s.c,sz,x>0?JX-.38:-JX-.06,x>0?JX+.06:-JX+.38,WPB+i*.45,WPB+(i+1)*.45,JZ0-.1,JZ0-.02,i%2?[26,24,22]:[226,170,38]);
    for(const x of [-.85,.85]){ B(s.c,sz,x-.17,x+.17,2.9,3.7,JZ0-.2,JZ0-.02,K.DK); B(s.g,sz,x-.1,x+.1,3.38,3.58,JZ0-.23,JZ0-.18,open?[60,60,56]:[230,40,28]); B(s.g,sz,x-.1,x+.1,3.0,3.2,JZ0-.23,JZ0-.18,open?[60,230,90]:[52,60,56]); }
    for(const x of [-1,1]){ const z=(JZ0+JZ1)/2; B(s.c,sz,x>0?JX:-JX-.4,x>0?JX+.4:-JX,5.35,5.6,z-.2,z+.2,K.DK); B(s.g,sz,x>0?JX+.08:-JX-.34,x>0?JX+.34:-JX-.08,5.27,5.35,z-.16,z+.16,[255,226,160]); }
    if(open){ K.palisade(s,sz,JZ0+.05,PO-.1,side); K.palisade(s,sz,JZ0+.05,PO-.1,-side); } else { K.palisade(s,sz,.03,PL,side); K.palisade(s,sz,PB,PL,-side); } }
  K.flush(s); };

registerBuilding({ id:'de-gate', name:'German Gate', role:'Lets friendly units through the wall · 1 × 6 tiles', dist:46, ty:4.6, seed:46, build(H){ gateModel(H,false); } });
registerBuilding({ id:'de-gate-open', name:'German Gate (open)', role:'Gate with the leaves run back into the towers · 1 × 6 tiles', dist:46, ty:4.6, seed:46, build(H){ gateModel(H,true); } });
registerBuilding({ id:'de-wall-gate', name:'German Gate in a Concrete Wall', role:'Gate set in a concrete wall run · 1 × 6 tiles', dist:48, ty:3.8, seed:54, build(H){ wallGateModel(H,false); } });
registerBuilding({ id:'de-wall-gate-open', name:'German Gate in a Concrete Wall (open)', role:'Gate in a concrete wall with the leaves run back into the piers · 1 × 6 tiles', dist:48, ty:3.8, seed:54, build(H){ wallGateModel(H,true); } });
}
