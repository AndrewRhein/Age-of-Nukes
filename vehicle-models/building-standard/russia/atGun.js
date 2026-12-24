// Russian anti-tank emplacement (ru-atGun), 2 × 2 tiles: the same plan as `atGun`. Kept: the round ring, the drum, the gun on its turning
// platform, the crew bunker with the mast in the back corner, the portal on the shaded side.
// Russian: the ring is stepped courses of concrete foundation blocks lined and crowned with logs, the bunker is a log blockhouse on a block base
// under a green sheet-metal roof, and the gun is a towed 125 mm type: wide shield, two wheels, split trails, long tube with a pepperpot brake.
// MOVING PARTS ARE THE SAME AS `atGun`: `turret` (userData.part 'TG') at (0,TY,0) turns about Y, `barrel` ('BG') at TRUN elevates about Z and
// recoils along X, the empty `muzzle` is at (MUZ+.05,0,0). Never change TY, TRUN or MUZ here without the US file.
{
// ---------- shared by every state (metres) ----------
const RO=12.5, RT=10.6, RI=9.5, YR=3.4, YC=3.8, FL=.6;      // ring: outer foot radius, glacis top radius, inner face, glacis top, coping top, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.2};         // crew and magazine bunker built into the back of the ring
const MAST=[-9.6,-9.6], MH=16.5;                            // sensor mast on the bunker roof
const PZ0=9.0, PZ1=12.4, PW=2.1, PH=3.3;                    // entrance portal through the ring (+Z side)
const RC=[[164,162,154],[174,172,165],[154,152,146],[180,178,170],[168,165,156]];
const OLIVE=[[92,114,70],[84,105,64],[100,123,77],[78,98,60]], OLIVED=[[64,82,52],[58,74,47]];                 // gun green
const FBS=[[168,168,163],[158,158,154],[178,177,171],[149,149,146]];                      // concrete foundation blocks
const LOGS=[[148,114,80],[134,103,72],[160,125,90],[122,94,66]], LOGB=[[62,48,38],[78,58,42],[48,40,34]];
const DG=[[50,76,60],[44,68,54],[58,86,68],[40,61,49],[54,80,63]];                        // green sheet metal
const RF={x0:BK.x0,x1:BK.x1,z0:BK.z0,z1:BK.z1,y:BK.h-.1,h:1.25,run:1.25,over:.5,kind:'skirt',tw:.8,th:1.4,s:.8,cols:DG,snow:0}, RTOP=RF.y+RF.h;   // bunker roof, its flat deck
const RK=H=>H.ruKit||(H.ruKit=RU(H));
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
// concrete ring: sloped precast glacis outside, coping blocks, vertical inner face; f limits the height (0..1) for broken states
// three stepped courses of concrete blocks outside, upright logs inside, a crown of logs on top
function ring(H,{upto=1,miss=()=>0,burnt=0,band=1,coping=1,inner=1}={}){ const {shade,pick,m,mesh,PI,at,GEO,cy,R}=H, cols=burnt?H.BURNT:FBS, lc=burnt?LOGB:LOGS;
  const yTop=YR*upto, NC=Math.floor(3*upto+.4), ch=YR/3, step=.42, L=[], G=[];
  const hid=(x,z,p)=>inBunker([x,0,z],p)||inPortal([x,0,z],.1);
  for(let k=0;k<NC;k++){ const r=RO-step*k, n=34; for(let i=0;i<n;i++){ const t=(i+(k%2)*.5)/n*2*PI, c=Math.cos(t), s=Math.sin(t); if(hid(c*(r-.5),s*(r-.5),.3)||miss(((i+(k%2)*.5)/n)%1,(k+.5)/3)) continue; const d=R()*.07;
    const w=2*r*Math.tan(PI/n)-.09, q=shade(pick(cols),.14); L.push([at(GEO(1.5,ch-.07,w),c*(r-.75+d),ch*k+ch/2,s*(r-.75+d),0,-t,0),q]);
    if(!burnt) if((i+k)%2) for(const o of [-.27,.27]) L.push([at(GEO(.06,.16,.34),c*(r+d+.005)-s*o*w,ch*k+ch*.72,s*(r+d+.005)+c*o*w,0,-t,0),[86,86,84]]); } }   // lifting slots
  // kerb round the foot, and the solid body of the ring
  if(!burnt&&upto>=.3) for(let i=0;i<48;i++){ const t=(i+.5)/48*2*PI, p=[Math.cos(t)*RO,0,Math.sin(t)*RO]; if(inBunker(p,.5)||inPortal(p,.3)) continue; L.push([at(GEO(.5,.36,2*(RO+.1)*Math.tan(PI/48)-.07),Math.cos(t)*(RO+.05),.18,Math.sin(t)*(RO+.05),0,-t,0),shade([128,126,120],.12)]); }
  for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI, c=Math.cos(t), s=Math.sin(t), rm=(RI+RT)/2; if(inBunker([c*rm,0,s*rm],.6)||inPortal([c*rm,0,s*rm],.3)||miss((i+.5)/40,.5)) continue; L.push([at(GEO(RT-RI+.2,yTop,2*rm*Math.tan(PI/40)+.06),c*rm,yTop/2,s*rm,0,-t,0),[70,70,68]]); }
  mesh(L);
  // upright logs lining the pit, held by a waling log
  if(inner){ const n=96; for(let i=0;i<n;i++){ const t=i/n*2*PI, x=Math.cos(t)*RI, z=Math.sin(t)*RI; if(inBunker([x,0,z],.1)||inPortal([x,0,z],-.2)||miss(i/n,.8)) continue; const h=(YC-FL)*upto-.15-(burnt?R()*1.1:R()*.1); G.push([at(cy(.29,.31,h,6),x,FL+h/2,z),shade(pick(lc),.2)]); }
    if(!burnt&&upto>=.8) for(let i=0;i<24;i++){ const t=(i+.5)/24*2*PI, r=RI-.36, x=Math.cos(t)*r, z=Math.sin(t)*r; if(inBunker([x,0,z],.9)||inPortal([x,0,z],1.2)||miss((i+.5)/24,.8)) continue; const g=cy(.17,.17,2*r*Math.tan(PI/24)+.1,6); g.rotateX(PI/2); g.rotateY(-t); g.translate(x,2.5,z); G.push([g,shade(pick(lc),.15)]); } }
  // crown: three logs side by side, cut ends pale, strapped by steel cramps
  if(coping&&upto>=1){ const n=26; for(let i=0;i<n;i++) for(let j=0;j<4;j++){ const t=(i+.5+(j%2)*.5)/n*2*PI, r=RI+.22+j*.47, x=Math.cos(t)*r, z=Math.sin(t)*r, tr=((i+.5+(j%2)*.5)/n)%1; if(inBunker([x,0,z],.5)||inPortal([x,0,z],.4)||miss(tr,1)||(burnt&&R()<.35)) continue; const g=cy(.25,.25,2*r*Math.tan(PI/n)-.03,6); g.rotateX(PI/2); g.rotateY(-t); g.translate(x,YC-.24+[0,.07,.04,-.08][j],z); G.push([g,shade(pick(lc),.2)]); }
    if(!burnt) for(let i=0;i<n;i+=2){ const t=(i+.25)/n*2*PI, r=RI+.9, x=Math.cos(t)*r, z=Math.sin(t)*r; if(inBunker([x,0,z],.6)||inPortal([x,0,z],.6)||miss(((i+.25)/n)%1,1)) continue; G.push([at(GEO(1.9,.09,.16),x,YC+.08,z,0,-t,0),[70,74,76]]); }
    if(band&&!burnt){ const T=[], r=RO-2*step+.08; for(let i=0;i<40;i++){ const tm=(i+.5)/40*2*PI, p=[Math.cos(tm)*r,0,Math.sin(tm)*r]; if(inBunker(p,.4)||inPortal(p,.4)||i%2) continue; T.push(at(GEO(.12,.32,2*r*Math.tan(PI/40)*1.6),p[0],YR-.3,p[2],0,-tm,0)); } H.add(H.merge(T),m.team); } }
  if(G.length) mesh(G); }
