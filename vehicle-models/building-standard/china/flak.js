// Chinese anti-aircraft emplacement (cn-flak), 2 × 2 tiles: the same plan as `flak`. Kept: the rapid-fire gun with its own fire-control radar high on
// a square tower, octagonal railed platform, search radar mast on the platform corner, ammunition hoist up the sunny face, switchback stair up
// the shaded one, the magazine block and loading wing at the foot, the fuel tank, and every moving part: group `turret` (userData.part 'TR')
// turns about Y on the fixed cabinet, group `barrel` ('E') elevates about Z at the same trunnion and rest angle, empty `muzzle` at the same place.
// Chinese: a twin 37 mm Type 74 style mount (two long barrels with flash cones, ammunition boxes, splinter shield) under a round tracking radar;
// a metre-wave search radar with rows of Yagi rods on the mast; khaki tower with green and brown paint and a sandbag parapet round the platform;
// grey brick magazine with the board 弹药库 (ammunition store), a low green tiled eave on the loading wing, an olive tank behind sandbags.
{
// ---------- Chinese field-works parts shared by the four gun and missile sites ----------
const KH=[[128,127,102],[136,135,109],[119,119,95],[142,140,116]], CG=[[86,97,65],[79,90,59],[93,104,71]], CB=[[121,105,78],[113,97,71],[129,112,84]], BAGQ=[[160,148,108],[148,138,100],[138,130,92],[168,156,118]], BAGB=[[84,76,62],[70,64,54],[96,88,72]];
// painted concrete: khaki with broad patches of green and brown, decided by where the panel is
const camo=(H,x,y,z,v=.14)=>{ const s=Math.sin(x*.46+z*.33+1.3)+Math.sin(z*.52-x*.21+y*.45)+.6*Math.sin((x+z)*.95+y*.8); return H.shade(H.pick(s>.95?CG:s<-1.2?CB:KH),v); };
const bag=(H,L,x,y,z,t,burnt)=>L.push([H.at(new H.THREE.SphereGeometry(.52,7,5).scale(1.02,.54,.72),x,y+.24,z,0,t,0),H.shade(H.pick(burnt?BAGB:BAGQ),.28)]);
// a wall of sandbags from a to b ([x,z]) standing on height y
const bagline=(H,L,a,b,y,{rows=1,burnt=0,miss=0}={})=>{ const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.max(1,Math.round(l/.96)),t=-Math.atan2(dz,dx); for(let j=0;j<rows;j++) for(let i=0;i<n-j%2;i++){ if(miss&&H.R()<miss) continue; const f=(i+.5+(j%2)*.5)/n; bag(H,L,a[0]+dx*f,y+j*.42,a[1]+dz*f,t+H.J(.08),burnt); } };
// panels on a wall plane, coloured by camo
const cskin=(H,F,s0,s1,y0,y1,{tw=2.3,th=1.5,holes=[],top=null,col=null}={})=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/tw)),w=(s1-s0)/n,k=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/k;
  for(let j=0;j<k;j++) for(let i=0;i<=n;i++){ const a=Math.max(s0,s0+(i-(j%2)*.5)*w),b=Math.min(s1,s0+(i+1-(j%2)*.5)*w); if(b-a<.15) continue; const c=y0+j*h,d=top?Math.min(c+h,top((a+b)/2)):c+h; if(d-c<.1) continue; const m=(a+b)/2,q=col?col():F.ax==='x'?camo(H,F.p,(c+d)/2,m):camo(H,m,(c+d)/2,F.p),o=.13+H.R()*.05;
    let P=[[a,b,c,d]]; for(const [p,r,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||r<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,r),B,C,D],[Math.max(A,p),Math.min(B,r),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,r),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.1&&D-C>.1);
    P.forEach(([A,B,C,D])=>F.bb(L,A+.04,B-.04,C+.04,D-.01,.02,o,q)); } H.mesh(L); };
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
    plate4(THREE,L,[P(a,v0),P(b,v0),P(b,v1),P(a,v1)],R((a+b)/2,(v0+v1)/2),off+H.R()*(o.jit??.03),o.col?o.col(i,j,(a+b)/2,(v0+v1)/2):shade(pick(cols),o.var??.22),o.k??.035); } }
  if(o.core!==0) for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(sk((i+.5)/nu,(j+.5)/nv)) continue; quad(core,P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv),R((i+.5)/nu,(j+.5)/nv)); }
  if(core.length) add(geo(THREE,core),o.coreM||m.black,0,0,0,o.par||H.root); if(L.length) add(merge(L),o.mt||m.any,0,0,0,o.par||H.root); }
// surface of revolution between (r0,y0) and (r1,y1), angles a0..a1 (angle 0 = +X, PI/2 = +Z)
const rev=(cx,cz,r0,y0,r1,y1,a0,a1)=>[(u,v)=>{ const t=a0+(a1-a0)*u,r=r0+(r1-r0)*v; return [cx+Math.cos(t)*r,y0+(y1-y0)*v,cz+Math.sin(t)*r]; },(u,v)=>{ const t=a0+(a1-a0)*u; return [Math.cos(t)*(y1-y0),(r0-r1),Math.sin(t)*(y1-y0)]; }];
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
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
const MG=[[108,123,80],[99,114,73],[116,131,87],[94,109,69]], MD=[[76,88,58],[69,81,53]], WH=[[206,208,194],[198,200,186],[214,216,203]];
// the one tiled roof, shared by all states: a low eave round the flat roof of the loading wing
const roofs=C=>({ wing:{x0:B.x0,x1:B.x1,z0:B.z0,z1:B.z1,y:B.h,h:.72,run:1.1,over:.55,lift:.2,flare:.05,kind:'skirt',cols:C.GREEN_TILE,tw:.8,th:.75,rs:.6} });
const BT=B.h+.72;                                            // flat wing roof inside the eave

