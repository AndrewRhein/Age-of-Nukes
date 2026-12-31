// German field repair station (de-fieldRepair), 2 × 2 tiles: the same plan as `fieldRepair`. Kept: two repair lanes side by side between two narrow
// two-storey side wings, the valley on columns between the two roofs, the tank half out of its lane under the yellow jib crane (it slews with a power
// pack on its hook), the truck in the other lane, the gallery with a stair, the generator with its exhaust stack at the back.
// German: a half-timbered smithy. Rubble stone ground floor, dark oak frame on cream above it, a timber gallery with geraniums, two steep
// half-hipped roofs of red beaver-tail tiles with small dormers, their framed gables to the sun over the open lanes on braced oak posts.
{
// ---------- every number (metres) ----------
const XA=-13.2, XB=6.6, KXS=[-9.9,-3.3,3.3];      // side wings: x extent and the middles of their three bays
const KZ=8.6, ZO=11.25, F2=2.85, EV=6.5, RR=6.6;  // inner and outer face of each wing (|z|), upper floor, eave, rise of the two roofs
const SX0=XA, SX1=12.9;                            // repair floor (the -z lane runs out into the crane's reach)
const CRX=14.6, CRZ=-4.3, MH=14.0, JY=10.8, JX=8.4; // jib crane: pillar, mast height, jib height, jib tip
const TKX=6.9, TKZ=-4.3, GX=-14.8, GZ=-4.3;        // tank in the -z lane; generator house behind it

registerBuilding({ id:'de-fieldRepair', name:'German Field Repair Station', role:'Repairs vehicles near the front · 2 × 2 tiles', dist:84, ty:5.0, seed:52,
// the jib crane slews slowly with the power pack on its hook, about 30 degrees either way over the tank and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('jib'); if(g) g.rotation.y+=.5*Math.sin(2*Math.PI*t); } },

build(H){
  const C=DE(H), {flip,beam}=C, {THREE,m,PI,cy,at,bg,bb,bx,shade,mesh,face,trim,shutter,stairs,truck,drum,wheel,block,YEL}=H, DK=[48,52,56], LT=[255,226,160], GV=[176,184,188], L0=[], Q0=[];
  const slab=()=>{ const L=[],P=[],nx=8,nz=6; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x0=SX0+i*(SX1-SX0)/nx,z0=-KZ+j*2*KZ/nz; if(z0>=-.01&&x0>XB+.3) continue; bb(L,x0+.03,x0+(SX1-SX0)/nx-.03,0,.25,z0+.03,z0+2*KZ/nz-.03,shade(j%2?C.QUADER[1]:C.BETON[1],.1)); } mesh(L);
    { for(const [z,x1] of [[-KZ+.6,SX1-.8],[-.9,SX1-.8],[.9,XB+.6],[KZ-.6,XB+.6]]) bb(P,SX0+1,x1,.25,.27,z-.08,z+.08,YEL); for(let i=0;i<16;i++) bb(P,SX1-.3,SX1+.02,.02,.3,-KZ+i*KZ/16,-KZ+(i+1)*KZ/16,i%2?[26,24,20]:YEL);
      for(let i=0;i<7;i++) bb(P,SX1-1.6-i*.4,SX1-1.4-i*.4,.25,.27,-2.2,-1.3,[40,42,44]); mesh(P); } };
  const cranePad=()=>{ const L=[]; bb(L,CRX-1.4,CRX+1.4,0,.55,CRZ-1.4,CRZ+1.4,[156,154,148]); const n=16; for(let i=0;i<n;i++){ const t=i/n; bb(L,CRX+1.4,CRX+1.44,.05,.5,CRZ-1.4+t*2.8,CRZ-1.4+(t+1/n)*2.8,i%2?[26,24,20]:YEL); bb(L,CRX-1.4+t*2.8,CRX-1.4+(t+1/n)*2.8,.05,.5,CRZ+1.4,CRZ+1.44,i%2?[26,24,20]:YEL); } mesh(L); };
  const crane=()=>{ const L=[],T=[],Y2=YEL,hy=MH,PR=.5;
    cranePad(); L.push([at(cy(.75,.75,.4,16),CRX,.75,CRZ),DK]); for(let k=0;k<8;k++){ const a=k*PI/4; L.push([at(cy(.07,.07,.2,6),CRX+Math.cos(a)*.64,.98,CRZ+Math.sin(a)*.64),GV]); }
    const segs=Math.round((hy-.95)/1.6); for(let j=0;j<segs;j++){ const y0=.95+j*(hy-.95)/segs; L.push([at(cy(PR,PR,(hy-.95)/segs-.06,18),CRX,y0+(hy-.95)/segs/2,CRZ),shade(Y2,.12)]); }
    for(let y=1.2;y<JY-.7;y+=.4) bb(L,CRX+PR+.02,CRX+PR+.06,y,y+.05,CRZ-.25,CRZ+.25,DK); for(const o of [-.25,.25]) bb(L,CRX+PR+.02,CRX+PR+.07,1.0,JY-.7,CRZ+o-.03,CRZ+o+.03,DK);
    T.push([at(cy(PR+.03,PR+.03,.8,18),CRX,JY-1.5,CRZ),[255,255,255]]);
    { const J0=L.length; // slewing head, jib beam over the tank, counterweight, hoist motor, tie rod from the mast top, warning light
      L.push([at(cy(.75,.75,.6,16),CRX,JY-.3,CRZ),DK]); bb(L,CRX-.8,CRX+1.8,JY,JY+.85,CRZ-.5,CRZ+.5,shade(Y2,.1)); bb(L,CRX+1.0,CRX+2.1,JY-.5,JY+1.2,CRZ-.7,CRZ+.7,[150,152,150]); bb(L,CRX+.2,CRX+.9,JY+.85,JY+1.5,CRZ-.4,CRZ+.4,[70,76,82]);
      bb(L,JX,CRX-.3,JY+.15,JY+.85,CRZ-.25,CRZ+.25,shade(Y2,.1)); bb(L,JX,CRX-.3,JY+.06,JY+.16,CRZ-.4,CRZ+.4,shade(Y2,.15)); bb(L,JX,CRX-.3,JY+.84,JY+.94,CRZ-.4,CRZ+.4,shade(Y2,.15)); bb(L,JX-.1,JX+.1,JY+.0,JY+1.0,CRZ-.42,CRZ+.42,DK);
      L.push([bg([CRX,MH+.05,CRZ],[JX+.5,JY+.9,CRZ],.06,.06,5),DK]); L.push([at(new THREE.ConeGeometry(.52,.7,16),CRX,MH+.3,CRZ),shade(Y2,.1)]); L.push([at(new THREE.SphereGeometry(.13,8,6),CRX,MH+.75,CRZ),[255,80,40]]);
      const tx=TKX+3.3; bb(L,tx-.45,tx+.45,JY-.3,JY+.08,CRZ-.42,CRZ+.42,DK); bb(L,tx-.3,tx+.3,JY-.65,JY-.3,CRZ-.32,CRZ+.32,[60,66,70]);
      { const ly=5.0; for(const o of [-.08,.08]) L.push([bg([tx+o,JY-.65,CRZ],[tx+o,ly+1.7,CRZ],.03,.03,4),[30,30,30]]); bb(L,tx-.3,tx+.3,ly+1.3,ly+1.8,CRZ-.3,CRZ+.3,YEL);
        for(const [a,b] of [[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]]) L.push([bg([tx,ly+1.3,CRZ],[tx+a,ly+.75,CRZ+b],.02,.02,4),[30,30,30]]);
        // the power pack: engine block, radiator side, exhaust stubs, a red guard
        bb(L,tx-1.1,tx+1.1,ly-.7,ly+.7,CRZ-1.2,CRZ+1.2,[76,80,84]); bb(L,tx-1.15,tx-.3,ly-.6,ly+.75,CRZ-1.25,CRZ+1.25,[54,58,62]); for(let i=0;i<5;i++) bb(L,tx-1.18,tx-1.12,ly-.5,ly+.6,CRZ-1.0+i*.5,CRZ-.8+i*.5,[30,32,30]);
        L.push([at(cy(.16,.16,.6,8),tx+.4,ly+.95,CRZ+.6),[96,92,86]],[at(cy(.16,.16,.6,8),tx+.4,ly+.95,CRZ-.6),[96,92,86]]); bb(L,tx+.3,tx+.9,ly+.7,ly+.92,CRZ-.9,CRZ+.9,[176,58,40]); bb(L,tx+.2,tx+1.1,ly-.9,ly-.7,CRZ-1.0,CRZ+1.0,DK); } const J=L.splice(J0), jm=mesh(J), sg=H.group(CRX,0,CRZ); sg.name='jib'; sg.add(jm); jm.position.set(-CRX,0,-CRZ); }
    mesh(L); mesh(T,m.team); };

  const vehicles=()=>{ C.tank(TKX,TKZ,PI,{aim:.2}); const L=[]; bb(L,TKX+2.2,TKX+4.3,1.95,2.02,TKZ-1.3,TKZ+1.3,[18,18,18]); bb(L,TKX+2.1,TKX+2.3,1.95,3.4,TKZ-1.4,TKZ+1.4,[110,120,80]); mesh(L);
    truck(.6,4.3,0,[98,106,66],'box'); };
  // tools and parts kept tight to the lanes and the apron: tyre stacks, road wheels, drums, a track run, a crate of spares
  const props=()=>{ const L=[]; wheel(L,-11.6,2.4,3); wheel(L,-11.6,4.4,2); for(let i=0;i<4;i++) L.push([at(cy(.45,.45,.3,14),TKX-1+i*.9,.45,TKZ-3.4,PI/2),[40,42,40]]);
    for(const [x,z,q] of [[12.4,-7.6,[176,58,40]],[12.4,-6.3,C.MOOS],[11.1,-7.6,[176,58,40]]]) drum(L,x,z,q,.0);
    for(let i=0;i<10;i++) bb(L,-12.4+i*.62,-11.86+i*.62,.25,.42,-3.2,-2.0,[50,52,48]); bb(L,-12.6,-6,.25,.3,-3.3,-1.9,[150,152,148]);
    bb(L,9.6,11.0,.25,.4,-2.6,-1.2,[176,134,84]); for(let j=0;j<3;j++) bb(L,9.7,10.9,.4+j*.32,.7+j*.32,-2.5,-1.3,shade([110,122,90],.2)); mesh(L); };
  slab(); crane(); vehicles(); props();
  const T={step:1.65,w:.22}, hz={rahmen:'holz',k:.8,warm:.3}, gr={...hz,shut:C.TANNE,blumen:.8}, lamp=(F,s,y)=>{ F.bb(L0,s-.3,s+.3,y,y+.2,0,.8,DK); F.bb(Q0,s-.24,s+.24,y-.1,y,.1,.72,LT); };

  // ---------- the two side wings: rubble below, oak frame above ----------
  for(const e of [1,-1]){ const z0=e>0?KZ:-ZO, z1=e>0?ZO:-KZ, O=e>0?face('z',ZO):flip(face('z',-ZO)), I=e>0?flip(face('z',KZ)):face('z',-KZ), E=face('x',XB), W=flip(face('x',XA)); block(XA,XB,z0,z1,0,EV,m.slab);
    const U=[-11.6,-8.4,-5.0,-1.6,1.2].map(s=>[s,4.75]), dr=KXS.map(x=>[x+.9,x+2.3,0,2.35]), lo=KXS.map(x=>[x-1.5,1.55]);
    C.wall(O,XA,XB,.02,F2-.2,'tuff',{k:.85,holes:[...(e>0?dr:[]),...C.holes(lo,1.2,1.1)]}); C.fenster(O,lo,1.2,1.1,{rahmen:'creme',k:.8,warm:.4}); if(e>0) KXS.forEach(x=>C.doors(O,x+1.6,1.2,2.2,{n:1,q:C.TANNE})); C.fachwerk(O,XA,XB,F2+.15,EV-.05,{...T,holes:[...C.holes(U,1.1,1.45),...(e>0?[[3.6,5.0,F2,F2+2.3]]:[])]}); C.fenster(O,U,1.1,1.45,gr); if(e>0) C.doors(C.off(O,.05),4.3,1.2,2.1,{n:1,q:C.TANNE,y0:F2+.1}); else C.vorkragung(O,XA,XB,F2,.05,{step:.7});
    C.wall(W,z0,z1,.02,F2-.2,'tuff',{k:.85}); C.fachwerk(W,z0,z1,F2+.15,EV-.05,T); C.fachwerk(I,XA,XB,F2+.15,EV-.05,{...T,k:1.2}); const c=(z0+z1)/2;
    // sunny end: open forge with its bench on the crane side, a store door on the other; framed room with a window above
    if(e<0){ E.bx(z0+.4,z1-.4,.05,2.4,-.05,.05,m.black); shutter(E,z0+.4,z1-.4,1.8,2.45,C.MOOS); E.bb(L0,z0+.4,z1-.4,.9,1.05,0,.4,C.HOLZ[2]); E.bx(c-.5,c+.5,1.05,1.45,.06,.25,m.flame); C.wall(E,z0,z1,.02,F2-.2,'tuff',{k:.85,holes:[[z0+.4,z1-.4,0,2.45]]}); KXS.slice(0,2).forEach(x=>{ I.bx(x-2.4,x+2.4,.3,2.4,0,.05,m.black); I.bb(L0,x-2.3,x+2.3,.9,1.05,0,.3,C.HOLZ[2]); I.bb(Q0,x-2.2,x+2.2,2.1,2.2,.05,.15,LT); }); C.wall(I,XA,XB,.02,F2-.2,'tuff',{k:.85,holes:KXS.slice(0,2).map(x=>[x-2.4,x+2.4,0,2.4])}); }
    else { C.doors(E,c,1.7,2.3,{q:C.TANNE}); C.wall(E,z0,z1,.02,F2-.2,'tuff',{k:.85,holes:[[c-1,c+1,0,2.4]]}); C.wall(I,XA,XB,.02,F2-.2,'tuff',{k:.85}); }
    const P=[[c,4.75]]; C.fachwerk(E,z0,z1,F2+.15,EV-.05,{step:1.2,w:.22,holes:C.holes(P,1.1,1.45)}); C.fenster(E,P,1.1,1.45,{...hz,blumen:1,warm:.6}); C.vorkragung(E,z0,z1,F2,.06,{step:.7}); C.quoins(XB,e*ZO,.05,F2-.3,1,e,{q:C.QUADER[2],h:.5,l:.75}); }

  // ---------- open lanes: braced oak posts in the valley and at the front, tie beams, lamps ----------
  { const X=[-13,-6.5,0,6.35], q=()=>shade(C.EICHE,.15); X.forEach((x,k)=>{ bb(L0,x-.5,x+.5,.25,.6,-.5,.5,C.BOSSE[2]); bb(L0,x-.27,x+.27,.6,EV,-.27,.27,q()); for(const e of [1,-1]){ beam(L0,[x,EV-2.3,e*.1],[x,EV-.25,e*2.2],.26,.28,q()); if(k===3){ bb(L0,x-.25,x+.25,.25,EV,e>0?KZ-.5:-KZ,e>0?KZ:-KZ+.5,q()); beam(L0,[x,EV-2.3,e*(KZ-.4)],[x,EV-.25,e*(KZ-2.3)],.26,.28,q()); } } bb(L0,x-.2,x+.2,EV-.45,EV-.05,-KZ,KZ,q()); }); bb(L0,XA,XB,EV-.5,EV,-.24,.24,q());
    for(const x of [-9.9,-3.3,3.3]) for(const z of [-4.3,4.3]){ bb(L0,x-.5,x+.5,EV-.9,EV-.7,z-.5,z+.5,DK); bb(Q0,x-.42,x+.42,EV-.94,EV-.9,z-.42,z+.42,LT); } for(const x of [-6.5,0]) bb(L0,x-.45,x+.45,.25,1.3,-.95,-.3,[168,60,40]); }

  // ---------- two steep half-hipped roofs with framed gables to the sun, dormers, the valley gutter between them ----------
  for(const e of [1,-1]){ const z0=e>0?.3:-ZO, z1=e>0?ZO:-.3, c=(z0+z1)/2, R={kind:'walm',mat:'biber',x0:XA,x1:XB,z0,z1,y:EV,h:RR,over:.38,ax:'x',hip:.34,fine:.85,s:.8,gstep:1.6,gst:2.5}, g=[[c-1.35,EV+1.75],[c+1.35,EV+1.75]]; bx(XA,XB,EV-.06,EV+.02,z0,z1,m.dark); C.seamroof({...R,gholes:C.holes(g,1.05,1.35)}); C.fenster(face('x',XB),g,1.05,1.35,{...hz,shut:C.TANNE,blumen:1,warm:.5}); C.fenster(flip(face('x',XA)),g,1.05,1.35,hz); C.vorkragung(face('x',XB),z0,z1,EV+.02,.1,{step:.7});
    C.gauben(R,'z+',[-10,-5.6,-1.2,3.2],{t:.15,w:1.75,h:1.05}); C.gauben(R,'z+',[-7.8,-3.4,1],{t:.55,w:1.4,h:.72,kind:'fleder'}); C.gauben(R,'z-',[-8,-3,2],{t:.15,w:1.75,h:1.05}); }
  bb(L0,XA-.1,XB+.2,EV+.1,EV+.55,-.3,.3,C.KUPFER); C.schornstein(-8.4,8.2,EV+3,EV+8.0,{w:1.2,d:1.2}); lamp(face('x',XB+.1),4.4,5.6);

  // ---------- gallery with geraniums along the upper floor, stair to the sunny end ----------
  { const z0=ZO, z1=ZO+1.12, O=face('z',ZO); C.holzbalkon(O,XA+.1,XB-.05,F2,{d:1.1,h:1,blumen:.8,post:0}); stairs(face('x',XB),z0+.1,z1,0,11,.25,.36,C.HOLZ[2]); L0.push([bg([XB,F2+1.0,z1],[XB+11*.36,1.0,z1],.06,.06,5),C.EICHE]); for(let i=0;i<4;i++){ const x=XB+i*1.3,y=F2-(i*1.3/.36)*.25; L0.push([bg([x,y,z1],[x,y+1.0,z1],.05,.05,5),C.EICHE]); } [XA+.3,-6.6,0,XB-.3].forEach(x=>bb(L0,x-.1,x+.1,0,F2,z1-.2,z1,shade(C.EICHE,.1))); }

  // ---------- generator house behind the -z lane, its round stack, the day tank ----------
  { const x0=GX-1.35,x1=XA-.05,z0=GZ-3.2,z1=GZ+3.2,h=2.9,O=flip(face('x',x0)); block(x0,x1,z0,z1,0,h,m.slab); C.wall(O,z0,z1,.02,h,'tuff',{k:.85}); [face('z',z1),flip(face('z',z0))].forEach(F=>C.wall(F,x0,x1,.02,h,'tuff',{k:.85})); for(let i=0;i<6;i++) O.bb(L0,GZ-2.4+i*.8,GZ-1.9+i*.8,1.0,2.2,.2,.42,DK); C.seamroof({kind:'lean',mat:'biber',fine:.85,s:.7,band:0,A:[x0-.3,h+.05,z1+.3],B:[x0-.3,h+.05,z0-.3],C:[x1,h+1.8,z0-.3],D:[x1,h+1.8,z1+.3]});
    C.schlot(GX-.1,GZ+2.0,11.6,.55,{y0:h}); L0.push([at(cy(.8,.8,3.0,14),GX,1.05,GZ+5.0,PI/2),[200,204,202]]); for(const z of [GZ+4.0,GZ+6.0]) bb(L0,GX-.75,GX+.75,0,.55,z-.15,z+.15,DK); }
  mesh(L0); mesh(Q0,m.sign);
} });
}
