// Russian observation tower (ru-lookout), 1 × 1 tile: the same plan as `lookout`. Kept: the small guard house at the foot, the slender shaft, the
// octagonal glazed cab with its balcony and optics, the mast with the flashing red light (`beacon`) on the roof, the same height and lot.
// Russian: a northern timber watchtower. Log guard house with crossed corners on a granite foot and carved white window frames, a log frame
// with crossed braces round a boarded stair shaft, painted boards under the cab windows, tent roofs of wooden shingles with a carved white eave, a small flag.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const SH=21;                                     // top of the log frame
const KY=23.0;                                   // cab floor underside
const CY=23.35, CH=4.2, CR0=2.95, CR1=3.3;       // cab: floor, wall height, radius at sill and head
const RY=CY+CH, RR=4.3, BR=4.15;                 // eave, eave radius, balcony radius
const RH=3.6, RT=.34;                            // tent roof: height and radius at its tip
const PV=3.15, PE=5.8, PG=1.5;                   // guard house: half size, eave, top of the granite foot
const PL=3.75;                                   // plinth half size
const PRE=3.95, PRT=1.98, PRH=1.75;              // guard house roof: half size at the eave and at the tower, rise
const LV=[7.3,10.0,12.7,15.4,18.1,SH];           // belts of the log frame
const CORE=.88;                                  // boarded stair shaft half size
const TOP=RY+.6+7.2;                             // mast top
const fr=y=>1.92-.42*y/SH;                       // half spread of the log frame at height y
const SHG=[[126,112,92],[112,99,81],[140,125,102],[99,87,72],[132,114,90]], OLD=[[150,124,92],[136,112,82],[164,136,100],[124,102,76]];
const CHAR=[[44,38,34],[58,48,42],[36,32,30],[70,56,46]], LGHT=[[206,170,116],[190,152,100],[218,184,130]];
const WX=[-1.95,1.95].map(s=>[s,3.75]), WZ=[-1.45,1.45].map(s=>[s,3.75]), WW=1.15, WHT=1.55, DR=[-.72,.72];
const CORN=[[1,1],[1,-1],[-1,-1],[-1,1]];
const kit=H=>H.ruKit||(H.ruKit=RU(H));
// the cab overhang would black the frame out in the kit's contact shade, so its logs take a softer one
const SHM=H=>H.m._rshaft||(H.m._rshaft=H.m.W(0xffffff,{vc:1,gain:1.3,amt:.45,occ:.3}));

// ---------- small geometry helpers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const mix=(A,B,t)=>A.map((e,k)=>e+(B[k]-e)*t);
// one lapped panel between four corners, lifted off along its outward normal, with thin edges
function pan(H,L,C,r,off,q,k=.04){ const {THREE}=H; const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.02)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(e=>(F[i][e]+F[j][e])/2-c[e])); } L.push([geo(THREE,p),q]); }
// octagon vertex: flat faces to +X, +Z, -X, -Z; the diagonal faces the camera
const OV=(i,r,y)=>{ const a=Math.PI/8+i*Math.PI/4; return [r*Math.cos(a),y,r*Math.sin(a)]; };
const o8=r=>[0,1,2,3,4,5,6,7].map(i=>{ const p=OV(i,r,0); return [p[0],p[2]]; });
// the two roofs as rings of eave points and top points
const ROOF={ cab:()=>({E:[0,1,2,3,4,5,6,7].map(i=>OV(i,RR,RY)),T:[0,1,2,3,4,5,6,7].map(i=>OV(i,RT,RY+RH)),th:.52,w:.46}), house:()=>{ const s=[[1,1],[-1,1],[-1,-1],[1,-1]]; return {E:s.map(([a,b])=>[a*PRE,PE-.1,b*PRE]),T:s.map(([a,b])=>[a*PRT,PE-.1+PRH,b*PRT]),th:.52,w:.52}; } };
// wooden shingles in lapped courses. on(i,v) = side i covered at share v of the slope
function shingles(H,{E,T,th,w},{on=()=>1,cols=SHG}={}){ const {m,frustum,mesh,shade,pick,bg}=H, n=E.length, L=[], y0=E[0][1], y1=T[0][1];
  if(on===1||!on.part) frustum(E.map(p=>[p[0]*.985,p[2]*.985]),T.map(p=>[p[0]*.97,p[2]*.97]),y0-.02,y1-.03,m.black);
  for(let i=0;i<n;i++){ const j=(i+1)%n, sl=Math.hypot(...mix(E[i],E[j],.5).map((v,k)=>v-mix(T[i],T[j],.5)[k])), rows=Math.round(sl/th), mid=mix(E[i],E[j],.5), out=[mid[0],Math.hypot(mid[0],mid[2])*1.0,mid[2]];
    for(let r=0;r<rows;r++){ const v0=r/rows, v1=Math.min(1,(r+1.12)/rows); if(!on(i,(v0+v1)/2)) continue; const A0=mix(E[i],T[i],v0),B0=mix(E[j],T[j],v0),A1=mix(E[i],T[i],v1),B1=mix(E[j],T[j],v1), len=Math.hypot(B0[0]-A0[0],B0[2]-A0[2]), k=Math.max(1,Math.round(len/w));
      for(let q=-(r%2);q<k;q++){ const a=Math.max(0,(q+(r%2)/2)/k),b=Math.min(1,(q+1+(r%2)/2)/k); if(b-a<.1/k) continue; const lo=.13+H.R()*.03, C=[mix(A0,B0,a),mix(A0,B0,b),mix(A1,B1,b),mix(A1,B1,a)]; C[0]=[C[0][0],C[0][1]+lo,C[0][2]]; C[1]=[C[1][0],C[1][1]+lo,C[1][2]]; pan(H,L,C,out,.05,shade(pick(cols),.24),.035); } } }
  // hip boards
  for(let i=0;i<n;i++) if(on(i,.5)||on((i+n-1)%n,.5)) for(let k=0;k<4;k++){ const a=mix(E[i],T[i],k/4),b=mix(E[i],T[i],(k+.97)/4); L.push([bg([a[0],a[1]+.14,a[2]],[b[0],b[1]+.14,b[2]],.1,.09,5),shade(cols[1],.12)]); }
  mesh(L); }