// concrete shaft: precast panels on the four faces and the chamfers. top limits the height, cut(u,y) knocks panels out
function shaft(H,{top=PLY,burnt=0,cut,core}={}){ const {PI,m,BURNT}=H, cols=burnt?BURNT:KH, O=oct(TS,TC);
  H.frustum(oct(TS-.12,TC-.05),oct(TS-.12,TC-.05),0,core||top,m.black);
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,0,(a[1]+b[1])/2], nv=Math.max(1,Math.round(top/1.55));
    const P=(u,v)=>[a[0]+(b[0]-a[0])*u,top*v,a[1]+(b[1]-a[1])*u];
    loft(H,P,()=>mid,Math.max(1,Math.round(len/1.4)),nv,{cols,col:burnt?undefined:(q,j,u,v)=>{ const p=P(u,v); return camo(H,p[0]*1.4,p[1]*.8,p[2]*1.4).map(c=>Math.min(255,c*1.24)); },off:.12,var:.16,core:0,skip:cut?((u,v)=>cut(i,u,v*top)):undefined}); } }
// stair tower: switchback flights with landings, yellow rails, steel posts
function stairs(H,{upto=1,burnt=0}={}){ const {bb,bg,mesh,shade,YEL}=H, L=[], top=PLY*upto, N=7, rise=PLY/N, xa=-2.0, xb=2.0, zm=(ST.z0+ST.z1)/2, G=burnt?[70,66,62]:[112,122,94], Y=burnt?[86,80,72]:YEL;
  for(const x of [ST.x0,ST.x1]) for(const z of [ST.z0,ST.z1]) bb(L,x-.09,x+.09,0,top+1.0*(upto>=1),z-.09,z+.09,G);
  for(let f=0;f<N;f++){ const y0=f*rise, y1=y0+rise; if(y1>top+.01) break; const up=f%2===0, z0=up?ST.z0:zm, z1=up?zm:ST.z1, x0=up?xa:xb, x1=up?xb:xa;
    for(const z of [z0+.06,z1-.06]) L.push([bg([x0,y0,z],[x1,y1,z],.07,.07,4),G]);
    for(let k=1;k<10;k++){ const t=k/10; bb(L,x0+(x1-x0)*t-.13,x0+(x1-x0)*t+.13,y0+rise*t-.04,y0+rise*t,z0+.1,z1-.1,G); }
    const zo=up?z0+.02:z1-.02; L.push([bg([x0,y0+1.0,zo],[x1,y1+1.0,zo],.04,.04,4),Y]);
    const xl=up?xb:xa; bb(L,Math.min(xl,xl+(up?1:-1)*1.0),Math.max(xl,xl+(up?1:-1)*1.0),y1-.1,y1,ST.z0,ST.z1,G);
    for(const h of [.5,1.0]) bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1+h-.05,y1+h+.03,ST.z0,ST.z1,Y); bb(L,xl+(up?.95:-1.05),xl+(up?1.05:-.95),y1,y1+1.03,ST.z1-.08,ST.z1,Y); }
  for(let y=2.9;y<top;y+=rise) bb(L,-2.4,2.4,y-.2,y-.05,3.1,ST.z0,G);
  mesh(L); }
