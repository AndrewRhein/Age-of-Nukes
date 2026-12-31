// British airfield (gb-airport), 11 × 3 tiles, finished building only: the same plan as `airport`. Kept: raised runway into a huge open hangar, door header and pylons with
// the twelve sliding leaves (`doorN0`..`doorS5`), workshop annex, control tower, crash station, fuel farm, airside kit and the sockets `hangar_park` `hangar_mouth` `runway_end`.
// British: a great station shed for aircraft. Red brick with white courses and tall arches, a glass and white iron vault that ends in a radial fan over the mouth,
// a red-brick watch office with white balconies round it, a fire house with arched red doors.
{
const SEED=829;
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
// ---------- shared by every state (metres). Same footprint and sockets as the old model: 308 × 84 m (11 : 3). ----------
const XB=-154, XA=-146, XF=-70, XE=154;                    // back of the workshop annex, back wall of the hall, hangar mouth, runway end
const ZI=35, ZO=39.4, ZD=37, ZL=41.4;                       // clear half width inside, outer wall face, runway deck edge, lot edge
const G=2.2, WALL=27, HDR=34, RISE=12;                     // deck top, clear height under the door header (spring line), wall top, roof rise
const HW=ZO+.6, RR=(HW*HW+RISE*RISE)/(2*RISE), RCY=HDR+RISE-RR;   // roof arc
const roofY=z=>RCY+Math.sqrt(Math.max(0,RR*RR-z*z));
const PYL=[XF-9,XF+2.4];                                   // door pylons either side of the mouth (x range), z ZI..ZL
const TW=[-48,-37.8], TR=2.5, TCY=48, TCR=3.2;             // control tower: position, shaft radius, cab floor, cab radius
const FS={x0:-36,x1:-10,z0:-41.4,z1:-36.4,h:7.6};             // crash and rescue station
const FUEL=[-64,-46];                                      // fuel farm x range on the near side
const SOCK={hangar_park:-110, hangar_mouth:XF, runway_end:XE-7};
const SLAB=[[150,150,146],[158,158,154],[144,144,140]], ASP=[[76,78,80],[82,84,86],[72,74,76],[86,88,90]], FLOOR=[[164,164,160],[172,172,168],[156,156,152]], ROOF=[[120,132,142],[132,144,153],[108,120,130],[140,151,160],[114,126,135]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// raised runway deck with precast edge panels, concrete slabs, hangar floor. from/to limit it along X for construction
function deck(H,{x1=XE,slabs=1,burnt=0,craters=[],hall=0}={}){ const {face,skin,bx,m,CONC,BURNT}=H; const cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.1,cols,mt:m.any};
  bx(XA,Math.min(x1,XE),0,G-.03,-ZD,ZD,m.slab); bx(XA,XF,0,G-.03,-ZO,ZO,m.slab);
  skin(face('z',ZD),XF,Math.min(x1,XE),.05,G-.05,PB); skin(flip(face('z',-ZD)),XF,Math.min(x1,XE),.05,G-.05,PB); if(x1>=XE) skin(face('x',XE),-ZD,ZD,.05,G-.05,PB);
  if(!slabs) return; const xr=Math.min(x1,XE), crater=(x,z)=>craters.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r);
  const nx=Math.max(1,Math.round((xr-XF)/7.5)); for(const [a,b,c,n] of [[-ZD,-23,SLAB,3],[-23,23,ASP,10],[23,ZD,SLAB,3]]) loft(H,(u,v)=>[XF+(xr-XF)*u,G,a+(b-a)*v],()=>[0,1,0],nx,n,{cols:burnt?BURNT:c,off:.05,var:.05,stagger:c===ASP?.5:0,coreM:m.dark,skip:(u,v)=>crater(XF+(xr-XF)*u,a+(b-a)*v)});
  loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:burnt||hall?BURNT:FLOOR,off:.05,var:.05,stagger:0,coreM:m.dark}); }
