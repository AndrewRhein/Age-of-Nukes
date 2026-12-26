// Chinese anti-tank emplacement (cn-atGun), 2 × 2 tiles: the same plan as `atGun`. Kept: the round sunken gun pit in a sloped concrete ring,
// the gun on a concrete drum in the middle pointing at +X, the crew and magazine bunker with its sensor mast in the back corner, the portal on
// the shaded side, and every moving part: group `turret` (userData.part 'TG') turns about Y at the drum centre, group `barrel` ('BG') elevates
// about Z at the same trunnion, empty `muzzle` sits at the same distance.
// Chinese: a towed 100 mm Type 86 style anti-tank gun (angled splinter shield, rubber wheels, split trails, slotted round muzzle brake) stands on
// a turning steel firing platform; the ring is khaki concrete with green and brown paint under a sandbag parapet; the bunker is grey brick with
// a small green tiled eave and the board 弹药 (ammunition); the portal is brick under a tiled hood.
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
// ---------- shared by every state (metres) ----------
const RO=12.5, RT=10.6, RI=9.5, YR=3.4, YC=3.8, FL=.6;      // ring: outer foot radius, glacis top radius, inner face, glacis top, coping top, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.2};         // crew and magazine bunker built into the back of the ring
const MAST=[-9.6,-9.6], MH=16.5;                            // sensor mast on the bunker roof
const PZ0=9.0, PZ1=12.0, PW=2.1, PH=3.3;                    // entrance portal through the ring (+Z side)
const RC=KH;
const OLIVE=[[88,103,64],[80,95,58],[95,110,70],[76,90,56]], OLIVED=[[62,73,47],[56,66,43]], BROWN=[[122,104,73],[113,96,67]];
// the one tiled roof, shared by all states: a low eave round the flat bunker roof
const roofs=C=>({ bk:{x0:BK.x0,x1:BK.x1,z0:BK.z0,z1:BK.z1,y:BK.h,h:.72,run:1.1,over:.5,lift:.2,flare:.05,kind:'skirt',cols:C.GREEN_TILE,tw:.8,th:.75,rs:.6} });
const BT=BK.h+.72;                                          // flat bunker roof inside the eave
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
    plate4(THREE,L,[P(a,v0),P(b,v0),P(b,v1),P(a,v1)],R((a+b)/2,(v0+v1)/2),off+H.R()*(o.jit??.03),o.col?o.col(i,j,(a+b)/2,(v0+v1)/2):shade(pick(cols),o.var??.22),o.k??.035); } }
  if(o.core!==0) for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(sk((i+.5)/nu,(j+.5)/nv)) continue; quad(core,P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv),R((i+.5)/nu,(j+.5)/nv)); }
  if(core.length) add(geo(THREE,core),o.coreM||m.black,0,0,0,o.par||H.root); if(L.length) add(merge(L),o.mt||m.any,0,0,0,o.par||H.root); }
// surface of revolution between (r0,y0) and (r1,y1), angles a0..a1 (angle 0 = +X, PI/2 = +Z)
const rev=(cx,cz,r0,y0,r1,y1,a0,a1)=>[(u,v)=>{ const t=a0+(a1-a0)*u,r=r0+(r1-r0)*v; return [cx+Math.cos(t)*r,y0+(y1-y0)*v,cz+Math.sin(t)*r]; },(u,v)=>{ const t=a0+(a1-a0)*u; return [Math.cos(t)*(y1-y0),(r0-r1),Math.sin(t)*(y1-y0)]; }];
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
const inBunker=(p,pad=0)=>p[0]>BK.x0-pad&&p[0]<BK.x1+pad&&p[2]>BK.z0-pad&&p[2]<BK.z1+pad;
const inPortal=(p,pad=0)=>Math.abs(p[0])<PW+.5+pad&&p[2]>PZ0-.3-pad;