// the gun mount: fixed cabinet, turning carriage with arms and splinter shield, elevating twin guns with ammunition boxes and tracking radar
function mount(H,{par,burnt=0,y=PLY,gunOn=1,elev=ELEV}={}){ const {group,add,merge,m,shade,pick,at,GEO,cy,PI,bg,THREE}=H, MO=group(0,y,0,par||H.root); MO.name='mount'; MO.scale.setScalar(SC); y=0; const P=MO, W=burnt?[[86,84,80],[74,72,70]]:WH, G=burnt?[[60,58,56],[70,66,62]]:MG, D=burnt?[[50,48,46],[56,52,50]]:MD, BR=burnt?D:CB, L=[];
  // fixed cabinet with doors and louvres
  L.push([at(GEO(3.3,MOUNT-.1,3.3),0,y+(MOUNT-.1)/2,0),shade(pick(D),.06)]);
  for(const s of [-1,1]){ for(const u of [-.8,.8]){ L.push([at(GEO(.06,1.0,1.3),s*1.68,y+.75,u),shade(pick(u*s>0?BR:G),.1)],[at(GEO(1.3,1.0,.06),u,y+.75,s*1.68),shade(pick(G),.1)]); } L.push([at(GEO(.08,.16,.1),s*1.73,y+.8,-.3),[50,52,44]]); }
  L.push([at(GEO(3.5,.12,3.5),0,y+MOUNT-.06,0),shade(pick(D),.06)]);
  add(merge(L),m.any,0,0,0,P);
  if(!burnt){ const B=[]; for(const s of [-1,1]){ B.push(at(GEO(2.8,.16,.05),0,y+1.35,s*1.68)); B.push(at(GEO(.05,.16,2.8),s*1.68,y+1.35,0)); } add(merge(B),m.team,0,0,0,P); }
  if(!gunOn) return null;
  const T=group(0,y+MOUNT,0,P); T.name='turret'; T.userData.part='TR';
  const K=[]; K.push([at(cy(1.65,1.7,.14,24),0,.07,0),[74,80,64]],[at(cy(1.5,1.58,.4,24),0,.33,0),shade(pick(G),.05)],[at(GEO(2.5,.4,2.7),-.05,.7,0),shade(pick(D),.05)]);
  for(let i=0;i<20;i++){ const t=i/20*2*PI; K.push([at(GEO(.1,.1,.1),Math.cos(t)*1.64,.16,Math.sin(t)*1.64),[50,54,44]]); }
  // carriage arms in two steps, trunnion caps, elevation arc
  for(const s of [-1,1]){ K.push([at(GEO(1.5,.75,.26),0,1.2,s*1.2),shade(pick(G),.06)],[at(GEO(.95,1.25,.24),0,2.0,s*1.2),shade(pick(G),.06)],[at(GEO(.16,1.6,.1),-.5,1.5,s*1.36),shade(pick(D),.08)],[at(GEO(.16,1.6,.1),.5,1.5,s*1.36),shade(pick(D),.08)],[at(cy(.36,.36,.24,14),0,EY,s*1.4,PI/2),[72,78,64]],[at(cy(.16,.16,.3,10),0,EY,s*1.44,PI/2),[48,52,42]]); }
  // layer's seat and handwheels on the near side, power unit on the far side
  K.push([at(GEO(1.0,.1,.7),-.5,.62,1.65),shade(pick(D),.05)],[at(GEO(.12,.5,.12),-.7,.9,1.65),[60,64,52]],[at(GEO(.5,.1,.5),-.7,1.2,1.65),[50,44,38]],[at(GEO(.1,.5,.46),-.98,1.48,1.65),[50,44,38]]); for(const q of [1.35,1.75]) K.push([at(cy(.2,.2,.06,12),.3,q,1.6,0,0,PI/2),[80,84,74]],[bg([.28,q,1.6],[.1,q,1.3],.05,.05,6),[80,84,74]]);
  K.push([at(GEO(1.3,.85,.62),-.2,1.0,-1.62),shade(pick(G),.05)]); for(let i=0;i<4;i++) K.push([at(GEO(.12,.5,.05),-.65+i*.3,1.02,-1.95),[44,48,38]]);
  // splinter shield: two angled halves with a slot for the guns, each in lapped plates
  for(const s of [-1,1]){ for(let i=0;i<2;i++) for(let j=0;j<3;j++) K.push([at(GEO(.09,.66,.6),1.52-j*.13-i*.2,.95+j*.62,s*(.98+i*.58),0,s*-.33,.2),shade(pick((i+j+(s>0))%3===0?BR:G),.1)]); K.push([bg([1.3,1.6,s*1.25],[.4,1.4,s*1.22],.06,.06,4),shade(pick(D),.05)],[bg([1.4,1.0,s*1.2],[.9,.75,s*1.1],.07,.07,4),shade(pick(D),.05)]); }
  add(merge(K),m.any,0,0,0,T);
  if(!burnt){ const B=[]; for(const s of [-1,1]) for(let i=0;i<2;i++) B.push(at(GEO(.16,.1,.54),1.52-.39-i*.2+.12*0,2.54,s*(.98+i*.58),0,s*-.33,.2)); add(merge(B),m.team,0,0,0,T); }
  const E=group(0,EY,0,T); E.name='barrel'; E.userData.part='E'; E.rotation.z=elev;
  const Q=[], X=(r0,r1,x0,x1,yy,q,s=16,z=0)=>Q.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,yy,z,0,0,-PI/2),q]);
  // cradle on the trunnions, two receivers, recoil sleeves, long barrels with flash cones
  Q.push([at(GEO(2.0,.5,1.7),-.1,.0,0),shade(pick(D),.05)],[at(cy(.24,.24,2.2,12),0,0,0,PI/2),[72,78,64]],[at(GEO(2.6,.2,1.1),.3,.3,0),shade(pick(G),.05)]);
  for(const s of [-1,1]){ const z=s*.3; Q.push([at(GEO(2.5,.42,.36),-.35,.55,z),shade(pick(G),.05)],[at(GEO(.5,.2,.26),-1.75,.55,z),[66,70,60]]); X(.19,.17,.9,1.9,.55,shade(pick(D),.05),12,z); for(let k=0;k<5;k++) X(.2,.2,1.05+k*.18,1.13+k*.18,.55,[48,52,42],10,z); X(.145,.125,1.9,4.35,.55,[66,71,60],10,z); X(.17,.17,2.9,3.02,.55,shade(pick(D),.05),10,z); X(.13,.23,4.32,4.72,.55,[44,46,42],12,z);
    // ammunition boxes with clips standing in them
    Q.push([at(GEO(1.1,.85,.38),-.25,.62,s*.74),shade(pick(G),.06)],[at(GEO(1.16,.08,.44),-.25,1.06,s*.74),shade(pick(D),.05)]); for(let k=0;k<5;k++) Q.push([at(cy(.05,.06,.34,6),-.62+k*.18,1.24,s*.74),burnt?[60,52,42]:[190,148,66]]); }
  Q.push([at(GEO(.12,.3,.82),2.5,.55,0),shade(pick(D),.05)]);
  // tracking radar over the guns: post, drum housing, round face in rings, feed on its rod, day sight and a small acquisition bar on top
  Q.push([at(GEO(.7,1.25,.6),-.55,1.2,0),shade(pick(D),.05)]); X(.55,.72,-1.3,-.15,2.15,shade(pick(G),.05),20); X(.72,1.0,-.15,.22,2.15,shade(pick(G),.05),24);
  [[1.0,.3],[.86,.33],[.66,.36],[.44,.39],[.22,.42]].forEach(([r,x],i)=>X(r,r,.2,x,2.15,i===0?shade(pick(D),.04):i%2?W[0]:W[1].map(v=>v*.9),24)); X(.05,.05,.4,.95,2.15,[70,74,64],8); X(.16,.1,.9,1.1,2.15,W[2]||W[0],10);
  for(let k=0;k<3;k++){ const a=PI/2+k*2*PI/3; Q.push([bg([.3,2.15+Math.sin(a)*.8,Math.cos(a)*.8],[.92,2.15,0],.03,.03,4),[70,74,64]]); }
  Q.push([at(GEO(.5,.42,.4),-.5,2.1,-.85),shade(pick(G),.05)],[at(cy(.14,.14,.06,10),-.22,2.1,-.85,0,0,PI/2),[50,84,92]],[at(GEO(.4,.36,.4),-.65,2.88,0),shade(pick(D),.05)],[at(GEO(.3,.4,1.7),-.65,3.2,0),shade(pick(W),.04)]); for(let k=0;k<6;k++) Q.push([at(GEO(.05,.32,.2),-.49,3.2,-.7+k*.28),W[0].map(v=>v*.72)]);
  if(burnt) Q.forEach(e=>e[1]=shade(pick(e[1][0]>200?W:G),.2));
  add(merge(Q),m.any,0,0,0,E);
  if(!burnt){ const B=[at(cy(.7,.7,.22,20),-.62,2.15,0,0,0,PI/2)]; add(merge(B),m.team,0,0,0,E); }
  const tip=new THREE.Object3D(); tip.name='muzzle'; tip.position.set(...TIP); E.add(tip);
  return {T,E}; }
