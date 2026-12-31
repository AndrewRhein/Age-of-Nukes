// Japanese anti-tank emplacement (jp-atGun), 2 × 2 tiles: the same plan as `atGun`. Kept: the round pit with its low ring wall, the drum with the armoured
// turret and long gun (groups `turret`, userData.part 'TG', and `barrel`, 'BG', empty `muzzle`, all unchanged), the crew block in the back of the ring
// with the sensor mast, the portal on the shaded side, lockers, shells and floodlights.
// Japanese: the ring is a round castle wall, leaning fitted granite under a white loopholed parapet with a silver tiled coping; the crew block is a white
// storehouse with a black-and-white net wall; the portal is a small roofed gate with iron straps; the mast is red and white.
{
const RO=12.5, RT=10.75, RI=9.5, YR=2.3, YW=3.4, YC=3.8, FL=.6;   // ring: foot radius, top radius, inner face, top of the stone, of the white wall, coping, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.2};         // crew and magazine block built into the back of the ring
const MAST=[-10.0,-10.0], MH=16.5;                          // sensor mast behind the roof of the block
const PZ0=9.0, PZ1=12.1, PW=2.1, PH=3.3;                    // entrance portal through the ring (+Z side)
const OLIVE=[[112,120,80],[104,112,74],[120,128,86],[98,106,70]], OLIVED=[[84,90,60],[78,84,56]];
let C, flip;                                                // the Japanese kit, set in build

registerBuilding({ id:'jp-atGun', name:'Japanese Anti-tank Emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:391,
build(H){ C=JP(H); flip=C.flip; ring(H); pit(H); drum(H); storehouse(H); mast(H); portal(H); kit(H); turret(H); } });

const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.035){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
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

// round castle wall: leaning fitted stones, white loopholed parapet, silver tiled coping with a white-lined ridge
function ring(H){ const {THREE,m,mesh,shade,pick,at,GEO,PI,add,merge,R}=H, T2=2*PI, S=[], skip=p=>inBunker(p,.1)||inPortal(p), P=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];
  const N=48; for(let j=0;j<3;j++) for(let i=0;i<N;i++){ const sh=(j%2)*.5, je=k=>Math.sin((i+k)*7.3+j*3.1)*.22, a=(i+sh+je(0))/N*T2, b=(i+1+sh+je(1))/N*T2, rr=v=>RO+(RT-RO)*Math.pow(v,.8), y0=j*YR/3, y1=(j+1)*YR/3, c=(a+b)/2; if(skip(P(c,11.4,0))) continue; const w=.08+R()*.14, d0=Math.sin(i*5.1+j)*.1, d1=Math.sin(i*3.7+j*2)*.1;
    plate4(THREE,S,[P(a,rr(j/3),Math.max(0,y0+(j?d0:0))),P(b,rr(j/3),Math.max(0,y0+(j?d1:0))),P(b,rr((j+1)/3),y1+(j<2?d1:0)),P(a,rr((j+1)/3),y1+(j<2?d0:0))],[Math.cos(c),.55,Math.sin(c)],w,shade(pick(C.ISHI),.16),.05); }
  const n=40, B=[], W=[], K=[], TT=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*T2, p=P(t,10.2,0); if(skip(p)) continue; const box=(L,r0,r1,y0,y1,q,g=.03,o=0,f=1)=>L.push([at(GEO(r1-r0,y1-y0,2*(r0+r1)/2*Math.tan(PI/n)*f-g),Math.cos(t+o)*(r0+r1)/2,(y0+y1)/2,Math.sin(t+o)*(r0+r1)/2,0,-t-o,0),q]);
    box(B,RI,RT+.6,0,YR*.5,[60,58,54],-.06); box(B,RI,RT-.12,0,YW,[60,58,54],-.06); box(W,RT-.2,RT-.04,YR,YW,shade(pick(C.PLASTER),.07)); for(let j=0;j<2;j++) box(W,RI-.08,RI+.05,FL+j*.9,FL+(j+1)*.9-.03,shade(pick(C.ISHI),.12)); box(W,RI-.08,RI+.05,FL+1.8,YW,shade(pick(C.PLASTER),.07)); box(W,RT-.06,RT+.16,YR-.08,YR+.1,shade(C.POST,.1)); W.push([at(GEO(.1,.42,.42),Math.cos(t)*(RT-.02),YR+.62,Math.sin(t)*(RT-.02),0,-t,0),[28,28,30]]);
    for(const o of [-1,1]){ const oo=o*PI/n/2; box(K,RI-.3,RI+.62,YW+.02,YW+.2,shade(pick(C.KAWARA),.16),.05,oo,.5); box(K,RI+.64,RT+.42,YW-.02,YW+.18,shade(pick(C.KAWARA),.16),.05,oo,.5); box(K,RI+.1,RT-.1,YW+.18,YW+.36,shade(pick(C.KAWARA),.16),.05,oo,.5); } box(K,RI+.48,RT-.48,YW+.36,YW+.54,C.KAWARA[0],0); box(K,RI+.44,RT-.44,YW+.4,YW+.46,C.WHT,0); if(i%2) continue; TT.push(at(GEO(.1,.24,2*RT*Math.tan(PI/n)*1.7),Math.cos(t)*(RT+.2),YW-.16,Math.sin(t)*(RT+.2),0,-t,0)); }
  mesh(B); mesh(S); mesh(W); mesh(K); add(merge(TT),m.team); }
