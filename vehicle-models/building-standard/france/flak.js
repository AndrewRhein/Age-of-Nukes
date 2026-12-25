// French anti-aircraft emplacement (fr-flak), 2 × 2 tiles: the same plan as `flak`. Kept: the gun high on its tower, the octagonal deck with rails,
// the switchback stair on the shaded face, the hoist on the sunny face, the magazine block, the loading wing, the search radar mast, the fuel tank.
// French: a tower of cream concrete panels between stone piers, riveted grey-green iron under the deck, orange northern brick annexes with cream
// lintels under a zinc roof, the sign D.C.A. (défense contre avions), and a twin 30 mm mount: flat angular turret, a long barrel on each cheek, a flat radar pan behind.
// MOVING PARTS ARE THE SAME AS `flak`: `mount` scaled SC at (0,PLY,0), `turret` (userData.part 'TR') at (0,MOUNT,0) in it turns about Y, `barrel` ('E')
// at (0,EY,0) elevates about Z (rest ELEV), the empty `muzzle` is at TIP, midway between the two barrels. Never change these without the US file. Kept under 16000 triangles.
{
const SEED=577;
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
// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// ---------- parts ----------
const TS=3.1, TC=.8, PLY=20.2, PR=5.4, PRC=1.5, SC=1.35;              // tower half size and chamfer, platform deck top, platform half size and chamfer
const A={x0:-11.2,x1:11.2,z0:-11.2,z1:-3.6,h:6.2};          // magazine block behind the tower
const B={x0:3.7,x1:11.2,z0:-3.6,z1:9.4,h:4.3};              // generator and loading wing on the sunny side
const ST={x0:-3.0,x1:3.0,z0:3.35,z1:5.75};                   // switchback stair on the shaded face
const HO={x0:3.1,x1:4.6,z0:-1.2,z1:1.2};                     // ammunition hoist shaft up the sunny face
const MOUNT=1.55, TRY=PLY+MOUNT*SC, EY=2.35, ELEV=.32;          // fixed cabinet height, turret pivot height, trunnion height in turret, rest elevation
const TIP=[4.75,.55,0];                                      // muzzle in barrel space
const RM=[-4.3,-4.3], RMH=28.5;                              // search radar mast on the platform corner
const oct=(h,c)=>[[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
const GRN=[[110,130,88],[102,121,81],[118,138,95]], BRN=[[130,102,74],[121,94,68]], BLK=[62,68,58];                 // three-tone paint
const CRC=[[222,214,194],[213,205,185],[229,222,204],[206,198,178]], CRM=[226,215,189], BRK=[[208,130,91],[196,118,81],[218,143,103],[184,107,72]], IRN=[88,110,102];
const RA={x0:A.x0+.3,x1:A.x1-.3,z0:A.z0+.3,z1:A.z1,y:A.h,h:1.7,over:.4,kind:'hip',mat:'zinc',tw:1.5,th:4,s:.8,snow:0};     // zinc roofs, shared by all states
const RB={x0:B.x0+.3,x1:B.x1-.3,z0:B.z0,z1:B.z1-.3,y:B.h,h:1.0,run:1.2,over:.4,kind:'skirt',mat:'zinc',tw:1.5,th:2,s:.8,snow:0}, BTOP=B.h+1.0;
const RK=H=>H.frKit||(H.frKit=FR(H));

// light roof in few pieces on the same numbers as the kit's seamroof (RF): lapped slates or zinc sheets, hips, gutter, team strip, flat deck on a skirt
function lightroof(H,o,{cols,tw=1.9,rows=1,rib=0}={}){ const {bg,at,GEO,mesh,shade,add,merge,m,bx}=H, C=RK(H), q=o.over, X0=o.x0-q,X1=o.x1+q,Z0=o.z0-q,Z1=o.z1+q,Y=o.y+o.h, k=o.kind==='skirt'?o.run+q:(Z1-Z0)/2, F=[[X1,o.y,Z1],[X1,o.y,Z0],[X0,o.y,Z0],[X0,o.y,Z1]], T=[[X1-k,Y,Z1-k],[X1-k,Y,Z0+k],[X0+k,Y,Z0+k],[X0+k,Y,Z1-k]], L=[], B=[], mid=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let i=0;i<4;i++){ const j=(i+1)%4, out=[[1,0],[0,-1],[-1,0],[0,1]][i], len=Math.hypot(F[j][0]-F[i][0],F[j][2]-F[i][2]), n=Math.max(1,Math.round(len/tw)), P=bil(F[i],F[j],T[j],T[i]); loft(H,P,()=>[out[0],1,out[1]],n,rows,{cols,off:.1,stagger:rib?0:.5,k:.018,var:.2});
    if(rib) for(let u=1;u<n;u++){ const a=P(u/n,0),b=P(u/n,1); L.push([bg([a[0],a[1]+.14,a[2]],[b[0],b[1]+.14,b[2]],.05,.05,4),shade(C.ZQ,.06)]); }
    const up=(p,d)=>[p[0],p[1]+d,p[2]]; L.push([bg(up(F[i],.12),up(T[i],.14),.15,.15,5),shade(C.ZQ,.05)],[bg(up(F[i],.03),up(F[j],.03),.16,.16,5),shade(C.ZQ,.05)]); if(Math.hypot(T[i][0]-T[j][0],T[i][2]-T[j][2])>.2) L.push([bg(up(T[i],.13),up(T[j],.13),.15,.15,5),shade(C.ZQ,.05)]);
    const e=Math.max(1,Math.round(len/2.4)), ax=out[0]?0:1; for(let u=0;u<e;u++){ const p=mid(F[i],F[j],(u+.5)/e); B.push(at(ax?GEO(len/e-.12,.26,.08):GEO(.08,.26,len/e-.12),p[0]-out[0]*.02,p[1]-.25,p[2]-out[1]*.02)); } }
  bx(X0+.12,X1-.12,o.y-.4,o.y-.02,Z0+.12,Z1-.12,m.dark); if(o.kind==='skirt') bx(X0+k-.1,X1-k+.1,Y-.25,Y+.02,Z0+k-.1,Z1-k+.1,m.deck); mesh(L); add(merge(B),m.team); }
// concrete shaft: precast panels on the four faces and the chamfers. top limits the height, cut(u,y) knocks panels out
function shaft(H,{top=PLY,burnt=0,cut,core}={}){ const {PI,m,BURNT}=H, cols=burnt?RK(H).burn(CRC):CRC, O=oct(TS,TC);
  H.frustum(oct(TS-.12,TC-.05),oct(TS-.12,TC-.05),0,core||top,m.black);
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,0,(a[1]+b[1])/2], nv=Math.max(1,Math.round(top/1.55));
    const P=(u,v)=>[a[0]+(b[0]-a[0])*u,top*v,a[1]+(b[1]-a[1])*u];
    loft(H,P,()=>mid,Math.max(1,Math.round(len/1.4)),nv,{cols:i%2&&!burnt?[CRM,[218,206,178]]:cols,off:i%2?.22:.12,var:.14,core:0,mt:burnt?m.any:m._fkshaft||(m._fkshaft=m.W(0xffffff,{vc:1,gain:1.25,amt:.45,occ:.3})),skip:cut?((u,v)=>cut(i,u,v*top)):undefined}); } }