// ---------- parts ----------
// concrete ring: sloped precast glacis outside, coping blocks, vertical inner face; f limits the height (0..1) for broken states
function ring(H,{upto=1,miss=()=>0,burnt=0,band=1,coping=1,inner=1}={}){ const {shade,pick,m,bb,mesh,PI,BURNT,CONC}=H, cols=burnt?BURNT:RC, paint=(P,v)=>burnt?undefined:(i,j,u,w)=>{ const p=P(u,w); return camo(H,p[0],p[1],p[2],v); };
  const yTop=YR*upto, rTop=RO+(RT-RO)*upto, [P,R]=rev(0,0,RO,0,rTop,yTop,0,2*PI);
  const skip=(u,v)=>{ const p=P(u,v); return inBunker(p,.2)||inPortal(p)||miss(u,v); };
  loft(H,P,R,40,Math.max(1,Math.round(2*upto)),{cols,col:paint(P),off:.14,skip,var:.18});
  if(inner){ const [Pi,Ri]=rev(0,0,RI,FL,RI,FL+(YC-FL)*upto,0,2*PI); loft(H,Pi,(u,v)=>{ const r=Ri(u,v); return [-r[0],0,-r[2]]; },44,2,{cols,off:.08,skip:(u,v)=>{ const p=Pi(u,v); return inBunker(p,.1)||inPortal(p)||miss(u,v); },col:burnt?undefined:()=>shade(pick(KH),.14),var:.14}); }
  // darker precast kerb round the foot
  if(!burnt&&upto>=.3){ const K=[]; for(let i=0;i<48;i++){ const t=(i+.5)/48*2*PI, p=[Math.cos(t)*RO,0,Math.sin(t)*RO]; if(inBunker(p,.5)||inPortal(p,.3)) continue; K.push([H.at(H.GEO(.5,.42,2*(RO+.1)*Math.tan(PI/48)-.07),Math.cos(t)*(RO+.05),.21,Math.sin(t)*(RO+.05),0,-t,0),shade([104,104,88],.12)]); } mesh(K,m.any); }
  // solid body of the ring under the panels
  const L=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI, c=Math.cos(t), s=Math.sin(t), rm=(RI+rTop)/2; if(inBunker([c*rm,0,s*rm],.6)||inPortal([c*rm,0,s*rm],.3)||miss((i+.5)/40,.5)) continue; const g=H.at(H.GEO(rTop-RI+.2,yTop,2*rm*Math.tan(PI/40)+.06),c*rm,yTop/2,s*rm,0,-t,0); L.push([g,[70,70,68]]); } mesh(L,m.any);
  if(coping&&upto>=1){ const C=[]; for(let i=0;i<40;i++){ const t0=i/40*2*PI+.006,tm=(i+.5)/40*2*PI,p=[Math.cos(tm)*10,0,Math.sin(tm)*10]; if(inBunker(p,.4)||inPortal(p,.2)||miss((i+.5)/40,1)) continue; C.push([H.at(H.GEO(RT-RI+.35,.24,2*RT*Math.tan(PI/40)-.06),Math.cos(tm)*(RI+RT)/2,YR+.02,Math.sin(tm)*(RI+RT)/2,0,-tm,0),burnt?shade(pick(BURNT),.2):shade([146,143,122],.12)]); }
    // sandbag parapet: two rows side by side, kept low so the barrel swings clear
    for(const [r,o] of [[RI+.28,0],[RT-.12,.5]]){ const n=Math.round(2*PI*r/.98); for(let i=0;i<n;i++){ const t=(i+o)/n*2*PI, p=[Math.cos(t)*r,0,Math.sin(t)*r]; if(inBunker(p,.45)||inPortal(p,.25)||miss((t/(2*PI))%1,1)||(burnt&&H.R()<.35)) continue; bag(H,C,p[0],YR+.12,p[2],-t+PI/2+H.J(.08),burnt); } }
    mesh(C,m.any);
    if(band&&!burnt){ const T=[]; for(let i=0;i<40;i++){ const tm=(i+.5)/40*2*PI,r=RT+(RO-RT)*.12,p=[Math.cos(tm)*r,0,Math.sin(tm)*r]; if(inBunker(p,.4)||inPortal(p,.4)||i%2) continue; const g=H.at(H.GEO(.12,.32,2*r*Math.tan(PI/40)*1.6),Math.cos(tm)*(r+.15),YR-.42,Math.sin(tm)*(r+.15),0,-tm,Math.atan((RO-RT)/YR)); T.push(g); } H.add(H.merge(T),m.team); } }
}
// pit floor: small precast slabs round the drum
function pit(H,{burnt=0}={}){ const {PI,m,mesh,BURNT}=H; H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,2*PI); loft(H,P,()=>[0,1,0],28,3,{cols:burnt?BURNT:[[146,142,126],[154,150,133],[138,134,119]],off:.05,var:.1,core:0}); }
// concrete drum the turret turns on, with the steel slewing ring
function drum(H,{upto=1,burnt=0,ringOn=1}={}){ const {PI,m,mesh,bb,BURNT}=H, top=FL+(DY-FL)*upto; const [P,R]=rev(0,0,DR,FL,DR-.15,top,0,2*PI); H.add(H.cy(DR-.15,DR,top-FL,32),m.black,0,(top+FL)/2,0); loft(H,P,R,18,Math.max(1,Math.round(2*upto)),{cols:burnt?BURNT:[[142,138,120],[150,146,128],[134,130,113]],off:.1,core:0});
  if(ringOn&&upto>=1){ H.add(H.cy(DR-.1,DR-.1,TY-DY,32),burnt?m.rub:m.dark,0,(DY+TY)/2,0); H.add(H.cy(DR,DR,.12,32),burnt?m.rub:m.steel,0,TY-.1,0); const L=[]; for(let i=0;i<28;i++){ const t=i/28*2*PI; L.push([H.at(H.GEO(.12,.12,.12),Math.cos(t)*(DR+.02),DY+.12,Math.sin(t)*(DR+.02)),[60,62,64]]); } mesh(L); } }
