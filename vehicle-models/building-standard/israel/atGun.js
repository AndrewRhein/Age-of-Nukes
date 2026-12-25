// Israeli anti-tank emplacement (il-atGun), 2 × 2 tiles: the same plan as `atGun`. Kept: the round ring rising in a slope, the drum, the long gun on its
// turning turret, the crew bunker with the mast in the back corner, the portal on the shaded side, lockers, lamps, rail and ladder.
// Israeli: the ring is three steps of earth-filled baskets round a cast concrete pit, the bunker is golden stone under a flat white roof with solar water
// heaters and the board נ"ט (anti-tank), and the gun sits in a low sand-grey wedge turret with chains under its bustle and a four-tube missile box beside it.
// MOVING PARTS ARE THE SAME AS `atGun`: `turret` (userData.part 'TG') at (0,TY,0) turns about Y, `barrel` ('BG') at TRUN elevates about Z and
// recoils along X, the empty `muzzle` is at (MUZ+.05,0,0). Never change TY, TRUN or MUZ here without the US file. Kept under 16000 triangles.
{
// ---------- shared by every state (metres) ----------
const RO=12.5, RT=10.6, RI=9.5, YR=3.4, YC=3.8, FL=.6;      // ring: outer foot radius, glacis top radius, inner face, glacis top, coping top, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.2};         // crew and magazine bunker built into the back of the ring
const MAST=[-9.6,-9.6], MH=16.5;                            // sensor mast on the bunker roof
const PZ0=9.0, PZ1=12.4, PW=2.1, PH=3.3;                    // entrance portal through the ring (+Z side)
const EAR=[[196,162,110],[184,150,100],[208,176,124],[176,142,94]], WIRE=[118,112,96], RC=[[222,212,188],[213,202,177],[230,220,198],[205,194,168]];
const TANQ=[[180,170,136],[171,161,128],[189,179,146]], TAN2=[[156,146,114],[148,138,107]], STL=[84,80,66];                 // sand-grey paint, its darker shade, bare steel
const HOUSE={x0:BK.x0+.12,x1:BK.x1-.12,z0:BK.z0+.12,z1:BK.z1-.12}, RTOP=BK.h+.04;
const RK=H=>H.ilKit||(H.ilKit=IL(H)), K=(q,k)=>q.map(v=>v*k);
const SEED=391;

// ---------- small geometry writers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
// one lapped plate between four corners, lifted along its normal, with thin edges
function plate4(THREE,L,C,r,off,q,k=.035){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// a surface P(u,v) covered in staggered panels over a dark core; R(u,v) points outwards
function loft(H,P,R,nu,nv,o={}){ const {THREE,shade,pick,add,merge,m}=H, L=[], core=[], off=o.off??.1, st=o.stagger??.5, cols=o.cols||H.CONC, sk=o.skip||(()=>0);
  for(let j=0;j<nv;j++){ const sh=(j%2)*st, v0=j/nv, v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const a=Math.max(0,(i+sh)/nu), b=Math.min(1,(i+1+sh)/nu); if(b-a<.25/nu||sk((a+b)/2,(v0+v1)/2)) continue;
    plate4(THREE,L,[P(a,v0),P(b,v0),P(b,v1),P(a,v1)],R((a+b)/2,(v0+v1)/2),off+H.R()*(o.jit??.03),o.col?o.col(i,j):shade(pick(cols),o.var??.22),o.k??.035); } }
  if(o.core!==0) for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(sk((i+.5)/nu,(j+.5)/nv)) continue; quad(core,P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv),R((i+.5)/nu,(j+.5)/nv)); }
  if(core.length) add(geo(THREE,core),o.coreM||m.black,0,0,0,o.par||H.root); if(L.length) add(merge(L),o.mt||m.any,0,0,0,o.par||H.root); }
// surface of revolution between (r0,y0) and (r1,y1), angles a0..a1 (angle 0 = +X, PI/2 = +Z)
const rev=(cx,cz,r0,y0,r1,y1,a0,a1)=>[(u,v)=>{ const t=a0+(a1-a0)*u,r=r0+(r1-r0)*v; return [cx+Math.cos(t)*r,y0+(y1-y0)*v,cz+Math.sin(t)*r]; },(u,v)=>{ const t=a0+(a1-a0)*u; return [Math.cos(t)*(y1-y0),(r0-r1),Math.sin(t)*(y1-y0)]; }];
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
const inBunker=(p,pad=0)=>p[0]>BK.x0-pad&&p[0]<BK.x1+pad&&p[2]>BK.z0-pad&&p[2]<BK.z1+pad;
const inPortal=(p,pad=0)=>Math.abs(p[0])<PW+.5+pad&&p[2]>PZ0-.3-pad;

// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// ---------- parts ----------
// the ring: three steps of earth-filled baskets round a cast concrete pit wall. rows = how many steps stand, miss(u,j) = gaps, wall and coping can wait
const STEP=[[12.5,11.2,1.28],[11.75,10.7,2.56],[11.0,10.25,3.72]];          // outer radius, inner radius, top of each step
function ring(H,{rows=3,miss=()=>0,burnt=0,band=1,coping=1,wall=1}={}){ const {shade,pick,m,mesh,PI,at,GEO,J,R}=H, C=RK(H), L=[], cols=burnt?C.soot(EAR):EAR, W=burnt?[66,60,52]:WIRE;
  STEP.slice(0,rows).forEach(([ro,ri,y1],j)=>{ const n=[36,34,32][j], y0=j?STEP[j-1][2]:0; for(let i=0;i<n;i++){ const t=(i+.5+(j%2)/2)/n*2*PI, c=Math.cos(t), s=Math.sin(t), rm=(ro+ri)/2, u=t/2/PI%1; if(inBunker([c*rm,0,s*rm],.5)||inPortal([c*rm,0,s*rm],.35)||miss(u,j)) continue; const w=2*ro*Math.tan(PI/n)-.05, wi=2*rm*Math.tan(PI/n)-.04, h=(y1-y0)*(burnt&&R()<.3?.6+.3*R():1), P=(g,r,y,o=0)=>at(g,c*r-s*o,y,s*r+c*o,0,-t,0);
      L.push([P(GEO(ro-ri-.06,h,wi),rm-.03,y0+h/2),shade(pick(cols),.15)]); const wire=(hh,ww,y,o)=>{ const g=new H.THREE.PlaneGeometry(ww,hh); g.rotateY(PI/2); L.push([P(g,ro-.02,y,o),W]); }; [-1,0,1].forEach(o=>wire(h,.09,y0+h/2,o*(w/2-.045))); [.06,.5,.95].forEach(f=>wire(.08,w,y0+h*f,0));
      const e=(ro-ri)*.75; [-1,1].forEach(k=>L.push([at(GEO(e,.26,wi*.46),c*(rm+.12)-s*wi*.24*k,y0+h,s*(rm+.12)+c*wi*.24*k,J(.3),-t+J(.3),J(.3)),shade(pick(cols),.2)])); } }); mesh(L,m.any);
  if(!wall) return;
  const top=wall<1?FL+(YC-FL)*wall:YC, [Pi,Ri]=rev(0,0,RI,FL,RI,top,0,2*PI), sk=(u,v)=>{ const p=Pi(u,v); return inBunker(p,.1)||inPortal(p)||miss(u,2); }; loft(H,Pi,(u,v)=>{ const r=Ri(u,v); return [-r[0],0,-r[2]]; },36,wall<1?1:2,{cols:burnt?C.soot(RC):RC,off:.08,skip:sk,var:.12});
  const B=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI,c=Math.cos(t),s=Math.sin(t),p=[c*10,0,s*10]; if(inBunker(p,.4)||inPortal(p,.2)||miss((i+.5)/40,2)) continue; const w=2*10.3*Math.tan(PI/40); B.push([at(GEO(.72,top-.36,w+.02),c*(RI+.4),(top-.36)/2,s*(RI+.4),0,-t,0),K(RC[3],burnt?.4:.62)]); if(coping&&wall>=1) B.push([at(GEO(1.02,.36,w-.05),c*(RI+.42),YC-.17,s*(RI+.42),0,-t,0),shade(pick(burnt?C.soot(C.WHITEB):[[232,224,202],[224,215,192],[238,231,211]]),.06)]); } mesh(B,m.any);
  if(band&&!burnt&&coping){ const T=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI,c=Math.cos(t),s=Math.sin(t),r=STEP[1][0]+.03,p=[c*r,0,s*r]; if(inBunker(p,.6)||inPortal(p,.5)||i%2) continue; T.push(at(GEO(.08,.34,1.5),c*r,STEP[1][2]-.34,s*r,0,-t,0)); } H.add(H.merge(T),m.team); } }
// pit floor: small precast slabs round the drum
function pit(H,{burnt=0}={}){ const {PI,m,mesh,BURNT}=H; H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,2*PI); loft(H,P,()=>[0,1,0],24,3,{cols:burnt?BURNT:[[190,182,162],[198,190,171],[181,172,152]],off:.05,var:.1,core:0}); }
// concrete drum the turret turns on, with the steel slewing ring
function drum(H,{upto=1,burnt=0,ringOn=1}={}){ const {PI,m,mesh,bb,BURNT}=H, top=FL+(DY-FL)*upto; const [P,R]=rev(0,0,DR,FL,DR-.15,top,0,2*PI); H.add(H.cy(DR-.15,DR,top-FL,32),m.black,0,(top+FL)/2,0); loft(H,P,R,18,Math.max(1,Math.round(2*upto)),{cols:burnt?RK(H).soot(RC):RC,off:.1,core:0});
  if(ringOn&&upto>=1){ H.add(H.cy(DR-.1,DR-.1,TY-DY,32),burnt?m.rub:m.dark,0,(DY+TY)/2,0); H.add(H.cy(DR,DR,.12,32),burnt?m.rub:m.steel,0,TY-.1,0); } }