// eave: closed soffit, dark fascia, thin team strip, carved white teeth hanging under it
function eave(H,{E},{sides=null,team=1,teeth=.46}={}){ const {m,frustum,mesh,add,shade,at,GEO}=H, n=E.length, L=[],T=[],y=E[0][1]; frustum(E.map(p=>[p[0]*.97,p[2]*.97]),E.map(p=>[p[0]*.985,p[2]*.985]),y-.2,y,m.dark);
  for(let i=0;i<n;i++){ if(sides&&!sides.includes(i)) continue; const A=E[i],B=E[(i+1)%n],dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz),t=Math.atan2(-dz,dx),nx=dz/len*-1,nz=dx/len, s=(A[0]+B[0])*nx+(A[2]+B[2])*nz>0?1:-1, P=(f,d,yy)=>[A[0]+dx*f+nx*s*d,yy,A[2]+dz*f+nz*s*d];
    L.push([at(GEO(len,.42,.1),...P(.5,-.02,y-.1),0,t,0),[30,30,30]],[at(GEO(len+.04,.12,.16),...P(.5,.02,y-.32),0,t,0),shade([236,233,224],.05)]); const k=Math.max(1,Math.round(len/1.05)); if(team) for(let q=0;q<k;q++) T.push(at(GEO(len/k-.1,.26,.1),...P((q+.5)/k,.06,y-.1),0,t,0));
    const z=Math.max(2,Math.round(len/teeth)); for(let q=0;q<z;q++) L.push([at(GEO(len/z*.62,len/z*.62,.09),...P((q+.5)/z,.0,y-.42),0,t,PI4),shade([236,233,224],.07)]); }
  mesh(L); if(T.length) add(H.merge(T),m.team); }
const PI4=Math.PI/4;
// bare rafters, battens and eave beam
function rafters(H,{E,T},{cols=null,drop=0,skip=()=>0,step=1.2}={}){ const {mesh,shade,pick,bg}=H, C=kit(H), L=[], n=E.length, q=()=>shade(pick(cols||C.WOOD),.22), dn=(p,k)=>[p[0],p[1]-drop*k,p[2]];
  for(let i=0;i<n;i++){ const j=(i+1)%n; if(skip(i)) continue; L.push([bg(E[i],E[j],.1,.1,5),q()],[bg(E[i],dn(T[i],1),.1,.08,5),q()],[bg(dn(T[i],1),dn(T[j],1),.08,.08,5),q()]); const k=Math.max(1,Math.round(Math.hypot(E[i][0]-E[j][0],E[i][2]-E[j][2])/step)); for(let a=1;a<k;a++) L.push([bg(mix(E[i],E[j],a/k),dn(mix(T[i],T[j],a/k),1),.07,.06,4),q()]); for(let b=1;b<4;b++) L.push([bg(mix(E[i],dn(T[i],1),b/4),mix(E[j],dn(T[j],1),b/4),.055,.055,4),q()]); }
  mesh(L); }