// pit floor: small precast slabs round the drum
function pit(H,{burnt=0}={}){ const {PI,m,mesh,BURNT}=H; H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,2*PI); loft(H,P,()=>[0,1,0],28,3,{cols:burnt?BURNT:[[168,166,160],[176,174,168],[160,158,153]],off:.05,var:.1,core:0}); }
// concrete drum the turret turns on, with the steel slewing ring
function drum(H,{upto=1,burnt=0,ringOn=1}={}){ const {PI,m,mesh,bb,BURNT}=H, top=FL+(DY-FL)*upto; const [P,R]=rev(0,0,DR,FL,DR-.15,top,0,2*PI); H.add(H.cy(DR-.15,DR,top-FL,32),m.black,0,(top+FL)/2,0); loft(H,P,R,18,Math.max(1,Math.round(2*upto)),{cols:burnt?BURNT:H.CONC,off:.1,core:0});
  if(ringOn&&upto>=1){ H.add(H.cy(DR-.1,DR-.1,TY-DY,32),burnt?m.rub:m.dark,0,(DY+TY)/2,0); H.add(H.cy(DR,DR,.12,32),burnt?m.rub:m.steel,0,TY-.1,0); const L=[]; for(let i=0;i<28;i++){ const t=i/28*2*PI; L.push([H.at(H.GEO(.12,.12,.12),Math.cos(t)*(DR+.02),DY+.12,Math.sin(t)*(DR+.02)),[60,62,64]]); } mesh(L); } }