// the turret: a long low wedge in lapped flat plates, bustle with chains, sight, hatch, and a raised box of four missile tubes; returns {T,B} groups
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {THREE,group,add,merge,m,shade,pick,PI,at,GEO,cy,bg}=H;
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  const L=[], dim=q=>burnt?q.map(v=>v*.42+12):q, g=()=>shade(dim(pick(TANQ)),.1), b=()=>shade(dim(pick(TAN2)),.1), k=()=>shade(dim(STL),.1), Y0=.34, Y1=2.3;
  add(cy(3.05,3.15,.34,28),burnt?m.rub:m.dark,0,.16,0,T); if(!burnt) add(cy(3.2,3.2,.16,28),m.team,0,.22,0,T);
  const bot=[[4.5,-.8],[4.5,.8],[1.6,3.0],[-3.4,2.9],[-3.4,-2.9],[1.6,-3.0]], top=[[2.1,-.7],[2.1,.7],[.75,1.95],[-3.1,1.95],[-3.1,-1.95],[.75,-1.95]]; H.frustum(bot,top,Y0,Y1,burnt?m.rub:m.dark,T);
  for(let i=0;i<6;i++){ const j=(i+1)%6, n=i?3:1, P=bil([bot[i][0],Y0,bot[i][1]],[bot[j][0],Y0,bot[j][1]],[top[j][0],Y1,top[j][1]],[top[i][0],Y1,top[i][1]]), mid=[(bot[i][0]+bot[j][0])/2,.5,(bot[i][1]+bot[j][1])/2]; for(let e=0;e<n;e++){ plate4(THREE,L,[P(e/n,0),P((e+1)/n,0),P((e+1)/n,.42),P(e/n,.42)],mid,.17,(e+i)%3?g():b(),.03); plate4(THREE,L,[P(e/n,.42),P((e+1)/n,.42),P((e+1)/n,1),P(e/n,1)],mid,.1,g(),.03); } }
  for(let i=0;i<4;i++) for(const s of [-1,1]) L.push([at(GEO(1.0,.1,1.86),-2.6+i*1.04,Y1+.05,s*.96),(i+s)%3?g():b()]); L.push([at(GEO(.66,.1,2.6),1.45,Y1+.04,0),g()]);
  // bustle rack with a net roll, a curtain of chains below it
  L.push([at(GEO(1.5,1.15,4.6),-4.0,1.45,0),b()]); for(const s of [-1,1]) L.push([at(GEO(1.3,.9,.1),-4.0,1.5,s*2.34),g()]); for(let i=0;i<4;i++) L.push([at(GEO(.12,1.0,1.02),-4.78,1.48,-1.68+i*1.12),i%2?g():b()]); L.push([at(cy(.32,.32,3.9,9),-4.1,2.25,0,PI/2),shade(dim([150,132,88]),.08)]);
  for(let i=0;i<13;i++){ const z=-2.2+i*.366; L.push([at(GEO(.09,.5,.09),-4.55,.64,z),k()],[at(GEO(.17,.17,.17),-4.55,.36,z),k()]); }
  // commander's sight, hatches, smoke launchers, whip aerials
  L.push([at(cy(.5,.56,.3,12),-.9,Y1+.24,-.95),b()],[at(GEO(.8,.75,.8),.55,Y1+.46,-1.0),g()],[at(GEO(.9,.1,.9),.55,Y1+.88,-1.0),b()],[at(GEO(.06,.42,.5),.98,Y1+.5,-1.0),dim([60,110,122])]); for(const s of [-1,1]){ for(let i=0;i<3;i++) L.push([at(cy(.1,.1,.5,7),1.0-i*.3,Y1+.3,s*1.9,s*.7),k()]); L.push([bg([-2.8,Y1,s*1.7],[-3.0,Y1+2.8,s*1.75],.03,.015,4),k()]); }
  // missile box: four tubes on a short post over the shaded cheek, nose up a little
  { const M=(gm,x,y,z,q)=>{ gm.translate(x,y,z); gm.rotateZ(.12); gm.translate(-.9,Y1+1.15,1.15); L.push([gm,q]); }; L.push([at(cy(.26,.34,.7,9),-.9,Y1+.4,1.15),k()]); for(const y of [-1,1]) for(const z of [-1,1]){ M(GEO(3.0,.56,.56),0,y*.31,z*.31,z*y>0?g():b()); M(GEO(.1,.44,.44),1.52,y*.31,z*.31,dim([40,38,32])); } for(const x of [-1.2,-.1,1.05]) M(GEO(.16,1.34,1.34),x,0,0,k()); }
  add(merge(L),m.any,0,0,0,T);
  if(!burnt){ const B=[]; for(const s of [-1,1]) for(let i=0;i<4;i++) B.push(at(GEO(.95,.24,.08),-2.75+i*1.12,1.3,s*2.58,-s*.45,0,0)); for(let i=0;i<4;i++) B.push(at(GEO(.06,.24,.9),-4.87,1.75,-1.68+i*1.12)); add(merge(B),m.team,0,0,0,T); }
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI}=H, dim=q=>burnt?q.map(v=>v*.42+12):q, g=()=>shade(dim(pick(TANQ)),.1), b=()=>shade(dim(pick(TAN2)),.1), k=()=>shade(dim(STL),.08), L=[], X=(r0,r1,x0,x1,q,s=12)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,0,0,0,0,-PI/2),q]); };
  // mantlet block with its sight slot, then the tube: thermal sleeve in clamped sections, bore evacuator, plain muzzle with a reference sight
  L.push([at(GEO(1.5,1.1,1.3),-.35,0,0),k()],[at(GEO(.8,.95,1.12),.65,0,0),g()],[at(GEO(.5,.3,.3),.75,.6,-.3),k()]);
  X(.52,.46,1.0,1.7,b()); for(let i=0;i<3;i++){ X(.41,.4,1.7+i*.85+.03,1.7+(i+1)*.85-.04,g()); X(.46,.46,1.7+(i+1)*.85-.09,1.7+(i+1)*.85+.02,k()); } X(.4,.57,4.25,4.6,k()); X(.57,.57,4.6,5.7,g()); X(.57,.4,5.7,6.05,k()); for(let i=0;i<4;i++){ X(.38,.37,6.05+i*.82+.03,6.05+(i+1)*.82-.04,i%2?b():g()); X(.43,.43,6.05+(i+1)*.82-.09,6.05+(i+1)*.82+.01,k()); } X(.32,.32,1.6,9.35,k(),8); X(.42,.42,9.3,MUZ-.02,k()); if(len>9){ X(.24,.24,MUZ-.03,MUZ,dim([14,14,14]),8); L.push([at(GEO(.3,.26,.18),9.42,.45,0),k()]); }
  if(!burnt) L.push([at(cy(.585,.585,.26,12),5.15,0,0,0,0,-PI/2),null]);
  const team=L.filter(e=>!e[1]).map(e=>e[0]), rest=L.filter(e=>e[1]);
  add(merge(rest),m.any,0,0,0,P); if(team.length) add(merge(team),m.team,0,0,0,P);
  const tip=new H.THREE.Object3D(); tip.name='muzzle'; tip.position.set(MUZ+.05,0,0); P.add(tip); }