// stair tower: switchback flights with landings, yellow rails, steel posts
function stairs(H,{upto=1,burnt=0}={}){ const {bb,bg,mesh,shade,YEL}=H, L=[], top=PLY*upto, N=7, rise=PLY/N, xa=-2.0, xb=2.0, zm=(ST.z0+ST.z1)/2, G=burnt?[70,66,62]:IRN, Y=burnt?[86,80,72]:[48,54,56];
  for(const x of [ST.x0,ST.x1]) for(const z of [ST.z0,ST.z1]) bb(L,x-.09,x+.09,0,top+1.0*(upto>=1),z-.09,z+.09,G);
  for(let f=0;f<N;f++){ const y0=f*rise, y1=y0+rise; if(y1>top+.01) break; const up=f%2===0, z0=up?ST.z0:zm, z1=up?zm:ST.z1, x0=up?xa:xb, x1=up?xb:xa;
    for(const z of [z0+.06,z1-.06]) L.push([bg([x0,y0,z],[x1,y1,z],.07,.07,4),G]);
    for(let k=1;k<8;k++){ const t=k/8; bb(L,x0+(x1-x0)*t-.15,x0+(x1-x0)*t+.15,y0+rise*t-.04,y0+rise*t,z0+.1,z1-.1,G); }
    const zo=up?z0+.02:z1-.02; L.push([bg([x0,y0+1.0,zo],[x1,y1+1.0,zo],.04,.04,4),Y]);
    const xl=up?xb:xa; bb(L,Math.min(xl,xl+(up?1:-1)*1.0),Math.max(xl,xl+(up?1:-1)*1.0),y1-.1,y1,ST.z0,ST.z1,G);
    for(const h of [.5,1.0]) bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1+h-.05,y1+h+.03,ST.z0,ST.z1,Y); bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1,y1+1.03,ST.z1-.08,ST.z1,Y); }
  for(let y=2.9;y<top;y+=rise) bb(L,-2.4,2.4,y-.2,y-.05,3.1,ST.z0,G);
  mesh(L); }