// runway paint, edge and end lights, taxi line into the hangar
function markings(H,{x1=XE,lights=1}={}){ const {mesh,bb,at,GEO,cy,m,add,merge}=H, L=[],Q=[],y0=G+.1,y1=G+.16, W=[236,236,232], Y=[226,168,36];
  for(let x=XF+14;x<Math.min(x1,XE-20);x+=14) bb(L,x,x+8,y0,y1,-.5,.5,W);
  for(const s of [-1,1]) bb(L,XF+4,Math.min(x1,XE-2),y0,y1,s*22.4-.35,s*22.4+.35,W);
  if(x1>=XE) for(let k=0;k<14;k++){ const x=XE-70+((k*37)%50), z=((k*13)%9-4)*.9; bb(L,x,x+6+(k%4)*3,y0-.01,y1-.02,z-.6,z+.6,[52,52,52]); }
  if(x1>=XE){ for(let k=0;k<12;k++){ const z=-26+k*4.7; bb(L,XE-14,XE-4,y0,y1,z-1.3,z+1.3,W); } for(const s of [-1,1]){ bb(L,XE-48,XE-36,y0,y1,s*7.5-2.2,s*7.5+2.2,W); for(const x of [XE-74,XE-92]) for(const k of [0,1]) bb(L,x,x+10,y0,y1,s*(10+k*4)-1,s*(10+k*4)+1,W); } }
  bb(L,XA+2,XF+30,y0,y1,-.25,.25,Y); for(let k=0;k<6;k++) bb(L,XF+2+k*1.6,XF+2.8+k*1.6,y0,y1,-4,4,Y);
  for(const s of [-1,1]) bb(L,XA+4,XF-2,y0,y1,s*20-.2,s*20+.2,Y);
  mesh(L); if(!lights) return;
  for(let x=XF+8;x<Math.min(x1,XE-3);x+=15) for(const s of [-1,1]){ L.length=0; Q.push(at(new H.THREE.SphereGeometry(.42,8,6),x,G+.55,s*(ZD-.7))); bb(L,x-.25,x+.25,G,G+.35,s*(ZD-.7)-.25,s*(ZD-.7)+.25,[60,62,64]); mesh(L); }
  add(merge(Q),m.amber); if(x1>=XE){ const R=[],Gr=[]; for(let k=0;k<17;k++){ const z=-32+k*4; (k%2?R:Gr).push(at(new H.THREE.SphereGeometry(.45,8,6),XE-1.2,G+.55,z)); } add(merge(R),m.lamp); add(merge(Gr),m.signG); } }
function arcSlab(H,x0,x1,mt){ const P=[[-HW+.2,HDR]]; for(let k=0;k<=24;k++){ const z=-HW+.2+(2*HW-.4)*k/24; P.push([z,roofY(z)-.25]); } P.push([HW-.2,HDR]); const g=H.extrude(P,x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; }
function add2(H,L,mt){ if(L.length) H.add(H.merge(L),mt); }
// fuel farm on the near side, in a low bund
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,PI}=H, [x0,x1]=FUEL, z0=37.4, z1=41.6, L=[]; bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,1.0,c,d,burnt?m.rub:m.slab);
  for(const [c,len] of [[-59.5,7.4],[-50.5,7.4]]){ if(burnt){ L.push([at(cy(1.6,1.6,len,16),c,1.3,39.5,.25,0,PI/2-.2),[52,50,48]]); continue; } for(const dx of [-2.6,2.6]) L.push([at(GEO(.4,1.2,3.2),c+dx,.85,39.5),[150,148,142]]); for(let k=0;k<5;k++) L.push([at(cy(1.6,1.6,len/5-.06,18),c-len/2+(k+.5)*len/5,2.55,39.5,0,0,PI/2),shade([228,228,222],.05)]); L.push([at(cy(.3,.3,.6,10),c,4.3,39.5),[120,124,128]],[at(GEO(len,.1,.08),c,2.55,41.12),null]); }
  const T=L.filter(e=>!e[1]).map(e=>e[0]); mesh(L.filter(e=>e[1])); if(T.length) H.add(H.merge(T),m.team); }