// ---------- parts ----------
// four splayed corner logs with belts and crossed braces, up to `top`
function frame(H,top,{cols=null,core=1,lad=1,bays=9,cut=()=>9e9}={}){ const {m,bg,mesh,shade,pick,face,add,cy,bx}=H, C=kit(H), L=[], q=()=>shade(pick(cols||C.LOG),.2), P=(k,y)=>[CORN[k][0]*fr(y),y,CORN[k][1]*fr(y)];
  for(let k=0;k<4;k++){ const t=Math.min(top,cut(k)), ys=[.35,...LV.filter(y=>y<t),t]; for(let i=0;i<ys.length-1;i++) L.push([bg(P(k,ys[i]),P(k,ys[i+1]-.03),.27,.26,9),q()],[bg(P(k,ys[i+1]-.28),P(k,ys[i+1]-.04),.31,.31,9),shade([62,66,68],.1)]); }
  for(let i=0;i<LV.length;i++){ const y=LV[i]; for(let s=0;s<4;s++){ const a=s,b=(s+1)%4, lim=Math.min(top,cut(a),cut(b)); if(y>lim+.05) continue; const A=P(a,y-.2),B=P(b,y-.2), e=[A[0]-B[0],0,A[2]-B[2]].map(v=>v/(2*fr(y))*.42); L.push([bg([A[0]+e[0],A[1],A[2]+e[2]],[B[0]-e[0],B[1],B[2]-e[2]],.17,.17,8),q()]); if(i<LV.length-1&&i<bays&&LV[i+1]<=lim+.05){ const y1=LV[i+1]-.45; L.push([bg(P(a,y+.1),P(b,y1),.115,.105,6),q()],[bg(P(b,y+.1),P(a,y1),.115,.105,6),q()]); } } }
  if(core){ const t=typeof core==='number'&&core>1?core:top, F=[face('x',CORE),face('z',CORE)], bc=cols?CHAR:OLD; bx(-CORE,CORE,PE,t,-CORE,CORE,m.black); [...F,C.flip(face('x',-CORE)),C.flip(face('z',-CORE))].forEach((f,i)=>{ for(let y=PE;y<t-.2;y+=2.7) C.boards(f,-CORE,CORE,y+.02,Math.min(t,y+2.68),{cols:bc,vert:1,w:.36}); });
    if(!cols){ const W=[],G=[]; [8.7,14.1,19.4].forEach(y=>{ if(y>t-1) return; F.forEach(f=>{ f.bb(W,-.42,.42,y-.6,y+.6,.1,.24,[236,233,224]); [-1,1].forEach(s=>f.bb(G,s>0?.03:-.32,s>0?.32:-.03,y-.5,y+.5,.24,.28,shade(pick(H.GLASS),.3))); }); }); mesh(W); mesh(G,m.pane); } }
  if(lad){ const t=Math.min(top,20.4), x=y=>fr(y)+.42; [-.3,.3].forEach(z=>{ for(let y=PE+1.4;y<t;y+=2.7) L.push([bg([x(y),y,z],[x(Math.min(t,y+2.7)),Math.min(t,y+2.7),z],.06,.06,5),q()]); }); for(let y=PE+1.7;y<t;y+=.45) L.push([bg([x(y),y,-.36],[x(y),y,.36],.045,.045,4),q()]); }
  mesh(L,cols?m.any:SHM(H)); }