// a flat armour plate between four corners, lapped panels on both sides
function sheet(H,par,A,B,C,D,nu,nv,cols){ const n=nrm([A,B,C,D],[1,.2,0]), b=n.map(v=>-v); loft(H,bil(A,B,C,D),()=>n,nu,nv,{cols,off:.07,var:.12,par,core:0,k:.03,stagger:0,jit:.02}); loft(H,bil(A,B,C,D),()=>b,nu,nv,{cols,off:.07,var:.12,par,core:0,k:.03,stagger:0,jit:.02}); }
// the turning platform with the towed gun's carriage on it: planked deck, wheels, split trails, shield, sights; returns {T,B} groups
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {group,add,merge,m,shade,pick,PI,at,GEO,cy,bg}=H, C=RK(H);
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  const OL=burnt?[[62,64,50],[54,56,44],[70,70,56]]:OLIVE, OD=burnt?[[46,44,42],[54,50,46]]:OLIVED, WD=burnt?LOGB:[[150,118,80],[138,107,72],[160,128,90]], PR=3.95, L=[], g=()=>shade(pick(OL),.1), d=()=>shade(pick(OD),.1);
  // platform: steel disc, planks cut to the circle, rim plates
  add(cy(PR,PR-.1,.26,32),burnt?m.rub:m.dark,0,.13,0,T);
  for(let i=0;i<15;i++){ const x=-PR+.27+i*.52, w=Math.sqrt(Math.max(.1,PR*PR-Math.pow(Math.abs(x)+.24,2)))-.05; if(w<.3||(burnt&&i%4===1)) continue; const c=(i%3-1)*.8; for(const [a,b] of [[-w,c],[c,w]]) if(b-a>.3) L.push([at(GEO(.47,.1,b-a-.05),x,.31,(a+b)/2),shade(pick(WD),.2)]); }
  { const B=[]; for(let i=0;i<28;i++){ const t=(i+.5)/28*2*PI, G=at(GEO(.1,.3,2*PR*Math.tan(PI/28)-.08),Math.cos(t)*PR,.14,Math.sin(t)*PR,0,-t,0); if(i%2&&!burnt) B.push(G); else L.push([G,d()]); } if(B.length) add(merge(B),m.team,0,0,0,T); }
  // carriage: axle beam, saddle, cheeks up to the trunnions
  L.push([at(GEO(1.5,.5,4.0),.55,1.0,0),d()],[at(GEO(4.2,.55,1.7),.9,.72,0),g()],[at(GEO(1.5,.5,1.9),2.3,.72,0),d()]);
  for(const s of [-1,1]){ L.push([at(GEO(1.5,1.35,.22),TRUN[0]-.35,1.15,s*.82),g()],[at(GEO(2.6,.7,.2),1.4,1.0,s*.84),g()],[at(cy(.3,.3,.2,12),TRUN[0],TRUN[1],s*.98,PI/2),[70,74,70]]);
    // wheel: fat tyre, green dished rim, hub, mudguard
    L.push([at(cy(1.0,1.0,.55,20),.55,1.36,s*2.25,PI/2),[36,36,35]],[at(cy(.92,1.0,.1,20),.55,1.36,s*(2.25+.33),s*PI/2),[44,44,42]],[at(cy(.6,.6,.62,14),.55,1.36,s*2.27,PI/2),g()],[at(cy(.36,.44,.72,12),.55,1.36,s*2.3,PI/2),d()]); for(let k=0;k<6;k++){ const a=k/6*2*PI; L.push([at(cy(.06,.06,.7,6),.55+Math.cos(a)*.48,1.36+Math.sin(a)*.48,s*2.27,PI/2),[60,62,58]]); }
    for(let k=0;k<18;k++){ const a=k/18*2*PI; L.push([at(GEO(.09,.2,.56),.55+Math.cos(a)*1.0,1.36+Math.sin(a)*1.0,s*2.25,0,0,a),[28,28,27]]); }
    // trail leg in box sections with a spade and handles, clamped to the deck
    for(let k=0;k<4;k++){ const a=[-.2-k*1.35,.86-k*.05,s*(.95+k*.36)], b=[-1.5-k*1.35,.86-(k+1)*.05,s*(.95+(k+1)*.36)]; C.beam(L,a,b,.46-k*.03,.5-k*.03,g()); C.beam(L,[a[0]-.02,a[1],a[2]],[a[0]-.16,a[1],a[2]+s*.04],.56,.6,d()); }
    L.push([at(GEO(.22,1.0,1.3),-5.7,.55,s*2.42,0,s*.26,.2),d()],[at(GEO(.5,.16,.9),-5.4,.98,s*2.35,0,s*.26,0),[70,72,68]],[at(cy(.05,.05,1.0,6),-4.3,1.2,s*2.05,PI/2),[60,62,58]],[at(GEO(.5,.7,.9),-3.1,.6,s*1.78),d()]); }
  // sight and seat on the left, elevating wheels, shells on a rack and boxes on the right
  L.push([at(GEO(.7,.16,.7),-.2,1.35,-1.75),d()],[at(GEO(.14,.7,.7),-.55,1.7,-1.75),d()],[at(cy(.09,.09,.9,6),-.2,.85,-1.75),[60,62,58]]);
  L.push([at(cy(.4,.4,.07,14),1.35,1.75,-1.35,0,0,PI/2),[74,78,74]],[at(cy(.07,.07,.8,6),1.7,1.75,-1.35,0,0,PI/2),[90,94,90]],[at(cy(.36,.36,.07,14),1.2,1.3,-1.9,PI/2),[74,78,74]]);
  L.push([at(GEO(1.3,.62,.7),1.75,3.52,-1.55),g()],[at(cy(.3,.3,.3,14),2.5,3.54,-1.55,0,0,PI/2),d()],[at(cy(.23,.23,.06,14),2.67,3.54,-1.55,0,0,PI/2),[60,110,120]],[at(GEO(.3,1.8,.3),1.5,2.3,-1.55),d()],[at(cy(.14,.14,.7,8),1.0,3.5,-1.55,0,0,PI/2),[50,52,48]]);
  for(let k=0;k<4;k++){ const y=.62+(k>>1)*.42, z=2.55+(k%2)*.42; L.push([at(cy(.17,.17,1.7,9),-1.6,y,z-.3,0,0,PI/2),burnt?[60,54,46]:[196,152,66]],[at(cy(.05,.17,.75,9),-.38,y,z-.3,0,0,-PI/2),burnt?[44,44,42]:[84,92,84]]); }
  L.push([at(GEO(1.7,.55,.75),-1.9,.62,-2.6),shade(pick(WD),.1)],[at(GEO(1.7,.5,.7),-1.85,1.16,-2.55),shade(pick(burnt?WD:OLIVE),.1)]);
  add(merge(L),m.any,0,0,0,T);
  // shield: two leaves either side of the slot, swept wings, plate over the tube, sloped visor
  const sh=(A,B,Cc,D,nu,nv)=>sheet(H,T,A,B,Cc,D,nu,nv,OL.concat(OD.slice(0,1)));
  for(const s of [-1,1]){ if(burnt&&s>0){ sh([2.75,.45,.78],[2.45,.45,2.5],[2.3,1.5,2.5],[2.55,2.0,.78],2,1); continue; }
    sh([2.95,.45,s*.72],[2.6,.45,s*2.55],[2.1,3.05,s*2.7],[2.5,3.05,s*.72],2,2); sh([2.6,.75,s*2.55],[1.75,.75,s*3.45],[1.35,2.8,s*3.6],[2.1,3.05,s*2.7],1,2); sh([2.5,3.05,s*.72],[2.1,3.05,s*2.7],[1.5,3.35,s*2.6],[1.9,3.35,s*.72],2,1); }
  if(!burnt){ sh([2.63,2.15,-.72],[2.63,2.15,.72],[2.5,3.05,.72],[2.5,3.05,-.72],1,1); sh([2.5,3.05,-.72],[2.5,3.05,.72],[1.9,3.35,.72],[1.9,3.35,-.72],1,1);
    const B=[]; for(const s of [-1,1]) for(let k=0;k<2;k++){ const z=s*(1.18+k*.92), x=2.55-(Math.abs(z)-.72)*.19; B.push(at(GEO(.05,.26,.8),x+.17,2.62,z,0,s*.19,.17)); } add(merge(B),m.team,0,0,0,T);
    const Q=[]; for(const s of [-1,1]) for(let k=0;k<3;k++) Q.push([at(GEO(.08,.1,.1),2.98-k*.17,.75,s*(1.0+k*.65)),[46,50,44]]); Q.push([at(GEO(.12,.34,.5),2.62,1.7,-1.35,0,-.19,.17),[34,38,36]]); add(merge(Q),m.any,0,0,0,T); }
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI,BURNT}=H, OL=burnt?BURNT:OLIVE, OD=burnt?[[48,46,44],[56,52,50]]:OLIVED, L=[], X=(r0,r1,x0,x1,q,s=16,y=0,z=0)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,y,z,0,0,-PI/2),q]); };
  // breech with its wedge, cradle trough, recoil and recuperator cylinders over the tube
  L.push([at(GEO(1.15,1.1,1.15),-2.0,0,0),shade(pick(OD),.08)],[at(GEO(.5,.6,1.3),-2.05,-.1,0),[112,116,112]],[at(GEO(.3,.3,.3),-2.05,.62,.35),[70,72,68]],[at(GEO(3.2,.42,1.0),-.1,-.42,0),shade(pick(OL),.08)],[at(GEO(.5,.9,1.3),.05,-.1,0),shade(pick(OD),.08)]);
  for(const s of [-1,1]){ X(.17,.17,-1.4,1.7,shade(pick(OL),.08),10,.52,s*.24); X(.19,.19,1.7,1.9,[60,64,58],10,.52,s*.24); }
  L.push([at(GEO(.3,.5,.95),1.45,.3,0),shade(pick(OD),.08)]);
  // long tube in stepped sections with collars, then the round slotted pepperpot brake
  X(.5,.48,-1.5,1.9,shade(pick(OL),.06)); X(.52,.52,1.9,2.1,shade(pick(OD),.05)); for(let k=0;k<4;k++) X(.45-k*.012,.44-k*.012,2.1+k*.7+.02,2.1+(k+1)*.7-.02,shade(pick(OL),.1)); X(.34,.32,2.1,8.2,[44,48,40]); X(.44,.44,4.9,5.02,shade(pick(OD),.05));
  for(let k=0;k<4;k++) X(.39-k*.012,.38-k*.012,5.0+k*.76+.02,5.0+(k+1)*.76-.02,shade(pick(OL),.1));
  if(len>8.7){ X(.36,.47,7.9,8.2,shade(pick(OD),.05)); X(.47,.47,8.2,9.4,shade(pick(OL),.05)); X(.52,.52,8.2,8.3,shade(pick(OD),.05)); X(.52,.52,9.4,9.555,shade(pick(OD),.05)); X(.26,.26,9.5,9.56,[14,14,14]); for(let r=0;r<4;r++) for(let k=0;k<8;k++){ const a=(k+.5)/8*2*PI; L.push([at(GEO(.17,.05,.2),8.45+r*.27,Math.cos(a)*.465,Math.sin(a)*.465,a,0,0),[18,18,17]]); } }
  if(!burnt) L.push([at(cy(.49,.49,.26,16),4.7,0,0,0,0,-PI/2),null]);
  const team=L.filter(e=>!e[1]).map(e=>e[0]), rest=L.filter(e=>e[1]);
  add(merge(rest),m.any,0,0,0,P); if(team.length) add(merge(team),m.team,0,0,0,P);
  const tip=new H.THREE.Object3D(); tip.name='muzzle'; tip.position.set(MUZ+.05,0,0); P.add(tip); }