// flat roof in few pieces: deck slabs, white parapet, team strip
function lid(H,o,y,{p=.7,over=.25}={}){ const {mesh,bb,m,shade,pick,add,merge,at,GEO,bx}=H, C=RK(H), L=[], T=[], x0=o.x0-over,x1=o.x1+over,z0=o.z0-over,z1=o.z1+over, n=5; bx(x0+.1,x1-.1,y-.3,y,z0+.1,z1-.1,m.dark); for(let i=0;i<3;i++) for(let j=0;j<3;j++){ const a=(x1-x0-.6)/3,b=(z1-z0-.6)/3; bb(L,x0+.3+i*a+.02,x0+.3+(i+1)*a-.02,y-.02,y+.08,z0+.3+j*b+.02,z0+.3+(j+1)*b-.02,shade(pick(C.DECK),.1)); }
  for(let i=0;i<n;i++){ const f=(a,b,k)=>a+(b-a)*k/n, u=[f(x0,x1,i)+.01,f(x0,x1,i+1)-.01], v=[f(z0,z1,i)+.01,f(z0,z1,i+1)-.01]; [[...u,z1-.32,z1],[...u,z0,z0+.32],[x1-.32,x1,...v],[x0,x0+.32,...v]].forEach(([a,b,c,d])=>bb(L,a,b,y-.35,y+p,c,d,shade(pick(C.WHITEB),.07))); T.push(at(GEO(u[1]-u[0]-.08,.3,.07),(u[0]+u[1])/2,y+.12,z1+.03),at(GEO(.07,.3,v[1]-v[0]-.08),x1+.03,y+.12,(v[0]+v[1])/2)); } mesh(L); add(merge(T),m.team); }