// small airside kit on the grass strips: windsock, PAPI, glide slope mast, approach light bar
function airside(H){ const {mesh,bb,bg,at,GEO,cy,m,add,merge,THREE}=H, L=[],Q=[];
  L.push([bg([60,0,40],[60,8,40],.12,.1,6),[214,214,210]]); for(let k=0;k<5;k++) L.push([at(cy(.75-k*.09,.8-k*.09,1.3,10),60+.65+k*1.28,7.6-k*.12,40,0,0,PI2),k%2?[236,236,232]:[226,90,40]]);
  for(let k=0;k<4;k++){ const x=104+k*2.4; L.push([at(GEO(1.4,.8,1.0),x,.6,39.6),[60,62,64]],[at(GEO(.3,.3,.3),x,.2,39.6),[96,100,104]]); Q.push(at(GEO(.9,.3,.1),x,.7,39.05)); }
  L.push([bg([94,0,40.4],[94,11,40.4],.14,.1,6),[214,214,210]],[at(GEO(.6,4,1.6),94,8.6,40.4),[200,204,206]]);
  for(const s of [-1,1]) for(let k=0;k<3;k++){ L.push([at(GEO(.4,1.8,.4),XE-.8,.9,s*(38.8+k*1.0)),[60,62,64]]); Q.push(at(GEO(.3,.3,.5),XE-.6,1.9,s*(38.8+k*1.0))); }
  mesh(L); add(merge(Q),m.lamp); }
const PI2=-Math.PI/2+.08;
// hall interior seen through the mouth: workshop gallery, lights, crane rails
function interior(H){ const {bx,m,mesh,bb,glaze,face,at,GEO}=H, L=[];
  bx(XA,XA+.4,G,24,-ZI,ZI,m.inW); const F=face('x',XA+.4); glaze(F,-30,30,10,14,24,1,{warm:.4}); glaze(F,-30,30,4,7.5,24,1,{warm:.35}); F.bx(-31,31,8.8,9.4,0,2.6,m.steel); for(let z=-30;z<=30;z+=6) bb(L,XA+.4,XA+2.6,9.4,10.4,z-.05,z+.05,[226,168,36]);
  for(const s of [-1,1]) bb(L,XA,XF-6,WALL-2,WALL-1.2,s*(ZI-.4)-.4,s*(ZI-.4)+.4,[226,168,36]);
  for(let x=XA+8;x<XF-8;x+=12) for(const z of [-18,0,18]) bb(L,x-2,x+2,WALL+1.2,WALL+1.5,z-.4,z+.4,[255,236,190]);
  mesh(L); }
// runway distance signs and taxi hold signs along the edges
function signs(H){ const {mesh,bb}=H, L=[]; for(let x=XF+40;x<XE-10;x+=36) for(const s of [-1,1]){ const z=s*(ZD-1.6); bb(L,x-.1,x+.1,G,G+.5,z-.6,z+.6,[60,62,64]); bb(L,x-.15,x+.15,G+.5,G+1.5,z-1.2,z+1.2,[24,24,24]); bb(L,x+.15,x+.2,G+.75,G+1.25,z-.5,z+.5,[236,236,232]); }
  for(const s of [-1,1]){ bb(L,XF+6,XF+6.3,G,G+1.6,s*24-1.4,s*24+1.4,[60,62,64]); bb(L,XF+6.3,XF+6.4,G+.5,G+1.5,s*24-1.3,s*24+1.3,[200,40,30]); } mesh(L); }
function sockets(H){ for(const [name,x] of Object.entries(SOCK)){ const g=H.group(x,G,0); g.name=name; } }
// sliding hangar doors: six telescoping leaves each side of the mouth, under the door header. Each leaf is its own
// group (`doorN0`..`doorN5`, `doorS0`..`doorS5`, 0 at the centre line) built closed at group z = 0; the group is
// moved to its stowed place inside the pylon pocket, so the finished model shows the mouth open. The game bakes
// every leaf as a live part and slides it between the two.
const LEAF=ZI/6, LEAFX=k=>XF-1.3-k*.8;
const leafSpan=k=>[k?k*LEAF-.12:0,(k+1)*LEAF+.12];
const leafStow=k=>ZI+.2-leafSpan(k)[0];
function leaf(H,s,k,{stowed=1}={}){ const {group,add,merge,bb,m,GEO,at}=H, g=group(0,0,stowed?s*leafStow(k):0), [a0,b0]=leafSpan(k), a=Math.min(s*a0,s*b0), b=Math.max(s*a0,s*b0), x1=LEAFX(k), x0=x1-.5, top=WALL+.5, L=[];
  g.name=(s>0?'doorN':'doorS')+k; g.userData.part=g.name;
  bb(L,x0,x1,G+.05,top,a,b,k%2?[40,86,66]:[50,98,76]);
  for(let z=a+LEAF/3;z<b-.5;z+=LEAF/3) bb(L,x1,x1+.05,G+1.2,top-.4,z-.05,z+.05,[150,156,160]);
  for(let y=G+3.2;y<WALL-1;y+=3.4) bb(L,x1,x1+.1,y,y+.2,a+.2,b-.2,[210,214,208]);
  for(const z of [a,b-.26]) bb(L,x1,x1+.12,G+.05,top,z,z+.26,[210,214,208]);
  bb(L,x1,x1+.07,G+.05,G+1.3,a+.12,b-.12,[58,62,66]); bb(L,x1,x1+.07,15.2,16.8,a+.6,b-.6,[72,120,132]);
  if(k===0){ const e=s>0?a:b-.5; for(let i=0;i<10;i++) bb(L,x1+.05,x1+.14,G+1.3+i*2.4,G+2.5+i*2.4,e,e+.5,i%2?[24,21,18]:[226,168,36]); }
  for(const z of [a+.9,b-.9]) L.push([at(GEO(.3,.5,.5),x0+.25,G+.3,z),[60,62,64]]);
  add(merge(L),m.any,0,0,0,g); add(GEO(.08,1.1,b-a-.6),m.team,x1+.08,WALL-2.4,(a+b)/2,g); }