// pit floor: small precast slabs round the drum
function pit(H){ const {PI,m,mesh}=H; H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,2*PI); loft(H,P,()=>[0,1,0],28,3,{cols:[[168,166,160],[176,174,168],[160,158,153]],off:.05,var:.1,core:0}); }
// concrete drum the turret turns on, with the steel slewing ring
function drum(H,{upto=1,burnt=0,ringOn=1}={}){ const {PI,m,mesh,bb,BURNT}=H, top=FL+(DY-FL)*upto; const [P,R]=rev(0,0,DR,FL,DR-.15,top,0,2*PI); H.add(H.cy(DR-.15,DR,top-FL,32),m.black,0,(top+FL)/2,0); loft(H,P,R,18,Math.max(1,Math.round(2*upto)),{cols:C.ISHI,off:.1,core:0});
  if(ringOn&&upto>=1){ H.add(H.cy(DR-.1,DR-.1,TY-DY,32),burnt?m.rub:m.dark,0,(DY+TY)/2,0); H.add(H.cy(DR,DR,.12,32),burnt?m.rub:m.steel,0,TY-.1,0); const L=[]; for(let i=0;i<28;i++){ const t=i/28*2*PI; L.push([H.at(H.GEO(.12,.12,.12),Math.cos(t)*(DR+.02),DY+.12,Math.sin(t)*(DR+.02)),[60,62,64]]); } mesh(L); } }
