// Japanese field repair station (jp-fieldRepair), 2 × 2 tiles: the same plan as `fieldRepair`. Kept: two stacks of workshops as side walls carrying a
// butterfly roof over two open repair lanes, the columns in the valley, the yellow slewing jib crane (group `jib`) lifting the power pack out of a tank,
// walkway and stair, the truck in the other lane, the generator container with its exhaust at the back.
// Japanese: the near stack is a two-storey timber workshop in cedar with lattice windows, lit paper screens and an ochre curtain; the far stack is
// containers in white and dark red; the roof is white with a broad border of black tiles, and the board 修理 (repair) stands in its V; the exhaust is
// red and white, beside a utility pole with its transformer; the tank wears two-tone paint.
{
// ---------- the plan (metres) ----------
const XA=-13.2, XB=6.6, KXS=[-9.9,-3.3,3.3];      // container stacks: x extent and container centres (three along x)
const KW=2.7, KH=2.75, KZ=8.6;                    // container width and height, inner face of each stack (|z|)
const ZO=KZ+KW, ZC=KZ+KW/2;                        // outer face and centre line of each stack
const FX=[-13.0,-6.6,0,6.4];                      // frame lines (on the container joints)
const ZE=ZO+.35, YV=7.3, YE=10.0, YT=2*KH;         // roof: half width to the eaves, valley and eave height, top of the stacks
const CX0=XA-.4, CX1=XB+.35;                       // roof x extent
const SX0=XA, SX1=12.9;                            // repair floor (the -z lane runs out into the crane's reach)
const CRX=14.6, CRZ=-4.3, MH=14.0, JY=10.8, JX=8.4; // jib crane: pillar, mast height, jib height, jib tip
const TKX=6.9, TKZ=-4.3;                          // tank in the -z lane, rear out in the sun toward +x
const GX=-14.85, GZ=-4.3;                         // generator container (along z) behind the -z lane
const ry=z=>YV+(YE-YV)*Math.min(1,Math.abs(z)/ZC); // underside of the roof at z (straight from valley to girder line)

registerBuilding({ id:'jp-fieldRepair', name:'Japanese Field Repair Station', role:'Repairs vehicles near the front · 2 × 2 tiles', dist:84, ty:5.0, seed:52,
// the jib crane slews slowly with the power pack on its hook, about 30 degrees either way over the tank and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('jib'); if(g) g.rotation.y+=.5*Math.sin(2*Math.PI*t); } },

build(H){ const P=parts(H); P.slab(); P.containers(); P.frames(); P.girders(); P.roofs(); P.edges(); P.underside(); P.generator(); P.crane(); P.vehicles(); P.props(); }});

function parts(H){
  const C=JP(H), {flip}=C, KU=C.KURO, {THREE,add,m,PI,V,Y,cy,at,bg,bb,shade,pick,mesh,GEO,face,block,trim,shutter,stairs,cont,truck,drum,wheel,c8,YEL,RED}=H;
  const DK=[52,60,66], LT=[255,226,160], GV=[176,184,188];
  // straight member between two points, rectangular section w × h, kept upright
  const beam=(L,a,b,w,h,q)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A),len=d.length(),g=GEO(w,h,len),mx=new THREE.Matrix4().lookAt(B,A,Math.abs(d.y)>len*.98?V(1,0,0):Y); mx.setPosition(A.clone().add(B).multiplyScalar(.5)); g.applyMatrix4(mx); L.push([g,q]); };

  // repair floor between the stacks: cast panels, lane lines, drain, hazard kerb on the apron
  const slab=()=>{ const L=[],P=[],nx=8,nz=6; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x0=SX0+i*(SX1-SX0)/nx,z0=-KZ+j*2*KZ/nz; if(z0>=-.01&&x0>XB+.3) continue; bb(L,x0+.03,x0+(SX1-SX0)/nx-.03,0,.25,z0+.03,z0+2*KZ/nz-.03,shade([166,164,158],.1)); } mesh(L);
    { for(const [z,x1] of [[-KZ+.6,SX1-.8],[-.9,SX1-.8],[.9,XB+.6],[KZ-.6,XB+.6]]) bb(P,SX0+1,x1,.25,.27,z-.08,z+.08,YEL); for(let i=0;i<16;i++) bb(P,SX1-.3,SX1+.02,.02,.3,-KZ+i*KZ/16,-KZ+(i+1)*KZ/16,i%2?[26,24,20]:YEL);
      for(let i=0;i<7;i++) bb(P,SX1-1.6-i*.4,SX1-1.4-i*.4,.25,.27,-2.2,-1.3,[40,42,44]); mesh(P); } };
  // -z stack: ISO containers in white and dark red. +z stack: a two-storey timber workshop on the same footprint, cedar boards between dark posts,
  // lattice windows, lit screens upstairs, ochre curtain on the sunny end; veranda, rails and stair as on the shared model
  const containers=()=>{ const A=[142,46,40], B=[222,225,221], L=[], Q=[], T=C.POST, E=face('x',XB+.1), I=face('z',-KZ+.1); KXS.forEach((x,i)=>{ cont(x,0,-ZC,i%2?B:A,false); cont(x,KH,-ZC,i%2?A:B,false); });
    block(XA+.1,XB,KZ+.05,ZO,0,YT,m.black); const F=face('z',ZO), X=face('x',XB), N=flip(face('z',KZ+.05)), K=flip(face('x',XA+.1)), h1=[],h2=[];
    KXS.forEach(x=>{ h1.push(C.koshi(F,x-2.6,x-.1,.9,2.3,{warm:.6,step:.42}),C.shoji(F,x+.7,x+2.5,.1,2.4,{n:2,kick:.3})); h2.push(C.shoji(F,x-2.7,x+2.6,KH+.2,KH+2.3,{n:5,kick:.25})); });
    const e1=[KZ+.4,ZO-.4,0,2.55], e2=C.koshi(X,KZ+.5,ZO-.5,KH+.9,KH+2.2,{warm:.9,step:.4}); X.bb(L,KZ+.4,ZO-.4,.1,2.5,.02,.06,[26,22,20]); X.bb(Q,KZ+.6,ZO-.6,2.3,2.42,.06,.16,LT); C.wall(F,XA+.1,XB,.02,KH,'sugi',{th:1.4,holes:h1}); C.wall(F,XA+.1,XB,KH,YT,'sugi',{th:1.4,holes:h2}); C.wall(X,KZ+.05,ZO,.02,KH,'sugi',{th:1.4,holes:[e1]}); C.wall(X,KZ+.05,ZO,KH,YT,'sugi',{th:1.4,holes:[e2]}); C.wall(N,XA+.1,XB,.02,YT,'plaster',{}); C.wall(K,KZ+.05,ZO,.02,YT,'sugi',{});
    [XA+.25,-9.9+3.3,0,XB-.15].forEach(x=>F.bb(L,x-.15,x+.15,.02,YT,0,.3,shade(T,.1))); [KZ+.2,ZO-.15].forEach(z=>X.bb(L,z-.15,z+.15,.02,YT,0,.3,shade(T,.1))); [KH-.05,YT-.12].forEach(y=>{ F.bb(L,XA,XB,y-.14,y+.14,0,.28,shade(T,.1)); X.bb(L,KZ,ZO,y-.14,y+.14,0,.28,shade(T,.1)); });
    C.noren(X,ZC,2.1,2.55,{h:1.25,n:3,q:C.OCHRE,d:.35}); C.chochin(X,[ZO-.05],2.2,{r:.3,h:.75,d:.55}); trim(F,XA,XB,YT+.1,.26);
    const z0=ZO+.12,z1=z0+1.05,G=shade(C.SUGI[0],.05); for(let i=0;i<21;i++) bb(L,XA+i*.943,XA+(i+1)*.943-.05,KH-.12,KH,z0-.1,z1,shade(pick(C.SUGI),.12)); for(const x of [XA+.3,-6.6,0,XB-.3]) L.push([bg([x,KH-.12,z1-.1],[x,KH-1.1,z0],.07,.07,4),T]);
    for(const h of [.55,1.05]){ bb(L,XA,XB,KH+h-.05,KH+h+.05,z1-.06,z1+.04,T); bb(L,XA-.05,XA+.05,KH+h-.05,KH+h+.05,z0,z1,T); } for(let i=0;i<=20;i++) bb(L,XA+i*.99-.04,XA+i*.99+.04,KH,KH+1.05,z1-.05,z1+.03,T);
    stairs(X,z0,z1,0,11,.25,.36,G); L.push([bg([XB,KH+1.0,z1],[XB+11*.36,1.0,z1],.05,.05,5),T]); for(let i=0;i<4;i++){ const x=XB+i*1.3; L.push([bg([x,KH-(i*1.3/.36)*.25,z1],[x,KH-(i*1.3/.36)*.25+1.0,z1],.045,.045,5),T]); }
    // container workshops: shutters up, benches and lights, sunny end and lane side; small window upstairs
    E.bb(L,-ZO+.25,-KZ-.25,.3,1.75,0,.06,[20,20,20]); shutter(E,-ZO+.25,-KZ-.25,1.75,2.55,[196,200,200]); E.bb(L,-ZO+.35,-KZ-.35,.95,1.05,0,.35,[176,134,84]); E.bb(Q,-ZO+.4,-KZ-.4,1.6,1.68,.02,.1,LT); C.mado(E,[-ZC],[KH+1.5],1.8,1.1,{warm:.8}); trim(E,-ZO,-KZ,YT-.3,.3); C.acwall(face('z',-KZ+.1),[2.4,4.8],[KH+1.3]);
    for(const x of KXS.slice(0,2)){ I.bb(L,x-2.4,x+2.4,.35,1.75,0,.06,[20,20,20]); shutter(I,x-2.4,x+2.4,1.75,2.55,[196,200,200]); I.bb(L,x-2.3,x+2.3,.9,1.0,0,.3,[176,134,84]); I.bb(Q,x-2.2,x+2.2,1.55,1.62,.02,.1,LT); } mesh(L); mesh(Q,m.sign); };

  // Y columns in the valley, rafters from the valley to the girders, valley beam, purlins
  const frames=()=>{ const L=[],q=()=>shade(C.POST,.12);
    FX.forEach((x,k)=>{ bb(L,x-.6,x+.6,.25,.7,-.6,.6,C.ISHI[2]);
      bb(L,x-.32,x+.32,.6,4.6,-.32,.32,q()); for(const sz of [1,-1]) beam(L,[x,4.4,0],[x,ry(3.0)-.35,sz*3.0],.3,.3,q()); beam(L,[x,4.4,0],[x,YV-.3,0],.3,.3,q());
      for(const sz of [1,-1]) beam(L,[x,YV-.1,sz*.4],[x,YE-.15,sz*ZC],.32,.6,q()); });
    { bb(L,CX0+.3,CX1-.3,YV-.55,YV-.1,-.28,.28,q()); for(const sz of [1,-1]) for(let i=1;i<6;i++){ const z=sz*i*ZC/6; bb(L,CX0+.3,CX1-.3,ry(z)-.32,ry(z)-.12,z-.09,z+.09,q()); } }
    mesh(L); };
  // lattice girders standing on each stack, carrying the eaves
  const girders=()=>{ const L=[],Q=C.POST,n=10;
    for(const sz of [1,-1]){ const z=sz*ZC;
      bb(L,XA,XB,YT,YT+.3,z-.18,z+.18,Q); bb(L,XA-.2,XB+.2,YE-.55,YE-.15,z-.2,z+.2,Q);
      for(let i=0;i<n;i++){ const a=XA+i*(XB-XA)/n,b=a+(XB-XA)/n; L.push([bg([a,YT+.2,z],[b,YE-.35,z],.08,.08,4),Q]); bb(L,a-.07,a+.07,YT+.3,YE-.5,z-.12,z+.12,Q); } bb(L,XB-.07,XB+.07,YT+.3,YE-.5,z-.12,z+.12,Q); }
    mesh(L); };
  // the two roof slopes: white panels inside a broad border of black tiles with white-lined edges, skylight strips, a solar field on the far slope
  const roofs=()=>{ const k=(YE-YV)/ZC,an=Math.atan(k),L=[],Q=[],S=[],R2=[],nx=16,nz=8,l=ZE/Math.cos(an); for(const sz of [1,-1]){ { const g=GEO(CX1-CX0-.1,.2,l-.1); g.rotateX(-sz*an); g.translate((CX0+CX1)/2,ry(ZE/2)+.16,sz*ZE/2); add(g,m.black); }
      for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const edge=i<2||i>nx-3||j>nz-3,dx=(CX1-CX0)/nx,x=CX0+(i+.5)*dx,z=sz*(j+.5)*ZE/nz,y=YV+k*Math.abs(z)+.3; if(!edge){ L.push([at(GEO(dx-.05,.16,l/nz+.04),x,y+.02,z,-sz*an-sz*.02,0,0),shade(pick(C.PANEL).map(v=>v*.82),.14)]); continue; }
        for(let a=0;a<2;a++) for(let b=0;b<2;b++){ const zz=z+sz*(b-.5)*ZE/nz/2; L.push([at(GEO(dx/2-.05,.17,l/nz/2+.06),x+(a-.5)*dx/2,YV+k*Math.abs(zz)+.36,zz,-sz*an-sz*.05,0,0),shade(pick(KU),.14)]); } for(let a=0;a<2;a++) L.push([at(GEO(.2,.2,l/nz-.03),x+(a-.5)*dx/2+dx/4,YV+k*Math.abs(z)+.5,z,-sz*an,0,0),shade(KU[0],.1)]); }
      for(const z0 of sz>0?[2.6,5.6]:[2.0]) for(let i=0;i<5;i++) for(let j=0;j<2;j++){ const z=sz*(z0+j*.75); Q.push([at(GEO(2.0,.12,.62),CX0+3.8+i*3.1,ry(z)+.47,z,-sz*an,0,0),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.35)]); } }
    for(const b of [0,1]) for(let i=0;i<4;i++) for(let j=0;j<2;j++){ const z=-(4.8+j*1.16),x=CX0+3.7+b*7.2+i*1.66; S.push([at(GEO(1.56,.12,1.06),x,ry(z)+.66,z,an,0,0),shade([34,50,76],.6)]); R2.push([at(GEO(1.62,.24,1.12),x,ry(z)+.52,z,an,0,0),[196,202,206]]); } mesh(L); mesh(R2); mesh(Q,m.pane); mesh(S,m.pane); };
  // valley gutter, white verges and eaves with a ridge of black tiles on them, team strips, and the board standing in the V of the sunny end
  const edges=()=>{ const L=[], W=C.WHT; bb(L,CX0-.1,CX1+.1,YV+.15,YV+.6,-.45,.45,[150,156,158]); for(const x of [FX[1],FX[2]]) L.push([bg([x+.45,YV+.1,.3],[x+.45,.3,.3],.14,.14,8),W]);
    for(const sz of [1,-1]){ const z=sz*(ZE+.05); bb(L,CX0-.1,CX1+.1,YE-.1,YE+.5,z-.16,z+.16,W); for(let i=0;i<22;i++){ const a=CX0-.15+i*(CX1-CX0+.3)/22; bb(L,a+.02,a+(CX1-CX0+.3)/22-.02,YE+.5,YE+.86,z-.24,z+.24,shade(pick(KU),.12)); } }
    for(const x of [CX0-.05,CX1+.05]) for(const sz of [1,-1]){ beam(L,[x,YV+.2,0],[x,YE+.25,sz*(ZE+.1)],.26,.4,W); for(let j=0;j<14;j++){ const t0=j/14+.004,t1=(j+1)/14-.004,q=t=>[x,YV+.58+(YE-YV+.12)*t,sz*(ZE+.1)*t]; beam(L,q(t0),q(t1),.44,.34,shade(pick(KU),.12)); } }
    mesh(L); trim(face('z',ZE+.21),CX0,CX1,YE+.2,.28); const T=[]; for(const sz of [1,-1]) beam(T,[CX1+.2,YV+.25,sz*.6],[CX1+.2,YE+.3,sz*(ZE-.1)],.08,.2,[255,255,255]); mesh(T,m.team);
    const S=[], F=face('x',CX1+.1), D=[70,74,76]; [-2.5,2.5].forEach(z=>{ bb(S,CX1-.2,CX1,YV+.5,YV+4.1,z-.12,z+.12,D); S.push([bg([CX1-.1,YV+3.4,z],[CX1-1.9,YV+1,z],.07,.07,4),D]); }); mesh(S); C.hsign(F,0,YV+2.75,'修理',{size:2.5,style:'white'}); };
  // under the roof: high-bay lights over the lanes, a cable tray, hose reels and red tool cabinets at the Y columns
  const underside=()=>{ const L=[],G=[]; for(const x of [-9.9,-3.3,3.3]) for(const z of [-4.3,4.3]){ bb(L,x-.5,x+.5,ry(z)-1.2,ry(z)-.95,z-.5,z+.5,DK); bb(G,x-.42,x+.42,ry(z)-1.24,ry(z)-1.2,z-.42,z+.42,LT); L.push([bg([x,ry(z)-.95,z],[x,ry(z)-.3,z],.03,.03,4),DK]); }
    bb(L,CX0+.6,CX1-.6,YV-.9,YV-.75,-.75,-.4,[150,156,160]); for(const x of FX.slice(1,3)){ bb(L,x-.3,x+.3,2.0,2.7,.26,.42,RED); c8(L,x,2.1,.7,.3,.2,[40,40,40]); bb(L,x-.45,x+.45,.25,1.3,-.95,-.3,RED); } mesh(L); mesh(G,m.sign); };
  // generator container behind the -z lane, red and white exhaust stack, day tank on cradles, utility pole with its transformer beside it
  const generator=()=>{ cont(GX,0,GZ,[222,225,221],true); const F=flip(face('x',GX-1.45)),L=[]; for(let i=0;i<6;i++) F.bb(L,GZ-2.6+i*.8,GZ-2.1+i*.8,1.0,2.2,0,.08,[60,66,58]); C.rwstack(GX,GZ+2.3,12.4,.46,{y0:2.75,bands:4,bh:1.8,team:0}); L.push([bg([GX,2.75,GZ+1.4],[GX,3.4,GZ+2.3],.2,.2,8),[150,152,150]]); bb(L,GX-.6,GX+.6,2.75,2.95,GZ+1.7,GZ+3.0,DK);
    L.push([at(cy(.85,.85,3.0,14),GX,1.1,GZ+5.0,PI/2),[226,228,226]],[at(cy(.88,.88,.3,14),GX,1.1,GZ+5.0,PI/2),[176,40,36]]); for(const z of [GZ+4.0,GZ+6.0]) bb(L,GX-.75,GX+.75,0,.55,z-.15,z+.15,DK); L.push([bg([GX+.6,.5,GZ+3.6],[GX+.6,.5,GZ+3.0],.06,.06,6),DK]); mesh(L); C.denchu(-15.2,6.2,13.2,{ax:'z'}); };

  // slewing jib crane on its pad: yellow pillar, jib over the tank, trolley, tie rod, team band under the head, power pack on the hook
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
  // the tank under repair (engine deck open under the crane) and a cargo truck in the other lane
  const vehicles=()=>{ C.tank(TKX,TKZ,PI,{aim:.2}); const L=[]; bb(L,TKX+2.2,TKX+4.3,1.95,2.02,TKZ-1.3,TKZ+1.3,[18,18,18]); bb(L,TKX+2.1,TKX+2.3,1.95,3.4,TKZ-1.4,TKZ+1.4,[116,90,64]); mesh(L);
    truck(.6,4.3,0,[104,114,76],'box'); };
  // tools and parts kept tight to the lanes and the apron: tyre stacks, road wheels, drums, a track run, a crate of spares
  const props=()=>{ const L=[]; wheel(L,-11.6,2.4,3); wheel(L,-11.6,4.4,2); for(let i=0;i<4;i++) L.push([at(cy(.45,.45,.3,14),TKX-1+i*.9,.45,TKZ-3.4,PI/2),[40,42,40]]);
    for(const [x,z,q] of [[12.4,-7.6,[176,58,40]],[12.4,-6.3,[96,106,74]],[11.1,-7.6,[176,58,40]]]) drum(L,x,z,q,.0);
    for(let i=0;i<10;i++) bb(L,-12.4+i*.62,-11.86+i*.62,.25,.42,-3.2,-2.0,[50,52,48]); bb(L,-12.6,-6,.25,.3,-3.3,-1.9,[150,152,148]);
    bb(L,9.6,11.0,.25,.4,-2.6,-1.2,[176,134,84]); for(let j=0;j<3;j++) bb(L,9.7,10.9,.4+j*.32,.7+j*.32,-2.5,-1.3,shade([110,122,90],.2)); mesh(L); };
  return {slab,containers,frames,girders,roofs,edges,underside,generator,crane,vehicles,props};
}
}