// the gun mount: fixed pedestal cabinet, turning flat-sided turret, elevating twin 30 mm guns with the radar pan
function mount(H,{par,burnt=0,y=PLY,gunOn=1,elev=ELEV}={}){ const {group,add,merge,m,shade,pick,at,GEO,cy,PI,bg,THREE}=H, MO=group(0,y,0,par||H.root); MO.name='mount'; MO.scale.setScalar(SC); y=0; const P=MO, L=[];
  const dim=q=>burnt?q.map(v=>v*.42+14):q, g=()=>shade(dim(pick(GRN)),.08), b=()=>shade(dim(pick(BRN)),.08), k=()=>shade(dim(BLK),.08), DK=dim([48,52,50]), GY=dim([176,180,172]);
  // fixed cabinet: chamfered steel box with doors
  add(cy(2.05,2.25,MOUNT-.12,8),burnt?m.rub:m.dark,0,(MOUNT-.12)/2,0,P).rotation.y=PI/8;
  for(let i=0;i<8;i++){ const t=i/8*2*PI, r=2.0; L.push([at(GEO(.1,MOUNT-.25,1.58),Math.cos(t)*r,(MOUNT-.1)/2,Math.sin(t)*r,0,-t,.1),shade(GY,.08)]); if(i<3||i===7) L.push([at(GEO(.08,.85,.8),Math.cos(t)*(r+.07),.62,Math.sin(t)*(r+.07),0,-t,.1),shade(GY.map(v=>v*.86),.06)]); }
  L.push([at(cy(1.98,1.98,.12,20),0,MOUNT-.06,0),dim([110,116,114])]); add(merge(L),m.any,0,0,0,P);
  if(!burnt){ const B=[]; for(let i=0;i<8;i++){ const t=i/8*2*PI; B.push(at(GEO(.06,.17,1.3),Math.cos(t)*2.03,1.32,Math.sin(t)*2.03,0,-t,0)); } add(merge(B),m.team,0,0,0,P); }
  if(!gunOn) return null;
  const T=group(0,MOUNT,0,P); T.name='turret'; T.userData.part='TR';
  const K=[]; K.push([at(cy(1.8,1.85,.16,20),0,.08,0),dim([92,98,94])]);
  // turret body: flat plates leaning in, nose wedge, open bustle behind, sockets for the gun arms
  { const bot=[[1.75,-.62],[1.75,.62],[.9,1.12],[-1.6,1.12],[-1.6,-1.12],[.9,-1.12]], top=[[1.05,-.5],[1.05,.5],[.6,.86],[-1.35,.86],[-1.35,-.86],[.6,-.86]], y0=.18, y1=2.0; H.frustum(bot,top,y0,y1,burnt?m.rub:m.dark,T);
    const q=[b,g,g,k,b,g]; for(let i=0;i<6;i++){ const j=(i+1)%6, n=i===2||i===4?2:1, mid=[(bot[i][0]+bot[j][0])/2,.4,(bot[i][1]+bot[j][1])/2], pt=(P0,t,yy)=>[P0[i][0]+(P0[j][0]-P0[i][0])*t,yy,P0[i][1]+(P0[j][1]-P0[i][1])*t]; for(let e=0;e<n;e++) plate4(THREE,K,[pt(bot,e/n,y0),pt(bot,(e+1)/n,y0),pt(top,(e+1)/n,y1),pt(top,e/n,y1)],mid,.09,(e?k:q[i])(),.03); }
    K.push([at(GEO(1.0,.1,1.6),-.8,y1+.03,0),g()],[at(GEO(1.0,.1,1.4),.25,y1+.03,0),b()],[at(cy(.36,.4,.3,10),-.75,y1+.2,0),k()],[at(GEO(.5,.85,1.5),-1.75,.95,0),g()]); }
  for(const s of [-1,1]) K.push([at(GEO(.9,1.5,.2),0,1.7,s*1.02),k()],[at(cy(.42,.42,.3,12),0,EY,s*1.02,PI/2),g()]);
  add(merge(K),m.any,0,0,0,T);
  const E=group(0,EY,0,T); E.name='barrel'; E.userData.part='E'; E.rotation.z=elev;
  const Q=[], X=(r0,r1,x0,x1,yy,z,q,s=10)=>Q.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,yy,z,0,0,-PI/2),q]);
  Q.push([at(GEO(.9,.6,2.0),-.1,.1,0),k()],[at(cy(.16,.16,3.0,8),0,.1,0,PI/2),DK]);
  for(const s of [-1,1]){ const z=s*1.42;
    // long flat gun housing on each cheek with its ammunition box, stepped barrel, slotted brake ending at the muzzle point
    Q.push([at(GEO(2.7,.72,.6),-.35,.5,z),g()],[at(GEO(1.1,.5,.62),.85,.52,z),b()],[at(GEO(1.0,.78,.66),-1.15,.5,z),k()],[at(GEO(.9,.12,.5),-.1,.92,z),b()]);
    X(.24,.19,1.4,2.0,.55,z,k()); X(.15,.13,2.0,4.3,.55,z,DK); X(.18,.18,3.0,3.14,.55,z,GY); X(.2,.2,4.2,4.72,.55,z,DK); X(.1,.1,4.71,4.75,.55,z,dim([14,14,14]),8); for(const x of [4.34,4.55]) Q.push([at(GEO(.09,.46,.12),x,.55,z),dim([24,26,25])]); }
  // sight box on the nose and the flat search and tracking radar pan behind, turned to the sky with the guns
  Q.push([at(GEO(.8,.5,.7),.75,.55,0),g()],[at(GEO(.06,.34,.5),1.17,.57,0),dim([60,110,122])]);
  Q.push([at(GEO(.4,1.1,.4),-.85,1.0,0),k()],[at(GEO(.35,1.5,2.3),-.75,2.1,0),b()]); for(let i=0;i<4;i++) for(let j=0;j<2;j++) Q.push([at(GEO(.12,.7,.58),-.5,1.74+j*.74,-.93+i*.62),shade(dim([196,198,186]),.05)]); Q.push([at(GEO(.22,.16,2.6),-.6,2.94,0),k()],[at(GEO(.22,.16,2.6),-.6,1.27,0),k()]);
  if(burnt) Q.forEach(e=>e[1]=shade(e[1],.25));
  add(merge(Q),m.any,0,0,0,E);
  if(!burnt){ const B=[]; for(const s of [-1,1]) B.push(at(GEO(.3,.76,.64),.12,.5,s*1.42)); B.push(at(GEO(.1,.12,2.4),-.44,2.94,0)); add(merge(B),m.team,0,0,0,E); }
  const tip=new THREE.Object3D(); tip.name='muzzle'; tip.position.set(...TIP); E.add(tip);
  return {T,E}; }