// platform: octagonal steel deck on brackets, yellow rails, deck plates, fascia team band
function platform(H,{burnt=0,rails=1,y=PLY,par}={}){ const PP=par||H.root; const {plate,m,bb,bg,mesh,shade,pick,at,GEO,YEL,PI}=H, O=oct(PR,PRC), L=[];
  H.frustum(O,O,y-.55,y-.05,burnt?m.rub:m.dark,PP);
  loft(H,(u,v)=>[-PR+2*PR*u,y,-PR+2*PR*v],()=>[0,1,0],7,7,{par:PP,cols:burnt?H.BURNT:[[104,110,88],[112,118,95],[97,103,82]],off:.05,var:.1,core:0,stagger:0,skip:(u,v)=>{ const x=Math.abs(-PR+2*PR*u),z=Math.abs(-PR+2*PR*v); return x+z>2*PR-PRC-.4; }});
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1;
    const mx=(a[0]+b[0])/2+sg*nx*.04, mz=(a[1]+b[1])/2+sg*nz*.04;
    L.push([at(GEO(len,.5,.12),mx,y-.3,mz,0,-t,0),burnt?[50,48,46]:[108,118,86]]);
    if(rails&&!burnt){ const n=Math.max(1,Math.round(len/1.3)); for(let k=0;k<=n;k++){ const px=a[0]+(b[0]-a[0])*k/n-sg*nx*.12, pz=a[1]+(b[1]-a[1])*k/n-sg*nz*.12; L.push([bg([px,y,pz],[px,y+1.1,pz],.045,.045,4),YEL]); }
      for(const h of [.55,1.1]) L.push([bg([a[0]-sg*nx*.12,y+h,a[1]-sg*nz*.12],[b[0]-sg*nx*.12,y+h,b[1]-sg*nz*.12],.04,.04,4),YEL]); } }
  // sandbag parapet inside the rail, open at the stair and the mast corner
  if(rails&&!burnt) for(let i=0;i<8;i++){ const k=(PR-.62)/PR, a=O[i].map(v=>v*k), b=O[(i+1)%8].map(v=>v*k); if(i===2){ bagline(H,L,a,[a[0]+(b[0]-a[0])*.16,a[1]],y,{rows:2}); bagline(H,L,[a[0]+(b[0]-a[0])*.84,a[1]],b,y,{rows:2}); } else if(i!==5) bagline(H,L,a,b,y,{rows:2}); }
  // brackets from the shaft to the deck edge
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const o of [-1.6,1.6]){ const ex=dx||o/1.6*1.6, ez=dz||o/1.6*1.6, sx=dx?dx*TS:o, sz=dz?dz*TS:o; const px=dx?dx*(PR-.4):o, pz=dz?dz*(PR-.4):o; L.push([bg([sx,y-4.2,sz],[px,y-.5,pz],.16,.16,4),burnt?[54,52,50]:[84,94,66]],[bg([sx,y-.6,sz],[px,y-.6,pz],.14,.14,4),burnt?[54,52,50]:[84,94,66]]); }
  H.add(H.merge(L),m.any,0,0,0,PP);
  if(!burnt){ const T=[]; for(let i=0;i<8;i++){ if(i%2) continue; const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, n=Math.max(1,Math.round(len/1.2));
    for(let k=0;k<n;k++){ const f=(k+.5)/n; T.push(at(GEO(len/n-.15,.22,.05),a[0]+(b[0]-a[0])*f+sg*nx*.11,y-.3,a[1]+(b[1]-a[1])*f+sg*nz*.11,0,-t,0)); } } H.add(H.merge(T),m.team); } }