// the gun on its turning firing platform: turntable with a tail deck, wheeled carriage, split trails, splinter shield, ready rounds; returns {T,B}
const SH=[[2.35,3.1],[3.35,2.15],[3.35,.62]], SY0=.42, SYT=3.0, SLP=.55;      // shield: foot points (x,z) from the wing to the gun slot, foot and top height, lean
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {THREE,group,add,merge,m,shade,pick,PI,at,GEO,cy,bg}=H, C=CN(H);
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  const OL=burnt?[[74,76,56],[66,68,50],[82,82,62],[58,58,46]]:OLIVE, OD=burnt?[[50,48,46],[60,56,52]]:OLIVED, BR=burnt?[[70,62,52],[60,54,46]]:BROWN, L=[], sh=(q,v=.12)=>shade(pick(q),v);
  // turntable and tail deck, both covered in small tread plates
  add(cy(3.34,3.36,.28,32),burnt?m.rub:m.dark,0,.14,0,T); L.push([at(GEO(3.3,.2,3.7),-3.45,.17,0),sh(OD)]); for(const s of [-1,1]) L.push([at(GEO(3.3,.34,.14),-3.45,.12,s*1.86),sh(OL)]); L.push([at(GEO(.14,.34,3.8),-5.07,.12,0),sh(OL)]);
  for(let i=0;i<8;i++) for(let j=0;j<8;j++){ const x=-3.2+(i+.5)*.8,z=-3.2+(j+.5)*.8; if(Math.hypot(Math.abs(x)+.4,Math.abs(z)+.4)>3.42||(x<-2&&Math.abs(z)<1.9)) continue; L.push([at(GEO(.75,.06,.75),x,.3,z),shade(pick(OD),.2)]); }
  for(let i=0;i<4;i++) for(let j=0;j<5;j++) L.push([at(GEO(.75,.06,.68),-4.62+i*.79,.3,-1.45+j*.725),shade(pick(OD),.2)]);
  // axle, drop arms and road wheels
  L.push([at(GEO(.46,.4,4.0),1.5,.72,0),sh(OD)]);
  for(const s of [-1,1]){ L.push([at(GEO(.55,.95,.26),1.5,1.0,s*1.86),sh(OL)],[at(cy(1.0,1.0,.52,20),1.5,1.32,s*2.28,PI/2),burnt?[30,28,27]:[38,37,35]],[at(cy(.86,.86,.56,20),1.5,1.32,s*2.28,PI/2),burnt?[36,33,31]:[50,49,46]],[at(cy(.55,.55,.62,14),1.5,1.32,s*2.28,PI/2),sh(OL)],[at(cy(.2,.24,.76,10),1.5,1.32,s*2.28,PI/2),sh(OD)]);
    for(let k=0;k<6;k++){ const a=k/6*2*PI; L.push([at(GEO(.1,.1,.66),1.5+Math.cos(a)*.38,1.32+Math.sin(a)*.38,s*2.28),[48,52,40]]); } }
  // saddle and trunnion cheeks
  L.push([at(GEO(1.7,.5,1.5),2.3,.52,0),sh(OD)]); for(const s of [-1,1]) L.push([at(GEO(.95,1.25,.2),2.85,1.1,s*.66),sh(OL)],[at(cy(.26,.26,.16,12),TRUN[0]-.05,TRUN[1],s*.78,PI/2),[70,76,66]]);
  // split trails with spades, lifting handles and a tow eye
  for(const s of [-1,1]){ for(const [a,b,k] of [[0,.34,0],[.34,.67,1],[.67,1,0]]){ const P=t=>[1.7-6.2*t,.8-.2*t,s*(.72+.72*t)]; C.beam(L,P(a),P(b),.36,.46,sh(k?BR:OL)); } L.push([at(GEO(.2,.85,.95),-4.62,.7,s*1.44),sh(OD)],[at(GEO(.5,.12,.5),-4.3,.93,s*1.4),sh(OL)]); L.push([bg([-3.2,.86,s*1.28],[-3.2,1.12,s*1.28],.035,.035,4),[46,50,40]],[bg([-3.7,.86,s*1.34],[-3.7,1.12,s*1.34],.035,.035,4),[46,50,40]],[bg([-3.2,1.12,s*1.28],[-3.7,1.12,s*1.34],.035,.035,4),[46,50,40]]); }
  // ready rounds lying on a timber rack between the trails
  for(const x of [-3.9,-2.7]) L.push([at(GEO(.16,.2,1.7),x,.42,0),burnt?[50,42,36]:[150,112,70]]); for(let r=0;r<2;r++) for(let k=0;k<4-r;k++){ const z=(k-(3-r)/2)*.38,y=.69+r*.33; L.push([at(cy(.17,.18,1.5,10),-3.45,y,z,0,0,PI/2),burnt?[64,56,46]:shade([188,146,66],.15)],[at(cy(.05,.15,.75,10),-2.33,y,z,0,0,-PI/2),burnt?[44,44,42]:shade([72,82,62],.1)]); }
  // layer's seat, handwheels, sight
  L.push([bg([.7,.3,-1.3],[.7,1.05,-1.3],.07,.07,6),[60,64,52]],[at(GEO(.5,.1,.5),.7,1.1,-1.3),[50,44,38]],[at(GEO(.08,.45,.45),.44,1.35,-1.3),[50,44,38]]); for(const y of [1.25,1.7]) L.push([at(cy(.24,.24,.06,12),2.3,y,-1.0,0,0,PI/2),[70,74,66]],[bg([2.3,y,-1.0],[2.75,y,-.72],.05,.05,6),[70,74,66]]);
  L.push([at(GEO(.45,.55,.32),2.72,2.1,-.95),sh(OD)],[at(GEO(.5,.16,.2),2.4,2.2,-.95),[40,44,40]]);
  if(burnt) L.forEach(e=>e[1]=e[1].map(v=>v*.92)); add(merge(L),m.any,0,0,0,T);
  // splinter shield: lapped plates on both faces of five panels, painted in broad green and brown patches
  const X=(x,y)=>x-SLP*(y-SY0)/(SYT-SY0), at3=(q,y)=>[X(q[0],y),y,q[1]], cen=[[3.35,-.62],[3.35,.62]], pan=[]; for(const s of [-1,1]) for(let i=0;i<2;i++) pan.push([[SH[i][0],s*SH[i][1]],[SH[i+1][0],s*SH[i+1][1]],SY0,i?SYT:SYT-.35]); pan.push([cen[0],cen[1],2.12,SYT]);
  pan.forEach(([a,b,y0,y1],k)=>{ const A=at3(a,y0),B=at3(b,y0),D=at3(a,k<4&&!(k%2)?SYT-.35:y1),E=at3(b,k<4&&!(k%2)?SYT:y1); let o=[Math.abs(b[1]-a[1]),.25,-(b[0]-a[0])*Math.sign(b[1]-a[1])]; const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.75)), q=(i,j)=>shade(pick((i+k+(j>>1))%3===1?BR:(i*2+k+j)%5===3?OD:OL),.1);
    loft(H,bil(A,B,E,D),()=>o,n,k===4?1:3,{col:q,off:.08,jit:.02,par:T,core:0,k:.04}); loft(H,bil(A,B,E,D),()=>o.map(v=>-v),n,k===4?1:2,{cols:OD,off:.05,jit:.01,var:.1,par:T,core:0,k:.04}); });
  { const K=[]; for(const s of [-1,1]) K.push([bg([X(3.35,2.5)-.05,2.5,s*1.7],[1.5,1.0,s*1.55],.07,.07,6),sh(OD)],[at(GEO(.1,2.2,.12),X(3.35,1.5)-.12,1.5,s*.72,0,0,Math.atan(SLP/(SYT-SY0))),sh(OD)],[at(GEO(.4,.12,.16),3.05,.5,s*1.6),sh(OD)],[bg([3.05,.28,s*1.6],[3.2,.75,s*1.6],.06,.06,6),sh(OD)]); add(merge(K),m.any,0,0,0,T); }
  // thin segmented team band across the shield front and along its top edge
  if(!burnt){ const B=[]; pan.forEach(([a,b,y0,y1],k)=>{ const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.8)),t=-Math.atan2(b[1]-a[1],b[0]-a[0]),wing=k<4&&!(k%2),nx=Math.abs(b[1]-a[1])/l,nz=-(b[0]-a[0])*Math.sign(b[1]-a[1])/l; for(let i=0;i<n;i++){ const f=(i+.5)/n,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,yt=wing?SYT-.35*(1-f):SYT; B.push(at(GEO(l/n-.08,.12,.2),X(x,yt),yt+.05,z,0,t,wing?Math.atan(.35/l):0)); if(k<4) B.push(at(GEO(l/n-.1,.22,.05),X(x,2.3)+nx*.12,2.3,z+nz*.12,0,t,0)); } }); add(merge(B),m.team,0,0,0,T); }
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI,BURNT}=H, OL=burnt?BURNT:OLIVE, OD=burnt?[[48,46,44],[56,52,50]]:OLIVED, L=[], X=(r0,r1,x0,x1,q,s=16)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,0,0,0,0,-PI/2),q]); };
  // breech ring with its sliding block, cradle, recoil cylinders, mantlet plate in the shield slot
  L.push([at(GEO(1.05,.88,.86),-2.05,0,0),burnt?[50,48,46]:[78,84,74]],[at(GEO(.5,.94,.42),-2.15,0,0),burnt?[40,38,36]:[112,116,108]],[at(GEO(.12,.12,.5),-2.1,.5,.2),[60,62,56]]);
  L.push([at(GEO(3.5,.3,.66),.75,-.46,0),shade(pick(OD),.08)],[at(GEO(.3,.55,.72),-.85,-.3,0),shade(pick(OL),.08)],[at(GEO(.26,.98,.82),2.42,-.02,0),shade(pick(OL),.08)],[at(GEO(.2,.5,.6),-1.0,.42,0),shade(pick(OL),.08)]);
  for(const s of [-1,1]) L.push([at(cy(.15,.15,3.5,10),.7,.47,s*.2,0,0,-PI/2),shade(pick(OD),.08)],[at(cy(.17,.17,.14,10),1.6,.47,s*.2,0,0,-PI/2),[52,56,46]],[at(cy(.2,.2,.24,12),0,0,s*.56,PI/2),[74,80,68]]);
  L.push([at(GEO(.22,1.2,1.06),.02,.02,0),shade(pick(OL),.08)],[at(GEO(.08,.9,.8),.16,.02,0),shade(pick(OD),.08)]);
  // tube in tapering lengths, collars, slotted round muzzle brake
  X(.4,.38,-1.55,.9,shade(pick(OD),.05)); const N=[[.9,2.5],[2.5,4.0],[4.0,5.4],[5.4,6.8],[6.8,8.25]]; N.forEach(([a,b],k)=>{ const r=.375-k*.018; X(r,r-.014,a+.03,b-.03,shade(pick(OL),.1)); X(r-.03,r-.03,a,b,[44,48,38]); }); X(.42,.42,3.9,4.1,shade(pick(OD),.05)); X(.36,.36,6.72,6.88,shade(pick(OD),.05));
  if(len>8.7){ X(.3,.42,8.2,8.45,shade(pick(OD),.05)); X(.31,.31,8.4,9.5,[26,27,24]); for(let k=0;k<5;k++) X(.44,.44,8.45+k*.23,8.45+k*.23+.14,shade(pick(OD),.08)); for(let k=0;k<6;k++){ const a=k/6*2*PI; L.push([at(GEO(1.08,.1,.1),8.98,Math.cos(a)*.38,Math.sin(a)*.38,a),shade(pick(OD),.05)]); } }
  if(!burnt) L.push([at(cy(.4,.4,.22,16),4.85,0,0,0,0,-PI/2),null]);
  const team=L.filter(e=>!e[1]).map(e=>e[0]), rest=L.filter(e=>e[1]);
  add(merge(rest),m.any,0,0,0,P); if(team.length) add(merge(team),m.team,0,0,0,P);
  const tip=new H.THREE.Object3D(); tip.name='muzzle'; tip.position.set(MUZ+.05,0,0); P.add(tip); }