// platform: octagonal steel deck on brackets, yellow rails, deck plates, fascia team band
function platform(H,{burnt=0,rails=1,y=PLY,par}={}){ const PP=par||H.root; const {plate,m,bb,bg,mesh,shade,pick,at,GEO,YEL,PI}=H, O=oct(PR,PRC), L=[];
  H.frustum(O,O,y-.55,y-.05,burnt?m.rub:m.dark,PP);
  loft(H,(u,v)=>[-PR+2*PR*u,y,-PR+2*PR*v],()=>[0,1,0],7,7,{par:PP,cols:burnt?H.BURNT:[[118,124,128],[128,134,138],[110,116,120]],off:.05,var:.1,core:0,stagger:0,skip:(u,v)=>{ const x=Math.abs(-PR+2*PR*u),z=Math.abs(-PR+2*PR*v); return x+z>2*PR-PRC-.4; }});
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1;
    const mx=(a[0]+b[0])/2+sg*nx*.04, mz=(a[1]+b[1])/2+sg*nz*.04;
    L.push([at(GEO(len,.5,.12),mx,y-.3,mz,0,-t,0),burnt?[50,48,46]:IRN]);
    if(rails&&!burnt){ const n=Math.max(1,Math.round(len/1.3)); for(let k=0;k<=n;k++){ const px=a[0]+(b[0]-a[0])*k/n-sg*nx*.12, pz=a[1]+(b[1]-a[1])*k/n-sg*nz*.12; L.push([bg([px,y,pz],[px,y+1.1,pz],.05,.05,4),[48,54,56]]); }
      for(const h of [.55,1.1]) L.push([bg([a[0]-sg*nx*.12,y+h,a[1]-sg*nz*.12],[b[0]-sg*nx*.12,y+h,b[1]-sg*nz*.12],.045,.045,4),[48,54,56]]); } }
  // brackets from the shaft to the deck edge
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const o of [-1.6,1.6]){ const ex=dx||o/1.6*1.6, ez=dz||o/1.6*1.6, sx=dx?dx*TS:o, sz=dz?dz*TS:o; const px=dx?dx*(PR-.4):o, pz=dz?dz*(PR-.4):o; L.push([bg([sx,y-4.2,sz],[px,y-.5,pz],.19,.19,4),burnt?[54,52,50]:IRN],[bg([sx,y-.6,sz],[px,y-.6,pz],.14,.14,4),burnt?[54,52,50]:IRN]); }
  H.add(H.merge(L),m.any,0,0,0,PP);
  if(!burnt){ const T=[]; for(let i=0;i<8;i++){ if(i%2) continue; const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, n=Math.max(1,Math.round(len/1.2));
    for(let k=0;k<n;k++){ const f=(k+.5)/n; T.push(at(GEO(len/n-.15,.22,.05),a[0]+(b[0]-a[0])*f+sg*nx*.11,y-.3,a[1]+(b[1]-a[1])*f+sg*nz*.11,0,-t,0)); } } H.add(H.merge(T),m.team); } }
// search radar mast on the platform corner
function radar(H,{burnt=0}={}){ const {lattice,mesh,at,GEO,cy,m,add}=H, [x,z]=RM, L=[]; L.push([at(cy(.2,.3,RMH-PLY,8),x,(PLY+RMH)/2,z),burnt?[90,86,82]:[214,216,208]]); [.3,.62].forEach(f=>L.push([at(cy(.36,.36,.16,8),x,PLY+(RMH-PLY)*f,z),IRN])); [[1,0],[0,1],[-1,0],[0,-1]].forEach(([a,b])=>L.push([H.bg([x+a*1.0,PLY,z+b*1.0],[x+a*.2,PLY+2.4,z+b*.2],.07,.07,4),IRN]));
  L.push([at(GEO(.9,.12,.9),x,RMH,z),[96,100,104]],[at(cy(.3,.34,.5,10),x,RMH+.3,z),[110,114,118]],[at(GEO(.5,.25,3.6),x,RMH+.68,z,0,.6,0),[180,184,186]],[at(GEO(.14,1.1,3.5),x+.2*Math.cos(.6),RMH+1.2,z-.2*Math.sin(.6),0,.6,0),[214,216,214]]);
  add(H.merge(L),m.any); if(!burnt){ add(cy(.55,.55,1.0,8),m.team,x,RMH-1.6,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+1.95,z); } }