// search radar mast on the platform corner
function radar(H,{burnt=0}={}){ const {lattice,mesh,at,GEO,cy,m,add}=H, [x,z]=RM, L=[]; lattice(L,[x,PLY,z],[x,RMH,z],[1,0,0],[0,0,1],.32,burnt?[90,86,82]:[128,138,108],.08);
  // metre-wave antenna: two booms crossed by rows of Yagi rods, facing the same way as the original bar
  { const c=Math.cos(.6),s=-Math.sin(.6),A=(d,u,h)=>[x+c*d-s*u,RMH+h,z+s*d+c*u],q=burnt?[70,66,62]:[202,204,188],g=burnt?[60,56,52]:[96,108,74]; L.push([at(GEO(.9,.12,.9),x,RMH,z),[84,92,68]],[at(cy(.3,.34,.6,10),x,RMH+.35,z),[78,86,62]],[H.bg(A(0,0,.5),A(0,0,2.1),.1,.1,6),g]);
    for(const h of [.75,1.85]){ L.push([H.bg(A(0,-1.75,h),A(0,1.75,h),.08,.08,6),g]); for(let i=0;i<6;i++){ const u=-1.6+i*.64; L.push([H.bg(A(-.45,u,h),A(.85,u,h),.04,.04,4),q]); for(const d of [-.4,-.05,.3,.6,.82]) L.push([H.bg(A(d,u,h-.28+Math.abs(d)*.06),A(d,u,h+.28-Math.abs(d)*.06),.035,.035,4),q]); } } for(const u of [-1.75,1.75]) L.push([H.bg(A(0,u,.75),A(0,u,1.85),.06,.06,6),g]); }
  add(H.merge(L),m.any); if(!burnt){ add(cy(.55,.55,1.0,8),m.team,x,RMH-1.6,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+2.25,z); } }
// magazine block and loading wing: grey brick on a granite foot; the block has a flat roof with a khaki parapet, the wing a low tiled eave
function annex(H,{roof='tile'}={}){ const {face,flat,trim,bx,m,mesh,shade,pick,unit,hazard,shutter,pdoor,stack}=H, C=CN(H), RF=roofs(C), BK={len:1.15,h:.5};
  const AX=face('x',A.x1), AZ=face('z',A.z1), BX=face('x',B.x1), BZ=face('z',B.z1), Ax=C.flip(face('x',A.x0)), Az=C.flip(face('z',A.z0)), Bx=C.flip(face('x',B.x0));
  bx(A.x0+.08,A.x1-.08,0,A.h,A.z0+.08,A.z1-.08,m.black); bx(B.x0+.08,B.x1-.08,0,B.h,B.z0-.2,B.z1-.08,m.black);
  const door=[-1.5,4.3,0,3.6], pd=[-9.5,-7.6,0,2.6], lv=[5.2,9.6,1.6,3.0];
  C.wall(AZ,A.x0,B.x0,.02,.9,'base',{holes:[pd]}); C.wall(AX,A.z0,A.z1,.02,.9,'base'); C.wall(BX,B.z0,B.z1,.02,.9,'base',{holes:[door]}); C.wall(BZ,B.x0,B.x1,.02,.9,'base'); C.wall(Ax,A.z0,A.z1,.02,.9,'base'); C.wall(Az,A.x0,A.x1,.02,.9,'base');
  C.brick(AZ,A.x0,B.x0,.9,A.h,{...BK,holes:[pd]}); C.brick(AZ,B.x0,A.x1,B.h,A.h,BK); C.brick(AX,A.z0,A.z1,.9,A.h,BK); C.brick(BX,B.z0,B.z1,.9,B.h-.2,{...BK,holes:[door]}); C.brick(BZ,B.x0,B.x1,.9,B.h-.2,{...BK,holes:[lv]}); C.brick(Ax,A.z0,A.z1,.9,A.h,BK); C.brick(Az,A.x0,A.x1,.9,A.h,BK); C.brick(Bx,TS,B.z1,.1,B.h-.2,BK);
  bx(A.x0,A.x1,A.h-.2,A.h+.12,A.z0,A.z1,m.deck); { const L=[]; const edge=(F,a,b)=>{ const n=Math.round((b-a)/1.9); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,A.h,A.h+.75,-.42,.3,shade(pick(KH),.14)); }; edge(AZ,A.x0-.3,A.x1+.3); edge(AX,A.z0-.3,A.z1-.45); edge(Ax,A.z0-.3,A.z1-.45); edge(Az,A.x0+.45,A.x1-.45); mesh(L); }
  if(roof==='tile') C.tileroof(RF.wing); else C.roofframe({...RF.wing,part:.5});
  trim(AZ,A.x0,B.x0-.7,A.h-.5,.42); trim(AX,A.z0,A.z1,A.h-.5,.42);
  shutter(BX,door[0],door[1],.1,door[3],[92,106,70]); hazard(BX,door[0]-.5,door[0],0,door[3]+.1,0,.5,1); hazard(BX,door[1],door[1]+.5,0,door[3]+.1,0,.5,1);
  pdoor(AZ,-8.55,[76,90,56],{w:1.5,h:2.5});
  const L=[],Q=[]; for(let k=0;k<7;k++) BZ.bb(L,5.3,9.5,1.7+k*.18,1.8+k*.18,.05,.4,[96,104,84]); BZ.bb(L,5.1,9.7,1.5,1.62,0,.45,[78,86,66]); BZ.bb(L,5.1,9.7,2.95,3.07,0,.45,[78,86,66]);
  for(const s of [-6.5,-2.5]) { AZ.bb(L,s-.6,s+.6,3.2,4.0,0,.2,[78,86,66]); for(let k=0;k<3;k++) AZ.bb(L,s-.5,s+.5,3.3+k*.22,3.4+k*.22,.15,.3,[56,60,48]); }
  [[BX,-2.7,2.7],[BX,5.4,2.7],[AZ,-8.55,3.0]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.25,0,.8,[60,68,50]); F.bb(Q,s-.28,s+.28,y-.1,y,.1,.72,[255,226,160]); });
  mesh(L); mesh(Q,m.sign); C.hsign(AX,-7.6,3.5,'弹药库',{size:1.35,q:[238,226,196]});
  unit(-7.5,A.h+.12,-8.0,2.6,1.2,3.0,2); unit(-2.5,A.h+.12,-8.6,2.2,1.0,2.2,1); if(roof!=='tile') return; unit(7.6,BT,4.2,2.2,1.0,2.2,1); stack(9.0,-.6,BT+4.4,.5,{y0:BT-.1,band:0,q:[116,124,96]});
  const V=[]; [[6.0,-5.4],[9.6,-8.5],[1.0,-9.2]].forEach(([x,z])=>V.push([H.at(H.cy(.24,.24,.9,8),x,A.h+.55,z),[112,120,96]],[H.at(H.cy(.5,.42,.3,10),x,A.h+1.05,z),[92,100,76]])); mesh(V);
  // empty shell boxes on the magazine roof
  { const P=[]; for(const [x,z,k] of [[4.4,-9.4,2],[6.0,-9.5,1]]) for(let i=0;i<k;i++) P.push([H.at(H.GEO(1.3,.5,.7),x,A.h+.37+i*.52,z,0,.1*i,0),shade(pick(MG),.12)]); mesh(P); } }