// crew and magazine bunker: precast walls, flat roof, blast door into the pit
function bunker(H,{burnt=0,roof=1}={}){ const {face,skin,bx,m,mesh,bb,unit,hazard}=H, C=RK(H), {x0,x1,z0,z1,h}=BK, X=face('x',x1), Z=face('z',z1), YB=2.6;
  bx(x0,x1,0,h,z0,z1,m.slab);
  const dX=[-8.6,-6.6,FL,FL+2.6], hx=[[dX[0]-.1,dX[1]+.1,0,dX[3]+.1]], hz=[[-9.7,-6.5,3.3,4.7]], PB={tw:2.3,th:1.12,cols:FBS,mt:m.any};
  [[X,z0,z1,hx],[Z,x0,x1,hz],[C.flip(face('x',x0)),z0,z1,[]],[C.flip(face('z',z0)),x0,x1,[]]].forEach(([F,a,b,holes])=>{ skin(F,a+.05,b-.05,.05,YB,{...PB,holes}); C.logs(F,a,b,YB,h,{cols:LOGS,r:.27,holes}); });
  [[x1,z1,1,1],[x1,z0,1,-1],[x0,z1,-1,1],[x0,z0,-1,-1]].forEach(([x,z,a,b])=>C.logcorner(x,z,YB,h,a,b));
  if(!roof) return; C.seamroof(RF);
  // green steel door with hazard posts and a lamp; louvred vent on the other face, red star beside the door
  X.bx(dX[0]-.25,dX[1]+.25,dX[2],dX[3]+.25,0,.3,m.steel); hazard(X,dX[0]-.6,dX[0]-.25,dX[2],dX[3]+.25,0,.5,1); hazard(X,dX[1]+.25,dX[1]+.6,dX[2],dX[3]+.25,0,.5,1);
  const L=[],Q=[]; for(let k=0;k<4;k++) X.bb(L,dX[0]+k*.5+.03,dX[0]+(k+1)*.5-.03,dX[2],dX[3],.3,.42,H.shade([58,86,64],.15)); X.bb(L,dX[0],dX[1],dX[2]+1.2,dX[2]+1.34,.42,.5,[60,62,64]); X.bb(L,dX[1]-.5,dX[1]-.3,dX[2]+.9,dX[2]+1.6,.42,.54,[190,190,184]); X.bb(L,dX[0]-.4,dX[1]+.4,dX[3]+.5,dX[3]+.75,.3,1.2,[52,74,58]); X.bb(Q,dX[0]+.4,dX[1]-.4,dX[3]+.4,dX[3]+.5,.4,1.1,[255,226,160]);
  for(let k=0;k<6;k++) Z.bb(L,-9.5,-6.7,3.5+k*.18,3.6+k*.18,.05,.5,[120,126,128]); Z.bb(L,-9.7,-6.5,3.3,3.45,0,.6,[226,223,212]); Z.bb(L,-9.7,-6.5,4.55,4.72,0,.6,[226,223,212]);
  mesh(L); mesh(Q,m.sign); C.star(X,-10.2,4.3,.95,{q:[178,38,30],d:.5});
  unit(-6.9,RTOP,-9.5,1.5,.9,2.0,1); C.chimney(-9.6,-6.8,RTOP-.3,RTOP+1.7,{w:.8,d:.8}); }