// orange brick in big lapped courses with cream bands: few pieces, so the emplacement stays light
function bricks(H,F,s0,s1,y0,y1,{holes=[],len=2.3,h=.86}={}){ RK(H).brick(F,s0,s1,y0,y1,{len,h,cols:BRK,holes,gap:.05,v:.2}); }
const bandOn=(H,L,F,s0,s1,y,h=.34)=>{ const n=Math.max(1,Math.round((s1-s0)/3)); for(let i=0;i<n;i++) F.bb(L,s0+(s1-s0)*i/n+.01,s0+(s1-s0)*(i+1)/n-.01,y-h/2,y+h/2,0,.27,H.shade(CRM,.07)); };
// magazine block and generator wing
function annex(H,{roof=1}={}){ const {face,skin,bx,m,mesh,bb,shade,pick,hazard,shutter,unit}=H, C=RK(H);
  const AX=face('x',A.x1), AZ=face('z',A.z1), BX=face('x',B.x1), BZ=face('z',B.z1), door=[-1.5,4.3,0,3.75], L=[], G=[], Q=[];
  bx(A.x0,A.x1,0,A.h,A.z0,A.z1,m.slab); bx(B.x0,B.x1,0,B.h,B.z0,B.z1,m.slab);
  const wa=[[-5.6,3.3]], wb=[[5.6,2.45],[9.3,2.45]], wx=[[7.0,2.45]], ww=1.6, wh=1.9, H0=P=>C.holes(P,ww,wh);
  bricks(H,AZ,A.x0,B.x0,0,A.h-.1,{holes:[[-9.35,-7.75,0,2.7],...H0(wa)]}); bricks(H,AX,A.z0,A.z1,0,A.h-.1,{holes:[[-10.4,-4.4,2.3,4.7]]});
  bricks(H,BX,B.z0,B.z1,0,B.h-.1,{holes:[[door[0]-.5,door[1]+.5,0,3.9],...H0(wx)]}); bricks(H,BZ,B.x0,B.x1,0,B.h-.1,{holes:H0(wb)}); backs(H,A.x0,A.x1,A.z0,A.z1,0,A.h,{tw:3.2,th:1.6,cols:BRK,mt:m.any});
  // cream stone: plinth course, corner blocks, window frames with an iron cross
  bandOn(H,L,AZ,A.x0,-9.6,.9); bandOn(H,L,AZ,-7.5,B.x0,.9); bandOn(H,L,AX,A.z0,A.z1,.9); bandOn(H,L,BX,B.z0,-2.1,.9); bandOn(H,L,BX,4.9,B.z1,.9); bandOn(H,L,BZ,B.x0,B.x1,.9);
  [[A.x1,A.z0,A.h],[B.x1,B.z1,B.h],[A.x0,A.z1,A.h]].forEach(([x,z,h])=>{ const n=Math.round(h/.85); for(let k=0;k<n;k++){ const a=k%2?1.0:.62,c=k%2?.62:1.0,sx=x>0?1:-1,sz=z===A.z0?-1:1; bb(L,Math.min(x+sx*.27,x-sx*a),Math.max(x+sx*.27,x-sx*a),k*h/n+.02,(k+1)*h/n-.02,Math.min(z+sz*.27,z-sz*c),Math.max(z+sz*.27,z-sz*c),shade(CRM,.08)); } });
  [[AZ,wa],[BZ,wb],[BX,wx]].forEach(([F,P])=>P.forEach(([s,y])=>{ F.bx(s-ww/2,s+ww/2,y-wh/2,y+wh/2,0,.04,m.black); [0,1].forEach(i=>[0,1].forEach(j=>F.bb(G,s-ww/2+i*ww/2+.05,s-ww/2+(i+1)*ww/2-.05,y-wh/2+j*wh/2+.05,y-wh/2+(j+1)*wh/2-.05,.05,.1,shade(pick(H.R()<.2?H.WARM:H.GLASS),.3)))); [[s-ww/2-.3,s-ww/2,y-wh/2,y+wh/2],[s+ww/2,s+ww/2+.3,y-wh/2,y+wh/2],[s-ww/2-.45,s+ww/2+.45,y+wh/2,y+wh/2+.38],[s-ww/2-.4,s+ww/2+.4,y-wh/2-.26,y-wh/2]].forEach((a,i)=>F.bb(L,...a,0,i>1?.42:.3,shade(CRM,.07))); }));
  if(!roof){ mesh(L); return; } lightroof(H,RA,{cols:C.ZINC,tw:2.2,rows:2,rib:1}); lightroof(H,RB,{cols:C.ZINC,tw:2.2,rows:1,rib:1});
  shutter(BX,door[0],door[1],.1,door[3],[104,128,116]); [door[0]-.45,door[1]].forEach(s=>hazard(BX,s,s+.45,0,door[3],0,.5,1)); BX.bb(L,door[0]-.6,door[1]+.6,door[3],door[3]+.45,0,.6,CRM);
  for(let k=0;k<3;k++) AZ.bb(L,-9.25+k*.49,-8.8+k*.49,.08,2.55,.05,.2,shade(C.BURG,.1)); AZ.bb(L,-9.6,-7.5,2.6,2.95,0,.4,CRM); AZ.bx(-9.35,-7.75,0,2.6,0,.05,m.black);
  C.hsign(AX,-7.4,3.5,'D.C.A.',{size:1.5,bg:C.SIGNGREEN});
  [[BX,1.4,4.3],[AZ,-8.55,3.2]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.25,0,.9,[52,60,66]); F.bb(Q,s-.28,s+.28,y-.1,y,.3,.82,[255,226,160]); });
  // chimneys: a flat brick one on the magazine, a round one on the wing
  bb(L,-7.7,-6.7,A.h+.6,A.h+3.2,-8.4,-6.4,shade(BRK[0],.1)); bb(L,-7.85,-6.55,A.h+3.2,A.h+3.5,-8.55,-6.25,CRM); [-7.9,-7.4,-6.9].forEach(z=>bb(L,-7.4,-7.0,A.h+3.5,A.h+4.1,z-.18,z+.18,[186,102,72]));
  L.push([H.at(H.cy(.42,.55,5.4,10),8.6,B.h+3.3,-1.0),shade(BRK[2],.06)],[H.at(H.cy(.6,.6,.35,10),8.6,B.h+5.9,-1.0),CRM],[H.at(H.cy(.62,.66,.3,10),8.6,B.h+2.6,-1.0),CRM]);
  mesh(L); mesh(G,m.pane); mesh(Q,m.sign); unit(7.0,BTOP,5.6,2.0,1.0,2.0,1); }
