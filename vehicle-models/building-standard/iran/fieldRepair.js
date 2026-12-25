// Iranian field repair station (ir-fieldRepair), 2 × 2 tiles: the same plan as `fieldRepair`. Kept: the two stacks along the lanes, the V roof over two
// open repair lanes on Y columns, the walkway and stair, the yellow slewing jib crane (`jib`) lifting the power pack out of a tank, the generator.
// Iranian: the lower tier of both stacks is a mud-brick arcade of pointed workshop bays with turquoise lattice, sand, cream and turquoise containers stand
// on it; small tiled portals close the sunny ends; the far roof slope is covered with one giant Persian carpet as an awning, evaporative coolers stand on
// the near one; a wind tower rises behind the generator; a sand and brown tank, the board تعمیرگاه (repair shop) over the lane.
{
// ---------- shared by every state (metres) ----------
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

registerBuilding({ id:'ir-fieldRepair', name:'Iranian Field Repair Station', role:'Repairs vehicles near the front · 2 × 2 tiles', dist:84, ty:5.0, seed:52,
// the jib crane slews slowly with the power pack on its hook, about 30 degrees either way over the tank and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('jib'); if(g) g.rotation.y+=.5*Math.sin(2*Math.PI*t); } },

build(H){ const P=parts(H); P.slab(); P.containers(); P.frames(); P.girders(); P.roofs(); P.edges(); P.awning(); P.sign(); P.underside(); P.generator(); P.crane(); P.vehicles(); P.props(); },

// 1: floor slab and container pads cast, valley column footings with first stubs, crane pad, steel and one container delivered
build1(H){ const P=parts(H), {bb,mesh,shade,pick,siteboard,PRIMER}=H; P.slab({paint:0}); P.cranePad(); P.pads();
  const L=[]; for(const x of FX){ bb(L,x-.32,x+.32,.25,1.5,-.32,.32,shade([150,96,56],.12)); bb(L,x-.6,x+.6,.25,.32,-.6,.6,[198,186,160]); }
  for(let i=0;i<5;i++) bb(L,-7,3,.25+i*.36,.55+i*.36,2.4+(i%2)*.1,2.9+(i%2)*.1,shade([150,96,56],.14)); for(let i=0;i<4;i++) bb(L,-7,0,.25+i*.22,.45+i*.22,4.4,6.0,shade([226,223,212],.12)); [-6,-1].forEach(x=>bb(L,x-.1,x+.1,.25,.4,4.2,6.2,[176,134,84]));
  mesh(L); P.arcades({raw:1,h:1.3}); { const T=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(T,-3+i*1.3,-1.8+i*1.3,.27+j*.3,.54+j*.3,-6.4,-4.6,shade(pick([[178,120,76],[40,178,164],[166,110,68],[246,236,210]]),.12)); mesh(T); } siteboard(9.6,4.0,0); },

// 2: lower containers placed on both sides, Y columns, valley beam and rafters up, crane pillar standing
build2(H){ const P=parts(H), {siteboard,bb,bg,mesh,YEL}=H; P.slab({paint:0}); P.pads(); P.containers({level:1}); P.frames({primer:1}); P.cranePad(); P.crane({jib:0}); P.wind({part:'frame'});
  // temporary shores from the container roofs hold the rafter ends until the girders go on
  const L=[]; for(const x of FX) for(const sz of [1,-1]){ L.push([bg([x,KH,sz*ZC],[x,YE-.5,sz*ZC],.1,.1,6),YEL]); bb(L,x-.3,x+.3,KH,KH+.12,sz*ZC-.3,sz*ZC+.3,[190,180,150]); } mesh(L); siteboard(9.6,4.0,0); },

// 3: stacks complete, girders on, roof sheeted on the far slope and half the near one, crane jib on, no load yet
build3(H){ const P=parts(H), {siteboard,scaffold,face}=H; P.slab(); P.pads(); P.containers({stair:0}); P.frames(); P.girders(); P.roofs({part:1}); P.edges({part:1}); P.crane({load:0}); P.wind();
  scaffold(face('x',XB+.1),-ZO+.2,-KZ-.2,9.6,.15); siteboard(9.6,4.0,0); },

// 1: just hit: roof torn off, one girder down, containers burnt and one office knocked askew, crane jib snapped, tank burnt out
destroyed1(H){ const P=parts(H), {scorch,rubble,tank,m}=H; scorch(-14,13,-11,11);
  P.slab({paint:0,burnt:1}); P.pads(); P.containers({burnt:1}); P.frames({broken:1}); P.girders({broken:1}); P.crane({broken:1});
  (H.irKit||(H.irKit=IR(H))).tank(TKX,TKZ,Math.PI-.12,{turret:0,hull:m.dark,dark:m.rub,team:0});
  P.wind({part:'broken'});
  // one bay of the near slope torn loose: still hooked on the valley, its outer edge down on the containers
  { const C=H.irKit, a=FX[2]+.3, b=FX[3]-.3; C.seamroof({kind:'lean',A:[b,YT+.9,KZ-.2],B:[a,YT+.9,KZ-.2],C:[a,YV-.4,.4],D:[b,YV-.4,.4],cols:[[150,46,40],[120,38,36],[96,70,48]],tw:1.4,th:1.75,band:0,snow:0,s:.5}); C.sheetfall(-12,6,-7.6,7.6,26,[[150,46,40],[120,38,36],[170,150,110]],.6); C.evapcoolers(-6.4,3.6,.3,{n:2,ax:'x',burnt:1}); C.sherds(-12,7,-8,10,40,{h:1.2}); P.rags(); }
  rubble(-12.4,6,-8.4,8.4,2.0,150,{ember:.08,cols:H.irKit.HEAP}); },

// 2: a low heap on the slab, crushed container shells, the crane pillar lying bent across the apron, no team colour
destroyed2(H){ const P=parts(H), {bb,mesh,shade,bg,scorch,rubble,YEL}=H; scorch(-14,13,-11,11);
  P.slab({paint:0,burnt:1}); P.cranePad(); P.pads();
  const L=[]; for(const sz of [1,-1]) for(const x of KXS){ bb(L,x-3.3,x+3.3,0,1.1,sz*ZC-1.3,sz*ZC+1.3,shade([128,113,86],.2)); for(let i=0;i<10;i++) bb(L,x-3.2+i*.66,x-2.95+i*.66,.1,1.15,sz*ZC-1.4,sz*ZC+1.4,[98,86,64]); }
  for(const x of FX) bb(L,x-.3,x+.3,.25,.8+Math.abs(Math.sin(x+1))*1.3,-.3,.3,[70,66,62]);
  L.push([bg([CRX,.6,CRZ],[CRX-4.5,.7,CRZ+2.4],.42,.42,10),shade(YEL,.2).map(v=>v*.7)],[bg([CRX-4.5,.7,CRZ+2.4],[CRX-8.6,.5,CRZ+5.8],.42,.42,10),shade(YEL,.2).map(v=>v*.65)],[bg([CRX-1,.5,CRZ-1],[CRX-6.4,.45,CRZ-2.4],.25,.25,4),YEL.map(v=>v*.6)]);
  mesh(L); rubble(-12.6,9,-8.4,8.4,1.7,210,{ember:.03,cols:H.irKit.HEAP}); P.arcades({burnt:1,h:1.9}); P.wind({part:'broken',h:8}); H.irKit.sherds(-12,8,-10,11,60,{h:1.6}); P.rags(); }
});

// ---------- the parts, shared by the states ----------
function parts(H){
  const {THREE,m,PI,V,Y,R,J,cy,at,bg,bb,bx,shade,pick,mesh,GEO,face,roof,trim,glaze,shutter,unit,stack,lattice,stairs,cont,tank,truck,drum,wheel,c8,STEEL,YEL,RED,BLU,BURNT,PRIMER}=H;
  const C=H.irKit||(H.irKit=IR(H)), SANDS=[[206,180,128],[196,168,116],[214,190,140],[188,160,108]], WHT=[[238,228,204],[60,160,150]], BUR=[...C.soot(SANDS)], WD=[[196,150,92],[180,134,80]];
  const W=[238,226,198], DK=[52,60,66], LT=[255,226,160], GV=[176,184,188];
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  // straight member between two points, rectangular section w × h, kept upright
  const beam=(L,a,b,w,h,q)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A),len=d.length(),g=GEO(w,h,len),mx=new THREE.Matrix4().lookAt(B,A,Math.abs(d.y)>len*.98?V(1,0,0):Y); mx.setPosition(A.clone().add(B).multiplyScalar(.5)); g.applyMatrix4(mx); L.push([g,q]); };

  // repair floor between the stacks: cast panels, lane lines, drain, hazard kerb on the apron
  const slab=({paint=1,burnt=0}={})=>{ const L=[],P=[],nx=8,nz=6; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x0=SX0+i*(SX1-SX0)/nx,z0=-KZ+j*2*KZ/nz; if(z0>=-.01&&x0>XB+.3) continue; bb(L,x0+.03,x0+(SX1-SX0)/nx-.03,0,.25,z0+.03,z0+2*KZ/nz-.03,burnt?shade([122,112,92],.2):shade([200,190,167],.09)); } mesh(L);
    if(paint){ for(const [z,x1] of [[-KZ+.6,SX1-.8],[-.9,SX1-.8],[.9,XB+.6],[KZ-.6,XB+.6]]) bb(P,SX0+1,x1,.25,.27,z-.08,z+.08,YEL); for(let i=0;i<16;i++) bb(P,SX1-.3,SX1+.02,.02,.3,-KZ+i*KZ/16,-KZ+(i+1)*KZ/16,i%2?[26,24,20]:YEL);
      for(let i=0;i<7;i++) bb(P,SX1-1.6-i*.4,SX1-1.4-i*.4,.25,.27,-2.2,-1.3,[40,42,44]); mesh(P); } };
  const pads=()=>{ const L=[]; for(const sz of [1,-1]) for(let i=0;i<=3;i++){ const x=XA+i*6.6; for(const z of [KZ+.15,ZO-.15]) bb(L,x-.35,x+.35,0,.14,sz*z-.35,sz*z+.35,[198,186,160]); } mesh(L); };

  // ISO containers: two stacks of three, two high. level: how many tiers are in; burnt: the wreck
  const containers=({level=2,stair=1,burnt=0}={})=>{ const G=[WHT[0],SANDS[2],WHT[1],SANDS[0]],OL=WHT[1],SA=SANDS[3];
    const col=q=>burnt?shade(pick(BUR),.2):q;
    for(const [sz,o] of [[1,0],[-1,2]]) KXS.forEach((x,i)=>{ if(level>1&&!(burnt&&sz>0&&i===2)) cont(x,KH,sz*ZC,col(i===1&&sz>0?OL:i===0&&sz<0?SA:G[(i+o+1)%4]),false); });
    arcades(burnt?{burnt:1,h:3.4}:{}); if(!burnt&&level>1) for(const z of [ZC,-ZC]) C.iwan(face('x',XB-.15),z,KW+.1,YT+.1,{d:.6,bk:.6,yb:YT-.6,b:.36,aw:1.3,ah:3.3,kind:'mud'});
    if(burnt){ // the office on the sunny end knocked askew off the +z stack
      const L=[]; bb(L,KXS[2]-3.2,KXS[2]+3.2,KH+.1,KH+2.7,ZC-1.3,ZC+1.3,shade(pick(BUR),.2)); for(let i=0;i<12;i++) bb(L,KXS[2]-3.0+i*.52,KXS[2]-2.75+i*.52,KH+.3,KH+2.5,ZC-1.4,ZC+1.4,[70,66,62]);
      L.forEach(e=>{ e[0].translate(-KXS[2],-KH,-ZC); e[0].rotateZ(-.3); e[0].rotateY(.16); e[0].translate(KXS[2]+.2,KH+.95,ZC); }); mesh(L); return; }
    const L=[],Gl=[],F=face('z',ZO+.1),E=face('x',XB+.1),I=face('z',-KZ+.1);
    // +z stack, outer face: doors and lamps on the ground tier, AC units, office windows above, walkway, rails, stair down to the sunny end
        if(level>1){ for(const x of KXS) glaze(F,x-2.6,x+.4,KH+.9,KH+2.0,4,1,{warm:.2}); F.bb(L,KXS[2]+1.0,KXS[2]+2.2,KH+.2,KH+2.4,.05,.2,[22,146,138]);
      trim(F,XA,XB,KH*2-.35,.3); 
      const z0=ZO+.12,z1=z0+1.05; for(let i=0;i<21;i++) bb(L,XA+i*.943,XA+(i+1)*.943-.05,KH-.12,KH,z0,z1,[190,180,150]);
      for(const x of [XA+.3,KXS[0]+.3,KXS[1]+.3,KXS[2]+.3,XB-.3]) L.push([bg([x,KH-.12,z0],[x,KH-1.1,z0],.05,.05,4),DK]);
      for(const h of [.55,1.1]) L.push([bg([XA,KH+h,z1],[XB,KH+h,z1],.035,.035,5),YEL],[bg([XA,KH+h,z0],[XA,KH+h,z1],.035,.035,5),YEL]);
      for(let i=0;i<=12;i++) L.push([bg([XA+i*1.65,KH,z1],[XA+i*1.65,KH+1.1,z1],.035,.035,5),YEL]);
      if(stair){ stairs(face('x',XB),z0,z1,0,11,.25,.36,[214,204,180]); L.push([bg([XB,KH+1.0,z1],[XB+11*.36,1.0,z1],.035,.035,5),YEL]); for(let i=0;i<4;i++){ const x=XB+i*1.3; L.push([bg([x,KH-(i*1.3/.36)*.25,z1],[x,KH-(i*1.3/.36)*.25+1.0,z1],.035,.035,5),YEL]); } } }
    // lane side of the -z stack: open workshop bays with benches and lights
    for(const x of KXS.slice(0,2)){ I.bb(L,x-2.3,x+2.3,.9,1.0,.1,.4,[176,134,84]); I.bb(Gl,x-2.2,x+2.2,2.5,2.57,.12,.2,LT); }
    mesh(L); if(Gl.length) mesh(Gl,m.sign); };

  // lower tier: mud-brick workshops with pointed bays on both sides of each stack. h: height built so far, raw: unplastered brick, burnt: broken
  const arcades=({raw=0,burnt=0,h=KH}={})=>{ for(const sz of [1,-1]){ const a=Math.min(sz*KZ,sz*ZO),b=Math.max(sz*KZ,sz*ZO), S=C.spread(XA+.3,XB-.3,6), FO=[face('z',b-.1),C.flip(face('z',a+.1))], FE=[face('x',XB-.1),C.flip(face('x',XA+.1))];
      if(burnt){ bx(XA+.4,XB-.4,0,h*.5,a+.4,b-.4,m.dark); FO.forEach((F,k)=>C.brokenwall(F,XA,XB,s=>h-.7+Math.sin(s*1.1+k+sz)*.8,{kind:'mud',t:.5,rough:.5,holes:S.map(s=>[s-.8,s+.8,0,2])})); FE.forEach((F,k)=>C.brokenwall(F,a,b,s=>h-.5,{kind:'mud',t:.5})); continue; }
      if(raw){ bx(XA+.2,XB-.2,0,h-.1,a+.2,b-.2,m.dark); [...FO.map(F=>[F,XA,XB]),...FE.map(F=>[F,a,b])].forEach(([F,p,q])=>C.wall(F,p,q,0,h,'buff',{k:.8,cols:C.RAW,holes:F.ax==='z'?S.map(s=>[s-.8,s+.8,.3,h]):[]})); continue; }
      bx(XA+.12,XB-.12,0,KH-.04,a+.12,b-.12,m.black); const P=S.map(s=>[s,.12]); FO.forEach((F,k)=>{ const out=(sz>0)===(k===0); [0,1].forEach(q=>C.archwins(F,P.filter((_,i)=>i%2===q),1.65,2.15,{fill:q||!out?'lattice':'glass',q:out&&q?C.TURQ:undefined,warm:.4,rw:.18,rd:.22,sill:0,nx:3,ny:2})); C.wall(F,XA,XB,0,KH,'mud',{k:.7,holes:C.archholes(P,1.65,2.15)}); }); FE.forEach(F=>C.wall(F,a,b,0,KH,'mud',{k:.7})); { const L=[]; for(let i=0;i<10;i++) bb(L,XA-.1+i*2+.01,XA-.1+(i+1)*2-.01,KH-.14,KH+.06,a-.08,b+.08,shade(pick(C.CREAM),.06)); mesh(L); } } };
  // wind tower behind the generator, where the exhaust stack stood
  const wind=(o={})=>C.badgir(GX+.1,GZ+3.9,o.h||14.6,{w:2.8,slots:2,k:.85,...o});

  // Y columns in the valley, rafters from the valley to the girders, valley beam, purlins
  const frames=({primer=0,broken=0}={})=>{ const L=[],q=()=>primer?shade([176,134,84],.12):shade(pick(C.WALNUT),.12);
    FX.forEach((x,k)=>{ const lean=broken&&k===2; bb(L,x-.55,x+.55,.25,.4,-.55,.55,[198,186,160]);
      if(lean){ bb(L,x-.26,x+.26,.25,3.6,-.26,.26,q()); L.push([bg([x,3.6,0],[x+2.4,1.0,1.6],.22,.22,4),q()]); return; }
      bb(L,x-.26,x+.26,.25,4.6,-.26,.26,q()); for(const sz of [1,-1]) beam(L,[x,4.4,0],[x,ry(3.0)-.35,sz*3.0],.3,.3,q()); beam(L,[x,4.4,0],[x,YV-.3,0],.3,.3,q());
      if(!(broken&&k===1)) for(const sz of [1,-1]) beam(L,[x,YV-.1,sz*.4],[x,YE-.15,sz*ZC],.32,.6,q()); });
    if(!broken){ bb(L,CX0+.3,CX1-.3,YV-.55,YV-.1,-.28,.28,q()); for(const sz of [1,-1]) for(let i=1;i<6;i++){ const z=sz*i*ZC/6; bb(L,CX0+.3,CX1-.3,ry(z)-.32,ry(z)-.12,z-.09,z+.09,q()); } }
    else { bb(L,FX[0]+.3,FX[1]+1.2,YV-.55,YV-.1,-.28,.28,q()); L.push([bg([FX[2]+.2,3.6,0],[FX[3],YV-.3,.2],.2,.2,4),q()]); }
    mesh(L); };
  // lattice girders standing on each stack, carrying the eaves
  const girders=({broken=0}={})=>{ const L=[],Q=broken?[104,104,96]:C.WALNUT[1],n=10;
    for(const sz of [1,-1]){ const z=sz*ZC; if(broken&&sz<0){ bb(L,XA,XA+6,YT,YT+.3,z-.18,z+.18,Q); L.push([bg([XA+6,YT+.2,z],[XB-2,.8,sz*(ZC+2.2)],.16,.16,4),Q],[bg([XA+6.5,YE-.5,z],[XB-1,1.6,sz*(ZC+1.4)],.16,.16,4),Q]); continue; }
      bb(L,XA,XB,YT,YT+.3,z-.18,z+.18,Q); bb(L,XA-.2,XB+.2,YE-.55,YE-.15,z-.2,z+.2,Q);
      for(let i=0;i<n;i++){ const a=XA+i*(XB-XA)/n,b=a+(XB-XA)/n; L.push([bg([a,YT+.2,z],[b,YE-.35,z],.08,.08,4),Q]); bb(L,a-.07,a+.07,YT+.3,YE-.5,z-.12,z+.12,Q); } bb(L,XB-.07,XB+.07,YT+.3,YE-.5,z-.12,z+.12,Q); }
    mesh(L,m.beam); };
  // the two roof slopes in white sheets; two rows of solar water heaters and skylights on the far slope
  const lean=(sz,x0,x1,cols=[[214,196,158],[204,185,146],[222,206,170],[196,176,136]])=>{ const y0=YV+.12,y1=YV+.12+(YE-YV)*ZE/ZC,a=sz>0?x0:x1,b=sz>0?x1:x0; C.seamroof({kind:'lean',A:[a,y0,0],B:[b,y0,0],C:[b,y1,sz*ZE],D:[a,y1,sz*ZE],cols,tw:1.05,th:2.0,band:0,snow:0,s:.6}); };
  const roofs=({part=0}={})=>{ const xm=(CX0+CX1)/2, an=Math.atan((YE-YV)/ZC); lean(-1,CX0,CX1); lean(1,part?xm:CX0,CX1);
    if(!part) for(const x of [xm-6.2,xm,xm+6.2]) C.lay(()=>C.evapcoolers(0,0,.35,{n:1,k:1.35,duct:0}),[x,ry(6.6)+.1,6.6],[-an*.0,0,0]); else rug(.45); };
  // the far slope as one giant carpet: dark red field with a centre medallion, corner pieces and three borders. share: how far it is unrolled
  const rug=(share=1)=>{ const x0=CX0+.25,x1=CX1-.25,z0=-ZE+.35,z1=-.75,xe=x0+(x1-x0)*share,P=C.painter(),M=(u,v,k)=>[u,ry(v)+.62+k+.1*Math.cos((u-x0)*1.3)*Math.sin((v-z0)*.9),v],RD=[[146,30,34],[134,25,31],[158,38,38]],NV=[[14,74,82],[18,84,90]],CRM=C.CREAM,OC=C.OCHRE;
    const cell=.62,nx=Math.round((x1-x0)/cell),nz=Math.round((z1-z0)/cell),w=(x1-x0)/nx,d=(z1-z0)/nz,cx=(nx-1)/2,cz=(nz-1)/2; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ if(x0+(i+.5)*w>xe) continue; const e=Math.min(i,nx-1-i,j,nz-1-j),dx=Math.abs(i-cx),dz=Math.abs(j-cz),md=dx/1.75+dz/1.0,cd=(nx/2-dx-3)/1.6+(nz/2-dz-3);
      const q=e===0?CRM:e===1?NV:e===2?(((i+j)%2)?OC:RD):e===3?CRM:md<1.3?OC:md<2.6?NV:md<3.4?CRM:md<4.6?[[40,178,164],[28,160,148]]:md<5.2?CRM:cd<2.6?NV:cd<3.4?CRM:((i*3+j*5)%11===0?OC:RD); P.plate(M,x0+i*w+.012,x0+(i+1)*w-.012,z0+j*d+.012,z0+(j+1)*d-.012,-.06,.04,shade(pick(q),.1)); } P.done(m.any);
    const L=[]; for(let j=0;j<nz*2;j++){ const z=z0+(j+.5)*d/2; for(const x of share<1?[x0-.18]:[x0-.18,x1+.18]) bb(L,x-.2,x+.2,ry(z)+.56,ry(z)+.64,z-.08,z+.08,shade(CRM[0],.08)); } for(let i=0;i<=5;i++) for(const z of [z0+.2,z1-.2]) L.push([bg([x0+.2+(x1-x0-.4)*i/5,ry(z)+.1,z],[x0+.2+(x1-x0-.4)*i/5,ry(z)+.62,z],.06,.06,4),[116,72,42]]); if(share<1) L.push([at(cy(.42,.42,z1-z0,12),xe+.3,ry((z0+z1)/2)+.95,(z0+z1)/2,PI/2-Math.atan((YE-YV)/ZC)*-1,0,0),[150,40,36]]); mesh(L); };
  const awning=()=>rug();
  const sign=()=>C.hsign(face('x',CX1+.2),5.0,7.0,'تعمیرگاه',{size:1.3,pad:.45});
  // valley gutter with downpipes, white fascias on both eaves, verge trims on the V ends, team on the fascias and the sunny verge
  const edges=({part=0}={})=>{ const L=[]; bb(L,CX0-.1,CX1+.1,YV+.05,YV+.55,-.55,.55,W); bb(L,CX0-.1,CX1+.1,YV+.05,YV+.2,-.4,.4,[60,66,70]);
    for(const x of [FX[1],FX[2]]) L.push([bg([x+.4,YV+.1,.3],[x+.4,.3,.3],.14,.14,8),W]);
    for(const sz of [1,-1]){ const z=sz*(ZE+.1); bb(L,CX0-.1,CX1+.1,YE+.05,YE+.75,z-.18,z+.18,W); bb(L,CX0-.1,CX1+.1,YE-.1,YE+.05,z-.25,z+.25,[60,66,70]); L.push([bg([XA+.6,YE,z],[XA+.6,YT+.2,z],.12,.12,8),W]); }
    for(const x of [CX0-.1,CX1+.1]) for(const sz of [1,-1]) beam(L,[x,YV+.35,0],[x,YE+.45,sz*(ZE+.1)],.22,.32,W);
    mesh(L); trim(face('z',ZE+.28),CX0,CX1,YE+.4,.28); trim(flip(face('z',-ZE-.28)),CX0,CX1,YE+.4,.28);
    const T=[]; for(const sz of [1,-1]) beam(T,[CX1+.22,YV+.25,sz*.6],[CX1+.22,YE+.3,sz*(ZE-.1)],.08,.2,[255,255,255]); mesh(T,m.team); };
  // under the roof: high-bay lights over the lanes, a cable tray, hose reels and red tool cabinets at the Y columns
  const underside=()=>{ const L=[],G=[]; for(const x of [-9.9,-3.3,3.3]) for(const z of [-4.3,4.3]){ bb(L,x-.5,x+.5,ry(z)-1.2,ry(z)-.95,z-.5,z+.5,DK); bb(G,x-.42,x+.42,ry(z)-1.24,ry(z)-1.2,z-.42,z+.42,LT); L.push([bg([x,ry(z)-.95,z],[x,ry(z)-.3,z],.03,.03,4),DK]); }
    bb(L,CX0+.6,CX1-.6,YV-.9,YV-.75,-.75,-.4,[150,156,160]); for(const x of FX.slice(1,3)){ bb(L,x-.3,x+.3,2.0,2.7,.26,.42,RED); c8(L,x,2.1,.7,.3,.2,[40,40,40]); bb(L,x-.45,x+.45,.25,1.3,-.95,-.3,RED); } mesh(L); mesh(G,m.sign); };

  // generator container behind the -z lane, exhaust stack, day tank on cradles
  const generator=()=>{ cont(GX,0,GZ,SANDS[1],true); const F=flip(face('x',GX-1.45)),L=[]; for(let i=0;i<6;i++) F.bb(L,GZ-2.6+i*.8,GZ-2.1+i*.8,1.0,2.2,0,.08,[92,84,62]);
    wind(); L.push([bg([GX,2.75,GZ+1.4],[GX,4.4,GZ+1.4],.16,.16,8),DK]); mesh(L); };

  // slewing jib crane on its pad: yellow pillar, jib over the tank, trolley, tie rod, team band under the head, power pack on the hook
  const cranePad=()=>{ const L=[]; bb(L,CRX-1.4,CRX+1.4,0,.55,CRZ-1.4,CRZ+1.4,[198,186,160]); const n=16; for(let i=0;i<n;i++){ const t=i/n; bb(L,CRX+1.4,CRX+1.44,.05,.5,CRZ-1.4+t*2.8,CRZ-1.4+(t+1/n)*2.8,i%2?[26,24,20]:YEL); bb(L,CRX-1.4+t*2.8,CRX-1.4+(t+1/n)*2.8,.05,.5,CRZ+1.4,CRZ+1.44,i%2?[26,24,20]:YEL); } mesh(L); };
  const crane=({jib=1,load=1,broken=0}={})=>{ const L=[],T=[],Y2=YEL,hy=broken?6.8:MH,PR=.5;
    cranePad(); L.push([at(cy(.75,.75,.4,16),CRX,.75,CRZ),DK]); for(let k=0;k<8;k++){ const a=k*PI/4; L.push([at(cy(.07,.07,.2,6),CRX+Math.cos(a)*.64,.98,CRZ+Math.sin(a)*.64),GV]); }
    const segs=Math.round((hy-.95)/1.6); for(let j=0;j<segs;j++){ const y0=.95+j*(hy-.95)/segs; L.push([at(cy(PR,PR,(hy-.95)/segs-.06,18),CRX,y0+(hy-.95)/segs/2,CRZ),shade(Y2,.12)]); }
    if(broken){ L.push([bg([CRX,hy,CRZ],[CRX-.9,hy+1.7,CRZ+.6],.45,.38,12),shade(Y2,.1).map(v=>v*.7)]); beam(L,[CRX-.5,hy+1.3,CRZ+.4],[CRX-4.6,1.0,CRZ+2.2],.5,.7,Y2.map(v=>v*.7)); bb(L,CRX-6.0,CRX-4.0,.0,1.1,CRZ+1.3,CRZ+3.2,[44,46,48]); mesh(L); return; }
    for(let y=1.2;y<JY-.7;y+=.4) bb(L,CRX+PR+.02,CRX+PR+.06,y,y+.05,CRZ-.25,CRZ+.25,DK); for(const o of [-.25,.25]) bb(L,CRX+PR+.02,CRX+PR+.07,1.0,JY-.7,CRZ+o-.03,CRZ+o+.03,DK);
    T.push([at(cy(PR+.03,PR+.03,.8,18),CRX,JY-1.5,CRZ),[255,255,255]]);
    if(jib){ const J0=L.length; // slewing head, jib beam over the tank, counterweight, hoist motor, tie rod from the mast top, warning light
      L.push([at(cy(.75,.75,.6,16),CRX,JY-.3,CRZ),DK]); bb(L,CRX-.8,CRX+1.8,JY,JY+.85,CRZ-.5,CRZ+.5,shade(Y2,.1)); bb(L,CRX+1.0,CRX+2.1,JY-.5,JY+1.2,CRZ-.7,CRZ+.7,[190,180,150]); bb(L,CRX+.2,CRX+.9,JY+.85,JY+1.5,CRZ-.4,CRZ+.4,[70,76,82]);
      bb(L,JX,CRX-.3,JY+.15,JY+.85,CRZ-.25,CRZ+.25,shade(Y2,.1)); bb(L,JX,CRX-.3,JY+.06,JY+.16,CRZ-.4,CRZ+.4,shade(Y2,.15)); bb(L,JX,CRX-.3,JY+.84,JY+.94,CRZ-.4,CRZ+.4,shade(Y2,.15)); bb(L,JX-.1,JX+.1,JY+.0,JY+1.0,CRZ-.42,CRZ+.42,DK);
      L.push([bg([CRX,MH+.05,CRZ],[JX+.5,JY+.9,CRZ],.06,.06,5),DK]); L.push([at(new THREE.ConeGeometry(.52,.7,16),CRX,MH+.3,CRZ),shade(Y2,.1)]); L.push([at(new THREE.SphereGeometry(.13,8,6),CRX,MH+.75,CRZ),[255,80,40]]);
      const tx=TKX+3.3; bb(L,tx-.45,tx+.45,JY-.3,JY+.08,CRZ-.42,CRZ+.42,DK); bb(L,tx-.3,tx+.3,JY-.65,JY-.3,CRZ-.32,CRZ+.32,[60,66,70]);
      if(load){ const ly=5.0; for(const o of [-.08,.08]) L.push([bg([tx+o,JY-.65,CRZ],[tx+o,ly+1.7,CRZ],.03,.03,4),[30,30,30]]); bb(L,tx-.3,tx+.3,ly+1.3,ly+1.8,CRZ-.3,CRZ+.3,YEL);
        for(const [a,b] of [[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]]) L.push([bg([tx,ly+1.3,CRZ],[tx+a,ly+.75,CRZ+b],.02,.02,4),[30,30,30]]);
        // the power pack: engine block, radiator side, exhaust stubs, a red guard
        bb(L,tx-1.1,tx+1.1,ly-.7,ly+.7,CRZ-1.2,CRZ+1.2,[76,80,84]); bb(L,tx-1.15,tx-.3,ly-.6,ly+.75,CRZ-1.25,CRZ+1.25,[54,58,62]); for(let i=0;i<5;i++) bb(L,tx-1.18,tx-1.12,ly-.5,ly+.6,CRZ-1.0+i*.5,CRZ-.8+i*.5,[30,32,30]);
        L.push([at(cy(.16,.16,.6,8),tx+.4,ly+.95,CRZ+.6),[96,92,86]],[at(cy(.16,.16,.6,8),tx+.4,ly+.95,CRZ-.6),[96,92,86]]); bb(L,tx+.3,tx+.9,ly+.7,ly+.92,CRZ-.9,CRZ+.9,[176,58,40]); bb(L,tx+.2,tx+1.1,ly-.9,ly-.7,CRZ-1.0,CRZ+1.0,DK); } const J=L.splice(J0), jm=mesh(J), sg=H.group(CRX,0,CRZ); sg.name='jib'; sg.add(jm); jm.position.set(-CRX,0,-CRZ); }
    mesh(L); mesh(T,m.team); };

  // the tank under repair (engine deck open under the crane) and a cargo truck in the other lane
  const vehicles=()=>{ C.tank(TKX,TKZ,PI,{aim:.2}); const L=[]; bb(L,TKX+2.2,TKX+4.3,1.95,2.02,TKZ-1.3,TKZ+1.3,[18,18,18]); bb(L,TKX+2.1,TKX+2.3,1.95,3.4,TKZ-1.4,TKZ+1.4,[168,158,120]); mesh(L);
    truck(.6,4.3,0,[190,172,126],'box'); };
  // tools and parts kept tight to the lanes and the apron: tyre stacks, road wheels, drums, a track run, a crate of spares
  const props=()=>{ const L=[]; wheel(L,-11.6,2.4,3); wheel(L,-11.6,4.4,2); for(let i=0;i<4;i++) L.push([at(cy(.45,.45,.3,14),TKX-1+i*.9,.45,TKZ-3.4,PI/2),[40,42,40]]);
    for(const [x,z,q] of [[12.4,-7.6,[176,58,40]],[12.4,-6.3,[176,156,110]],[11.1,-7.6,[176,58,40]]]) drum(L,x,z,q,.0);
    for(let i=0;i<10;i++) bb(L,-12.4+i*.62,-11.86+i*.62,.25,.42,-3.2,-2.0,[50,52,48]); bb(L,-12.6,-6,.25,.3,-3.3,-1.9,[150,152,148]);
    bb(L,9.6,11.0,.25,.4,-2.6,-1.2,[176,134,84]); for(let j=0;j<3;j++) bb(L,9.7,10.9,.4+j*.32,.7+j*.32,-2.5,-1.3,shade([184,164,118],.2)); mesh(L); };
  const rags=()=>{ const M=[]; for(let i=0;i<46;i++) M.push([at(GEO(.8+R()*.9,.05,.7+R()*.8),-11.5+R()*17,.5+R()*1.0,1+R()*7.2,J(.6),R()*3,J(.6)),shade(pick([[168,34,34],[14,74,82],[246,236,210],[230,170,52]]).map(v=>v*.62),.25)]); mesh(M); };
  return {awning,arcades,wind,sign,rags,slab,pads,containers,frames,girders,roofs,edges,underside,generator,cranePad,crane,vehicles,props,beam};
}
}