function doors(H){ for(const s of [-1,1]) for(let k=0;k<6;k++) leaf(H,s,k); }
const BR={len:2.6,h:1.05,gap:.09}, BIG=[2.0,1.4];          // the hall is seen from far away: larger bricks and courses than elsewhere

// brick wall with piers and tall white-ringed arches
function arcade(H,C,F,s0,s1,y1,n,w,y0,h,o={}){ const W=(s1-s0)/n,P=[...Array(n)].map((_,i)=>[s0+(i+.5)*W,y0]),L=[]; C.archwins(F,P,w,h,{cols:C.RED,nx:Math.max(2,Math.round(w/1.5)),ny:Math.round(h/2.6),rw:.9,rd:.5,warm:.12}); C.wall(F,s0,s1,0,y1,'red',{...BR,bands:o.bands||[],holes:C.archholes(P,w,h)});
  for(let i=0;i<=n;i++){ const s=Math.min(s1-.8,Math.max(s0+.8,s0+i*W)); C.wall(F,s-.8,s+.8,0,y1-1.6,'red',{...BR,d1:1.0,d0:.1,bands:o.bands||[]}); F.bb(L,s-1.1,s+1.1,y1-1.7,y1-.9,0,1.3,H.shade(C.PORT[2],.05)); } const k=Math.round((s1-s0)/3); for(let i=0;i<k;i++) F.bb(L,s0+(s1-s0)*i/k+.03,s0+(s1-s0)*(i+1)/k-.03,y1-.9,y1,0,1.2,H.shade(C.PORT[1],.1)); H.mesh(L); }

