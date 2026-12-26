// Chinese field repair station (cn-fieldRepair), 2 × 2 tiles: the same plan as `fieldRepair`. Kept: two stacks of workshop containers with the
// butterfly (V) roof over two repair lanes, Y columns in the valley, the yellow slewing jib crane with the power pack on its hook (same named
// part and motion) over a tank, truck in the second lane, outside walkway and stair, generator with its stack.
// Chinese: the V roof is grey-green tile with rolls, a ridge along both high eaves and upturned corners; the containers are army green below and
// cream above with red window frames; red columns and a painted beam frame the lanes under a red 维修站 (repair station) board; a tiled eave runs
// along the walkway; a Chinese tank and a green box truck.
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

registerBuilding({ id:'cn-fieldRepair', name:'Chinese Field Repair Station', role:'Repairs vehicles near the front · 2 × 2 tiles', dist:84, ty:5.0, seed:52,
// the jib crane slews slowly with the power pack on its hook, about 30 degrees either way over the tank and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('jib'); if(g) g.rotation.y+=.5*Math.sin(2*Math.PI*t); } },

build(H){ const P=parts(H); P.slab(); P.containers(); P.frames(); P.girders(); P.roofs(); P.edges(); P.gate(); P.underside(); P.generator(); P.crane(); P.vehicles(); P.props(); },

// 1: floor slab and container pads cast, valley column footings with first stubs, crane pad, steel and one container delivered
build1(H){ const P=parts(H), {bb,mesh,shade,pick,siteboard,PRIMER}=H; P.slab({paint:0}); P.cranePad(); P.pads();
  const L=[]; for(const x of FX){ bb(L,x-.32,x+.32,.25,1.5,-.32,.32,shade(pick(PRIMER),.2)); bb(L,x-.6,x+.6,.25,.32,-.6,.6,[150,148,142]); }
  for(let i=0;i<5;i++) bb(L,-7,3,.25+i*.36,.55+i*.36,2.4+(i%2)*.1,2.9+(i%2)*.1,shade(pick(PRIMER),.25)); for(let i=0;i<13;i++) for(let j=0;j<3;j++) bb(L,-6.9+i*.52,-6.42+i*.52,.4+j*.4,.76+j*.4,4.4,6.0,shade(pick(P.C.GREEN_TILE),.25)); [-6,-1].forEach(x=>bb(L,x-.1,x+.1,.25,.4,4.2,6.2,[176,134,84]));
  mesh(L); H.cont(KXS[0],0,ZC,GRN[0],false); siteboard(9.6,4.0,0); },

// 2: lower containers placed on both sides, Y columns, valley beam and rafters up, crane pillar standing
build2(H){ const P=parts(H), {siteboard,bb,bg,mesh,YEL}=H; P.slab({paint:0}); P.pads(); P.containers({level:1}); P.frames({primer:1}); P.cranePad(); P.crane({jib:0});
  // temporary shores from the container roofs hold the rafter ends until the girders go on
  const L=[]; for(const x of FX) for(const sz of [1,-1]){ L.push([bg([x,KH,sz*ZC],[x,YE-.5,sz*ZC],.1,.1,6),YEL]); bb(L,x-.3,x+.3,KH,KH+.12,sz*ZC-.3,sz*ZC+.3,[150,152,150]); } mesh(L); siteboard(9.6,4.0,0); },

// 3: stacks complete, girders on, roof sheeted on the far slope and half the near one, crane jib on, no load yet
build3(H){ const P=parts(H), {siteboard,scaffold,face}=H; P.slab(); P.pads(); P.containers({stair:0}); P.frames(); P.girders(); P.roofs({part:1}); P.edges({part:1}); P.gate({sign:0}); P.crane({load:0});
  scaffold(face('x',XB+.1),-ZO+.2,-KZ-.2,9.6,.15); siteboard(9.6,4.0,0); },

// 1: just hit: roof torn off, one girder down, containers burnt and one office knocked askew, crane jib snapped, tank burnt out
destroyed1(H){ const P=parts(H), {scorch,rubble,tank,m}=H, C=P.C; scorch(-14,13,-11,11);
  P.slab({paint:0,burnt:1}); P.pads(); P.containers({burnt:1}); P.frames({broken:1}); P.girders({broken:1}); P.crane({broken:1});
  tank(TKX,TKZ,Math.PI-.12,{turret:0,hull:m.dark,dark:m.rub});
  // one bay of the near slope torn loose: still hooked on the valley, its outer edge down on the containers
  P.slope(FX[2]+.3,FX[3]-.3,(x,t)=>[x,YV-.25-t*(YV-YT-1.0),.4+t*(KZ-.4)],{cols:C.GREEN_TILE.concat(P.BT),cover:(i,j)=>(i*7+j*5)%11>0});
  C.tilefall(-12,5,.6,8,110,C.GREEN_TILE,.9); C.tilefall(-12,2,-8,-1,70,C.GREEN_TILE,.8);
  rubble(-12.4,6,-8.4,8.4,2.0,150,{ember:.08}); },

// 2: a low heap on the slab, crushed container shells, the crane pillar lying bent across the apron, no team colour
destroyed2(H){ const P=parts(H), {bb,mesh,shade,bg,scorch,rubble,YEL}=H, C=P.C; scorch(-14,13,-11,11);
  P.slab({paint:0,burnt:1}); P.cranePad(); P.pads();
  const L=[]; for(const sz of [1,-1]) for(const x of KXS){ bb(L,x-3.3,x+3.3,0,1.1,sz*ZC-1.3,sz*ZC+1.3,shade([92,88,84],.2)); for(let i=0;i<10;i++) bb(L,x-3.2+i*.66,x-2.95+i*.66,.1,1.15,sz*ZC-1.4,sz*ZC+1.4,[72,68,64]); }
  for(const x of FX) bb(L,x-.3,x+.3,.25,.8+Math.abs(Math.sin(x+1))*1.3,-.3,.3,[70,66,62]);
  L.push([bg([CRX,.6,CRZ],[CRX-4.5,.7,CRZ+2.4],.42,.42,10),shade(YEL,.2).map(v=>v*.7)],[bg([CRX-4.5,.7,CRZ+2.4],[CRX-8.6,.5,CRZ+5.8],.42,.42,10),shade(YEL,.2).map(v=>v*.65)],[bg([CRX-1,.5,CRZ-1],[CRX-6.4,.45,CRZ-2.4],.25,.25,4),YEL.map(v=>v*.6)]);
  mesh(L); rubble(-12.6,9,-8.4,8.4,1.7,210,{ember:.03}); C.tilefall(-12.4,7,-8,8,190,C.GREEN_TILE,1.3); }
});