// crew and magazine bunker: grey brick on a granite foot, flat roof inside a low tiled eave, blast door into the pit
// stage 2 = brick walls half up, 3 = finished walls; roof 'tile' | 'frame'
function bunker(H,{stage=3,roof='tile'}={}){ const {face,bx,m,mesh,shade,pick,unit,hazard}=H, C=CN(H), RF=roofs(C), {x0,x1,z0,z1,h}=BK, X=face('x',x1), Z=face('z',z1), Xb=C.flip(face('x',x0)), Zb=C.flip(face('z',z0)), dX=[-8.6,-6.6,FL,FL+2.6], B={len:1.15,h:.5};
  if(stage===2){ const t=.5; bx(x0,x1,0,.4,z0,z1,m.slab); [[x0,x0+t,z0,z1],[x1-t,x1,z0,z1],[x0,x1,z0,z0+t],[x0,x1,z1-t,z1]].forEach(([a,b,c,d])=>bx(a,b,0,2.6,c,d,m.slab)); [X,Xb].forEach(F=>C.brick(F,z0,z1,.4,3.9,{...B,top:s=>2.7+1.2*Math.max(0,Math.abs(s-(z0+z1)/2)/3.5-.35),holes:F===X?[[dX[0],dX[1],0,4]]:[]})); [Z,Zb].forEach(F=>C.brick(F,x0,x1,.4,3.9,{...B,top:s=>2.7+1.2*Math.max(0,Math.abs(s-(x0+x1)/2)/3.5-.35)}));
    const L=[]; [[x0+.35,z0+.35],[x1-.35,z0+.35],[x0+.35,z1-.35],[x1-.35,z1-.35]].forEach(([x,z])=>H.bb(L,x-.3,x+.3,.4,h,z-.3,z+.3,shade(pick(KH),.12))); [[x0+.1,x1-.1,z0+.1,z0+.6],[x0+.1,x1-.1,z1-.6,z1-.1],[x0+.1,x0+.6,z0+.1,z1-.1],[x1-.6,x1-.1,z0+.1,z1-.1]].forEach(([a,b,c,d])=>H.bb(L,a,b,h-.5,h,c,d,shade(pick(KH),.12))); mesh(L); return; }
  bx(x0+.08,x1-.08,0,h,z0+.08,z1-.08,m.black);
  C.wall(X,z0,z1,.02,1.0,'base',{holes:[[dX[0],dX[1],0,2]]}); C.wall(Z,x0,x1,.02,1.0,'base'); C.wall(Xb,z0,z1,.02,1.0,'base'); C.wall(Zb,x0,x1,.02,1.0,'base');
  C.brick(X,z0,z1,1.0,h-.3,{...B,holes:[[dX[0],dX[1],0,dX[3]+.2]]}); C.brick(Z,x0,x1,1.0,h-.3,{...B,holes:[[-9.6,-6.6,3.4,4.6]]}); C.brick(Xb,z0,z1,1.0,h-.3,B); C.brick(Zb,x0,x1,1.0,h-.3,B);
  if(roof==='tile') C.tileroof(RF.bk); else C.roofframe({...RF.bk,part:.5});
  // blast door with hazard posts and a lamp; louvred vent on the other face
  X.bx(dX[0]-.3,dX[1]+.3,dX[2],dX[3]+.3,0,.2,m.steel); X.bx(dX[0],dX[1],dX[2],dX[3],.1,.34,m.dark); hazard(X,dX[0]-.65,dX[0]-.3,dX[2],dX[3]+.3,0,.4,1); hazard(X,dX[1]+.3,dX[1]+.65,dX[2],dX[3]+.3,0,.4,1);
  const L=[],Q=[]; X.bb(L,dX[0]+.12,dX[1]-.12,dX[2]+.12,dX[3]-.12,.34,.38,[72,84,56]); X.bb(L,dX[0]+.2,dX[1]-.2,dX[2]+1.2,dX[2]+1.32,.36,.44,[60,62,54]); X.bb(L,dX[1]-.55,dX[1]-.3,dX[2]+.9,dX[2]+1.6,.36,.48,[60,62,54]); X.bb(L,dX[0]-.2,dX[1]+.2,dX[3]+.6,dX[3]+.85,0,1.0,[64,72,54]); X.bb(Q,dX[0]+.4,dX[1]-.4,dX[3]+.5,dX[3]+.6,.2,.9,[255,226,160]);
  for(let k=0;k<6;k++) Z.bb(L,-9.5,-6.7,3.5+k*.18,3.6+k*.18,.05,.36,[96,104,84]); Z.bb(L,-9.7,-6.5,3.35,3.45,0,.4,[78,86,66]); Z.bb(L,-9.7,-6.5,4.55,4.65,0,.4,[78,86,66]);
  mesh(L); mesh(Q,m.sign); C.hsign(X,-10.25,4.25,'弹药',{size:.92,q:[238,226,196]});
  if(roof!=='tile') return; unit(-7.4,BT,-7.6,1.7,.9,1.7,1);
  const V=[]; [[-9.6,-6.9],[-6.9,-9.6]].forEach(([x,z])=>{ V.push([H.at(H.cy(.2,.2,.8,8),x,BT+.4,z),[112,120,96]],[H.at(H.cy(.46,.38,.28,10),x,BT+.85,z),[92,100,76]]); }); mesh(V); }