// sensor mast with a thermal sight head, beacon and the tallest team band
function mast(H,{upto=1,burnt=0,fallen=0}={}){ const {lattice,mesh,add,merge,m,shade,at,GEO,cy,group,PI,bg}=H, [mx,mz]=MAST, y0=RTOP, top=y0+(MH-y0)*upto, L=[];
  const g=fallen?group(-3.6,FL+.5,-2.6):null;
  const A=fallen?[0,0,0]:[mx,y0,mz], B=fallen?[8.5,0,0]:[mx,top,mz];
  if(fallen){ g.rotation.set(0,PI*.78,.14); }
  if(fallen||burnt) lattice(L,A,B,fallen?[0,1,0]:[1,0,0],[0,0,1],.42,[96,92,88],.09);
  else for(let k=0,n=Math.max(1,Math.round(6*upto));k<n;k++) lattice(L,[mx,y0+(top-y0)*k/n,mz],[mx,y0+(top-y0)*(k+1)/n,mz],[1,0,0],[0,0,1],.42,k%2?[222,222,216]:[176,52,42],.09);   // red and white
  if(!fallen&&upto>=1){ L.push([at(GEO(1.6,.15,1.6),mx,y0+.08,mz),[110,114,116]]); L.push([at(GEO(1.0,.12,1.0),mx,top,mz),[90,94,96]],[at(GEO(.95,.8,1.2),mx+.2,top+.5,mz),[62,82,56]],[at(GEO(.06,.45,.65),mx+.69,top+.52,mz),[54,92,104]],[at(cy(.16,.16,1.6,6),mx-.3,top+1.2,mz-.3),[200,204,206]]);
    for(const y of [y0+4.2,y0+8.4]) L.push([at(GEO(1.3,.12,.18),mx,y,mz+.5),[214,160,40]],[at(GEO(.18,.12,1.3),mx+.5,y,mz),[214,160,40]]); }
  add(merge(L),m.any,0,0,0,g||H.root);
  if(!fallen&&upto>=1&&!burnt){ add(cy(.7,.7,.9,8),m.team,mx,top-2.0,mz); add(new H.THREE.SphereGeometry(.22,8,6),m.lamp,mx-.3,top+2.1,mz-.3); } }