// log guard house up to height h
function house(H,h,{win=1,door=1,sides=[0,1,2,3]}={}){ const {m,bx,face,mesh,shade}=H, C=kit(H), X=face('x',PV),Z=face('z',PV),bk=[C.flip(face('x',-PV)),C.flip(face('z',-PV))], hx=[...C.holes(WX,WW,WHT),[DR[0],DR[1],.35,3.1]], hz=C.holes(WZ,WW,WHT);
  bx(-PV,PV,.35,h,-PV,PV,m.slab); C.rustic(X,-PV-.1,PV+.1,.36,PG,{h:.56,len:1.3,d1:.24,holes:hx}); C.rustic(Z,-PV-.1,PV+.1,.36,PG,{h:.56,len:1.3,d1:.24}); bk.forEach(F=>C.rustic(F,-PV-.1,PV+.1,.36,PG,{h:.56,len:1.3,d1:.24}));
  C.logs(X,-PV,PV,PG,h,{holes:hx,r:.23}); C.logs(Z,-PV,PV,PG,h,{holes:hz,r:.23}); bk.forEach(F=>C.logs(F,-PV,PV,PG,h,{r:.23})); CORN.forEach(([a,b])=>C.logcorner(a*PV,b*PV,PG,h,a,b,{r:.23,o:.42}));
  if(win){ C.windows(X,WX,WW,WHT,{style:'carved',k:.72,warm:.15}); C.windows(Z,WZ,WW,WHT,{style:'carved',k:.72,warm:.15}); } else if(h>4.6){ WX.forEach(([s,y])=>X.bx(s-WW/2,s+WW/2,y-WHT/2,y+WHT/2,0,.05,m.black)); WZ.forEach(([s,y])=>Z.bx(s-WW/2,s+WW/2,y-WHT/2,y+WHT/2,0,.05,m.black)); }
  X.bx(DR[0],DR[1],.36,Math.min(h,3.1),0,.04,m.black); if(door) C.doors(X,0,1.3,2.55,{y0:.4,q:[84,120,104],n:1}); }
// plinth of granite flags
function plinth(H){ const {m,bx,bb,mesh,shade}=H, C=kit(H), L=[]; bx(-PL,PL,0,.35,-PL,PL,m.slab); for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,-PL+i*PL*.4+.04,-PL+(i+1)*PL*.4-.04,.3,.4,-PL+j*PL*.4+.04,-PL+(j+1)*PL*.4-.04,shade(H.pick(C.GRANITE),.15)); mesh(L); }
// raking struts from the head of the frame to the balcony, joists and the boarded deck
function deck(H,{cols=null,boards=1,sides=[0,1,2,3,4,5,6,7]}={}){ const {m,bg,mesh,shade,pick,frustum}=H, C=kit(H), L=[], q=()=>shade(pick(cols||C.LOG),.2);
  for(let i=0;i<8;i++){ if(!sides.includes(i)) continue; const p=OV(i,BR-.35,KY-.1), k=CORN.reduce((b,c)=>Math.hypot(c[0]*2-p[0],c[1]*2-p[2])<Math.hypot(b[0]*2-p[0],b[1]*2-p[2])?c:b); const f=fr(SH-2.2); L.push([bg([k[0]*f,SH-2.2,k[1]*f],p,.16,.15,7),q()],[bg(OV(i,BR-.3,KY-.08),OV((i+1)%8,BR-.3,KY-.08),.15,.15,7),q()]); }
  [-1,1].forEach(s=>{ L.push([bg([-3.5,KY-.32,s*fr(SH)],[3.5,KY-.32,s*fr(SH)],.17,.17,8),q()],[bg([s*fr(SH),KY-.62,-3.3],[s*fr(SH),KY-.62,3.3],.17,.17,8),q()]); }); CORN.forEach(([a,b])=>L.push([bg([a*fr(SH),SH-.05,b*fr(SH)],[a*fr(SH),KY,b*fr(SH)],.26,.26,9),q()]));
  frustum(o8(1.3),o8(1.3),SH-.1,KY,m.black);
  if(boards){ if(sides.length===8) frustum(o8(BR),o8(BR),KY,CY,m.dark); const D=[]; for(let i=0;i<8;i++){ if(!sides.includes(i)) continue; const j=(i+1)%8,mid=OV(i+.5,1,0); for(let k=0;k<3;k++){ const r0=CR0+.02+k*(BR-CR0)/3,r1=r0+(BR-CR0)/3; for(let u=0;u<2;u++) pan(H,D,[mix(OV(i,r0,CY),OV(j,r0,CY),u/2),mix(OV(i,r0,CY),OV(j,r0,CY),(u+1)/2),mix(OV(i,r1,CY),OV(j,r1,CY),(u+1)/2),mix(OV(i,r1,CY),OV(j,r1,CY),u/2)],[0,1,0],.06,shade(pick(cols||OLD),.2),.03); } for(let u=0;u<3;u++) pan(H,D,[mix(OV(i,BR,KY-.05),OV(j,BR,KY-.05),u/3),mix(OV(i,BR,KY-.05),OV(j,BR,KY-.05),(u+1)/3),mix(OV(i,BR,CY+.05),OV(j,BR,CY+.05),(u+1)/3),mix(OV(i,BR,CY+.05),OV(j,BR,CY+.05),u/3)],[mid[0],0,mid[2]],.08,shade(pick(cols||C.LOG),.15),.02); } mesh(D); }
  mesh(L,cols?m.any:SHM(H)); }