// sensor mast with a thermal sight head, beacon and the tallest team band
function mast(H,{upto=1,burnt=0,fallen=0}={}){ const {lattice,mesh,add,merge,m,shade,at,GEO,cy,group,PI,bg}=H, [mx,mz]=MAST, y0=BT, top=y0+(MH-y0)*upto, L=[];
  const g=fallen?group(-3.6,FL+.5,-2.6):null;
  const A=fallen?[0,0,0]:[mx,y0,mz], B=fallen?[8.5,0,0]:[mx,top,mz];
  if(fallen){ g.rotation.set(0,PI*.78,.14); }
  lattice(L,A,B,fallen?[0,1,0]:[1,0,0],[0,0,1],.42,burnt?[96,92,88]:[128,138,108],.09);
  if(!fallen&&upto>=1){ L.push([at(GEO(1.6,.15,1.6),mx,y0+.08,mz),[104,110,88]]); L.push([at(GEO(1.0,.12,1.0),mx,top,mz),[76,84,60]],[at(cy(.3,.36,.4,12),mx+.15,top+.25,mz),[70,78,56]],[at(new H.THREE.SphereGeometry(.56,12,8),mx+.15,top+.85,mz),[98,110,74]],[at(cy(.2,.2,.2,10),mx+.66,top+.95,mz-.2,0,0,PI/2),[40,52,54]],[at(cy(.16,.16,.2,10),mx+.66,top+.8,mz+.24,0,0,PI/2),[40,52,54]],[at(cy(.1,.1,1.6,6),mx-.3,top+1.2,mz-.3),[128,138,108]]);
    for(const y of [y0+4.2,y0+8.4]) L.push([at(GEO(1.3,.12,.18),mx,y,mz+.5),[96,106,76]],[at(GEO(.18,.12,1.3),mx+.5,y,mz),[96,106,76]]); }
  add(merge(L),m.any,0,0,0,g||H.root);
  if(!fallen&&upto>=1&&!burnt){ add(cy(.7,.7,.9,8),m.team,mx,top-2.0,mz); add(new H.THREE.SphereGeometry(.22,8,6),m.lamp,mx-.3,top+2.1,mz-.3); } }