function hall(H,C){ const {bx,m,face,mesh,bg,bb,shade,pick,PI}=H, F=face('x',XF), Bk=C.flip(face('x',XA-.6)), IW=C.IRONW, L=[];
  for(const s of [-1,1]){ bx(XA,XF,0,HDR,s>0?ZI:-ZO,s>0?ZO:-ZI,m.slab); const W=s>0?face('z',ZO):C.flip(face('z',-ZO)); arcade(H,C,W,XA,XF-9,HDR,7,5.6,6,20,{bands:[3.5,30]}); C.teamline(W,XA,XF-9,HDR-2.6,{h:1,d:1.05}); }
  bx(XA-.6,XA,0,HDR,-ZO,ZO,m.slab); C.wall(Bk,-ZO,ZO,0,HDR,'red',{...BR,bands:[16,24,32]});
  // vault: slate feet, glass between, white iron ribs and purlins, a lead ridge vent
  const x0=XA-1,x1=XF+1,pt=(x,z,e=0)=>[x,roofY(z)+e,z],R=(u,v)=>{ const z=-HW+2*HW*v; return [0,roofY(z)-RCY,z]; }, lit=j=>j>=7&&j<29; loft(H,(u,v)=>pt(x0+(x1-x0)*u,-HW+2*HW*v),R,36,36,{off:.14,stagger:0,col:(i,j)=>lit(j)?(H.R()<.05?[214,180,110]:shade(pick(C.GLASSC),.26)):shade(pick(C.WELSH),.24)});
  for(let k=0;k<=10;k++){ const x=x0+(x1-x0)*k/10,w=k%10?.5:.95; for(let j=0;j<24;j++){ const a=-HW+2*HW*j/24,b=-HW+2*HW*(j+1)/24; L.push([bg(pt(x,a,.45),pt(x,b,.45),w,w,4),shade(IW,.05)]); } } [7,12.5,23.5,29].forEach(j=>{ const z=-HW+2*HW*j/36; L.push([bg(pt(x0,z,.4),pt(x1,z,.4),.38,.38,4),IW]); });
  for(let i=0;i<18;i++){ const a=x0+4+i*3.8; bb(L,a+.08,a+3.72,roofY(0)+.2,roofY(0)+2.4,-3,3,i%4===3?IW:shade([92,132,140],.25)); bb(L,a+.05,a+3.75,roofY(0)+2.4,roofY(0)+3,-3.7,3.7,shade(pick(C.LEAD),.15)); }
  // the fan over the mouth
  const k=HDR-RCY,far=a=>{ const s=Math.sin(a); return -s*k+Math.sqrt(Math.max(0,s*s*k*k-k*k+RR*RR))-.5; },p=(a,t)=>[-Math.cos(a)*far(a)*t,HDR+.5+Math.sin(a)*(far(a)-.4)*t],N=26; arcSlab(H,XF-.5,XF,m.black); arcSlab(H,XA-.6,XA,m.slab); C.wall(Bk,-HW,HW,HDR,roofY(0),'red',{...BR,top:z=>roofY(z)-.2});
  const an=i=>PI*i/N,G=[]; for(let i=0;i<N;i++) for(const [a,b] of [[.02,.34],[.36,.66],[.68,.98]]){ const q=[p(an(i+.04),a),p(an(i+.96),a),p(an(i+.96),b),p(an(i+.04),b)]; C.prism(G,F,q,.05,.2,shade(H.R()<.12?[220,178,100]:pick(H.GLASS),.34)); } mesh(G,m.pane);
  for(let i=0;i<=13;i++) F.bar(L,p(PI*i/13,.34),p(PI*i/13,1),.62,.7,shade(IW,.04)); [.34,.67,1.0].forEach(t=>{ for(let i=0;i<N;i++) F.bar(L,p(an(i),t),p(an(i+1),t),t===1?1.5:.7,t===1?1.3:.8,shade(IW,.04)); });
  // door header with the name
  bx(XF-6,XF,WALL,HDR,-ZO,ZO,m.slab); C.wall(F,-ZI,ZI,WALL,HDR,'red',{...BR,bands:[WALL+.6,HDR-.5]}); F.bb(L,-ZI,ZI,HDR-.4,HDR+.6,0,1.4,IW); F.bb(L,-ZI,ZI,WALL-.7,WALL,0,1.1,[96,100,104]); for(let z=-30;z<=30;z+=6) F.bb(L,z-.5,z+.5,WALL-.5,WALL-.3,.2,1.2,[255,226,160]); [[-ZI,-16.5],[16.5,ZI]].forEach(([a,b])=>C.teamline(F,a,b,WALL+3.6,{h:1.1,d:.3})); C.hsign(F,0,WALL+3.5,'AIRFIELD',{size:4.4,pad:.4}); mesh(L); }

// brick door towers either side of the mouth, the slid-back leaves showing on the front
function pylons(H,C){ const {face,bx,m,mesh,bb,shade}=H, top=HDR+4, IW=C.PORT[2]; for(const s of [-1,1]){ const z0=s>0?ZI:-ZL,z1=s>0?ZL:-ZI; bx(PYL[0],PYL[1],0,top,z0,z1,m.slab); const L=[],FX=face('x',PYL[1]),o={x0:PYL[0],x1:PYL[1],z0,z1},B=[5,12,19,26,33];
    C.faces(o).forEach(([F,a,b],i)=>{ if(i===0){ C.wall(F,s>0?ZI+3.6:-ZL,s>0?ZL:-ZI-3.6,0,top,'red',{...BR,bands:B,band:C.PORT}); C.wall(F,s>0?ZI:-ZI-3.6,s>0?ZI+3.6:-ZI,WALL,top,'red',{...BR}); } else C.wall(F,a,b,0,top,'red',{...BR,bands:B}); F.bb(L,a-.5,b+.5,top-.8,top,0,.7,shade(IW,.05)); const n=Math.max(2,Math.round((b-a)/2.6)); for(let k=0;k<n;k++) F.bb(L,a+(b-a)*(k+.18)/n,a+(b-a)*(k+.82)/n,top,top+1.8,-.8,.5,shade(IW,.08)); if(i<2) C.teamline(F,a,b,top-3,{h:1,d:.3}); });
    for(let k=0;k<4;k++){ const a=s>0?ZI+.2+k*.85:-ZI-.95-k*.85; FX.bb(L,a,a+.75,0,WALL,.05+k*.08,.3+k*.08,k%2?[40,86,66]:[50,98,76]); for(let y=3;y<WALL;y+=4) FX.bb(L,a+.05,a+.7,y,y+.25,.3+k*.08,.4+k*.08,[210,214,208]); } for(let k=0;k<6;k++) FX.bb(L,s>0?ZL-1.6:-ZL+.2,s>0?ZL-.2:-ZL+1.6,1+k*1.6,1.8+k*1.6,.05,.5,k%2?[26,24,20]:[226,168,36]);
    mesh(L); H.add(new H.THREE.SphereGeometry(.5,8,6),m.lamp,(PYL[0]+PYL[1])/2,top+.5,s*(ZI+ZL)/2); } }