// ammunition hoist: slim clad shaft up the sunny face of the tower, with a loading door at the wing roof
function hoist(H,{top=PLY-.6,burnt=0}={}){ const {face,skin,bx,m,mesh,bb,BURNT}=H; bx(HO.x0,HO.x1,B.h,top,HO.z0,HO.z1,burnt?m.rub:m.slab); skin(face('x',HO.x1),HO.z0+.05,HO.z1-.05,B.h+.05,top-.05,{tw:1.2,th:1.7,cols:burnt?BURNT:[[104,116,82],[112,124,90],[96,108,75],[120,130,98]]}); skin(face('z',HO.z1),HO.x0+.05,HO.x1-.05,B.h+.05,top-.05,{tw:1.2,th:1.7,cols:burnt?BURNT:[[104,116,82],[112,124,90],[96,108,75]]});
  if(burnt) return; const L=[], F=face('x',HO.x1); F.bb(L,-.8,.8,BT+.3,BT+2.1,.1,.25,[66,76,50]); H.hazard(F,-1.0,-.8,BT+.2,BT+2.2,.05,.3,1); H.hazard(F,.8,1.0,BT+.2,BT+2.2,.05,.3,1); for(let y=B.h+4;y<top-1;y+=3.4) F.bb(L,-.9,.9,y,y+.12,.05,.35,[84,94,66]); mesh(L); }
// generator fuel tank in a low concrete bund, on the open corner
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,pick,PI,bb}=H, L=[], x0=-10.6, x1=-4.4, z0=6.0, z1=9.4;
  bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) burnt&&bx(a,b,0,.9,c,d,m.rub);
  if(burnt){ L.push([at(cy(1.2,1.2,4.6,16),-7.5,1.0,7.7,0,.2,PI/2-.3),[50,48,46]]); mesh(L); return; }
  bagline(H,L,[x0,z1-.25],[x1,z1-.25],.02,{rows:3}); bagline(H,L,[x1-.25,z0+.2],[x1-.25,z1-.5],.02,{rows:3}); bagline(H,L,[x0,z0+.25],[x1-.5,z0+.25],.02,{rows:2}); bagline(H,L,[x0+.25,z0+.6],[x0+.25,z1-.6],.02,{rows:2});
  for(const x of [-9.0,-5.9]) L.push([at(GEO(.4,1.0,2.0),x,.75,7.7),[140,138,120]]);
  for(let k=0;k<5;k++) L.push([at(cy(1.25,1.25,1.0-.06,18),-9.5+k*1.0+.5-.45,1.95,7.7,0,0,PI/2),shade([90,103,66],.12)]);
  L.push([at(cy(1.0,1.2,.16,18),-4.88,1.95,7.7,0,0,-PI/2),[74,86,54]],[at(GEO(.05,.9,.7),-4.78,1.95,7.7),[150,46,34]]);
  L.push([at(cy(.25,.25,.5,10),-7.5,3.3,7.7),[120,124,128]],[at(GEO(.12,.12,3.0),-6.2,3.25,7.7),[224,170,40]],[at(cy(.08,.08,2.4,6),-4.6,1.2,6.4),[60,62,64]]);
  for(const s of [-1,1]) L.push([H.bg([-4.6,2.3,6.4],[-1.6,2.3,6.4+s*0],.07,.07,6),[60,62,64]]);
  mesh(L); const T=[at(GEO(4.8,.3,.05),-7.5,1.95,7.7+1.27)]; H.add(H.merge(T),m.team); }