// the turret: faceted armoured body, bustle, sensors; returns {T,B} groups
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {THREE,group,add,merge,m,shade,pick,PI,at,GEO,cy,bg,BURNT}=H;
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  const OL=burnt?[[74,76,56],[66,68,50],[82,82,62],[58,58,46]]:OLIVE, OD=burnt?[[50,48,46],[60,56,52]]:OLIVED;
  const bot=[[3.7,-1.05],[3.7,1.05],[1.9,2.75],[-3.5,2.75],[-3.5,-2.75],[1.9,-2.75]], top=[[3.0,-.9],[3.0,.9],[1.5,2.25],[-3.25,2.25],[-3.25,-2.25],[1.5,-2.25]], Y0=.28, Y1=2.45;
  H.frustum(bot,top,Y0,Y1,burnt?m.rub:m.dark,T); add(cy(2.95,3.05,.3,28),burnt?m.rub:m.dark,0,.14,0,T);
  // armour plates on every facet
  for(let i=0;i<bot.length;i++){ const j=(i+1)%bot.length, A=[bot[i][0],Y0,bot[i][1]], B=[bot[j][0],Y0,bot[j][1]], C=[top[j][0],Y1,top[j][1]], D=[top[i][0],Y1,top[i][1]], len=Math.hypot(B[0]-A[0],B[2]-A[2]);
    const mid=[(A[0]+B[0])/2,0,(A[2]+B[2])/2]; loft(H,bil(A,B,C,D),()=>[mid[0],.4,mid[2]],Math.max(1,Math.round(len/1.25)),2,{cols:OL,off:.13,var:.12,par:T,core:0,k:.05}); }
  // roof plates
  loft(H,bil([-3.2,Y1,-2.2],[1.4,Y1,-2.2],[1.4,Y1,2.2],[-3.2,Y1,2.2]),()=>[0,1,0],4,3,{cols:OD.concat(OL),off:.07,var:.1,par:T,core:0,stagger:0});
  loft(H,bil([1.4,Y1,-2.2],[2.95,Y1,-.88],[2.95,Y1,.88],[1.4,Y1,2.2]),()=>[0,1,0],1,2,{cols:OL,off:.07,var:.1,par:T,core:0,stagger:0});
  // bustle: ready-round magazine with blow-off panels
  const L=[]; L.push([at(GEO(1.7,1.7,4.4),-4.25,1.3,0),shade(pick(OD),.1)]); for(let k=0;k<3;k++) L.push([at(GEO(1.5,.12,1.3),-4.25,2.2,-1.45+k*1.45),shade(pick(OL),.15)]); for(const s of [-1,1]) for(let k=0;k<3;k++) L.push([at(GEO(1.45,.7,.12),-4.25,.9+(k%2)*.75,s*2.25),shade(pick(OL),.15)],[at(GEO(.5,.65,.12),-3.9+(k-1)*.55,1.65,s*2.25),shade(pick(OL),.15)]);
  // sights, smoke dischargers, hatch, aerials, lifting eyes
  L.push([at(GEO(1.0,.8,.9),.6,Y1+.4,-1.25),shade(pick(OD),.1)],[at(GEO(1.1,.1,1.0),.6,Y1+.85,-1.25),shade(pick(OL),.1)]); L.push([at(cy(.62,.66,.35,12),-1.2,Y1+.18,1.05),shade(pick(OL),.1)],[at(cy(.48,.48,.12,12),-1.2,Y1+.42,1.05),shade(pick(OD),.1)]);
  L.push([at(GEO(.75,.7,.65),.3,Y1+.55,.95),shade(pick(OD),.1)],[at(cy(.18,.22,.4,8),.3,Y1+.2,.95),[60,62,58]]);
  for(const s of [-1,1]){ L.push([at(GEO(.6,.2,.6),1.0,Y1+.1,s*1.95),shade(pick(OD),.1)]); for(let k=0;k<4;k++) L.push([at(cy(.08,.08,.45,8),1.15+(k%2)*.18,Y1+.35+(k>>1)*.16,s*(1.8+(k>>1)*.18),0,0,-1.1),[46,48,44]]); L.push([bg([-2.6,Y1,s*1.7],[-2.75,Y1+3.0,s*1.75],.025,.015,4),[40,40,38]]); }
  for(const [x,z] of [[-2.6,1.9],[-2.6,-1.9],[1.0,1.6],[1.0,-1.6]]) L.push([at(GEO(.2,.18,.08),x,Y1+.09,z),[54,56,52]]);
  if(burnt){ L.forEach(e=>e[1]=shade(pick(OD),.3)); } add(merge(L),m.any,0,0,0,T);
  // thin team band round the hull, segmented
  if(!burnt){ const B=[]; for(let i=0;i<bot.length;i++){ const j=(i+1)%bot.length, y=1.85, f=(y-Y0)/(Y1-Y0), A=bot[i].map((v,k)=>v+(top[i][k]-v)*f), C=bot[j].map((v,k)=>v+(top[j][k]-v)*f), len=Math.hypot(C[0]-A[0],C[1]-A[1]), n=Math.max(1,Math.round(len/1.1)), nx=(C[1]-A[1])/len, nz=-(C[0]-A[0])/len, sgn=(A[0]+C[0])*nx+(A[1]+C[1])*nz>0?1:-1;
    for(let k=0;k<n;k++){ const a=(k+.08)/n,b=(k+.92)/n, px=A[0]+(C[0]-A[0])*(a+b)/2+sgn*nx*.2, pz=A[1]+(C[1]-A[1])*(a+b)/2+sgn*nz*.2; B.push(at(GEO(len*(b-a),.26,.06),px,y,pz,0,-Math.atan2(C[1]-A[1],C[0]-A[0]),0)); } } add(merge(B),m.team,0,0,0,T); }
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI,BURNT}=H, OL=burnt?BURNT:OLIVE, OD=burnt?[[48,46,44],[56,52,50]]:OLIVED, L=[], X=(r0,r1,x0,x1,q,s=16)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,0,0,0,0,-PI/2),q]); };
  // mantlet and gun shield
  L.push([at(GEO(1.3,1.55,2.1),.05,0,0),shade(pick(OD),.08)],[at(GEO(.3,1.3,1.8),.75,0,0),shade(pick(OL),.1)]); for(const s of [-1,1]) for(const y of [-.45,.45]) L.push([at(GEO(.08,.12,.12),.92,y,s*.7),[50,52,48]]);
  L.push([at(GEO(.35,.3,.3),.85,.55,-.62),[40,44,46]]);
  // tube with thermal sleeve sections, bore evacuator, muzzle brake
  X(.5,.48,.9,1.5,shade(pick(OD),.05)); for(let k=0;k<4;k++) X(.4,.39,1.5+k*.62+.03,1.5+(k+1)*.62-.03,shade(pick(OL),.12)); X(.35,.35,1.5,4.0,[40,42,38]);
  X(.4,.56,4.0,4.3,shade(pick(OD),.05)); X(.56,.56,4.3,5.4,shade(pick(OL),.08)); X(.56,.4,5.4,5.7,shade(pick(OD),.05)); for(let k=0;k<4;k++) X(.37,.36,5.7+k*.7+.03,5.7+(k+1)*.7-.03,shade(pick(OL),.12)); X(.33,.33,5.7,8.6,[40,42,38]);
  if(len>8.7){ L.push([at(GEO(.95,.74,.8),9.08,0,0),shade(pick(OD),.06)]); for(const s of [-1,1]) for(const x of [8.85,9.3]) L.push([at(GEO(.24,.44,.1),x,0,s*.43),[34,36,34]]); L.push([at(GEO(.14,.14,.12),8.4,.38,0),[50,52,48]]); }
  if(!burnt) L.push([at(cy(.575,.575,.2,16),4.85,0,0,0,0,-PI/2),null]);
  const team=L.filter(e=>!e[1]).map(e=>e[0]), rest=L.filter(e=>e[1]);
  add(merge(rest),m.any,0,0,0,P); if(team.length) add(merge(team),m.team,0,0,0,P);
  const tip=new H.THREE.Object3D(); tip.name='muzzle'; tip.position.set(MUZ+.05,0,0); P.add(tip); }