function annex(H,C){ const h=11,o={x0:XB,x1:XA,z0:-30,z1:30}; H.bx(XB,XA,0,h,-30,30,H.m.slab); const X=C.flip(H.face('x',XB)); arcade(H,C,X,-30,30,h,9,3.2,2,6.4); [H.face('z',30),C.flip(H.face('z',-30))].forEach(F=>arcade(H,C,F,XB,XA-.6,h,1,3,2,6.4)); C.teamline(H.face('z',30),XB,XA-.6,h-2.2,{h:.8,d:1.05}); C.seamroof({kind:'lean',A:[XB-.4,h,-30.4],B:[XB-.4,h,30.4],C:[XA-.6,h+3,30.4],D:[XA-.6,h+3,-30.4],mat:'welsh',band:0}); }

// watch office: brick block with a white balcony, square brick tower, glazed watch room with white balconies round it
function watch(H,C){ const {face,bx,m,mesh,bb,bg,shade,add}=H, IW=C.STUC[2], L=[], X0=-60, X1=-38, Z0=-41, Z1=-35.2, h=9.6;
  const rail=(o,y)=>C.faces(o).forEach(([F,a,b])=>{ F.bb(L,a,b,y-.5,y,-1.4,0,shade(IW,.05)); [.6,1.2].forEach(k=>F.bb(L,a,b,y+k-.08,y+k+.08,-.16,0,IW)); const n=Math.round((b-a)/1.1); for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.07,a+(b-a)*i/n+.07,y,y+1.2,-.14,-.02,IW); });
  const box=(o,y0,y1,Y,w,hh,k)=>{ bx(o.x0,o.x1,y0,y1,o.z0,o.z1,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ const S=C.spread(a+.3,b-.3,k(b-a)),P=S.flatMap(s=>Y.map(y=>[s,y])); C.sash(F,P,w,hh,{head:'stone',nx:2,ny:3,k:1.5,warm:.25}); C.wall(F,a,b,y0,y1,'red',{len:1.6,h:.7,gap:.07,bands:C.courses(y0,y1,5),holes:C.holes(P,w,hh)}); }); };
  const o={x0:X0,x1:X1,z0:Z0,z1:Z1}; box(o,0,h,[2.6,7],1.6,2.5,l=>l>10?6:2); rail({x0:X0-.6,x1:X1+.6,z0:Z0-.4,z1:Z1+1},5); rail({x0:X0-.2,x1:X1+.2,z0:Z0-.2,z1:Z1+.2},h+.4); C.teamline(face('z',Z1),X0,X1,h-.5,{h:.6}); C.teamline(face('x',X1),Z0,Z1,h-.5,{h:.6});
  const [x,z]=TW,r=2.75,t={x0:x-r,x1:x+r,z0:z-r,z1:z+r},T=43; box(t,h-.5,T,[14.5,21.5,28.5,35.5],1.7,3.2,()=>1); C.faces(t).forEach(([F,a,b])=>[a+.35,b-.35].forEach(s=>F.bb(L,s-.35,s+.35,h,T,0,.35,shade(C.PORT[1],.05)))); C.faces(t).slice(0,2).forEach(([F,a,b])=>C.teamline(F,a,b,T-1.6,{h:.9,d:.4}));
  const e=3.55,B=k=>({x0:x-k,x1:x+k,z0:z-k,z1:z+k}); rail(B(e),25); rail(B(e+.05),T+.4); [[2.7,T+.4,T+6],[2.0,T+7,T+11]].forEach(([k,a,b],j)=>{ const c=B(k); bx(c.x0,c.x1,a,b,c.z0,c.z1,m.black); C.faces(c).forEach(([F,p,q])=>{ H.glaze(F,p+.1,q-.1,a+1.2,b-.5,3,2,{warm:.35,fr:0}); F.bb(L,p-.1,q+.1,a,a+1.2,0,.25,IW); for(let i=0;i<=3;i++) F.bb(L,p+(q-p)*i/3-.13,p+(q-p)*i/3+.13,a+1.2,b,0,.25,IW); }); const R=B(k+(j?.7:.95)); bb(L,R.x0,R.x1,b,b+.7,R.z0,R.z1,shade(IW,.05)); if(!j) rail(B(k+.8),b+1); });
  L.push([bg([x+1,T+11.7,z],[x+1,T+16.5,z],.1,.05,5),[200,204,206]],[bg([x-1,T+11.7,z],[x-1,T+15,z],.08,.05,5),[200,204,206]]); bb(L,x-.4,x+.4,T+12.4,T+13.1,z-2,z+2,[214,216,214]); bb(L,x-.2,x+.2,T+11.6,T+12.5,z-.2,z+.2,[90,96,100]); mesh(L); add(new H.THREE.SphereGeometry(.35,8,6),m.lamp,x+1,T+16.7,z); }