// entrance portal through the ring on the shaded side
function portal(H,{burnt=0,door=1}={}){ const {face,skin,bx,m,mesh,hazard,shade,pick,cy,PI,BURNT}=H, C=RK(H), F=face('z',PZ1), cols=burnt?BURNT:FBS, L=[], Q=[];
  bx(-PW-.4,PW+.4,0,PH,PZ0,PZ1,burnt?m.rub:m.slab); skin(F,-PW-.35,PW+.35,.05,PH-.05,{tw:2.3,th:1.1,cols,mt:m.any,holes:door?[[-1.1,1.1,0,2.5]]:[]}); for(const s of [-1,1]) skin(s>0?face('x',PW+.4):C.flip(face('x',-PW-.4)),PZ0,PZ1,.05,PH-.05,{tw:2.3,th:1.1,cols,mt:m.any});
  // log roof: one layer, cut ends toward the front
  for(let k=0;k<11;k++){ const x=-PW-.55+k*(2*PW+1.1)/10; if(burnt&&k%3!==0) continue; const g=cy(.26,.26,PZ1-PZ0+.35,8); g.rotateX(PI/2); g.translate(x,PH+.22,(PZ0+PZ1)/2); L.push([g,shade(pick(burnt?LOGB:LOGS),.2)]); if(!burnt){ const e=cy(.21,.21,.05,8); e.rotateX(PI/2); e.translate(x,PH+.22,PZ1+.19); L.push([e,shade([206,172,118],.12)]); } }
  if(burnt||!door){ mesh(L); return; }
  F.bx(-1.3,1.3,0,2.7,0,.12,m.steel); hazard(F,-1.7,-1.3,0,2.7,0,.3,1); hazard(F,1.3,1.7,0,2.7,0,.3,1);
  for(let k=0;k<4;k++) F.bb(L,-1.1+k*.55+.03,-1.1+(k+1)*.55-.03,.05,2.5,.12,.24,shade([58,86,64],.15)); F.bb(L,-1.6,1.6,2.8,2.95,0,.55,[52,74,58]); F.bb(Q,-.6,.6,2.72,2.8,.1,.5,[255,226,160]); mesh(L); mesh(Q,m.sign); C.star(F,0,1.5,.62,{q:[178,38,30],d:.24}); }