// ammunition hoist: slim zinc-clad shaft up the sunny face of the tower, with a loading door at the wing roof
function hoist(H,{top=PLY-.6,burnt=0}={}){ const {face,skin,bx,m,mesh,bb}=H, C=RK(H), q=burnt?C.burn(C.ZINC):[[122,142,136],[113,133,127],[131,151,145]]; bx(HO.x0,HO.x1,B.h,top,HO.z0,HO.z1,burnt?m.rub:m.slab); skin(face('x',HO.x1),HO.z0+.05,HO.z1-.05,B.h+.05,top-.05,{tw:1.2,th:1.9,cols:q}); skin(face('z',HO.z1),HO.x0+.05,HO.x1-.05,B.h+.05,top-.05,{tw:1.5,th:1.9,cols:q});
  if(burnt) return; const L=[], F=face('x',HO.x1); F.bb(L,-.8,.8,BTOP+.4,BTOP+2.2,.1,.25,[70,88,82]); H.hazard(F,-1.0,-.8,BTOP+.3,BTOP+2.3,.05,.3,1); H.hazard(F,.8,1.0,BTOP+.3,BTOP+2.3,.05,.3,1); for(let y=BTOP+4;y<top-1;y+=3.4) F.bb(L,-.95,.95,y,y+.22,.05,.4,CRM); mesh(L); }
// generator fuel tank in a low concrete bund, on the open corner
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,pick,PI,bb}=H, L=[], x0=-10.6, x1=-4.4, z0=6.0, z1=9.4;
  bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,.9,c,d,burnt?m.rub:m.slab);
  if(burnt){ L.push([at(cy(1.2,1.2,4.6,16),-7.5,1.0,7.7,0,.2,PI/2-.3),[50,48,46]]); mesh(L); return; }
  for(const x of [-9.4,-5.6]) L.push([at(GEO(.4,1.0,2.2),x,.75,7.7),[150,148,142]]);
  for(let k=0;k<5;k++) L.push([at(cy(1.25,1.25,1.0-.06,14),-9.5+k*1.0+.5,1.95,7.7,0,0,PI/2),shade([226,220,204],.05)]);
  L.push([at(cy(1.25,1.25,.08,14),-10.05,1.95,7.7,0,0,PI/2),[200,200,196]],[at(cy(1.25,1.25,.08,14),-4.95,1.95,7.7,0,0,PI/2),[200,200,196]]);
  L.push([at(cy(.25,.25,.5,10),-7.5,3.3,7.7),[120,124,128]],[at(GEO(.12,.12,3.0),-6.2,3.25,7.7),[224,170,40]],[at(cy(.08,.08,2.4,6),-4.6,1.2,6.4),[60,62,64]]);
  for(const s of [-1,1]) L.push([H.bg([-4.6,2.3,6.4],[-1.6,2.3,6.4+s*0],.07,.07,6),[60,62,64]]);
  mesh(L); const T=[at(cy(1.29,1.29,.25,14),-9.8,1.95,7.7,0,0,PI/2),at(cy(1.29,1.29,.25,14),-5.2,1.95,7.7,0,0,PI/2)]; H.add(H.merge(T),m.team); }