function rails(H,sides,cols){ const {bg,mesh,shade,pick}=H, C=kit(H), L=[], W=[236,233,224]; sides.forEach(i=>{ const A=OV(i,BR-.12,CY),B=OV((i+1)%8,BR-.12,CY),up=(p,h)=>[p[0],p[1]+h,p[2]], q=()=>shade(pick(cols||C.LOG),.15); [0,.5].forEach(f=>{ const p=mix(A,B,f); L.push([bg(p,up(p,1.15),.075,.075,6),cols?q():W]); }); L.push([bg(up(A,1.15),up(B,1.15),.075,.075,6),cols?q():W],[bg(up(A,.2),up(B,.2),.05,.05,5),q()]); [0,.5].forEach(f=>{ const a=mix(A,B,f),b=mix(A,B,f+.5); L.push([bg(up(a,.2),up(b,1.1),.045,.045,4),q()],[bg(up(b,.2),up(a,1.1),.045,.045,4),q()]); }); }); mesh(L); }
// the cab: log posts, painted boards below, white-framed glass above
const cv=(i,f)=>OV(i,CR0+(CR1-CR0)*f,CY+CH*f), F0=1.15/CH, F1=.9;
function cab(H,{glass=[0,1,2,3,4,5,6,7],sill=[0,1,2,3,4,5,6,7],fresh=0}={}){ const {m,bg,mesh,shade,pick,frustum,R}=H, C=kit(H), S=[],G=[],L=[],W=[236,233,224]; frustum(o8(CR0-.12),o8(CR1-.12),CY,RY,m.black);
  for(let i=0;i<8;i++){ const j=(i+1)%8,mid=OV(i+.5,1,0),out=[mid[0],0,mid[2]]; L.push([bg(cv(i,0),cv(i,1),.2,.19,8),shade(pick(fresh?LGHT:C.LOG),.15)]);
    if(sill.includes(i)) for(let u=0;u<6;u++) pan(H,S,[mix(cv(i,0),cv(j,0),u/6),mix(cv(i,0),cv(j,0),(u+1)/6),mix(cv(i,F0),cv(j,F0),(u+1)/6),mix(cv(i,F0),cv(j,F0),u/6)],out,.1+(u%2)*.05,shade(pick(C.GREENB),.18),.05);
    if(sill.includes(i)) for(let u=0;u<3;u++) pan(H,S,[mix(cv(i,F1),cv(j,F1),u/3),mix(cv(i,F1),cv(j,F1),(u+1)/3),mix(cv(i,1),cv(j,1),(u+1)/3),mix(cv(i,1),cv(j,1),u/3)],out,.12,shade(pick(C.GREENB),.15),.03);
    if(glass.includes(i)){ for(let a=0;a<2;a++) for(let b=0;b<2;b++){ const g=(u,v)=>mix(cv(i,F0+(F1-F0)*v),cv(j,F0+(F1-F0)*v),u), u0=.1+a*.42,u1=u0+.38,w0=.06+b*.46,w1=w0+.42; pan(H,G,[g(u0,w0),g(u1,w0),g(u1,w1),g(u0,w1)],out,.05,shade(pick(R()<.12?H.WARM:H.GLASS),.35),.03); }
      const e=(u,v)=>{ const p=mix(cv(i,F0+(F1-F0)*v),cv(j,F0+(F1-F0)*v),u); return [p[0]+mid[0]*.1,p[1],p[2]+mid[2]*.1]; }; [[.08,0,.08,1],[.92,0,.92,1],[.5,0,.5,1],[.06,.02,.94,.02],[.06,.98,.94,.98],[.08,.5,.92,.5]].forEach(([a,b,c,d],k)=>L.push([bg(e(a,b),e(c,d),k===2||k===5?.05:.09,k===2||k===5?.05:.09,4),W])); }
    L.push([bg(cv(i,1),cv(j,1),.17,.17,7),shade(pick(fresh?LGHT:C.LOG),.15)]); }
  mesh(S); mesh(G,m.pane); mesh(L); }