const GRN=[[104,120,88],[94,110,80],[112,128,96],[98,116,86]], CRM=[[214,199,166],[204,188,154],[222,208,177],[208,194,160]];   // container paints
// ---------- the parts, shared by the states ----------
function parts(H){
  const {THREE,m,PI,V,Y,R,J,cy,at,bg,bb,bx,shade,pick,mesh,GEO,face,roof,trim,glaze,shutter,unit,stack,lattice,stairs,cont,tank,truck,drum,wheel,c8,STEEL,YEL,RED,BLU,BURNT,PRIMER}=H;
  const C=CN(H), RD=C.RED[0], BT=C.GREEN_TILE.map(q=>q.map(a=>a*.62+14)).concat([[52,50,46],[64,62,56]]);
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], GV=[176,184,188];
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  // straight member between two points, rectangular section w × h, kept upright
  const beam=(L,a,b,w,h,q)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A),len=d.length(),g=GEO(w,h,len),mx=new THREE.Matrix4().lookAt(B,A,Math.abs(d.y)>len*.98?V(1,0,0):Y); mx.setPosition(A.clone().add(B).multiplyScalar(.5)); g.applyMatrix4(mx); L.push([g,q]); };

  // repair floor between the stacks: cast panels, lane lines, drain, hazard kerb on the apron
  const slab=({paint=1,burnt=0}={})=>{ const L=[],P=[],nx=8,nz=6; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x0=SX0+i*(SX1-SX0)/nx,z0=-KZ+j*2*KZ/nz; if(z0>=-.01&&x0>XB+.3) continue; bb(L,x0+.03,x0+(SX1-SX0)/nx-.03,0,.25,z0+.03,z0+2*KZ/nz-.03,burnt?shade([108,104,98],.2):shade([166,164,158],.1)); } mesh(L);
    if(paint){ for(const [z,x1] of [[-KZ+.6,SX1-.8],[-.9,SX1-.8],[.9,XB+.6],[KZ-.6,XB+.6]]) bb(P,SX0+1,x1,.25,.27,z-.08,z+.08,YEL); for(let i=0;i<16;i++) bb(P,SX1-.3,SX1+.02,.02,.3,-KZ+i*KZ/16,-KZ+(i+1)*KZ/16,i%2?[26,24,20]:YEL);
      for(let i=0;i<7;i++) bb(P,SX1-1.6-i*.4,SX1-1.4-i*.4,.25,.27,-2.2,-1.3,[40,42,44]); mesh(P); } };
  const pads=()=>{ const L=[]; for(const sz of [1,-1]) for(let i=0;i<=3;i++){ const x=XA+i*6.6; for(const z of [KZ+.15,ZO-.15]) bb(L,x-.35,x+.35,0,.14,sz*z-.35,sz*z+.35,[150,148,142]); } mesh(L); };

  // ISO containers: two stacks of three, two high. level: how many tiers are in; burnt: the wreck
  const containers=({level=2,stair=1,burnt=0}={})=>{ 
    const col=q=>burnt?shade(pick(BURNT),.2):q;
    for(const [sz,o] of [[1,0],[-1,2]]) KXS.forEach((x,i)=>{ cont(x,0,sz*ZC,col(GRN[(i+o)%4]),false); if(level>1&&!(burnt&&sz>0&&i===2)) cont(x,KH,sz*ZC,col(CRM[(i+o+1)%4]),false); });
    if(burnt){ // the office on the sunny end knocked askew off the +z stack
      const L=[]; bb(L,KXS[2]-3.2,KXS[2]+3.2,KH+.1,KH+2.7,ZC-1.3,ZC+1.3,shade(pick(BURNT),.2)); for(let i=0;i<12;i++) bb(L,KXS[2]-3.0+i*.52,KXS[2]-2.75+i*.52,KH+.3,KH+2.5,ZC-1.4,ZC+1.4,[70,66,62]);
      L.forEach(e=>{ e[0].translate(-KXS[2],-KH,-ZC); e[0].rotateZ(-.3); e[0].rotateY(.16); e[0].translate(KXS[2]+.2,KH+.95,ZC); }); mesh(L); return; }
    const red=(L,F,a,b,y0,y1,n)=>{ for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.07,a+(b-a)*i/n+.07,y0,y1,.05,.3,shade(RD,.12)); F.bb(L,a-.15,b+.15,y1,y1+.16,0,.36,shade(RD,.12)); F.bb(L,a-.15,b+.15,y0-.16,y0,0,.42,[214,208,194]); };
    const L=[],Gl=[],F=face('z',ZO+.1),E=face('x',XB+.1),I=face('z',-KZ+.1);
    // +z stack, outer face: doors and lamps on the ground tier, AC units, office windows above, walkway, rails, stair down to the sunny end
    for(const x of KXS){ F.bb(L,x+.9,x+2.3,.3,2.5,0,.05,[70,38,30]); F.bb(L,x+1.0,x+2.2,.3,2.4,.04,.08,shade(RD,.1)); F.bb(L,x+1.85,x+1.95,1.1,1.3,.06,.12,GV); F.bb(L,x+.9,x+2.3,2.45,2.55,0,.5,DK); F.bb(Gl,x+1.2,x+2.0,2.4,2.45,.05,.45,LT); }
    unit(KXS[0]-1.2,.05,ZO+.6,1.0,.9,.8,1); unit(KXS[1]-1.4,.05,ZO+.6,1.0,.9,.8,1);
    if(level>1){ for(const x of KXS){ glaze(F,x-2.6,x+.4,KH+.9,KH+2.0,4,1,{warm:.2,fr:0}); red(L,F,x-2.6,x+.4,KH+.9,KH+2.0,4); } F.bb(L,KXS[2]+1.0,KXS[2]+2.2,KH+.2,KH+2.4,.05,.2,shade(RD,.1)); C.star(F,KXS[1]+1.8,KH+1.4,.62,{q:[186,46,34],d:.12});
      C.pent(face('z',ZO+.1),XA-.1,XB+.1,KH*2-.18,1.05,{cols:C.GREEN_TILE,h:.5,tw:.85,th:.62,lift:.35,band:1}); trim(E,-ZO,-KZ,KH*2-.35,.3); trim(E,KZ,ZO,KH*2-.35,.3);
      const z0=ZO+.12,z1=z0+1.05; for(let i=0;i<21;i++) bb(L,XA+i*.943,XA+(i+1)*.943-.05,KH-.12,KH,z0,z1,[96,104,110]);
      for(const x of [XA+.3,KXS[0]+.3,KXS[1]+.3,KXS[2]+.3,XB-.3]) L.push([bg([x,KH-.12,z0],[x,KH-1.1,z0],.05,.05,4),DK]);
      for(const h of [.55,1.1]) L.push([bg([XA,KH+h,z1],[XB,KH+h,z1],.035,.035,5),YEL],[bg([XA,KH+h,z0],[XA,KH+h,z1],.035,.035,5),YEL]);
      for(let i=0;i<=12;i++) L.push([bg([XA+i*1.65,KH,z1],[XA+i*1.65,KH+1.1,z1],.035,.035,5),YEL]);
      if(stair){ stairs(face('x',XB),z0,z1,0,11,.25,.36,[150,158,164]); L.push([bg([XB,KH+1.0,z1],[XB+11*.36,1.0,z1],.035,.035,5),YEL]); for(let i=0;i<4;i++){ const x=XB+i*1.3; L.push([bg([x,KH-(i*1.3/.36)*.25,z1],[x,KH-(i*1.3/.36)*.25+1.0,z1],.035,.035,5),YEL]); } } }
    // sunny ends: the -z workshop with its shutter up, bench and light inside; store doors on the +z stack; offices glazed above
    E.bb(L,-ZO+.25,-KZ-.25,.3,1.75,0,.06,[20,20,20]); shutter(E,-ZO+.25,-KZ-.25,1.75,2.55,[196,200,200]); E.bb(L,-ZO+.35,-KZ-.35,.95,1.05,0,.35,[176,134,84]); E.bb(Gl,-ZO+.4,-KZ-.4,1.6,1.68,.02,.1,LT); E.bb(L,-ZO+.1,-KZ-.1,2.6,2.7,0,.8,DK);
    E.bb(L,KZ+.15,ZO-.15,.15,2.6,0,.05,[92,108,78]); for(const z of [KZ+.7,KZ+1.15,KZ+1.55,KZ+2.0]) E.bb(L,z-.04,z+.04,.25,2.5,.05,.14,GV); E.bb(L,KZ+1.33,KZ+1.37,.15,2.6,.05,.1,[30,30,30]);
    if(level>1){ for(const [a,b] of [[-ZO+.4,-KZ-.4],[KZ+.4,ZO-.4]]){ glaze(E,a,b,KH+.9,KH+2.0,2,1,{warm:.3,fr:0}); red(L,E,a,b,KH+.9,KH+2.0,2); } }
    // lane side of the -z stack: open workshop bays with benches and lights
    for(const x of KXS.slice(0,2)){ I.bb(L,x-2.4,x+2.4,.35,1.75,0,.06,[20,20,20]); shutter(I,x-2.4,x+2.4,1.75,2.55,[196,200,200]); I.bb(L,x-2.3,x+2.3,.9,1.0,0,.3,[176,134,84]); I.bb(Gl,x-2.2,x+2.2,1.55,1.62,.02,.1,LT); }
    mesh(L); if(Gl.length) mesh(Gl,m.sign); };

  // Y columns in the valley, rafters from the valley to the girders, valley beam, purlins
  const frames=({primer=0,broken=0}={})=>{ const L=[],q=()=>primer?shade(pick(PRIMER),.2):shade(pick(STEEL),.15);
    const cq=()=>primer||broken?q():shade(RD,.12);
    FX.forEach((x,k)=>{ const lean=broken&&k===2; bb(L,x-.55,x+.55,.25,.4,-.55,.55,[150,148,142]);
      if(lean){ bb(L,x-.26,x+.26,.25,3.6,-.26,.26,q()); L.push([bg([x,3.6,0],[x+2.4,1.0,1.6],.22,.22,4),q()]); return; }
      bb(L,x-.28,x+.28,.25,4.6,-.28,.28,cq()); if(!broken) bb(L,x-.42,x+.42,.4,.95,-.42,.42,[196,188,170]); for(const sz of [1,-1]) beam(L,[x,4.4,0],[x,ry(3.0)-.35,sz*3.0],.3,.3,cq()); beam(L,[x,4.4,0],[x,YV-.3,0],.3,.3,cq());
      if(!(broken&&k===1)) for(const sz of [1,-1]) beam(L,[x,YV-.1,sz*.4],[x,YE-.15,sz*ZC],.32,.6,q()); });
    if(!broken){ bb(L,CX0+.3,CX1-.3,YV-.55,YV-.1,-.28,.28,q()); for(const sz of [1,-1]) for(let i=1;i<6;i++){ const z=sz*i*ZC/6; bb(L,CX0+.3,CX1-.3,ry(z)-.32,ry(z)-.12,z-.09,z+.09,q()); } }
    else { bb(L,FX[0]+.3,FX[1]+1.2,YV-.55,YV-.1,-.28,.28,q()); L.push([bg([FX[2]+.2,3.6,0],[FX[3],YV-.3,.2],.2,.2,4),q()]); }
    mesh(L,primer?m.any:m.beam); };
  // lattice girders standing on each stack, carrying the eaves
  const girders=({broken=0}={})=>{ const L=[],Q=STEEL[1],n=10;
    for(const sz of [1,-1]){ const z=sz*ZC; if(broken&&sz<0){ bb(L,XA,XA+6,YT,YT+.3,z-.18,z+.18,Q); L.push([bg([XA+6,YT+.2,z],[XB-2,.8,sz*(ZC+2.2)],.16,.16,4),Q],[bg([XA+6.5,YE-.5,z],[XB-1,1.6,sz*(ZC+1.4)],.16,.16,4),Q]); continue; }
      bb(L,XA,XB,YT,YT+.3,z-.18,z+.18,Q); bb(L,XA-.2,XB+.2,YE-.55,YE-.15,z-.2,z+.2,Q);
      for(let i=0;i<n;i++){ const a=XA+i*(XB-XA)/n,b=a+(XB-XA)/n; L.push([bg([a,YT+.2,z],[b,YE-.35,z],.08,.08,4),Q]); bb(L,a-.07,a+.07,YT+.3,YE-.5,z-.12,z+.12,Q); } bb(L,XB-.07,XB+.07,YT+.3,YE-.5,z-.12,z+.12,Q); }
    mesh(L,m.beam); };
  // a sheet of tiles between x0 and x1 on the surface f(x,t): pans with half-round rolls, dark underlay
  const slope=(x0,x1,f,{cols=C.GREEN_TILE,rows=9,cover=()=>1}={})=>{ const T=[],D=[],n=Math.round((x1-x0)/1.05),w=(x1-x0)/n; for(let i=0;i<n;i++) for(let j=0;j<rows;j++){ if(!cover(i,j)) continue; const x=x0+(i+.5)*w,a=f(x,j/rows),b=f(x,(j+1.06)/rows>1?1:(j+1.06)/rows),q=shade(pick(cols),.32); C.beam(T,a,b,w*.97,.1,q.map(v=>v*.64),.1); const o=v=>[v[0],v[1]+.17,v[2]]; T.push([bg(o(a),o(b),w*.27,w*.3,7),q]); C.beam(D,a,b,w,.08,[34,32,30],-.02); } mesh(T); mesh(D); };
  // the two roof slopes in grey-green tile, skylight strips, a solar field on the far slope
  const roofs=({part=0}={})=>{ const k=(YE-YV)/ZC,an=Math.atan(k),rise=(YE-YV)*ZE/ZC;
    // tiles: x along the valley, t 0 at the valley .. 1 at the high eave; the four outer corners sweep up
    const pt=sz=>(x,t)=>{ const e=Math.max(0,1-Math.min(x-CX0,CX1-x)/4.5), g=e*e*t*t, z=.42+t*(ZE-.32); return [x+(x>0?1:-1)*g*.25,YV+(YE-YV)*z/ZC+.12+g*1.0,sz*z]; };
    slope(CX0,CX1,pt(-1)); slope(part?CX1-(CX1-CX0)*.5:CX0,CX1,pt(1)); if(part) return;
    // ridge along each high eave with a curled block at both ends
    const RL=[]; for(const sz of [1,-1]){ const f=pt(sz),n=18; for(let i=0;i<n;i++){ const a=f(CX0+(CX1-CX0)*i/n,1),b=f(CX0+(CX1-CX0)*(i+.95)/n,1); C.beam(RL,a,b,.5,.42,shade(C.GREEN_TILE[3],.2),.3); C.beam(RL,a,b,.3,.2,shade(C.GREEN_TILE[2],.2),.58); } for(const x of [CX0,CX1]){ const p=f(x,1),s=x>0?1:-1; C.beam(RL,[p[0]-s*.3,p[1]+.3,p[2]],[p[0]+s*.35,p[1]+.95,p[2]+sz*.2],.42,.42,C.GREEN_TILE[2]); C.beam(RL,[p[0]+s*.35,p[1]+.8,p[2]+sz*.2],[p[0]+s*.25,p[1]+1.35,p[2]+sz*.2],.3,.3,C.GREEN_TILE[2]); } } mesh(RL);
    const Q=[],S=[]; for(const sz of [-1]) for(const z0 of [2.2]) for(let i=0;i<6;i++){ const x=CX0+1.8+i*3.4; if(part&&sz>0&&x<CX1-(CX1-CX0)*.5) continue; if(sz<0&&z0>5) continue; for(let j=0;j<2;j++){ const z=sz*(z0+j*.75); Q.push([at(GEO(2.0,.36,.62),x,ry(z)+.55,z,sz*an,0,0),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.35)]); } }
    // solar array on the far slope: two blocks of framed modules on rails
    const R2=[]; for(const b of [0,1]) for(let i=0;i<5;i++) for(let j=0;j<2;j++){ const z=-(4.6+j*1.16),x=CX0+2.0+b*9.0+i*1.66; S.push([at(GEO(1.56,.12,1.06),x,ry(z)+.86,z,-an,0,0),shade([34,50,76],.6)]); R2.push([at(GEO(1.62,.08,1.12),x,ry(z)+.78,z,-an,0,0),[196,202,206]]); }
    for(const b of [0,1]) for(const z of [-4.3,-5.9]) R2.push([at(GEO(8.4,.36,.12),CX0+2.0+b*9.0+3.32,ry(z)+.58,z,-an,0,0),[150,156,160]]); mesh(R2);
    mesh(Q,m.pane); mesh(S,m.pane); };
  // valley gutter with downpipes, white fascias on both eaves, verge trims on the V ends, team on the fascias and the sunny verge
  const edges=({part=0}={})=>{ const L=[]; for(let i=0;i<14;i++){ const a=CX0-.1+i*(CX1-CX0+.2)/14,b=a+(CX1-CX0+.2)/14-.05; bb(L,a,b,YV+.05,YV+.5,-.5,.5,[70,76,78]); for(const o of [-.5,.5]) bb(L,a,b,YV+.05,YV+.72,o-.13,o+.13,shade([176,172,158],.1)); }
    for(const x of [FX[1],FX[2]]) L.push([bg([x+.4,YV+.1,.3],[x+.4,.3,.3],.14,.14,8),W]);
    for(const sz of [1,-1]){ const z=sz*(ZE+.1); if(!part||sz<0) bb(L,CX0+.2,CX1-.2,YE-.45,YE+.1,z-.18,z+.14,shade(RD,.1)); else bb(L,CX0+.2,CX1-.2,YE-.45,YE-.1,z-.18,z+.14,shade(RD,.1)); L.push([bg([XA+.6,YE,z],[XA+.6,YT+.2,z],.12,.12,8),W]); }
    for(const x of [CX0-.1,CX1+.1]) for(const sz of [1,-1]) { beam(L,[x,YV-.1,0],[x,YE-.1,sz*(ZE-.1)],.24,.42,shade(RD,.1)); }
    mesh(L); trim(face('z',ZE+.24),CX0+.2,CX1-.2,YE-.18,.16); trim(flip(face('z',-ZE-.24)),CX0+.2,CX1-.2,YE-.18,.16);
    const T=[]; for(const sz of [1,-1]) beam(T,[CX1+.26,YV+.0,sz*.6],[CX1+.26,YE-.12,sz*(ZE-.3)],.1,.24,[255,255,255]); mesh(T,m.team); };
  // front of the lanes: painted beam between the stack and the valley column, the station's name board hung under it over the truck lane
  const gate=({sign=1}={})=>{ const L=[],F=face('x',XB+.1); C.painted(L,F,.3,KZ,5.55,6.25,-.45,.1); [.75,KZ-.35].forEach(z=>F.bb(L,z-.16,z+.16,6.2,ry(z)-.2,-.35,0,shade(RD,.1))); F.bb(L,KZ-.45,KZ+.05,.25,5.6,-.5,.05,shade(RD,.1)); F.bb(L,KZ-.6,KZ+.05,.25,.9,-.6,.15,[196,188,170]); mesh(L); if(sign) C.hsign(F,KZ/2+.15,5.75,'维修站',{size:1.55}); };
  // under the roof: high-bay lights over the lanes, a cable tray, hose reels and red tool cabinets at the Y columns
  const underside=()=>{ const L=[],G=[]; for(const x of [-9.9,-3.3,3.3]) for(const z of [-4.3,4.3]){ bb(L,x-.5,x+.5,ry(z)-1.2,ry(z)-.95,z-.5,z+.5,DK); bb(G,x-.42,x+.42,ry(z)-1.24,ry(z)-1.2,z-.42,z+.42,LT); L.push([bg([x,ry(z)-.95,z],[x,ry(z)-.3,z],.03,.03,4),DK]); }
    bb(L,CX0+.6,CX1-.6,YV-.9,YV-.75,-.75,-.4,[150,156,160]); for(const x of FX.slice(1,3)){ bb(L,x-.3,x+.3,2.0,2.7,.26,.42,RED); c8(L,x,2.1,.7,.3,.2,[40,40,40]); bb(L,x-.45,x+.45,.25,1.3,-.95,-.3,RED); } mesh(L); mesh(G,m.sign); };

  // generator container behind the -z lane, exhaust stack, day tank on cradles
  const generator=()=>{ cont(GX,0,GZ,GRN[1],true); const F=flip(face('x',GX-1.45)),L=[]; for(let i=0;i<6;i++) F.bb(L,GZ-2.6+i*.8,GZ-2.1+i*.8,1.0,2.2,0,.08,[60,66,58]);
    stack(GX,GZ+2.3,11.5,.36,{y0:2.75,band:0,q:[176,178,172]}); L.push([bg([GX,2.75,GZ+1.6],[GX,3.4,GZ+2.3],.2,.2,8),[150,152,150]]); bb(L,GX-.6,GX+.6,2.75,2.95,GZ+1.7,GZ+3.0,DK);
    L.push([at(cy(.85,.85,3.0,14),GX,1.1,GZ+5.0,PI/2),[200,204,202]]); for(const z of [GZ+4.0,GZ+6.0]) bb(L,GX-.75,GX+.75,0,.55,z-.15,z+.15,DK); L.push([bg([GX+.6,.5,GZ+3.6],[GX+.6,.5,GZ+3.0],.06,.06,6),DK]); mesh(L); };

  // slewing jib crane on its pad: yellow pillar, jib over the tank, trolley, tie rod, team band under the head, power pack on the hook
  const cranePad=()=>{ const L=[]; bb(L,CRX-1.4,CRX+1.4,0,.55,CRZ-1.4,CRZ+1.4,[156,154,148]); const n=16; for(let i=0;i<n;i++){ const t=i/n; bb(L,CRX+1.4,CRX+1.44,.05,.5,CRZ-1.4+t*2.8,CRZ-1.4+(t+1/n)*2.8,i%2?[26,24,20]:YEL); bb(L,CRX-1.4+t*2.8,CRX-1.4+(t+1/n)*2.8,.05,.5,CRZ+1.4,CRZ+1.44,i%2?[26,24,20]:YEL); } mesh(L); };
  const crane=({jib=1,load=1,broken=0}={})=>{ const L=[],T=[],Y2=YEL,hy=broken?6.8:MH,PR=.5;
    cranePad(); L.push([at(cy(.75,.75,.4,16),CRX,.75,CRZ),DK]); for(let k=0;k<8;k++){ const a=k*PI/4; L.push([at(cy(.07,.07,.2,6),CRX+Math.cos(a)*.64,.98,CRZ+Math.sin(a)*.64),GV]); }
    const segs=Math.round((hy-.95)/1.6); for(let j=0;j<segs;j++){ const y0=.95+j*(hy-.95)/segs; L.push([at(cy(PR,PR,(hy-.95)/segs-.06,18),CRX,y0+(hy-.95)/segs/2,CRZ),shade(Y2,.12)]); }
    if(broken){ L.push([bg([CRX,hy,CRZ],[CRX-.9,hy+1.7,CRZ+.6],.45,.38,12),shade(Y2,.1).map(v=>v*.7)]); beam(L,[CRX-.5,hy+1.3,CRZ+.4],[CRX-4.6,1.0,CRZ+2.2],.5,.7,Y2.map(v=>v*.7)); bb(L,CRX-6.0,CRX-4.0,.0,1.1,CRZ+1.3,CRZ+3.2,[44,46,48]); mesh(L); return; }
    for(let y=1.2;y<JY-.7;y+=.4) bb(L,CRX+PR+.02,CRX+PR+.06,y,y+.05,CRZ-.25,CRZ+.25,DK); for(const o of [-.25,.25]) bb(L,CRX+PR+.02,CRX+PR+.07,1.0,JY-.7,CRZ+o-.03,CRZ+o+.03,DK);
    T.push([at(cy(PR+.03,PR+.03,.8,18),CRX,JY-1.5,CRZ),[255,255,255]]);
    if(jib){ const J0=L.length; // slewing head, jib beam over the tank, counterweight, hoist motor, tie rod from the mast top, warning light
      L.push([at(cy(.75,.75,.6,16),CRX,JY-.3,CRZ),DK]); bb(L,CRX-.8,CRX+1.8,JY,JY+.85,CRZ-.5,CRZ+.5,shade(Y2,.1)); bb(L,CRX+1.0,CRX+2.1,JY-.5,JY+1.2,CRZ-.7,CRZ+.7,[150,152,150]); bb(L,CRX+.2,CRX+.9,JY+.85,JY+1.5,CRZ-.4,CRZ+.4,[70,76,82]);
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
  const vehicles=()=>{ C.tank(TKX,TKZ,PI,{aim:.2}); const L=[]; bb(L,TKX+2.2,TKX+4.3,1.95,2.02,TKZ-1.3,TKZ+1.3,[18,18,18]); bb(L,TKX+2.1,TKX+2.3,1.95,3.4,TKZ-1.4,TKZ+1.4,[110,120,80]); mesh(L);
    truck(.6,4.3,0,[88,108,72],'box'); };
  // tools and parts kept tight to the lanes and the apron: tyre stacks, road wheels, drums, a track run, a crate of spares
  const props=()=>{ const L=[]; wheel(L,-11.6,2.4,3); wheel(L,-11.6,4.4,2); for(let i=0;i<4;i++) L.push([at(cy(.45,.45,.3,14),TKX-1+i*.9,.45,TKZ-3.4,PI/2),[40,42,40]]);
    for(const [x,z,q] of [[12.4,-7.6,[176,58,40]],[12.4,-6.3,[86,112,66]],[11.1,-7.6,[176,58,40]]]) drum(L,x,z,q,.0);
    for(let i=0;i<10;i++) bb(L,-12.4+i*.62,-11.86+i*.62,.25,.42,-3.2,-2.0,[50,52,48]); bb(L,-12.6,-6,.25,.3,-3.3,-1.9,[150,152,148]);
    bb(L,9.6,11.0,.25,.4,-2.6,-1.2,[176,134,84]); for(let j=0;j<3;j++) bb(L,9.7,10.9,.4+j*.32,.7+j*.32,-2.5,-1.3,shade([110,122,90],.2)); mesh(L); };
  return {C,BT,slope,gate,slab,pads,containers,frames,girders,roofs,edges,underside,generator,cranePad,crane,vehicles,props,beam};
}
}