// inside the pit: ammunition lockers, shells on a rack, floodlights on the coping
function kit(H){ const {mesh,bb,shade,pick,at,GEO,cy,rounds,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade([84,106,66],.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),[66,84,52]],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),[214,160,40]]); }
  const P=[]; rounds(P,-1.9,-7.4); P.forEach(e=>e[0].translate(0,FL,0)); mesh(P);
  for(const [t,a] of [[PI*.78,1],[-PI*.22,-1]]){ const r=(RI+RT)/2,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YC,z],[x,YC+5.2,z],.1,.08,6),[200,204,206]],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YC+5.1,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YC+5.0,z-Math.sin(t)*.52).rotation.y=-t; }
  // timber guard rail along the crown round the back half
  for(let i=0;i<=18;i++){ const t=PI*.58+i/18*PI*.62, r=RI+.25, x=Math.cos(t)*r, z=Math.sin(t)*r; if(inBunker([x,0,z],.3)||inPortal([x,0,z],.3)) continue; L.push([bg([x,YC-.1,z],[x,YC+1.05,z],.07,.07,4),[176,136,92]]); const t2=PI*.58+(i+1)/18*PI*.62; if(i<18&&!inBunker([Math.cos(t2)*r,0,Math.sin(t2)*r],.3)) for(const y of [.55,1.05]) L.push([bg([x,YC+y,z],[Math.cos(t2)*r,YC+y,Math.sin(t2)*r],.055,.055,4),[176,136,92]]); }
  // steel ladder over the glacis on the sunny side, drain scuppers and lifting anchors round the foot
  { const t=-.62, c=Math.cos(t), sn=Math.sin(t), ex=-sn, ez=c, at2=(r,y,o)=>[c*r+ex*o,y,sn*r+ez*o];
    for(const o of [-.28,.28]) L.push([bg(at2(RO+.25,0,o),at2(RT+.18,YR+.1,o),.05,.05,4),[60,64,66]],[bg(at2(RT+.18,YR+.1,o),at2(RT-.4,YC+1.0,o),.05,.05,4),[224,170,40]]);
    for(let k=1;k<8;k++){ const f=k/8; L.push([bg(at2(RO+.25+(RT-RO)*f,YR*f,-.28),at2(RO+.25+(RT-RO)*f,YR*f,.28),.035,.035,4),[60,64,66]]); } }
  for(let i=0;i<0;i++){ const t=(i+.5)/20*2*PI, p=[Math.cos(t)*RO,0,Math.sin(t)*RO]; if(inBunker(p,.6)||inPortal(p,.6)) continue; L.push([at(GEO(.5,.22,.5),Math.cos(t)*(RO-.05),.12,Math.sin(t)*(RO-.05),0,-t,0),[70,72,72]]); if(i%2===0){ const r=RO+(RT-RO)*.55; L.push([at(GEO(.22,.05,.22),Math.cos(t+.08)*r,YR*.55+.12,Math.sin(t+.08)*r,0,-t,.53),[110,112,110]]); } }
  mesh(L); }

registerBuilding({ id:'ru-atGun', name:'Russian Anti-tank Emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:SEED,
build(H){ ring(H); pit(H); drum(H); bunker(H); mast(H); portal(H); kit(H); turret(H); },
// 1: ring footing, pit slab, drum starter bars, precast glacis units waiting on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,cy,bg,PI,siteboard,PRIMER,CONC,m,add}=H;
  H.add(H.cy(RO,RO,.35,48),m.slab,0,.175,0); pit(H); const L=[];
  for(let i=0;i<40;i++){ const t=i/40*2*PI; L.push([at(GEO(1.0,.5,1.9),Math.cos(t)*(RI+RT)/2,.6,Math.sin(t)*(RI+RT)/2,0,-t,0),shade(pick(FBS),.15)]); }
  for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([bg([Math.cos(t)*(DR-.3),FL,Math.sin(t)*(DR-.3)],[Math.cos(t)*(DR-.3),FL+1.7,Math.sin(t)*(DR-.3)],.05,.05,4),[150,82,52]]); }
  [[-1,0],[1,0]].forEach(([s])=>{ for(let k=0;k<3;k++) L.push([at(GEO(2.4,.45,1.4),s*6.2,FL+.3+k*.5,4.2+(k%2)*.1),shade(pick(CONC),.12)]); L.push([at(GEO(2.6,.15,.2),s*6.2,FL+.05,3.7),[150,110,70]],[at(GEO(2.6,.15,.2),s*6.2,FL+.05,4.7),[150,110,70]]); });
  for(let k=0;k<6;k++) L.push([at(GEO(5.5,.22,.22),-3+((k%3)-1)*.1,FL+.12+(k>>1)*.24,-5.2+(k%3)*.3),shade(pick(LOGS),.2)]);
  for(const [x,z] of [[-RO+.6,0],[RO-.6,0],[0,-RO+.6]]) L.push([at(GEO(.2,1.4,.2),x,.7,z),[224,170,40]]);
  mesh(L); siteboard(5.6,8.2,FL); },
// 2: drum cast, ring units going up with gaps, bunker frame and scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,steelframe,scaffold,face,m,CONC}=H;
  const gap=(u,v)=>{ const k=Math.floor(u*40); return (k>=4&&k<9)||(k>=28&&k<31)||(v>.5&&k%3===1); };
  ring(H,{upto:.85,miss:gap,coping:0,band:0}); pit(H); drum(H,{ringOn:0});
  steelframe(BK.x0+.3,BK.x1-.3,BK.z0+.3,BK.z1-.3,BK.h,{nx:2,nz:2,floors:2,cols:[[176,132,84],[160,118,74]]}); { const C=RK(H); H.skin(face('x',BK.x1),BK.z0+.05,BK.z1-.05,.05,1.2,{tw:2.3,th:1.12,cols:FBS,mt:m.any}); C.roofframe({...RF,deck:0}); }
  scaffold(face('x',BK.x1),BK.z0+.3,BK.z1-.6,4.6,.3); H.bx(-PW-.4,PW+.4,0,1.6,PZ0,PZ1,m.slab);
  const L=[]; for(let k=0;k<3;k++) L.push([at(GEO(2.2,.45,1.3),6.6,FL+.3+k*.5,-3.5),shade(pick(CONC),.12)]); { const [P,R]=rev(0,0,DR-.05,DY,DR-.05,DY+1.6,0,2*PI); loft(H,P,R,14,1,{cols:[[196,150,92],[180,134,80],[208,164,106]],off:.06,core:0}); }
  for(let i=0;i<8;i++){ const t=i/8*2*PI+.2; L.push([at(GEO(.1,1.9,.1),Math.cos(t)*(DR+.12),DY+.95,Math.sin(t)*(DR+.12)),[60,62,64]]); } for(let i=0;i<16;i++){ const t=i/16*2*PI; L.push([H.bg([Math.cos(t)*(DR-.4),DY,Math.sin(t)*(DR-.4)],[Math.cos(t)*(DR-.4),DY+2.4,Math.sin(t)*(DR-.4)],.04,.04,4),[150,82,52]]); }
  mesh(L); siteboard(6.0,8.0,FL); },