const debris=(H,n,x,y,z,sx,sz,h)=>{ const {mesh,at,GEO,shade,pick,R,J}=H,L=[]; for(let i=0;i<n;i++) L.push([at(GEO(1+R()*1.6,.1,.3+R()*.2),x+J(sx),y+R()*h,z+J(sz),J(.5),R()*3,J(.5)),shade(pick([...CHAR,...SHG.map(q=>q.map(v=>v*.6))]),.3)]); mesh(L); };
// charred logs thrown on a heap; every log rests at or above the ground
const loglay=(H,A)=>{ const {mesh,bg,shade,pick}=H,L=[]; A.forEach(([a,b,r=.24])=>L.push([bg(a,b,r,r*.92,8),shade(pick([...CHAR,[96,70,48]]),.25)],[bg(b,mix(b,a,-.015),r*.8,r*.8,8),[120,92,62]])); mesh(L); };

registerBuilding({ id:'ru-lookout', name:'Russian observation tower', role:'Long-range spotting · 1 × 1 tile', dist:66, ty:16.5, seed:361,
// the red obstruction light on top of the mast flashes: on for half a second in every two
anim:{ frames:8, fps:4, run(root,t){ const b=root.getObjectByName('beacon'); if(b) b.visible=t<.25; } },

build(H){
  const {THREE,m,add,mesh,bb,bg,at,cy,GEO,lattice,PI,tufts,dishAt,flag,face,shade}=H, C=kit(H), DK=[52,60,66];
  plinth(H); house(H,PE-.2); { const r=ROOF.house(); eave(H,r); shingles(H,r); }
  { const X=face('x',PV),L=[]; for(let k=0;k<4;k++) X.bb(L,-1.0+k*.5+.02,-.52+k*.5,3.3,3.42,.1,.95,shade(SHG[k%3],.1)); X.bb(L,-1.05,1.05,3.18,3.3,.8,.95,[236,233,224]); [-.95,.95].forEach(s=>X.bb(L,s-.07,s+.07,2.6,3.3,.1,.8,[236,233,224])); mesh(L); C.chimney(-2.6,-2.6,PE,PE+2.9,{w:.8,d:.8}); }
  frame(H,SH); deck(H); rails(H,[0,1,2,3,4,5,6,7]); cab(H); { const r=ROOF.cab(); eave(H,r); shingles(H,r); }
  // mast on the tip of the tent roof: lattice, team sleeve, red light, small dish and yagi, a little flag
  { const M=[],b0=RY+RH; M.push([at(cy(.42,.6,.5,8),0,b0+.1,0),[92,98,100]]); lattice(M,[0,b0+.2,0],[0,TOP,0],[1,0,0],[0,0,1],.28,[214,218,218],.07); M.push([bg([0,TOP,0],[0,TOP+1.4,0],.05,.03,4),[210,214,214]]); for(let k=0;k<5;k++) M.push([bg([(k-2)*.35,TOP-.4,-.4],[(k-2)*.35,TOP-.4,.4],.03,.03,4),DK]); M.push([bg([-.8,TOP-.4,0],[.8,TOP-.4,0],.04,.04,4),DK]); mesh(M);
    add(cy(.34,.34,.7,12),m.team,0,TOP-1.4,0); { const b=H.group(0,0,0); b.name='beacon'; b.add(mesh([[at(new THREE.SphereGeometry(.18,8,6),0,TOP+1.45,0),[240,60,40]]],m.sign)); }
    dishAt(.25,b0+1.5,.25,.55,PI/4,1.2); }
  // balcony optics: the stabilised camera ball on the sunny corner, the big binoculars on the shaded face
  { const L=[],Gp=[]; const p=OV(7.5,BR-.45,CY); bb(L,p[0]-.3,p[0]+.3,CY,CY+.9,p[2]-.3,p[2]+.3,[96,108,84]); L.push([at(cy(.14,.14,.5,8),p[0],CY+1.15,p[2]),DK]); bb(L,p[0]-.42,p[0]+.42,CY+1.35,CY+1.5,p[2]-.3,p[2]+.3,DK); [-.38,.38].forEach(o=>bb(L,p[0]-.08,p[0]+.08,CY+1.35,CY+2.05,p[2]+o-.05,p[2]+o+.05,DK)); L.push([at(new THREE.SphereGeometry(.46,12,10),p[0],CY+1.9,p[2]),[104,116,92]]); Gp.push([at(cy(.2,.2,.12,10),p[0]+.4,CY+1.9,p[2],0,0,PI/2),[40,70,80]]);
    const q=OV(1.5,BR-.5,CY); L.push([at(cy(.1,.16,1.05,8),q[0],CY+.52,q[2]),DK]); [-.17,.17].forEach(o=>{ L.push([at(cy(.15,.15,1.1,10),q[0]+o*.7,CY+1.35,q[2]+.1,PI/2,0,0),[82,94,72]],[at(cy(.2,.2,.16,10),q[0]+o*.7,CY+1.35,q[2]+.62,PI/2,0,0),[30,32,34]]); }); mesh(L); mesh(Gp,m.sign); }
  flag(2.35,-1.55,2.6,RY+1.0,.42);
  tufts([[-PL+.6,-PL+.3,.6],[-1.6,PL-.2,.6],[PL-.2,-2.6,.6]]);
},

// 1: granite foot laid, first log courses and the four corner logs started, logs and boards stacked
build1(H){ const {bg,mesh,bb,shade,pick,siteboard}=H, C=kit(H), L=[]; plinth(H); house(H,2.5,{win:0,door:0}); frame(H,5.2,{core:0,lad:0});
  for(let k=0;k<5;k++) bb(L,-3.5,-.6,2.55+k*.13,2.65+k*.13,-2.6,-1.5,shade(LGHT[k%3],.15)); mesh(L); siteboard(PL-.03,2.3,.35); },

// 2: guard house walls up and raftered, the log frame topped out, balcony joists, cab posts and the bare rafters of the tent roof
build2(H){ const {siteboard,bg,mesh,shade,pick}=H, C=kit(H), L=[]; plinth(H); house(H,PE-.2,{win:0,door:0}); rafters(H,ROOF.house()); frame(H,SH,{core:12.7}); deck(H,{boards:0}); rafters(H,ROOF.cab(),{step:1.7});
  for(let i=0;i<8;i++) L.push([bg([...cv(i,0)].map((v,k)=>k===1?KY:v),cv(i,1),.17,.17,7),shade(pick(C.WOOD),.2)],[bg(cv(i,F0),cv((i+1)%8,F0),.09,.09,5),shade(pick(C.WOOD),.2)],[bg(cv(i,1),cv((i+1)%8,1),.13,.13,6),shade(pick(C.WOOD),.2)]); mesh(L); siteboard(PL-.03,2.3,.35); },

// 3: guard house roofed, stair shaft boarded, cab half glazed, shingles laid on the far half of the tent roof, no mast
build3(H){ const {siteboard,face,scaffold,GEO}=H, C=kit(H); plinth(H); house(H,PE-.2,{door:0}); { const r=ROOF.house(); eave(H,r,{team:0}); shingles(H,r); }
  frame(H,SH); deck(H); rails(H,[3,4,5,6]); cab(H,{glass:[2,3,4,5],sill:[1,2,3,4,5,6],fresh:1}); const r=ROOF.cab(), on=(i,v)=>v<({0:.15,1:.45,7:0}[i]??2); on.part=1; rafters(H,r,{step:1.7}); shingles(H,r,{on}); eave(H,r,{sides:[1,2,3,4,5,6],team:0});
  siteboard(PL-.03,2.3,.35); },

// 1: hit: tent roof burnt to its rafters and slumped, cab gutted, the frame charred with a corner shot away, guard house walls ragged
destroyed1(H){ const {m,bx,bb,bg,mesh,at,GEO,add,shade,pick,scorch,rubble,face,frustum,R,J}=H, C=kit(H); scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark);
  const X=face('x',PV-.1),Z=face('z',PV-.1),hx=[...C.holes(WX,WW,WHT),[DR[0],DR[1],.35,3.1]],hz=C.holes(WZ,WW,WHT); C.rustic(X,-PV,PV,.36,PG,{h:.56,len:1.3,holes:hx,cols:C.burn(C.GRANITE)}); C.rustic(Z,-PV,PV,.36,PG,{h:.56,len:1.3,cols:C.burn(C.GRANITE)});
  C.brokenlogs(X,-PV,PV,s=>4.9-Math.abs(s+1)*.5,{y0:PG,holes:hx}); C.brokenlogs(Z,-PV,PV,s=>5.4-Math.abs(s-1)*.7,{y0:PG,holes:hz}); C.brokenlogs(C.flip(face('x',-PV+.1)),-PV,PV,s=>4.6,{y0:.4}); C.brokenlogs(C.flip(face('z',-PV+.1)),-PV,PV,s=>5.0-Math.max(0,s)*.5,{y0:.4});
  { const L=[]; WX.forEach(([s,y])=>[[s-WW/2-.1,s-WW/2,y-.8,y+.8],[s+WW/2,s+WW/2+.1,y-.8,y+.5]].forEach(a=>X.bb(L,...a,0,.3,[150,146,138]))); WZ.forEach(([s,y])=>[[s-WW/2-.1,s-WW/2,y-.8,y+.8],[s-WW/2,s+WW/2,y+.76,y+.9],[s+WW/2,s+WW/2+.1,y-.8,y+.8]].forEach(a=>Z.bb(L,...a,0,.3,[150,146,138]))); mesh(L); }
  frame(H,SH,{cols:[...CHAR,[92,68,48],[108,80,54]],core:17.5,cut:k=>k===1?16.5:99,lad:0}); deck(H,{cols:CHAR,sides:[1,2,3,4,5,6]});
  { const L=[],B=[]; for(let i=1;i<8;i++){ const h=[0,.75,1,1,.9,1,.6,.3][i]; L.push([bg(cv(i,0),cv(i,h),.19,.16,7),shade(pick(CHAR),.2)]); const mid=OV(i+.5,1,0); if(i<6) for(let u=0;u<6;u++){ const f=F0*(.5+R()*.6); pan(H,B,[mix(cv(i,0),cv(i+1,0),u/6),mix(cv(i,0),cv(i+1,0),(u+1)/6),mix(cv(i,f),cv(i+1,f),(u+1)/6),mix(cv(i,f),cv(i+1,f),u/6)],[mid[0],0,mid[2]],.1,shade(pick([[58,70,56],[48,44,40],[70,84,68]]),.2),.05); } } mesh(L); mesh(B); }
  // the burnt roof has dropped onto the back posts
  { const r=ROOF.cab(), sk=p=>[p[0]*.94,p[1]-.5+(p[0]+p[2])*-.12,p[2]*.94]; const q={...r,E:r.E.map(sk),T:r.T.map(sk)}; rafters(H,q,{cols:CHAR,drop:1.3,skip:i=>i===7||i===0}); const on=(i,v)=>(i>=2&&i<=5)&&v<[.0,0,.3,.55,.7,.35][i]; on.part=1; const t={...q,T:q.T.map(p=>[p[0],p[1]-1.3,p[2]])}; shingles(H,t,{on,cols:SHG.map(c=>c.map(v=>v*.5+8))}); }
  { const a=OV(2,BR+.02,KY+.2),b=OV(3,BR+.02,KY+.2),p=mix(a,b,.35),t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]); add(at(GEO(1.3,.28,.12),p[0],p[1],p[2]+.08,0,t,0),m.team); }
  debris(H,26,0,CY+.1,0,5,5,.4); rubble(-PL+.3,PL-.3,-PL+.3,PL-.3,1.6,60,{ember:.12}); debris(H,30,0,.6,0,5.6,5.6,1.2);
},