// tower dressing: vision slots, team band, caged ladder, warning lights
function towerDress(H){ const {face,mesh,bb,m,add,at,GEO}=H, L=[],Q=[], Z=face('z',TS), X=face('x',TS);
  for(let y=6.5;y<PLY-2;y+=4.2){ Z.bb(L,-1.6,-.4,y,y+.5,.08,.22,[40,44,48]); Z.bb(Q,-1.52,-.48,y+.08,y+.42,.12,.24,[80,128,140]); X.bb(L,-2.2,-1.4,y+1.4,y+1.8,.08,.22,[40,44,48]); }
  const T=[]; for(const F of [Z,X,face('z',-TS),face('x',-TS)]) for(let k=0;k<4;k++){ const s0=-TS+TC+.1+k*(2*TS-2*TC-.2)/4, s1=s0+(2*TS-2*TC-.2)/4-.12; const g=[]; F.bb(g,s0,s1,PLY-3.3,PLY-2.9,F.p>0?.1:-.16,F.p>0?.16:-.1,[1,1,1]); T.push(...g.map(e=>e[0])); }
  add(H.merge(T),m.team); mesh(L); mesh(Q,m.pane);
  for(const [x,z] of [[TS-TC/2,TS-TC/2],[TS-TC/2,-TS+TC/2]]) { add(new H.THREE.SphereGeometry(.18,8,6),m.lamp,x+.15,12.2,z+(z>0?.15:-.15)); } }

registerBuilding({ id:'cn-flak', name:'Chinese Anti-Aircraft Emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:SEED,
build(H){ annex(H); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H); mount(H); radar(H); fuel(H); },
// 1: foundation, shaft starter walls with bars, annex footings, precast panels on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,bg,m,siteboard,CONC,PRIMER,YEL}=H; H.bx(-TS-.6,TS+.6,0,.4,-TS-.6,TS+.6,m.slab); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  shaft(H,{top:2.4}); const L=[]; for(let i=0;i<14;i++){ const t=i/14*2*Math.PI; L.push([bg([Math.cos(t)*2.7,2.4,Math.sin(t)*2.7],[Math.cos(t)*2.7,3.6,Math.sin(t)*2.7],.04,.04,4),[150,82,52]]); }
  for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) for(let h=0;h<3;h++) L.push([at(GEO(.56,.26,.7),-7.6+(k%2)*.1+i*.6,.13+(k>>1)*.84+h*.28,4.7+(k%2)*1.8+j*.74),shade([118,122,121],.3)]); for(let k=0;k<6;k++) L.push([at(GEO(5,.22,.22),7.4,.5+(k>>1)*.25,-7.5+(k%3)*.3),shade(pick(PRIMER),.2)]);
  for(const [x,z] of [[A.x0+.3,A.z0+.3],[A.x1-.3,A.z0+.3],[B.x1-.3,B.z1-.3],[A.x0+.3,A.z1-.3]]) bb(L,x-.12,x+.12,.35,1.7,z-.12,z+.12,YEL); mesh(L); siteboard(-8.0,4.2,0); },
// 2: shaft climbing with its jump form, annex frame, first flights of stairs, scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,m,siteboard,steelframe,scaffold,face}=H; const top=14.5; shaft(H,{top});
  const L=[]; for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top-.1,top+.05,s*(TS+.1),s*(TS+1.2),[196,150,92]); bb(L,s*(TS+.1),s*(TS+1.2),top-.1,top+.05,-TS-1.2,TS+1.2,[196,150,92]); }
  for(const x of [-TS-1.15,TS+1.15]) for(const z of [-TS-1.15,TS+1.15]){ bb(L,x-.06,x+.06,top-2.4,top+1.2,z-.06,z+.06,[176,182,186]); }
  for(const s of [-1,1]){ bb(L,-TS-1.2,TS+1.2,top+1.0,top+1.1,s*(TS+1.15)-.05,s*(TS+1.15)+.05,[224,170,40]); bb(L,s*(TS+1.15)-.05,s*(TS+1.15)+.05,top+1.0,top+1.1,-TS-1.2,TS+1.2,[224,170,40]); bb(L,-TS,TS,top,top+1.8,s*(TS-.05)-.1,s*(TS-.05)+.1,[200,170,120]); }
  mesh(L); H.bx(A.x0,A.x1,0,.35,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.35,B.z0,B.z1,m.slab);
  steelframe(A.x0+.6,A.x1-.6,A.z0+.6,A.z1-.6,A.h,{nx:4,nz:2,floors:2}); steelframe(B.x0+.6,B.x1-.6,B.z0+.3,B.z1-.6,B.h,{nx:2,nz:3,floors:1});
  // brick walls going up between the frames, stepped at the ends
  { const C=CN(H), BK={len:1.15,h:.5}, w=(F,a,b,h,holes=[])=>{ F.bx(a,b,.35,h-.7,-.35,.02,m.black); C.brick(F,a,b,.35,h,{...BK,holes,top:s=>h-.7+.7*Math.round(.5+.5*Math.sin(s*.8))}); }; w(face('x',A.x1),A.z0,A.z1,3.4); w(face('z',A.z1),A.x0,-3.2,3.4); w(C.flip(face('x',A.x0)),A.z0,A.z1,3.4); w(C.flip(face('z',A.z0)),A.x0,A.x1,3.9); w(face('x',B.x1),B.z0,-1.6,2.6); w(face('x',B.x1),4.4,B.z1,2.6); w(face('z',B.z1),B.x0,B.x1,1.5); }
  stairs(H,{upto:.45}); scaffold(face('z',B.z1),B.x0+.4,B.x1-.4,3.6,.3); siteboard(-8.0,4.2,0); },