// 3: ring closed, bunker clad, turret set down without its gun, barrel on cribbing, mast half up
build3(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,scaffold,face,m,group,steelframe}=H;
  ring(H,{band:0,miss:(u,v)=>{ const k=Math.floor(u*40); return v>.5&&(k===6||k===7); }}); pit(H); drum(H); bunker(H); portal(H,{door:0}); mast(H,{upto:.45});
  scaffold(face('z',BK.z1),BK.x0+.3,BK.x1-.3,5.2,.3);
  turret(H,{barrel:0}).T.rotation.y=-.5;
  const g=group(-2.2,FL+.45,4.6); g.rotation.y=.3; gun(H,g); const L=[]; for(const x of [-1.6,1.4,4.4]) L.push([at(GEO(.4,.45,1.4),-2.2+x*Math.cos(.3),FL+.22,4.6-x*Math.sin(.3),0,.3,0),[176,130,80]]); mesh(L);
  siteboard(6.0,8.0,FL); },
// 1 destroyed: ring smashed in places, turret blown off the ring and tipped, barrel snapped, bunker burnt out, mast down
destroyed1(H){ const {mesh,bb,shade,pick,at,GEO,PI,scorch,rubble,broken,face,m,BURNT,group}=H;
  scorch(-RO,RO,-RO,RO);
  const miss=(u,v)=>{ const k=Math.floor(u*40); return (k>=2&&k<6)||(k>=17&&k<19&&v>.4)||(k>=33&&k<36&&v>.3); };
  ring(H,{burnt:1,miss,band:0}); pit(H,{burnt:1}); drum(H,{burnt:1});
  const {x0,x1,z0,z1}=BK; H.bx(x0,x1,0,.5,z0,z1,m.slab); { const C=RK(H), W=[[face('x',x1),z0,z1,s=>5.0-Math.abs(s+9)*.5],[face('z',z1),x0,x1,s=>5.4-Math.abs(s+9)*.6],[face('x',x0+.45),z0,z1,s=>5.4],[face('z',z0+.45),x0,x1,s=>5.0]]; W.forEach(([F,a,b,h])=>{ broken(F,a,b,s=>2.3); C.brokenlogs(F,a,b,h,{y0:2.2}); }); C.brokenroof({...RF,y:BK.h-1.4,kind:'hip',h:1.6,keep:.4}); }
  portal(H,{burnt:1});
  const {T}=turret(H,{burnt:1,len:5.2,tilt:.42}); T.position.set(-.6,TY-.35,1.0); T.rotation.set(.26,.75,-.16); const g2=group(7.4,FL+.3,-6.1); g2.rotation.set(.2,.9,.05); const S=[]; S.push([at(H.cy(.27,.29,3.2,12),1.6,0,0,0,0,-PI/2),[52,50,48]],[at(GEO(.9,.6,.6),3.3,0,0),[48,46,44]]); H.add(H.merge(S),m.any,0,0,0,g2);
  mast(H,{fallen:1,burnt:1});
  rubble(-8.5,8.5,-8.5,8.5,1.2,120,{ember:.08}); rubble(x0,x1,z0,z1,2.4,70,{ember:.1});
  const T2=[]; T2.push(at(GEO(.12,.32,2.6),RO-.9,1.6,-2.6,0,0,.5)); H.add(H.merge(T2),m.team); },
// 2 destroyed: low ring stumps, heap in the pit, the barrel lying across it
destroyed2(H){ const {mesh,at,GEO,PI,scorch,rubble,m,group,cy}=H;
  scorch(-RO,RO,-RO,RO); ring(H,{upto:.3,burnt:1,band:0,coping:0,inner:0,miss:(u)=>{ const k=Math.floor(u*40); return k%7===3; }}); pit(H,{burnt:1});
  rubble(-9.5,9.5,-9.5,9.5,2.1,240,{ember:.05}); rubble(BK.x0,BK.x1,BK.z0,BK.z1,2.4,90);
  const g=group(-1.5,1.5,.6); g.rotation.set(.05,-.35,.07); gun(H,g,{burnt:1,len:7.6});
  const S=[]; S.push([at(cy(2.9,3.0,.6,20),0,0,0,.3,0,.2),[50,48,46]]); const s=H.add(H.merge(S),m.any,1.4,2.2,-1.8); }
}); }