// entrance portal through the ring on the shaded side: brick front under a small tiled hood
function portal(H,{burnt=0,door=1}={}){ const {face,skin,bx,m,mesh,hazard,BURNT,shade,pick}=H, C=CN(H), F=face('z',PZ1), holes=door?[[-1.1,1.1,0,2.5]]:[], B={len:1.0,h:.45};
  bx(-PW-.32,PW+.32,0,PH,PZ0,PZ1-.08,burnt?m.rub:m.black);
  if(burnt){ skin(F,-PW-.35,PW+.35,.05,PH-.05,{tw:2.3,th:1.5,cols:BURNT,mt:m.any,holes}); for(const s of [-1,1]) skin(s>0?face('x',PW+.4):C.flip(face('x',-PW-.4)),PZ0,PZ1,.05,PH-.05,{tw:2.3,th:1.5,cols:BURNT,mt:m.any}); return; }
  C.brick(F,-PW-.4,PW+.4,.02,PH-.05,{...B,holes}); C.brick(face('x',PW+.4),PZ0,PZ1,.02,PH-.05,B); C.brick(C.flip(face('x',-PW-.4)),PZ0,PZ1,.02,PH-.05,B); C.brick(C.flip(face('z',PZ0)),-PW-.4,PW+.4,.02,PH-.05,{...B,holes:[[-1.0,1.0,0,2.45]]});
  const L=[],Q=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) H.bb(L,-PW-.5+i*1.3+.03,-PW-.5+(i+1)*1.3-.03,PH-.02,PH+.2+H.R()*.03,PZ0-.1+j*1.05+.03,PZ0-.1+(j+1)*1.05-.03,shade(pick(KH),.14));
  for(const z of [PZ1-.4]) bagline(H,L,[-PW-.3,z],[PW+.3,z],PH+.18); mesh(L); if(!door) return;
  F.bx(-1.3,1.3,0,2.6,0,.12,m.steel); F.bx(-1.1,1.1,.05,2.45,.1,.24,m.dark); hazard(F,-1.65,-1.3,0,2.4,0,.26,1); hazard(F,1.3,1.65,0,2.4,0,.26,1);
  const K=[]; for(let i=0;i<4;i++) F.bb(K,-1.02+i*.52,-1.02+i*.52+.47,.12,2.38,.22,.29,shade(pick(OLIVE),.12)); F.bb(K,-.12,.12,1.0,1.55,.28,.36,[54,58,48]); F.bb(Q,-.5,.5,2.42,2.5,.1,.5,[255,226,160]); mesh(K); mesh(Q,m.sign);
  C.pent(F,-PW-.35,PW+.35,2.72,.72,{h:.42,cols:C.GREEN_TILE,tw:.6,th:.5,lift:.2,band:1}); }
