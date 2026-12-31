// British anti-tank emplacement (gb-atGun), 2 × 2 tiles, finished building only: the same plan as `atGun`. Kept: round ring with a sunken pit, the long gun in its armoured
// turret on a drum, crew and magazine bunker in the back of the ring with the sensor mast, the entrance on the shaded side, lockers, shells, floodlights, ladder.
// Moving parts as in `atGun`: `turret` (userData.part 'TG') turns about Y at the drum centre, `barrel` ('BG') elevates about Z at the trunnion, `muzzle` marks its end.
// British: a castle ring of grey rubble with battlements, the magazine a red-brick casemate with a white stone arch, a pointed gate, gun in dark green.
{
const RO=12.5, RT=10.9, RI=9.5, YR=3.3, FL=.6;                // ring: foot, head, inner face, top of the wall, pit floor
const DR=3.4, DY=3.0, TY=3.4, TRUN=[3.15,1.32,0], MUZ=9.6;    // drum, turret pivot height, trunnion in turret space, muzzle along the barrel
const BK={x0:-11.6,x1:-4.6,z0:-11.6,z1:-4.6,h:6.4}, MAST=[-9.4,-9.4], MH=16.5, PZ0=8.9, PZ1=12.3, PW=2.3, PH=4.0;
const OLIVE=[[54,84,62],[48,76,56],[60,92,68],[44,70,52]], OLIVED=[[38,60,46],[34,54,42]], SEED=391;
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
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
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
registerBuilding({ id:'gb-atGun', name:'British Anti-tank Emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:SEED,
build(H){
  const C=GB(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,add,merge,face,block,PI}=H, L=[], Q=[], B=[], KD={len:.95,h:.5,gap:.06};
  const P=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r], inB=(a,r,e=0)=>{ const [x,,z]=P(a,r,0); return x<BK.x1+e&&z<BK.z1+e; }, inP=(a,r,e=0)=>{ const [x,,z]=P(a,r,0); return Math.abs(x)<PW+e&&z>0; }, free=(a,r,e)=>!inB(a,r,e)&&!inP(a,r,e);
  const G=(a,r,y,w,h,d,q)=>L.push([at(GEO(w,h,d),...P(a,r,y),0,a,0),q]);
  // ---------- ring: battered rubble, string of pale stone, battlements, walk ----------
  C.surf(C.ringmap(0,0,RO,RT,0,YR),68,6,{cols:C.CASTLE,stag:1,v:.28,gap:.035,mid:p=>[0,p[1]-3,0],on:u=>free(u*2*PI,11.6,-.2)});
  C.surf(C.ringmap(0,0,RI,RI,FL,YR),52,5,{cols:C.CASTLE,stag:1,v:.24,gap:.035,mid:p=>[p[0]*2,p[1],p[2]*2],on:u=>free(u*2*PI,RI,-.2)});
  for(let i=0;i<60;i++){ const a=(i+.5)/60*2*PI; if(!free(a,10.2,-.1)) continue; G(a,10.2,YR/2,1.12,YR,1.3,[60,60,58]); G(a,(RI+RT)/2,YR+.06,1.02,.14,1.55,shade([132,128,119],.16)); G(a,RT+.06,YR-.02,1.09,.26,.36,shade(C.PORT[3],.07)); G(a,RT-.12,YR+.42,1.12,.62,.55,shade(pick(C.CASTLE),.2)); }
  const n=30; for(let i=0;i<n;i++){ const a=(i+.5)/n*2*PI; if(!free(a,RT,.1)) continue; G(a,RT-.12,YR+1.22,1.4,1.0,.55,shade(pick(C.CASTLE),.2)); G(a,RT-.12,YR+1.78,1.56,.17,.72,shade(C.PORT[3],.09)); }
  { const T=[]; for(let i=0;i<48;i++){ const a=(i+.5)/48*2*PI; if(!free(a,RT,.35)) continue; G(a,RT+.17,YR-.55,1.45,.52,.16,C.PORT[2]); T.push(at(GEO(1.33,.3,.16),...P(a,RT+.22,YR-.55),0,a,0)); } add(merge(T),m.team); }
  // pit floor and gun drum
  add(cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); C.surf((u,v)=>P(u*2*PI,DR+(RI-DR)*v,FL+.03),j=>[22,30,38,44][j],4,{cols:[[168,162,148],[178,172,158],[158,152,139]],mid:p=>[p[0],-2,p[2]],v:.14,stag:1,t:.06});
  C.ringwall(0,0,DR,DR-.12,FL,DY,{kind:'red',len:.7,h:.34}); mesh([[at(cy(DR+.06,DR+.06,.3,32),0,DY-.1,0),shade(C.PORT[1],.05)]]); add(cy(DR-.1,DR-.1,TY-DY,32),m.dark,0,(DY+TY)/2,0); add(cy(DR,DR,.12,32),m.steel,0,TY-.1,0);
  // ---------- magazine: red-brick casemate, white arch, coped battlements ----------
  { const {x0,x1,z0,z1,h}=BK, X=face('x',x1), Z=face('z',z1), BR={len:.62,h:.28,gap:.035,d1:.1}, c=(z0+z1)/2, w=3.2, yt=4.5, cz=(x0+x1)/2; block(x0,x1,z0,z1,0,h,m.slab);
    const arch=(F,s,w,y0,y1,door)=>{ const r=w/2,hr=y1-y0-r,p=(k,q)=>[s+Math.cos(PI*k/9)*q,y0+hr+Math.sin(PI*k/9)*q]; for(let i=0;i<9;i++){ F.bar(L,p(i,r+.24),p(i+1,r+.24),.5,.42,shade(C.PORT[i%2?1:2],.06)); const a=s-r+w*i/9,b=a+w/9,o=(a+b)/2-s,t=y0+hr+Math.sqrt(Math.max(0,r*r-o*o)); F.bb(B,a,b,y0,t,0,.05,[10,10,10]); F.bb(L,a,b,t,y1+.02,0,.09,shade(pick(C.RED),.14)); if(door) F.bb(L,a+.03,b-.03,y0+.04,t-.05,.05,.2,shade(C.DGREEN,.12)); } [-1,1].forEach(e=>{ const k=Math.max(1,Math.round(hr/.55)); for(let j=0;j<k;j++) F.bb(L,s+e*(r+.24)-.25,s+e*(r+.24)+.25,y0+hr*j/k+.02,y0+hr*(j+1)/k-.02,0,.44,shade(C.PORT[j%2?1:2],.06)); }); if(door) [.35,.8].forEach(k=>F.bb(L,s-r+.1,s+r-.1,y0+hr*k,y0+hr*k+.16,.2,.28,[52,60,66])); };
    const hs=[[c-w/2-.4,c+w/2+.4,0,yt+.4]]; arch(X,c,w,FL,yt,1); C.wall(X,z0,z1,0,h,'red',{...BR,holes:hs,bands:[5.2]}); const zz=[[-10.0,2.7],[-6.7,2.7]].map(([s,y])=>[s,y]); zz.forEach(([s,y])=>arch(Z,s,1.3,y,y+1.9,0)); C.wall(Z,x0,x1,0,h,'red',{...BR,holes:zz.map(([s,y])=>[s-.75,s+.75,y,y+2.0]),bands:[5.2]}); [flip(face('x',x0)),flip(face('z',z0))].forEach((F,i)=>C.wall(F,i?x0:z0,i?x1:z1,0,h,'red',{...BR,bands:[2.2,5.2]}));
    [[1,1],[1,-1],[-1,1]].forEach(([i,j])=>C.quoins(i>0?x1:x0,j>0?z1:z0,.2,h-.7,i,j,{h:.55,l:.7})); const y=C.leadroof({x0,x1,z0,z1},h,{par:{kind:'red',cap:C.PORT[1],w:1.0,g:.65,h:.7,b:.4,d:.4,o:.14}}); H.unit(-6.6,y,-9.8,2.2,1.0,2.4,1); C.chim(-10.2,-6.4,y,y+2.3,{w:.8,d:1.5,pots:3,kind:'red'}); X.bb(L,c-.4,c+.4,5.45,5.7,0,.9,[52,60,66]); X.bb(Q,c-.32,c+.32,5.35,5.45,.2,.8,[255,226,160]); }
  // ---------- sensor mast ----------
  { const [x,z]=MAST,y=BK.h; H.lattice(L,[x,y,z],[x,MH,z],[1,0,0],[0,0,1],.42,[226,230,224],.09); L.push([at(GEO(1.5,.4,1.5),x,y+.25,z),C.PORT[1]],[at(GEO(1.0,.12,1.0),x,MH,z),[90,94,96]],[at(GEO(.95,.8,1.2),x+.2,MH+.5,z),OLIVE[0]],[at(GEO(.06,.45,.65),x+.69,MH+.52,z),[54,92,104]],[at(cy(.16,.16,1.6,6),x-.3,MH+1.2,z-.3),[200,204,206]]); add(cy(.7,.7,.9,8),m.team,x,MH-2,z); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x-.3,MH+2.1,z-.3); }
  // ---------- pointed gate through the ring ----------
  { const F=face('z',PZ1), w=2.3, ht=3.1, yy=e=>1.75+1.35*Math.pow(Math.max(0,1-Math.abs(e)/(w/2)),.62), o={x0:-PW,x1:PW,z0:PZ0,z1:PZ1}; block(o.x0,o.x1,o.z0,o.z1,0,PH,m.slab); C.faces(o).forEach(([G,a,b],i)=>C.wall(G,a,b,0,PH,'castle',{...KD,holes:i===1?[[-w/2,w/2,0,ht]]:[]})); C.leadroof(o,PH,{par:{kind:'castle',cap:C.PORT[3],w:.85,g:.6,h:.7,b:.35,d:.36,o:.1}});
    F.bb(B,-w/2,w/2,0,ht,0,.03,[10,10,10]); for(let i=0;i<10;i++){ const p=-w/2+w*i/10,q=p+w/10; F.bb(L,p,q,yy((p+q)/2),ht,0,.12,shade(pick(C.CASTLE),.14)); F.bb(L,p+.02,q-.02,.08,yy((p+q)/2)-.04,.03,.16,shade([86,60,40],.2)); F.bar(L,[p,yy(p)+.12],[q,yy(q)+.12],.34,.34,shade(C.PORT[3],.08)); } [-1,1].forEach(e=>{ for(let k=0;k<3;k++) F.bb(L,e*(w/2+.17)-.2,e*(w/2+.17)+.2,k*.58+.02,k*.58+.56,0,.34,shade(C.PORT[3],.1)); }); [.6,1.5].forEach(y=>F.bb(L,-w/2+.1,w/2-.1,y,y+.13,.16,.23,[52,60,66])); }
  // ---------- lockers, shells, floodlights, ladder ----------
  { const rv=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r]; for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ L.push([at(GEO(.9,1.5,1.3),...rv(t,RI-.6,FL+.75),0,-t,0),shade(OLIVE[0],.1)],[at(GEO(.06,1.3,.55),...rv(t,RI-1.07,FL+.75),0,-t,0),OLIVED[0]]); } const S=[]; H.rounds(S,-4.6,-2.6); S.forEach(e=>e[0].translate(0,FL,0)); mesh(S);
    for(const t of [PI*.78,-PI*.22]){ const [x,,z]=rv(t,(RI+RT)/2,0); L.push([bg([x,YR,z],[x,YR+5.4,z],.1,.08,6),C.IRONG],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YR+5.4,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YR+5.3,z-Math.sin(t)*.52).rotation.y=-t; } }
  mesh(L); mesh(B,m.black); mesh(Q,m.sign); turret(H);
} });
}