// tower dressing: vision slots, team band, caged ladder, warning lights
function towerDress(H){ const {face,mesh,bb,m,add,at,GEO}=H, L=[],Q=[], Z=face('z',TS), X=face('x',TS);
  for(let y=6.5;y<PLY-2;y+=4.2){ Z.bb(L,-1.6,-.4,y,y+.5,.08,.22,[40,44,48]); Z.bb(Q,-1.52,-.48,y+.08,y+.42,.12,.24,[80,128,140]); X.bb(L,-2.2,-1.4,y+1.4,y+1.8,.08,.22,[40,44,48]); }
  const T=[]; for(const F of [Z,X,face('z',-TS),face('x',-TS)]) for(let k=0;k<4;k++){ const s0=-TS+TC+.1+k*(2*TS-2*TC-.2)/4, s1=s0+(2*TS-2*TC-.2)/4-.12; const g=[]; F.bb(g,s0,s1,PLY-3.3,PLY-2.9,F.p>0?.1:-.16,F.p>0?.16:-.1,[1,1,1]); T.push(...g.map(e=>e[0])); }
  add(H.merge(T),m.team); mesh(L); mesh(Q,m.pane);
  for(const [x,z] of [[TS-TC/2,TS-TC/2],[TS-TC/2,-TS+TC/2]]) { add(new H.THREE.SphereGeometry(.18,8,6),m.lamp,x+.15,12.2,z+(z>0?.15:-.15)); } }

registerBuilding({ id:'fr-flak', name:'French anti-aircraft emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:SEED,
build(H){ annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H); mount(H); radar(H); fuel(H); },
// 1: foundation, shaft starter walls with bars, annex footings, precast panels on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,bg,m,siteboard,CONC,PRIMER,YEL}=H; H.bx(-TS-.6,TS+.6,0,.4,-TS-.6,TS+.6,m.slab); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  shaft(H,{top:2.4}); const L=[]; for(let i=0;i<14;i++){ const t=i/14*2*Math.PI; L.push([bg([Math.cos(t)*2.7,2.4,Math.sin(t)*2.7],[Math.cos(t)*2.7,3.6,Math.sin(t)*2.7],.04,.04,4),[150,82,52]]); }
  for(let k=0;k<4;k++) L.push([at(GEO(2.4,.4,1.6),-6.5+(k%2)*.1,.55+(k>>1)*.45,5.0+(k%2)*1.7),shade(pick(k%2?BRK:CRC),.12)]); for(let k=0;k<6;k++) L.push([at(GEO(5,.22,.22),7.4,.5+(k>>1)*.25,-7.5+(k%3)*.3),shade(pick(PRIMER),.2)]);
  for(const [x,z] of [[A.x0+.3,A.z0+.3],[A.x1-.3,A.z0+.3],[B.x1-.3,B.z1-.3],[A.x0+.3,A.z1-.3]]) bb(L,x-.12,x+.12,.35,1.7,z-.12,z+.12,YEL); mesh(L); siteboard(-8.0,4.2,0); },
// 2: shaft climbing with its jump form, annex frame, first flights of stairs, scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,m,siteboard,steelframe,scaffold,face}=H; const top=14.5; shaft(H,{top});
  const L=[]; for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top-.1,top+.05,s*(TS+.1),s*(TS+1.2),[196,150,92]); bb(L,s*(TS+.1),s*(TS+1.2),top-.1,top+.05,-TS-1.2,TS+1.2,[196,150,92]); }
  for(const x of [-TS-1.15,TS+1.15]) for(const z of [-TS-1.15,TS+1.15]){ bb(L,x-.06,x+.06,top-2.4,top+1.2,z-.06,z+.06,[176,182,186]); }
  for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top+1.0,top+1.1,s*(TS+1.15)-.05,s*(TS+1.15)+.05,[224,170,40]); bb(L,s*(TS+1.15)-.05,s*(TS+1.15)+.05,top+1.0,top+1.1,-TS-1.2,TS+1.2,[224,170,40]); bb(L,-TS,TS,top,top+1.8,s*(TS-.05)-.1,s*(TS-.05)+.1,[200,170,120]); }
  mesh(L); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  steelframe(A.x0+.3,A.x1-.3,A.z0+.3,A.z1-.3,A.h,{nx:4,nz:2,floors:2}); steelframe(B.x0+.3,B.x1-.3,B.z0+.3,B.z1-.3,B.h,{nx:2,nz:3,floors:1}); { const C=RK(H); C.roofframe({...RA,wood:0,step:2.2}); C.roofframe({...RB,wood:0,deck:0,step:2}); bricks(H,face('x',B.x1),B.z0,B.z1,0,1.5,{holes:[[-1.5,4.3,0,3]]}); bricks(H,face('x',A.x1),A.z0,A.z1,0,3.0); bricks(H,face('z',A.z1),A.x0,-3.4,0,2.2); bricks(H,face('z',B.z1),B.x0,B.x1,0,2.2); }
  stairs(H,{upto:.45}); scaffold(face('z',B.z1),B.x0+.4,B.x1-.4,3.6,.3); siteboard(-8.0,4.2,0); },