// inside the pit: ammunition lockers, shells on a rack, floodlights on the coping
function kit(H){ const {mesh,bb,shade,pick,at,GEO,cy,rounds,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade(pick(OLIVE),.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),[62,72,46]],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),[214,196,150]]); }
  const P=[]; rounds(P,-4.6,-2.6); P.forEach(e=>e[0].translate(0,FL,0)); mesh(P);
  for(const [t,a] of [[PI*.78,1],[-PI*.22,-1]]){ const r=(RI+RT)/2,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YR,z],[x,YC+5.2,z],.1,.08,6),[120,130,102]],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YC+5.1,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YC+5.0,z-Math.sin(t)*.52).rotation.y=-t; }
  // sandbag bays round the shells and lockers on the pit floor
  bagline(H,L,[-6.0,-1.2],[-3.9,-1.2],FL,{rows:3}); bagline(H,L,[-6.2,-3.4],[-6.2,-1.5],FL,{rows:3}); bagline(H,L,[-1.6,-7.3],[2.6,-7.3],FL,{rows:3});
  // steel ladder over the glacis on the sunny side, drain scuppers and lifting anchors round the foot
  { const t=-.62, c=Math.cos(t), sn=Math.sin(t), ex=-sn, ez=c, at2=(r,y,o)=>[c*r+ex*o,y,sn*r+ez*o];
    for(const o of [-.28,.28]) L.push([bg(at2(RO+.25,0,o),at2(RT+.18,YR+.1,o),.05,.05,4),[60,64,66]],[bg(at2(RT+.18,YR+.1,o),at2(RT-.4,YC+1.0,o),.05,.05,4),[224,170,40]]);
    for(let k=1;k<8;k++){ const f=k/8; L.push([bg(at2(RO+.25+(RT-RO)*f,YR*f,-.28),at2(RO+.25+(RT-RO)*f,YR*f,.28),.035,.035,4),[60,64,66]]); } }
  for(let i=0;i<20;i++){ const t=(i+.5)/20*2*PI, p=[Math.cos(t)*RO,0,Math.sin(t)*RO]; if(inBunker(p,.6)||inPortal(p,.6)) continue; L.push([at(GEO(.5,.22,.5),Math.cos(t)*(RO-.05),.12,Math.sin(t)*(RO-.05),0,-t,0),[70,72,72]]); if(i%2===0){ const r=RO+(RT-RO)*.55; L.push([at(GEO(.22,.05,.22),Math.cos(t+.08)*r,YR*.55+.12,Math.sin(t+.08)*r,0,-t,.53),[110,112,110]]); } }
  mesh(L); }

registerBuilding({ id:'cn-atGun', name:'Chinese Anti-Tank Emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:SEED,
build(H){ ring(H); pit(H); drum(H); bunker(H); mast(H); portal(H); kit(H); turret(H); },
// 1: ring footing, pit slab, drum starter bars, precast glacis units waiting on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,cy,bg,PI,siteboard,PRIMER,CONC,m,add}=H;
  H.add(H.cy(RO,RO,.35,48),m.slab,0,.175,0); pit(H); const L=[];
  for(let i=0;i<40;i++){ const t=i/40*2*PI; L.push([at(GEO(1.0,.5,1.9),Math.cos(t)*(RI+RT)/2,.6,Math.sin(t)*(RI+RT)/2,0,-t,0),shade(pick(KH),.15)]); }
  for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([bg([Math.cos(t)*(DR-.3),FL,Math.sin(t)*(DR-.3)],[Math.cos(t)*(DR-.3),FL+1.7,Math.sin(t)*(DR-.3)],.05,.05,4),[150,82,52]]); }
  [[-1,0],[1,0]].forEach(([s])=>{ for(let k=0;k<5;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) L.push([at(GEO(.56,.26,.66),s*6.2-.9+i*.6,FL+.28+k*.28,3.85+j*.7),shade([118,122,121],.3)]); L.push([at(GEO(2.6,.15,.2),s*6.2,FL+.05,3.7),[150,110,70]],[at(GEO(2.6,.15,.2),s*6.2,FL+.05,4.7),[150,110,70]]); });
  for(let k=0;k<6;k++) L.push([at(GEO(5.5,.22,.22),-3+((k%3)-1)*.1,FL+.12+(k>>1)*.24,-5.2+(k%3)*.3),shade(pick(PRIMER),.2)]);
  for(const [x,z] of [[-RO+.6,0],[RO-.6,0],[0,-RO+.6]]) L.push([at(GEO(.2,1.4,.2),x,.7,z),[224,170,40]]);
  mesh(L); siteboard(5.6,8.2,FL); },
// 2: drum cast, ring units going up with gaps, bunker frame and scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,steelframe,scaffold,face,m,CONC}=H;
  const gap=(u,v)=>{ const k=Math.floor(u*40); return (k>=4&&k<9)||(k>=28&&k<31)||(v>.5&&k%3===1); };
  ring(H,{upto:.85,miss:gap,coping:0,band:0}); pit(H); drum(H,{ringOn:0});
  bunker(H,{stage:2});
  scaffold(face('x',BK.x1),BK.z0+.3,BK.z1-.6,4.6,.3); H.bx(-PW-.4,PW+.4,0,1.6,PZ0,PZ1,m.slab);
  const L=[]; for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) L.push([at(GEO(.56,.26,.66),5.7+i*.6,FL+.14+k*.28,-3.85+j*.7),shade([118,122,121],.3)]); { const [P,R]=rev(0,0,DR-.05,DY,DR-.05,DY+1.6,0,2*PI); loft(H,P,R,14,1,{cols:[[196,150,92],[180,134,80],[208,164,106]],off:.06,core:0}); }
  for(let i=0;i<8;i++){ const t=i/8*2*PI+.2; L.push([at(GEO(.1,1.9,.1),Math.cos(t)*(DR+.12),DY+.95,Math.sin(t)*(DR+.12)),[60,62,64]]); } for(let i=0;i<16;i++){ const t=i/16*2*PI; L.push([H.bg([Math.cos(t)*(DR-.4),DY,Math.sin(t)*(DR-.4)],[Math.cos(t)*(DR-.4),DY+2.4,Math.sin(t)*(DR-.4)],.04,.04,4),[150,82,52]]); }
  mesh(L); siteboard(6.0,8.0,FL); },