// golden stone in big courses, few pieces. holes as in skin
const stone=(H,F,a,b,y0,y1,o={})=>H.skin(F,a,b,y0,y1,{tw:1.7,th:.92,cols:RK(H).JER,mt:H.m.any,...o});
// crew and magazine bunker: golden stone walls, flat white roof with solar heaters, green steel door into the pit, the board
function bunker(H){ const {face,bx,m,mesh,shade}=H, C=RK(H), {x0,x1,z0,z1,h}=BK, X=face('x',x1), Z=face('z',z1), L=[], Q=[], dX=[-8.6,-6.6,FL,FL+2.5];
  bx(x0,x1,0,h,z0,z1,m.slab); stone(H,X,z0+.05,z1-.05,.05,h-.3,{holes:[[dX[0]-.1,dX[1]+.1,0,dX[3]+.1]]}); stone(H,Z,x0+.05,x1-.05,.05,h-.3,{holes:[[-9.6,-6.6,2.9,4.1]]}); backs(H,x0,x1,z0,z1,0,h-.3,{tw:2.4,th:1.2,cols:C.JER,mt:m.any});
  X.bx(dX[0],dX[1],dX[2],dX[3],0,.06,m.black); for(let k=0;k<4;k++) X.bb(L,dX[0]+k*.5+.03,dX[0]+(k+1)*.5-.03,dX[2],dX[3],.06,.18,shade(C.GREENDK,.1)); X.bb(L,dX[0],dX[1],dX[2]+1.2,dX[2]+1.32,.18,.26,STL); [dX[0]-.34,dX[1]].forEach(s=>X.bb(L,s,s+.34,dX[2],dX[3],0,.34,shade(C.JERP[0],.05))); X.bb(L,dX[0]-.6,dX[1]+.6,dX[3],dX[3]+.3,0,.95,shade(C.BETON[2],.05)); X.bb(Q,dX[0]+.6,dX[1]-.6,dX[3]-.1,dX[3],.15,.7,[255,226,160]);
  Z.bx(-9.6,-6.6,2.9,4.1,0,.05,m.black); for(let k=0;k<4;k++) Z.bb(L,-9.5,-6.7,3.0+k*.27,3.12+k*.27,.05,.36,C.STEELB[0]); Z.bb(L,-9.9,-6.3,4.1,4.36,0,.6,C.BETON[2]); Z.bb(L,-9.85,-6.35,2.66,2.9,0,.4,C.BETON[1]); [-9.85,-6.6].forEach(s=>Z.bb(L,s,s+.25,2.9,4.1,0,.4,C.BETON[0]));
  mesh(L); mesh(Q,m.sign); lid(H,HOUSE,h); C.hsign(X,-7.9,h-1.32,'נ"ט',{size:1.15,pad:.5,frame:0}); C.solar(-6.3,-8.9,RTOP,{n:2,k:1.05}); }
// sensor mast with a thermal sight head, beacon and the tallest team band
function mast(H,{upto=1,burnt=0,fallen=0}={}){ const {lattice,mesh,add,merge,m,shade,at,GEO,cy,group,PI,bg}=H, [mx,mz]=MAST, y0=RTOP, top=y0+(MH-y0)*upto, L=[];
  const g=fallen?group(-3.6,FL+.5,-2.6):null;
  const A=fallen?[0,0,0]:[mx,y0,mz], B=fallen?[8.5,0,0]:[mx,top,mz];
  if(fallen){ g.rotation.set(0,PI*.78,.14); }
  lattice(L,A,B,fallen?[0,1,0]:[1,0,0],[0,0,1],.42,burnt?[96,92,88]:[216,212,196],.09);
  if(!fallen&&upto>=1){ L.push([at(GEO(1.6,.15,1.6),mx,y0+.08,mz),RC[3]]); L.push([at(GEO(1.0,.12,1.0),mx,top,mz),[90,94,96]],[at(GEO(.95,.8,1.2),mx+.2,top+.5,mz),TANQ[0]],[at(GEO(.06,.45,.65),mx+.69,top+.52,mz),[54,92,104]],[at(cy(.16,.16,1.6,6),mx-.3,top+1.2,mz-.3),[200,204,206]]);
    for(const y of [y0+4.2,y0+8.4]) L.push([at(GEO(1.3,.12,.18),mx,y,mz+.5),[214,160,40]],[at(GEO(.18,.12,1.3),mx+.5,y,mz),[214,160,40]]); }
  add(merge(L),m.any,0,0,0,g||H.root);
  if(!fallen&&upto>=1&&!burnt){ add(cy(.7,.7,.9,8),m.team,mx,top-2.0,mz); add(new H.THREE.SphereGeometry(.22,8,6),m.lamp,mx-.3,top+2.1,mz-.3); } }