// 3: shaft and deck done, cabinet set, gun module still on the wing roof, annex closed but one face, no radar mast
build3(H){ const {mesh,m,siteboard,scaffold,face,group}=H; annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H,{rails:0}); mount(H,{gunOn:0}); fuel(H);
  const AZ=face('z',A.z1); scaffold(AZ,A.x0+.5,-3.6,5.4,.3); siteboard(-8.0,5.6,0);
  const g=group(7.3,BTOP+.72,3.2); g.rotation.y=-1.45; const r=mount(H,{par:g,y:-.95,elev:0}); g.scale.setScalar(.85); },
// 1 destroyed: deck torn off and tipped, gun mount thrown onto the wing, shaft top shattered, annex burnt out
destroyed1(H){ const {mesh,m,scorch,rubble,broken,face,group,at,GEO}=H; scorch(-11.2,11.2,-11.2,9.2);
  shaft(H,{burnt:1,top:16.4,core:9.5,cut:(i,u,y)=>y>9+6.5*Math.abs(Math.sin(i*1.7+u*3))});
  H.bx(A.x0,A.x1,0,.5,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.5,B.z0,B.z1,m.slab);
  { const C=RK(H), O={cols:C.burn(BRK).concat(BRK.map(q=>q.map(v=>v*.62)),BRK.map(q=>q.map(v=>v*.62))),w:1.5}; broken(face('z',A.z1),A.x0,B.x0,s=>5.6-Math.abs(s+3)*.35,O); broken(face('x',A.x1),A.z0,A.z1,s=>4.8,O); broken(face('z',A.z0+.45),A.x0,A.x1,s=>5.6-Math.max(0,s)*.25,O); broken(face('x',A.x0+.45),A.z0,A.z1,s=>5.0,O);
    broken(face('x',B.x1),B.z0,B.z1,s=>3.6-Math.abs(s-2)*.3,O); broken(face('z',B.z1),B.x0,B.x1,s=>3.4,O); C.brokenroof({...RA,y:A.h-1.4,keep:.4,tw:2.2,step:2.4}); C.sheetfall(5,10,-2,8,12,C.ZINC,1.4); }
  stairs(H,{upto:.55,burnt:1}); hoist(H,{top:11,burnt:1}); fuel(H,{burnt:1});
  const p=group(-1.8,10.8,-1.4); p.rotation.set(.5,.3,-.3); const q=group(0,-PLY,0,p); platform(H,{burnt:1,rails:0,y:PLY,par:q}); 
  const g=group(-7.4,1.6,6.2); g.rotation.set(-.3,2.4,.5); mount(H,{par:g,y:-1.0,burnt:1,elev:-.2});
  rubble(-10.8,10.8,-10.8,9.0,2.0,130,{ember:.08}); rubble(A.x0,A.x1,A.z0,A.z1,2.6,60,{ember:.1});
  H.add(H.merge([at(GEO(1.4,.22,.06),-6.0,3.2,A.z1+.08,0,0,.2)]),m.team); },
// 2 destroyed: shaft stump, heap over the footprint, the burnt gun turret on top of it
destroyed2(H){ const {m,scorch,rubble,group,broken,face}=H; scorch(-11.2,11.2,-11.2,9.2); shaft(H,{burnt:1,top:4.6,core:2.4,cut:(i,u,y)=>y>2.2+2.4*Math.abs(Math.sin(i*2.3+u*4))});
  { const C=RK(H), O={cols:C.burn(BRK).concat(BRK.map(q=>q.map(v=>v*.62)))}; broken(face('z',A.z1),A.x0,B.x0,s=>1.4,O); broken(face('x',B.x1),B.z0,B.z1,s=>1.2,O); C.sheetfall(-10,10,-10,8,20,C.burn(C.ZINC),2.0); }
  rubble(-11,11,-11,9.0,2.4,260,{ember:.05}); rubble(A.x0,A.x1,A.z0,A.z1,2.8,90);
  const g=group(3.6,2.2,1.6); g.rotation.set(1.3,.06,-.06); const r=mount(H,{par:g,burnt:1,elev:0}); while(g.children.length) g.remove(g.children[0]); r.T.position.set(-.6,-1.2,0); r.T.scale.setScalar(1.25); g.add(r.T); }
}); }