// 3: ring closed, bunker clad, turret set down without its gun, barrel on cribbing, mast half up
build3(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,scaffold,face,m,group,steelframe}=H;
  ring(H,{band:0,miss:(u,v)=>{ const k=Math.floor(u*40); return v>.5&&(k===6||k===7); }}); pit(H); drum(H); bunker(H,{roof:'frame'}); portal(H,{door:0}); mast(H,{upto:.45});
  scaffold(face('z',BK.z1),BK.x0+.3,BK.x1-.3,5.2,.3);
  turret(H,{barrel:0}).T.rotation.y=-.5;
  const g=group(-2.2,FL+.45,4.6); g.rotation.y=.3; gun(H,g); const L=[]; for(const x of [-1.6,1.4,4.4]) L.push([at(GEO(.4,.45,1.4),-2.2+x*Math.cos(.3),FL+.22,4.6-x*Math.sin(.3),0,.3,0),[176,130,80]]); mesh(L);
  siteboard(6.0,8.0,FL); },
// 1 destroyed: ring smashed in places, turret blown off the ring and tipped, barrel snapped, bunker burnt out, mast down
destroyed1(H){ const {mesh,bb,shade,pick,at,GEO,PI,scorch,rubble,broken,face,m,BURNT,group}=H;
  scorch(-RO,RO,-RO,RO);
  const miss=(u,v)=>{ const k=Math.floor(u*40); return (k>=2&&k<6)||(k>=17&&k<19&&v>.4)||(k>=33&&k<36&&v>.3); };
  ring(H,{burnt:1,miss,band:0}); pit(H,{burnt:1}); drum(H,{burnt:1});
  const {x0,x1,z0,z1}=BK; H.bx(x0,x1,0,.5,z0,z1,m.slab); broken(face('x',x1),z0,z1,s=>4.8-Math.abs(s+8)*.6); broken(face('z',z1),x0,x1,s=>5.4-Math.abs(s+9)*.7); broken(face('x',x0+.45),z0,z1,s=>5.6); broken(face('z',z0+.45),x0,x1,s=>5.0);
  portal(H,{burnt:1}); { const C=CN(H); C.brokenroof({...roofs(C).bk,y:4.7,over:.45,sag:.7,keep:.5,drop:4.4}); C.tilefall(-7,-1,-9,-4.5,26,C.GREEN_TILE,1.0); C.tilefall(-2.6,2.6,11.2,12.9,10,C.GREEN_TILE); }
  const {T}=turret(H,{burnt:1,len:5.2,tilt:.42}); T.position.set(-.6,TY-.35,1.0); T.rotation.set(.26,.75,-.16); const g2=group(7.4,FL+.3,-6.1); g2.rotation.set(.2,.9,.05); const S=[]; S.push([at(H.cy(.27,.29,3.2,12),1.6,0,0,0,0,-PI/2),[52,50,48]],[at(GEO(.9,.6,.6),3.3,0,0),[48,46,44]]); H.add(H.merge(S),m.any,0,0,0,g2);
  mast(H,{fallen:1,burnt:1});
  rubble(-8.5,8.5,-8.5,8.5,1.2,120,{ember:.08}); rubble(x0,x1,z0,z1,2.4,70,{ember:.1});
  const T2=[]; T2.push(at(GEO(.12,.32,2.6),RO-.9,1.6,-2.6,0,0,.5)); H.add(H.merge(T2),m.team); },
// 2 destroyed: low ring stumps, heap in the pit, the barrel lying across it
destroyed2(H){ const {mesh,at,GEO,PI,scorch,rubble,m,group,cy}=H;
  scorch(-RO,RO,-RO,RO); ring(H,{upto:.3,burnt:1,band:0,coping:0,inner:0,miss:(u)=>{ const k=Math.floor(u*40); return k%7===3; }}); pit(H,{burnt:1});
  rubble(-9.5,9.5,-9.5,9.5,2.1,240,{ember:.05}); rubble(BK.x0,BK.x1,BK.z0,BK.z1,2.4,90); CN(H).tilefall(BK.x0,BK.x1,BK.z0,BK.z1,34,CN(H).GREEN_TILE,1.6);
  { const L=[]; for(const [x,z,t] of [[2.2,4.6,.4],[-3.4,3.2,1.1]]) L.push([at(cy(.95,.95,.5,16),x,1.7,z,.25,t,.1),[34,32,30]],[at(cy(.5,.5,.58,12),x,1.7,z,.25,t,.1),[58,56,50]]); H.mesh(L); }

  const g=group(-1.5,1.5,.6); g.rotation.set(.05,-.35,.07); gun(H,g,{burnt:1,len:7.6});
  const S=[]; S.push([at(cy(2.6,2.6,.3,20),0,0,0,.3,0,.2),[50,48,46]],[at(GEO(.14,2.0,4.2),-1.0,.9,.4,.2,.3,.9),[70,72,54]]); const s=H.add(H.merge(S),m.any,1.4,2.2,-1.8); }
}); }