// fire house: arched red doors, slate roof, brick hose tower
function station(H,C){ const {face,m,mesh,shade}=H, {x0,x1,z0,z1,h}=FS, Z=face('z',z1), D=[-31,-24.5], L=[]; H.bx(x0,x1,0,h,z0+.4,z1,m.slab); const P=[[-17.5,1.6],[-13.2,1.6]]; C.archwins(Z,P,2.2,4.4,{cols:C.RED,nx:2}); const yy=o=>4.2+2*Math.sqrt(Math.max(0,1-(o/2.6)**2));
  D.forEach(c=>{ const n=8; for(let i=0;i<n;i++){ const a=-2.6+5.2*i/n,b=a+5.2/n,t=yy((a+b)/2); Z.bb(L,c+a+.04,c+b-.04,0,t,0,.18,shade(C.DRED,.12)); Z.bb(L,c+a,c+b,t,6.3,0,.2,shade(C.RED[i%3],.1)); Z.bar(L,[c+a,yy(a)+.2],[c+b,yy(b)+.2],.65,.5,shade(C.PORT[i%2+1],.06)); } Z.bb(L,c-.1,c+.1,0,6,0,.26,C.PORT[1]); [-2.85,2.85].forEach(o=>Z.bb(L,c+o-.25,c+o+.25,0,4.3,0,.5,shade(C.PORT[1],.06))); }); mesh(L);
  const S={len:1.6,h:.7,gap:.07,bands:[1.4,h-1]}; C.wall(Z,x0,x1,0,h,'red',{...S,holes:[...D.map(c=>[c-2.7,c+2.7,0,6.3]),...C.archholes(P,2.2,4.4)]}); C.wall(face('x',x1),z0+.4,z1,0,h,'red',S); C.wall(C.flip(face('x',x0)),z0+.4,z1,0,h,'red',S); C.wall(C.flip(face('z',z0+.4)),x0,x1,0,h,'red',S); C.seamroof({x0,x1,z0:z0+.7,z1,y:h,h:3.2,over:.5,kind:'hip',ax:'x',mat:'welsh',fine:1.4});
  const o={x0:-12.6,x1:-9.4,z0:-41.2,z1:-38}; C.box(o,h-1,h+7,'red',{...S,bands:[h+3]}); C.seamroof({kind:'tent',x:-11,z:-39.6,r:2.2,n:4,y:h+7,h:3.4,over:.4,mat:'welsh',band:0}); }

registerBuilding({ id:'gb-airport', name:'British Airfield', role:'Builds and launches aircraft · 11 × 3 tiles', dist:430, ty:10, span:420, seed:SEED,
build(H){ const C=GB(H); deck(H); markings(H); hall(H,C); pylons(H,C); doors(H); annex(H,C); interior(H); watch(H,C); station(H,C); fuel(H); airside(H); signs(H); sockets(H); } });
}