// crew and magazine block: white storehouse with a net wall, heavy timber door into the pit, tiled gable roof
function storehouse(H){ const {face,m,mesh,bb,bg}=H, o={x0:BK.x0+.45,x1:BK.x1,z0:BK.z0+.45,z1:BK.z1}, L=[],Q=[], X=face('x',o.x1), Z=face('z',o.z1); H.bx(o.x0,o.x1,0,FL,o.z0,o.z1,m.slab); const d=C.irondoors(X,-7.8,1.9,2.6,{y0:FL}), w=C.kurawin(X,-5.75,4.4,{w:.9,h:1.1}); C.kura(o,0,5.5,{ax:'x',rh:3.1,net:.58,p:1.3,over:.7,wins:0,hx:[d,w],hz:[C.kurawin(Z,-9.4,4.4,{w:.9,h:1.1}),C.kurawin(Z,-6.6,4.4,{w:.9,h:1.1})]}); C.hisashi(X,-9.3,-6.3,3.75,1.0,{tw:.55,h:.7}); X.bb(Q,-8.1,-7.5,3.3,3.4,.3,.8,[255,226,160]); mesh(Q,m.sign); }
// sensor mast, red and white, with the thermal sight head and beacon
function mast(H){ const {mesh,add,m,shade,at,GEO,cy}=H, [mx,mz]=MAST, y0=5.6, L=[]; C.redmast(mx,mz,y0,MH,.95,.4,{n:7,bow:1.3,r:.15,stripes:1}); L.push([at(GEO(1.1,.14,1.1),mx,MH,mz),[90,94,96]],[at(GEO(.95,.8,1.2),mx+.2,MH+.5,mz),C.WHT],[at(GEO(.06,.45,.65),mx+.69,MH+.52,mz),[54,92,104]],[at(cy(.14,.14,1.6,6),mx-.3,MH+1.2,mz-.3),C.WHT]); mesh(L); add(cy(.62,.62,.7,8),m.team,mx,MH-1.7,mz); add(new H.THREE.SphereGeometry(.22,8,6),m.lamp,mx-.3,MH+2.1,mz-.3); }
// entrance through the ring: stone piers, iron-strapped doors, tiled gable roof facing out
function portal(H){ const {face,m,mesh,bx}=H, F=face('z',PZ1), L=[],Q=[], o={x0:-PW,x1:PW,z0:PZ0,z1:PZ1}; bx(o.x0+.05,o.x1-.05,0,PH,PZ0,PZ1-.05,m.black); const d=C.irondoors(F,0,2.2,2.5,{}); C.wall(F,-PW,PW,0,PH,'stone',{holes:[d]}); [face('x',PW),flip(face('x',-PW)),flip(face('z',PZ0))].forEach((G,i)=>C.wall(G,i<2?PZ0:-PW,i<2?PZ1:PW,0,PH,'stone',{})); C.tileroof({...o,y:PH,h:1.45,over:.55,verge:.45,kind:'gable',ax:'z',tw:.62,th:.56,gable:'white',eave:'wood'}); F.bb(Q,-.4,.4,2.95,3.05,.1,.5,[255,226,160]); mesh(Q,m.sign); }
// inside the pit: ammunition lockers, shells on a rack, floodlights on the coping
function kit(H){ const {mesh,bb,shade,pick,at,GEO,cy,rounds,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade([96,104,70],.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),[80,86,58]],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),[214,160,40]]); }
  const P=[]; rounds(P,-4.6,-2.6); P.forEach(e=>e[0].translate(0,FL,0)); mesh(P);
  for(const [t,a] of [[PI*.78,1],[-PI*.22,-1]]){ const r=(RI+RT)/2,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YC,z],[x,YC+5.2,z],.1,.08,6),[200,204,206]],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YC+5.1,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YC+5.0,z-Math.sin(t)*.52).rotation.y=-t; }
  // white guard rail along the coping round the back half
  for(let i=0;i<=18;i++){ const t=PI*.58+i/18*PI*.62, r=RI+.25, x=Math.cos(t)*r, z=Math.sin(t)*r; if(inBunker([x,0,z],.3)||inPortal([x,0,z],.3)) continue; L.push([bg([x,YC,z],[x,YC+1.05,z],.045,.045,4),[236,234,226]]); const t2=PI*.58+(i+1)/18*PI*.62; if(i<18&&!inBunker([Math.cos(t2)*r,0,Math.sin(t2)*r],.3)) for(const y of [.55,1.05]) L.push([bg([x,YC+y,z],[Math.cos(t2)*r,YC+y,Math.sin(t2)*r],.04,.04,4),[236,234,226]]); }
  mesh(L); }
}