// 2: a low heap of charred logs, stubs of the guard house on its granite foot, the crushed tent roof frame on top, no team colour
destroyed2(H){ const {m,bx,scorch,rubble,face}=H, C=kit(H); scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark); const g=C.burn(C.GRANITE);
  [face('x',PV-.1),face('z',PV-.1),C.flip(face('x',-PV+.1)),C.flip(face('z',-PV+.1))].forEach((F,i)=>{ C.rustic(F,-PV,PV,.36,PG-.4*(i%2),{h:.56,len:1.3,cols:g}); C.brokenlogs(F,-PV,PV,s=>[1.5,2.0,2.8,2.6][i]+Math.sin(s*2+i)*.7,{y0:PG-.4*(i%2),rough:.25}); });
  rubble(-PL+.2,PL-.2,-PL+.2,PL-.2,2.2,110,{ember:.05});
  loglay(H,[[[-1.9,.5,-1.9],[-1.7,4.6,-1.75],.27],[[-1.9,.5,1.9],[-1.8,3.0,1.8],.27],[[-3.3,1.0,2.4],[3.0,2.6,-1.4]],[[-2.8,2.4,-2.6],[2.9,1.2,2.4]],[[-.6,.9,3.3],[2.8,2.2,-2.8]],[[-3.2,1.6,-.4],[1.4,2.9,1.2]],[[2.2,.6,3.4],[-2.4,1.5,3.2]],[[3.4,.6,-2.8],[3.0,1.5,2.6]]]);
  { const r=ROOF.cab(), sk=p=>{ const x=p[0]*.62,y=p[1]-RY,z=p[2]*.62; return [x+.5,2.2+y*.42+x*.22-z*.1,z+.3]; }; rafters(H,{E:r.E.map(sk),T:r.T.map(sk)},{cols:CHAR,skip:i=>i===1}); }
  debris(H,70,0,1.0,0,5.8,5.8,1.5);
}});
}