// entrance portal through the ring on the shaded side: cast concrete, flat white slab, green door
function portal(H,{burnt=0,door=1}={}){ const {face,skin,bx,m,mesh,shade,pick,at,GEO}=H, C=RK(H), F=face('z',PZ1), cols=burnt?C.soot(C.BETON):C.BETON;
  bx(-PW-.4,PW+.4,0,PH,PZ0,PZ1,burnt?m.rub:m.slab); skin(F,-PW-.35,PW+.35,.05,PH-.05,{tw:1.25,th:1.5,cols,mt:m.any,holes:door?[[-1.1,1.1,0,2.5]]:[]}); for(const s of [-1,1]) skin(face('x',s*(PW+.4)),PZ0,PZ1,.05,PH-.05,{tw:1.7,th:1.5,cols,mt:m.any});
  { const T=[]; for(let i=0;i<4;i++) for(let k=0;k<2;k++) T.push([at(GEO((2*PW+1.3)/4-.05,.36,(PZ1-PZ0+.4)/2-.05),-PW-.65+(i+.5)*(2*PW+1.3)/4,PH+.15,PZ0-.2+(k+.5)*(PZ1-PZ0+.4)/2),shade(pick(burnt?C.soot(C.WHITEB):C.WHITEB),.07)]); mesh(T); } if(burnt||!door) return;
  F.bx(-1.1,1.1,.05,2.5,0,.06,m.black); const L=[],Q=[]; for(let k=0;k<4;k++) F.bb(L,-1.08+k*.54,-1.08+(k+1)*.54-.04,.06,2.48,.06,.2,shade(C.GREENDK,.1)); [.55,1.85].forEach(y=>F.bb(L,-1.02,1.02,y,y+.12,.2,.27,STL)); [-1.35,1.1].forEach(o=>F.bb(L,o,o+.25,0,2.5,0,.4,shade(C.WHITEB[1],.05))); F.bb(L,-1.5,1.5,2.5,2.78,0,.75,shade(C.WHITEB[2],.05)); F.bb(Q,-.6,.6,2.42,2.5,.15,.6,[255,226,160]); mesh(L); mesh(Q,m.sign); }
// inside the pit: ammunition lockers, shells on a rack, floodlights on the coping
function kit(H){ const {mesh,bb,shade,pick,at,GEO,cy,rounds,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade(TANQ[1],.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),[132,122,92]],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),[214,160,40]]); }
  for(let i=0;i<4;i++){ const x=-2.4+(i&1)*.62,z=-7.9+(i>>1)*.62; L.push([at(cy(.24,.24,1.1,8),x,FL+.55,z),[190,152,74]],[at(cy(.05,.24,.8,8),x,FL+1.5,z),[78,88,76]]); }
  for(const [t,a] of [[PI*.78,1],[-PI*.22,-1]]){ const r=(RI+RT)/2,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YC,z],[x,YC+5.2,z],.1,.08,6),[200,204,206]],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YC+5.1,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YC+5.0,z-Math.sin(t)*.52).rotation.y=-t; }
  // yellow guard rail along the coping round the back half
  for(let i=0;i<=18;i++){ const t=PI*.58+i/18*PI*.62, r=RI+.25, x=Math.cos(t)*r, z=Math.sin(t)*r; if(inBunker([x,0,z],.3)||inPortal([x,0,z],.3)) continue; L.push([bg([x,YC,z],[x,YC+1.05,z],.05,.05,4),[46,52,54]]); const t2=PI*.58+(i+1)/18*PI*.62; if(i<18&&!inBunker([Math.cos(t2)*r,0,Math.sin(t2)*r],.3)) for(const y of [.55,1.05]) L.push([bg([x,YC+y,z],[Math.cos(t2)*r,YC+y,Math.sin(t2)*r],.045,.045,4),[46,52,54]]); }
  // steel ladder over the glacis on the sunny side, drain scuppers and lifting anchors round the foot
  { const t=-.62, c=Math.cos(t), sn=Math.sin(t), ex=-sn, ez=c, at2=(r,y,o)=>[c*r+ex*o,y,sn*r+ez*o];
    for(const o of [-.28,.28]) L.push([bg(at2(RO+.2,0,o),at2(11.1,YC+.1,o),.055,.055,4),[60,64,66]],[bg(at2(11.1,YC+.1,o),at2(RT-.4,YC+1.0,o),.05,.05,4),[224,170,40]]);
    for(let k=1;k<8;k++){ const f=k/8; L.push([bg(at2(RO+.2+(11.1-RO-.2)*f,(YC+.1)*f,-.28),at2(RO+.2+(11.1-RO-.2)*f,(YC+.1)*f,.28),.035,.035,4),[60,64,66]]); } }
  mesh(L); }