// 3: shaft and deck done, cabinet set, gun module still on the wing roof, annex closed but one face, no radar mast
build3(H){ const {mesh,m,siteboard,scaffold,face,group}=H; annex(H,{roof:'frame'}); shaft(H); towerDress(H); hoist(H); stairs(H); platform(H,{rails:0}); mount(H,{gunOn:0}); fuel(H);
  const AZ=face('z',A.z1); scaffold(AZ,A.x0+.5,-3.6,5.4,.3); siteboard(-8.0,5.6,0);
  const g=group(7.2,BT+.78,3.2); g.rotation.y=-1.45; const r=mount(H,{par:g,y:-.95,elev:0}); g.scale.setScalar(.85); },
// 1 destroyed: deck torn off and tipped, gun mount thrown onto the wing, shaft top shattered, annex burnt out
destroyed1(H){ const {mesh,m,scorch,rubble,broken,face,group,at,GEO}=H; scorch(-11.2,11.2,-11.2,9.2);
  shaft(H,{burnt:1,top:16.4,core:9.5,cut:(i,u,y)=>y>9+6.5*Math.abs(Math.sin(i*1.7+u*3))});
  H.bx(A.x0,A.x1,0,.5,A.z0,A.z1,m.slab); H.bx(B.x0,B.x1,0,.5,B.z0,B.z1,m.slab);
  broken(face('z',A.z1),A.x0,B.x0,s=>5.6-Math.abs(s+3)*.35); broken(face('x',A.x1),A.z0,A.z1,s=>4.8); broken(face('z',A.z0+.45),A.x0,A.x1,s=>5.8-Math.max(0,s)*.25); broken(face('x',A.x0+.45),A.z0,A.z1,s=>5.2);
  broken(face('x',B.x1),B.z0,B.z1,s=>3.6-Math.abs(s-2)*.3); broken(face('z',B.z1),B.x0,B.x1,s=>3.4);
  { const C=CN(H); C.brokenroof({...roofs(C).wing,y:3.5,over:.35,sag:.6,keep:.5,drop:3.3}); C.tilefall(4.2,11,-3,9,46,C.GREEN_TILE,.8); }
  stairs(H,{upto:.55,burnt:1}); hoist(H,{top:11,burnt:1}); fuel(H,{burnt:1});
  const p=group(-1.8,10.8,-1.4); p.rotation.set(.5,.3,-.3); const q=group(0,-PLY,0,p); platform(H,{burnt:1,rails:0,y:PLY,par:q}); 
  const g=group(-7.4,1.6,6.2); g.rotation.set(-.3,2.4,.5); mount(H,{par:g,y:-1.0,burnt:1,elev:-.2});
  rubble(-10.8,10.8,-10.8,9.0,2.0,170,{ember:.08}); rubble(A.x0,A.x1,A.z0,A.z1,2.6,80,{ember:.1});
  H.add(H.merge([at(GEO(1.4,.22,.06),-6.0,3.2,A.z1+.08,0,0,.2)]),m.team); },
// 2 destroyed: shaft stump, heap over the footprint, white radome shell on top of it
destroyed2(H){ const {m,scorch,rubble,group,broken,face}=H; scorch(-11.2,11.2,-11.2,9.2); shaft(H,{burnt:1,top:4.6,core:2.4,cut:(i,u,y)=>y>2.2+2.4*Math.abs(Math.sin(i*2.3+u*4))});
  broken(face('z',A.z1),A.x0,B.x0,s=>1.4); broken(face('x',B.x1),B.z0,B.z1,s=>1.2);
  rubble(-11,11,-11,9.0,2.4,260,{ember:.05}); rubble(A.x0,A.x1,A.z0,A.z1,2.8,90);
  CN(H).tilefall(3.9,11,-3,9.2,44,CN(H).GREEN_TILE,1.2);
  // the tracking radar face and the twin barrels lying on the heap
  const {at,cy}=H, PI=Math.PI, g=group(5.6,2.1,4.6); g.rotation.set(.5,.5,.55); const Q=[[at(cy(1.35,1.0,.5,20),0,0,0),[70,76,58]],[at(cy(1.15,1.15,.08,20),0,.28,0),[168,166,152]],[at(cy(.6,.6,.08,16),0,.33,0),[130,128,116]],[at(cy(.9,.7,1.0,16),0,-.7,0),[58,62,48]]]; H.add(H.merge(Q),m.any,0,0,0,g);
  const b=group(4.4,1.9,-.6); b.rotation.set(.1,-.4,.1); const S=[]; for(const s of [-1,1]) S.push([at(cy(.16,.18,4.6,10),2.6,0,s*.42,0,0,-PI/2),[52,52,46]],[at(cy(.27,.14,.55,10),5.1,0,s*.42,0,0,-PI/2),[40,40,36]],[at(H.GEO(2.2,.6,.5),-.4,0,s*.42),[60,62,48]]); S.push([at(H.GEO(1.4,.5,1.6),-.3,-.3,0),[52,54,44]]); H.add(H.merge(S),m.any,0,0,0,b); }
}); }