registerBuilding({ id:'il-atGun', name:'Israeli anti-tank emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:SEED,
build(H){ ring(H); pit(H); drum(H); bunker(H); mast(H); portal(H); kit(H); turret(H); },
// 1: pit slab, first step of baskets half way round, empty frames waiting, drum starter bars, wall panels on dunnage
build1(H){ const {mesh,shade,pick,at,GEO,cy,bg,PI,siteboard,m}=H, C=RK(H), L=[]; H.add(H.cy(RO,RO,.35,48),m.slab,0,.175,0); pit(H); ring(H,{rows:1,wall:0,miss:u=>u<.22||(u>.7&&u<.78)});
  for(let i=0;i<9;i++){ const t=(i+.5)/36*2*PI,c=Math.cos(t),s=Math.sin(t); if(inPortal([c*11.8,0,s*11.8],.35)) continue; for(const [r,o] of [[12.4,-.95],[12.4,.95],[11.3,-.9],[11.3,.9]]) L.push([at(GEO(.08,1.25,.08),c*r-s*o,.95,s*r+c*o,0,-t,0),WIRE]); for(const y of [.4,.95,1.55]) for(const r of [12.4,11.3]) L.push([at(GEO(.07,.07,1.9),c*r,y,s*r,0,-t,0),WIRE]); }
  for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([bg([Math.cos(t)*(DR-.3),FL,Math.sin(t)*(DR-.3)],[Math.cos(t)*(DR-.3),FL+1.7,Math.sin(t)*(DR-.3)],.05,.05,4),C.REBAR]); }
  for(let i=0;i<40;i++){ const t=i/40*2*PI; if(inPortal([Math.cos(t)*RI,0,Math.sin(t)*RI])) continue; L.push([bg([Math.cos(t)*(RI+.3),FL,Math.sin(t)*(RI+.3)],[Math.cos(t)*(RI+.3),FL+1.2,Math.sin(t)*(RI+.3)],.045,.045,4),C.REBAR]); }
  for(const s of [-1,1]){ for(let k=0;k<3;k++) L.push([at(GEO(2.4,.4,1.5),s*6.2,FL+.3+k*.46,4.2+(k%2)*.1),shade(pick(RC),.1)]); for(const z of [3.7,4.7]) L.push([at(GEO(2.6,.15,.2),s*6.2,FL+.05,z),[150,110,70]]); } for(let k=0;k<6;k++) L.push([at(GEO(5.5,.22,.22),-3,FL+.12+(k>>1)*.24,-5.4+(k%2)*.35),shade([196,150,92],.2)]);
  mesh(L); siteboard(5.6,7.4,FL); },
// 2: two steps of baskets, pit wall half cast, drum in its forms, the bunker a concrete frame with its first stone courses
build2(H){ const {mesh,shade,pick,at,GEO,PI,siteboard,scaffold,face,m}=H, C=RK(H), {x0,x1,z0,z1,h}=BK, L=[]; ring(H,{rows:2,wall:.6,coping:0,band:0,miss:(u,j)=>(u>.1&&u<.2&&j>0)||(u>.7&&u<.76)}); pit(H); drum(H,{ringOn:0});
  C.cframe({x0:x0+.2,x1:x1-.2,z0:z0+.2,z1:z1-.2},[3.2,h-.2],{nx:2,nz:2,w:.5,props:0,slabs:0}); { const q=()=>shade(pick(C.BETON),.1); for(const [a,b,c,d] of [[x0,x1,z1-.5,z1],[x0,x1,z0,z0+.5],[x0,x0+.5,z0,z1],[x1-.5,x1,z0,z1]]) H.bb(L,a,b,h-.7,h-.15,c,d,q()); for(let i=0;i<5;i++) H.bb(L,x0+.5,x1-2.2,h-.2,h-.05,z0+.5+i*1.22,z0+.5+(i+1)*1.22-.05,shade([196,150,92],.2)); } stone(H,face('x',x1),z0+.05,z1-.05,.05,1.9); stone(H,face('z',z1),x0+.05,x1-.05,.05,1.9); H.bx(x0,x1,0,1.8,z0,z1,m.slab);
  scaffold(face('x',x1),z0+.3,z1-.6,4.6,.3); H.bx(-PW-.4,PW+.4,0,1.6,PZ0,PZ1,m.slab); for(let k=0;k<3;k++) L.push([at(GEO(2.2,.42,1.3),6.4,FL+.3+k*.48,-3.5),shade(pick(RC),.12)]); { const [P,R]=rev(0,0,DR-.05,DY,DR-.05,DY+1.5,0,2*PI); loft(H,P,R,14,1,{cols:[[222,160,38],[208,148,34],[232,172,48]],off:.06,core:0}); } for(let i=0;i<16;i++){ const t=i/16*2*PI; L.push([H.bg([Math.cos(t)*(DR-.4),DY,Math.sin(t)*(DR-.4)],[Math.cos(t)*(DR-.4),DY+2.4,Math.sin(t)*(DR-.4)],.04,.04,4),C.REBAR]); } mesh(L); siteboard(6.0,7.2,FL); },
// 3: ring closed but for one stretch of the top step, bunker roofed, turret set down without its gun, barrel on cribbing, mast half up
build3(H){ const {mesh,at,GEO,siteboard,scaffold,face,group}=H; ring(H,{band:0,miss:(u,j)=>j===2&&u>.12&&u<.2}); pit(H); drum(H); bunker(H); portal(H,{door:0}); mast(H,{upto:.45}); scaffold(face('z',BK.z1),BK.x0+.3,BK.x1-.3,4.4,.3); turret(H,{barrel:0}).T.rotation.y=-.5;
  const g=group(-2.2,FL+.5,5.0); g.rotation.y=.3; gun(H,g); const L=[]; for(const x of [-.4,3.2,6.8]) L.push([at(GEO(.4,.5,1.4),-2.2+x*Math.cos(.3),FL+.22,5.0-x*Math.sin(.3),0,.3,0),[176,130,80]]); mesh(L); siteboard(6.0,7.4,FL); },
// 1 destroyed: baskets burst open in places, turret blown off its ring and tipped, barrel snapped, stone bunker burnt out, mast down
destroyed1(H){ const {mesh,at,GEO,PI,scorch,rubble,face,m,group,R,J,shade,pick}=H, C=RK(H), {x0,x1,z0,z1}=BK; scorch(-RO,RO,-RO,RO); const miss=(u,j)=>(u>.03&&u<.1)||(u>.4&&u<.47&&j>0)||(u>.82&&u<.89&&j>0)||(j===2&&Math.sin(u*40)>.55); ring(H,{burnt:1,miss,band:0}); pit(H,{burnt:1}); drum(H,{burnt:1});
  H.bx(x0,x1,0,.5,z0,z1,m.slab); const o={kind:'stone',len:1.7,h:.92}; C.brokenwall(face('x',x1),z0,z1,s=>5.4-Math.abs(s+8)*.6,o); C.brokenwall(face('z',z1),x0,x1,s=>5.8-Math.abs(s+9)*.7,o); C.brokenwall(C.flip(face('x',x0+.1)),z0,z1,s=>5.4,o); C.brokenwall(C.flip(face('z',z0+.1)),x0,x1,s=>5.2,o); C.brokenroof({kind:'flat',...HOUSE,y:BK.h-1.2,p:.6,over:.1,keep:.5}); portal(H,{burnt:1});
  const {T}=turret(H,{burnt:1,len:5.2,tilt:.42}); T.position.set(-.6,TY-.35,1.0); T.rotation.set(.26,.75,-.16); const g2=group(7.0,FL+.3,-5.6); g2.rotation.set(.2,.9,.05); H.add(at(H.cy(.3,.34,3.4,12),1.6,0,0,0,0,-PI/2),m.rub,0,0,0,g2); mast(H,{fallen:1,burnt:1});
  const EC={cols:[...C.soot(EAR),...EAR.map(q=>q.map(v=>v*.7))]}; rubble(-8.5,8.5,-8.5,8.5,1.2,90,{ember:.08,...EC}); rubble(x0,x1,z0,z1,2.4,50,{ember:.1,cols:[...C.soot(C.JER),...C.soot(C.WHITEB)]}); { const L=[]; for(let i=0;i<40;i++){ const t=.18+J(.7),r=9.4+R()*2.3; L.push([at(GEO(.5+R()*.8,.2+R()*.3,.5+R()*.7),Math.cos(t)*r,.2+R()*.5,Math.sin(t)*r,J(.6),R()*3,J(.6)),shade(pick(EC.cols),.25)]); } mesh(L); } H.add(at(GEO(.12,.32,2.4),STEP[1][0]-.2,1.8,-2.6,0,.2,.3),m.team); },
// 2 destroyed: slumped first step of baskets, a heap in the pit, the barrel lying across it
destroyed2(H){ const {scorch,rubble,m,group,cy}=H, C=RK(H); scorch(-RO,RO,-RO,RO); ring(H,{rows:1,wall:0,burnt:1,miss:u=>Math.floor(u*36)%7===3||(u>.03&&u<.08)}); pit(H,{burnt:1}); rubble(-10.6,10.6,-10.6,10.6,2.1,260,{ember:.05,cols:[...C.soot(EAR),...EAR.map(q=>q.map(v=>v*.72)),...C.soot(RC)]}); rubble(BK.x0,BK.x1,BK.z0,BK.z1,2.4,90,{cols:[...C.soot(C.JER),...C.JER.map(q=>q.map(v=>v*.74))]}); const g=group(-1.5,1.6,.6); g.rotation.set(.05,-.35,.07); gun(H,g,{burnt:1,len:7.6}); H.add(H.at(cy(2.9,3.0,.6,20),0,0,0,.3,0,.2),m.rub,1.4,2.2,-1.8); }
}); }
