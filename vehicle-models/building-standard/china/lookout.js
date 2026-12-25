// Chinese observation tower (cn-lookout), 1 × 1 tile: the same plan as `lookout`. Kept: slender round shaft on a small square guard room, caged
// ladder with landings, corbel, eight-sided cab whose glass leans out, balcony with camera ball and binoculars, radome, and the lattice mast with
// its flashing light (named part `beacon`, same motion). Chinese: a green tiled eave with upturned corners round the cab roof and round the guard
// room roof, cream stone shaft with red ring beams and the board 哨塔 (watch tower), bracket blocks under the balcony, red rails and window frames,
// grey brick guard room with red doors, red and white mast, solar water heater.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const SR0=1.95, SR1=1.55, SH=21;                 // shaft: radius at foot and head, top of shaft
const KY=23.0;                                   // corbel top = cab floor slab underside
const CY=23.35, CH=4.2, CR0=2.95, CR1=3.5;       // cab: floor, wall height, radius at sill and head (glass leans out)
const RY=CY+CH, RR=3.85, BR=4.15;                 // roof slab underside, roof radius, balcony radius
const PV=3.35, PE=5.8;                           // base pavilion (guard room and plant): half size, roof height
const PL=3.75;                                   // plinth half size
const LA=Math.PI/4;                              // ladder side: straight at the camera
const RISER=2.55;                                // cable riser angle (shaded side)
const RD=RY+1.0;                                 // roof deck inside the tiled eave
const MAST=6.75;                                 // antenna mast height above the deck
// the two tiled eaves, shared by all states: round the cab (eight sides) and round the guard room
const CAB={y:RY-.05,h:1.0,lift:.5,tw:.62,th:.62,rs:.8,wt:.62,tip:.7}, EO=4.18, EI=2.85;
const ROOF=C=>({x0:-PV,x1:PV,z0:-PV,z1:PV,y:PE-.4,h:.95,run:.85,over:.5,lift:.5,flare:.05,kind:'skirt',cols:C.GREEN_TILE,tw:.66,th:.62,rs:.6});

// ---------- small geometry helpers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
// one lapped panel between four corners, lifted off along its outward normal, with thin edges
function pan(H,L,C,r,off,q,k=.04){ const {THREE}=H; const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.02)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(e=>(F[i][e]+F[j][e])/2-c[e])); } L.push([geo(THREE,p),q]); }
// a quad face covered with staggered panels; skip(u,v) leaves holes
function grid(H,L,C,nu,nv,r,cols,{off=.12,stag=1,skip=null,k=.035,sh=.2}={}){ const P=(u,v)=>[0,1,2].map(i=>(C[0][i]*(1-u)+C[1][i]*u)*(1-v)+(C[3][i]*(1-u)+C[2][i]*u)*v);
  for(let j=0;j<nv;j++){ const s=stag&&j%2?.5:0,v0=j/nv,v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const u0=Math.max(0,(i+s)/nu),u1=Math.min(1,(i+1+s)/nu); if(u1-u0<.2/nu) continue; if(skip&&skip((u0+u1)/2,(v0+v1)/2)) continue; pan(H,L,[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],r,off+H.R()*.04,H.shade(H.pick(cols),sh),k); } } }
// octagon vertex: flat faces to +X, +Z, -X, -Z; the diagonal faces the camera
const OA=i=>Math.PI/8+i*Math.PI/4, OV=(i,r,y)=>[r*Math.cos(OA(i)),y,r*Math.sin(OA(i))];
// boxes laid along each octagon edge (bands, rails)
function ring8(H,L,r,y,h,d,seg,q,{gap=.1,faces=[0,1,2,3,4,5,6,7]}={}){ const {GEO,at,shade}=H; faces.forEach(i=>{ const A=OV(i,r,y),B=OV(i+1,r,y),dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz),t=Math.atan2(-dz,dx),n=Math.max(1,Math.round(len/seg)); for(let k=0;k<n;k++){ const f=(k+.5)/n; L.push([at(GEO(len/n-gap,h,d),A[0]+dx*f,y,A[2]+dz*f,0,t,0),Array.isArray(q[0])?shade(H.pick(q),.15):q]); } }); }
// ---------- tiled eave round any convex plan (the kit's roofs are rectangular): P0 = eave line, P1 = inner edge at the top, both [[x,z],...] ----------
// mode 'full' | 'frame' (rafters; cover(side) tells which sides are tiled) | 'burnt' (torn). round 1 = many short sides with no corner ridges.
function eave(H,C,{P0,P1,y,h,lift=.5,tw=.8,th=.8,cols=C.GREEN_TILE,band=1,mode='full',keep=.5,cover=()=>0,round=0,wt=.45,tip=1,sag=0,skip=()=>0,rs=1}){
  const {THREE,m,add,mesh,bg,shade,pick,R}=H, n=P0.length, T=[],K=[],B=[],W=[], burnt=mode==='burnt', frame=mode==='frame', TC=burnt?C.BURNTILE(cols).concat(cols.map(q=>q.map(a=>a*.8))):cols, cap=cols[2].map(v=>v*(burnt?.55:.95)), lt=cap.map(v=>Math.min(255,v*1.25)), WD=burnt?[[44,38,34],[58,48,42],[36,32,30]]:[[196,150,92],[180,134,80],[208,164,106]];
  const cx=P0.reduce((a,p)=>a+p[0],0)/n, cz=P0.reduce((a,p)=>a+p[1],0)/n;
  const Q=P0.map((A,i)=>{ const j=(i+1)%n,E=P0[j],a=P1[i],b=P1[j],L=Math.hypot(E[0]-A[0],E[1]-A[1]),e=[(E[0]-A[0])/L,(E[1]-A[1])/L]; let q=[-e[1],e[0]]; if(q[0]*(cx-A[0])+q[1]*(cz-A[1])<0) q=[-q[0],-q[1]];
    const D=(a[0]-A[0])*q[0]+(a[1]-A[1])*q[1], ha=(a[0]-A[0])*e[0]+(a[1]-A[1])*e[1], hb=(E[0]-b[0])*e[0]+(E[1]-b[1])*e[1], dc=Math.min(3,L*.45);
    const S=(s,t,dy=0,out=0)=>{ const g=round?0:Math.pow(1-Math.min(1,Math.max(0,Math.min(s-ha*t,L-hb*t-s))/dc),2)*Math.pow(1-t,1.4),k=D*t-g*.1-out; return [A[0]+e[0]*s+q[0]*k,y+h*(.55*t+.45*t*t)+lift*g-sag*t*(1+.5*Math.sin(s*1.3+i))+dy,A[1]+e[1]*s+q[1]*k]; };
    return {i,j,L,D,ha,hb,S,top:s=>Math.min(1,ha>.01?s/ha:1,hb>.01?(L-s)/hb:1)}; });
  { const p=[]; Q.forEach(({i,L,ha,hb,S})=>{ if(frame&&!cover(i)||burnt||skip(i)) return; const nu=round?1:8,nt=4,P=(u,v)=>S(ha*v+(L-ha*v-hb*v)*u,v,-.03); for(let a=0;a<nu;a++) for(let b=0;b<nt;b++){ const c=[P(a/nu,b/nt),P((a+1)/nu,b/nt),P((a+1)/nu,(b+1)/nt),P(a/nu,(b+1)/nt)]; [[0,1,2],[0,2,3],[0,2,1],[0,3,2]].forEach(f=>f.forEach(k=>p.push(...c[k]))); } });
    if(p.length){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); add(g,m.black); } }
  Q.forEach(({i,L,D,S,top,ha,hb})=>{ if(skip(i)) return; const N=Math.max(1,Math.round(L/tw)),w=L/N,rows=Math.max(1,Math.round(Math.hypot(D,h)/th)),tiled=(s,t)=>frame?cover(i):burnt?.5+.34*Math.sin(s*1.7+i*2.1)+.2*Math.sin(s*4+t*5+i)-.3*t>1-keep:1;
    for(let k=0;k<N;k++){ const s=(k+.5)*w,tm=top(s),cs=.94+R()*.12; for(let r=0;r<rows;r++){ const t0=r/rows,t1=Math.min(tm,(r+1)/rows); if(t1-t0<.1/rows) break; if(!tiled(s,(t0+t1)/2)) continue; const q=shade(pick(TC),.34).map(v=>Math.min(255,v*cs)),a=S(s,t0,.1),b=S(s,t1,.03); C.beam(T,a,b,w*.97,.09,q.map(v=>v*.62)); const c=S(s,t0,.17),d=S(s,t1,.1); T.push([bg(c,d,w*.27,w*.24,6),q]); if(!r) T.push([bg(S(s,0,.15,.08),c,w*.31,w*.31,6),q.map(v=>Math.min(255,v*1.25+8))]); } }
    const M=Math.max(1,Math.round(L/1.0)); for(let k=0;k<M;k++){ const s0=L*k/M,s1=L*(k+1)/M,sm=(s0+s1)/2; if(burnt&&!tiled(sm,.05)) continue; C.beam(W,S(s0,0),S(s1,0),.14,.3,frame?shade(pick(WD),.2):shade([70,34,27],.2),-.17); if(band&&mode==='full') C.beam(B,S(s0+(s1-s0)*.05,0,0,.13),S(s1-(s1-s0)*.05,0,0,.13),.12,.38,[1,1,1],-.17); }
    const M2=Math.max(1,Math.round(L/(frame||burnt?.9:.8))); for(let k=0;k<M2;k++){ const s=L*(k+.5)/M2,tm=top(s); if(frame||burnt){ if(burnt&&R()<.25) continue; C.beam(W,S(s,0),S(s,tm*(burnt&&R()<.3?.6:1)),.16,.2,shade(pick(WD),.25),-.14); } else if(tm>.3) C.beam(W,S(s,.03),S(s,Math.min(tm,wt+.05)),.17,.16,shade([96,44,32],.25),-.34); }
    if(frame||burnt) [.45,1].forEach(t=>C.beam(W,S(ha*t,t),S(L-hb*t,t),.18,.2,shade(pick(WD),.25),-.05));
    // corner ridge at this side's first vertex, and the ridge along the inner edge
    if(!round){ const on=!burnt||tiled(.3,.2); for(let k=0;k<4;k++){ const a=S(ha*k/4,k/4),b=S(ha*(k+1)/4,(k+1)/4); if(frame&&!cover(i)) C.beam(W,a,b,.22,.24,shade(pick(WD),.2),0); else if(on) C.beam(K,a,b,.3*rs,.3*rs,shade(cap,.18),.2); else C.beam(W,a,b,.2,.24,WD[0],-.05); }
      if(tip&&(mode==='full'||frame&&cover(i))){ const p=S(0,0,.12),b=S(ha*.25,.25,.12),l=Math.hypot(p[0]-b[0],p[2]-b[2])||1,e=[p[0]+(p[0]-b[0])/l*.32*tip,p[1]+.3*tip,p[2]+(p[2]-b[2])/l*.32*tip]; C.beam(K,p,e,.26*rs,.26*rs,lt,.06); K.push([H.at(H.GEO(.22*rs,.36*rs,.22*rs),e[0],e[1]+.16,e[2]),lt]); } }
    const a=S(ha,1),b=S(L-hb,1); if(!(frame&&!cover(i))&&!burnt){ const r=Math.max(1,Math.round((L-ha-hb)/1.1)); for(let k=0;k<r;k++){ const f=u=>a.map((v,c)=>v+(b[c]-v)*u); C.beam(K,f((k+.02)/r),f((k+.98)/r),.34*rs,.34*rs,shade(cap,.2),.12); } } });
  mesh(T.length?T:W.slice(0,1)); mesh(W); if(K.length) mesh(K); if(B.length) add(H.merge(B.map(e=>e[0])),m.team); }
const o8=(r)=>[0,1,2,3,4,5,6,7].map(i=>[OV(i,r,0)[0],OV(i,r,0)[2]]);
const shaftR=y=>SR0+(SR1-SR0)*Math.min(1,Math.max(0,y/SH));
// slip-formed shaft: rings of concrete panels, each ring a touch narrower
// the cab overhang would black the shaft out in the kit's contact shade, so its panels take a softer one
const SHM=H=>H.m._shaft||(H.m._shaft=H.m.W(0xffffff,{vc:1,gain:1.12,amt:.45,occ:.3}));
function shaft(H,y0,y1,{cols=CN(H).CREAM,core=H.m.black,ragged=null,coreTop=null}={}){ const {mesh,at,GEO,shade,pick,cy,add,PI,R}=H, L=[], n=14, e=1.5, rows=Math.ceil((y1-y0)/e-.01);
  for(let j=0;j<rows;j++){ const a=y0+j*e, b=Math.min(y1,a+e), r=shaftR((a+b)/2); for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; let top=b; if(ragged){ top=Math.min(b,ragged(t)); if(top-a<.15) continue; } L.push([at(GEO(2*r*Math.tan(PI/n)-.07,top-a-.08,.22),Math.sin(t)*r,(a+top)/2,Math.cos(t)*r,0,t,0),shade(pick(cols),.22)]); } }
  mesh(L,SHM(H)); const top=coreTop??(ragged?y0+(y1-y0)*.98:y1); add(cy(shaftR(top)-.04,SR0-.04,top-y0-.05,n),core,0,(y0+top)/2,0); }
// caged ladder up the shaft at angle a, from y0 to y1
function ladder(H,L,a,y0,y1,cage=1,q=[52,60,66]){ const {bg,at,GEO}=H, s=Math.sin(a),c=Math.cos(a), P=(y,o,side)=>{ const r=shaftR(y)+o; return [s*r+c*side,y,c*r-s*side]; };
  [-.3,.3].forEach(sd=>L.push([bg(P(y0,.32,sd),P(y1,.32,sd),.045,.045,4),q])); for(let y=y0+.35;y<y1;y+=.42) L.push([bg(P(y,.32,-.3),P(y,.32,.3),.03,.03,4),q]);
  if(cage) for(let y=y0+2.4;y<y1-.2;y+=1.05){ const pts=[-.42,-.36,0,.36,.42].map((sd,k)=>P(y,[.32,.72,1.0,.72,.32][k],sd)); for(let k=0;k<4;k++) L.push([bg(pts[k],pts[k+1],.035,.035,4),q]); }
  if(cage) [[.72,-.36],[1.0,0],[.72,.36]].forEach(([o,sd])=>L.push([bg(P(y0+2.4,o,sd),P(y1-.3,o,sd),.03,.03,4),q])); }

registerBuilding({ id:'cn-lookout', name:'Chinese Observation Tower', role:'Long-range spotting · 1 × 1 tile', dist:66, ty:16.5, seed:361,
// the red obstruction light on top of the mast flashes: on for half a second in every two
anim:{ frames:8, fps:4, run(root,t){ const b=root.getObjectByName('beacon'); if(b) b.visible=t<.25; } },

build(H){
  const {THREE,m,add,mesh,bx,bb,bg,at,cy,GEO,face,skin,flat,trim,glaze,pdoor,unit,lattice,pipe,shade,pick,PI,R,J,CLAD,CONC,STEEL,GLASS,WARM,YEL,frustum,tufts,dishAt}=H;
  const C=CN(H), RD0=C.RED[0], W=[214,220,222], DK=[52,60,66], ST=[206,198,176];
  // ---------- plinth and plant room ----------
  bx(-PL,PL,0,.35,-PL,PL,m.slab); { const L=[]; for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(L,-PL+i*PL/2+.05,-PL+(i+1)*PL/2-.05,.3,.4,-PL+j*PL/2+.05,-PL+(j+1)*PL/2-.05,shade([176,174,168],.12)); mesh(L); }
  shaft(H,.35,SH);
  { const X=face('x',PV),Z=face('z',PV), bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), DH=[-1.0,1.0,.35,3.1], WX=[1.45,2.75,2.3,4.1], WY=[-2.75,-1.45,2.3,4.1], WZ=[-2.7,2.7,2.3,4.1], BT=1.75, TP=PE-.45;
    bx(-PV,PV,.35,PE,-PV,PV,m.slab);
    [[X,[DH,WX,WY]],[Z,[WZ]],[bk(face('x',-PV)),[]],[bk(face('z',-PV)),[]]].forEach(([F,holes])=>{ C.wall(F,-PV+.05,PV-.05,.38,BT,'greybrick',{len:.9,h:.34,holes}); C.wall(F,-PV+.05,PV-.05,BT+.18,TP,'render',{tw:1.2,th:1.0,holes}); const L=[]; F.bb(L,-PV,holes[0]===DH?DH[0]-.2:PV,BT,BT+.18,0,.24,ST); if(holes[0]===DH) F.bb(L,DH[1]+.2,PV,BT,BT+.18,0,.24,ST); mesh(L); });
    C.latwin(X,WX[0],WX[1],WX[2],WX[3],{nx:2,ny:2}); C.latwin(X,WY[0],WY[1],WY[2],WY[3],{nx:2,ny:2}); C.latwin(Z,WZ[0],WZ[1],WZ[2],WZ[3],{nx:6,ny:2,warm:.2});
    const y=C.tileroof(ROOF(C)).top; C.reddoors(X,0,1.45,2.25,{y0:.4}); C.pent(X,-1.35,1.35,3.0,.72,{h:.5,tw:.5,th:.5,lift:.2,cols:C.GREEN_TILE});
    unit(-1.95,y,-1.95,1.1,.8,1.1,1); C.solarheater(2.0,y,-2.0,{w:1.0});
    const L=[],Q=[],S=[]; [[PV,PV],[PV,-PV],[-PV,PV]].forEach(([x,z])=>bb(L,x-.2,x+.2,.35,TP,z-.2,z+.2,shade(RD0,.12)));
    pipe(L,[[PV+.25,TP,-PV+.45],[PV+.25,.45,-PV+.45]],.08,W); pipe(L,[[-PV+.4,TP,PV+.25],[-PV+.4,.45,PV+.25]],.08,W);
    [WX,WY].forEach(w=>X.bb(L,w[0]-.15,w[1]+.15,w[2]-.22,w[2],0,.42,ST)); Z.bb(L,WZ[0]-.15,WZ[1]+.15,WZ[2]-.22,WZ[2],0,.42,ST);
    Z.bb(L,-3.0,-2.2,.6,1.5,0,.45,[96,108,112]); for(let k=0;k<4;k++) Z.bb(L,-2.95,-2.25,.7+k*.2,.78+k*.2,.45,.5,[60,66,70]);
    bb(L,-2.4,-1.5,y,y+.4,1.5,2.4,[150,158,164]); bb(L,-2.45,-1.45,y+.4,y+.5,1.45,2.45,DK);
    mesh(L); }
  // ---------- shaft furniture: landings, ladder, riser, aircraft lights ----------
  { const L=[],Q=[]; ladder(H,L,LA,PE+.15,SH-.4); [10.6,16.0].forEach(y=>{ const r=shaftR(y),s=Math.sin(LA),c=Math.cos(LA); for(let k=0;k<5;k++) L.push([at(GEO(1.3,.1,.2),s*(r+.65),y,c*(r+.65)+(-.4+k*.2)*0+0,0,LA,0),[150,158,164]]); bb(L,s*(r+.65)-.7,s*(r+.65)+.7,y-.05,y+.06,c*(r+.65)-.7,c*(r+.65)+.7,[132,140,146]);
      [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]].forEach(([a,b])=>L.push([bg([s*(r+.65)+a,y,c*(r+.65)+b],[s*(r+.65)+a,y+1.1,c*(r+.65)+b],.035,.035,4),RD0])); L.push([bg([s*(r+.65)+.7,y+1.1,c*(r+.65)-.7],[s*(r+.65)+.7,y+1.1,c*(r+.65)+.7],.04,.04,4),RD0],[bg([s*(r+.65)-.7,y+1.1,c*(r+.65)+.7],[s*(r+.65)+.7,y+1.1,c*(r+.65)+.7],.04,.04,4),RD0]);
      L.push([bg([s*r,y-.5,c*r],[s*(r+.65)-.4,y,c*(r+.65)-.4],.06,.06,4),DK]); });
    const s=Math.sin(RISER),c=Math.cos(RISER); for(let y=PE+.3;y<SH-.3;y+=1.5){ const r=shaftR(y); bb(L,s*(r+.12)-.12,s*(r+.12)+.12,y,y+.12,c*(r+.12)-.12,c*(r+.12)+.12,DK); } L.push([bg([s*(shaftR(PE)+.28),PE,c*(shaftR(PE)+.28)],[s*(SR1+.28),SH,c*(SR1+.28)],.13,.13,6),W],[bg([s*(shaftR(PE)+.28)+.28,PE,c*(shaftR(PE)+.28)],[s*(SR1+.28)+.28,SH,c*(SR1+.28)],.09,.09,6),[180,186,188]]);
    [12,SH-1].forEach(y=>[0,PI].forEach(t=>{ const r=shaftR(y); Q.push([at(GEO(.32,.32,.32),Math.sin(t+.6)*(r+.2),y,Math.cos(t+.6)*(r+.2)),[230,60,40]]); }));
    // narrow stair windows up the shaded side
    for(let y=PE+2.2;y<SH-2;y+=3.2){ const t=-.42,r=shaftR(y)+.12; L.push([at(GEO(.78,1.35,.16),Math.sin(t)*r,y,Math.cos(t)*r,0,t,0),RD0]); Q.push([at(GEO(.46,1.0,.1),Math.sin(t)*(r+.08),y,Math.cos(t)*(r+.08),0,t,0),shade(pick(R()<.3?WARM:GLASS),.2)]); }
    // red ring beams with pale edges mark the lifts; the name board on the sunny side
    [PE+1.6,16.9,SH-.45].forEach((y,k)=>{ const h=k===2?.7:.4; for(let i=0;i<16;i++){ const t=(i+.5)/16*2*PI,r=shaftR(y)+.12,w=2*r*Math.tan(PI/16)-.03,o=(yy,hh,d,q)=>L.push([at(GEO(w,hh,.22),Math.sin(t)*(r+d),yy,Math.cos(t)*(r+d),0,t,0),shade(q,.12)]); o(y,h,.03,k===2&&i%2?[78,100,84]:RD0); o(y+h/2+.07,.14,.06,ST); o(y-h/2-.07,.14,.06,ST); } });
    C.vsign(face('x',SR1+.2),-.2,14.9,'哨塔',{size:1.2,d:.4}); [12.7,14.3].forEach(y=>bb(L,1.0,SR1+.25,y-.1,y+.1,-.9,.5,DK));
    // stair hatch box where the ladder meets the corbel
    { const r=shaftR(SH-.3)+.6,s2=Math.sin(LA),c2=Math.cos(LA); bb(L,s2*r-.55,s2*r+.55,SH-.4,SH+.5,c2*r-.55,c2*r+.55,[150,158,164]); }
    mesh(L); mesh(Q,m.sign); }
  // ---------- corbel: octagonal concrete funnel, panelled ----------
  { const k0=SR1+.05,k1=CR0+.2,L=[]; frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,k0,0)[0],OV(i,k0,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,k1,0)[0],OV(i,k1,0)[2]]),SH,KY,m.black);
    for(let i=0;i<8;i++){ const Cq=[OV(i,k0,SH),OV(i+1,k0,SH),OV(i+1,k1,KY),OV(i,k1,KY)], mid=OV(i+.5,1,0); grid(H,L,Cq,2,2,[mid[0],0,mid[2]],C.CREAM,{off:.1}); } mesh(L,SHM(H));
    // stepped bracket blocks carry the balcony
    const Bk=[]; ring8(H,Bk,k1+.12,KY-.5,.34,.4,.62,[[78,100,84],[92,112,94]],{gap:.3}); ring8(H,Bk,k1+.32,KY-.16,.32,.7,.62,[[150,120,66],[136,42,32]],{gap:.18}); mesh(Bk); }
  // floor slab and balcony
  { frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),KY,CY,m.slab); const L=[]; ring8(H,L,BR+.06,KY+.17,.34,.16,1.1,ST);
    for(let i=0;i<8;i++){ const a=OV(i,CR0+.05,CY),b=OV(i+1,CR0+.05,CY),c2=OV(i+1,BR-.05,CY),d=OV(i,BR-.05,CY),mid=OV(i+.5,1,0); grid(H,L,[a,b,c2,d],4,1,[0,1,0],[[150,156,160],[136,142,146],[160,166,168]],{off:.06,stag:0,k:.06}); } mesh(L);
    const RL=[]; for(let i=0;i<8;i++){ const A=OV(i,BR-.12,CY),B=OV(i+1,BR-.12,CY); for(let k=0;k<3;k++){ const f=k/3,p=[A[0]+(B[0]-A[0])*f,CY,A[2]+(B[2]-A[2])*f]; RL.push([bg(p,[p[0],CY+1.15,p[2]],.04,.04,4),RD0]); } [.35,.85,1.15].forEach(h=>RL.push([bg([A[0],CY+h,A[2]],[B[0],CY+h,B[2]],.04,.04,4),RD0])); } mesh(RL); }
  // ---------- the cab: eight leaning glass faces over a dark core ----------
  { const core=k=>[0,1,2,3,4,5,6,7].map(i=>[OV(i,k,0)[0],OV(i,k,0)[2]]); frustum(core(CR0-.12),core(CR1-.12),CY,RY,m.black);
    const G=[],S=[],F=[], sill=.8, v=(i,f)=>{ const r=CR0+(CR1-CR0)*f; return OV(i,r,CY+CH*f); };
    for(let i=0;i<8;i++){ const mid=OV(i+.5,1,0),out=[mid[0],0,mid[2]],f0=sill/CH; grid(H,S,[v(i,0),v(i+1,0),v(i+1,f0),v(i,f0)],2,1,out,C.RENDER,{off:.1,stag:0});
      const lerp=(A,B,t)=>A.map((e,k)=>e+(B[k]-e)*t); for(let a=0;a<3;a++) for(let b=0;b<3;b++){ const u0=a/3+.01,u1=(a+1)/3-.01,w0=f0+(1-f0)*b/3+.015,w1=f0+(1-f0)*(b+1)/3-.015; const Cq=[lerp(v(i,w0),v(i+1,w0),u0),lerp(v(i,w0),v(i+1,w0),u1),lerp(v(i,w1),v(i+1,w1),u1),lerp(v(i,w1),v(i+1,w1),u0)]; pan(H,G,Cq,out,.05,shade(pick(R()<.08?WARM:GLASS),.35),.06); }
      F.push([bg(v(i,0),v(i,1),.15,.15,4),RD0]); [1/3,2/3].forEach(t=>{ const mA=lerp(v(i,f0),v(i+1,f0),t),mB=lerp(v(i,1),v(i+1,1),t); F.push([bg(mA,mB,.06,.06,4),RD0]); }); F.push([bg(v(i,1-.01),v(i+1,1-.01),.1,.1,4),RD0]); F.push([bg(lerp(v(i,f0),v(i,f0),0),v(i+1,f0),.1,.1,4),RD0]); }
    mesh(S,m.any); mesh(G,m.pane); mesh(F); }
  // ---------- roof: tiled eave with a team strip round a flat deck, mast, radome, dish ----------
  { frustum(o8(CR1-.05),o8(EI),RY,RD,m.deck); eave(H,C,{...CAB,P0:o8(EO),P1:o8(EI)}); const D=[]; for(let i=0;i<8;i++){ const a=OV(i,.3,RD),b=OV(i+1,.3,RD),c2=OV(i+1,EI-.2,RD),d=OV(i,EI-.2,RD); grid(H,D,[a,b,c2,d],2,2,[0,1,0],[[118,122,124],[106,110,112],[128,132,134]],{off:.06,k:.05}); } mesh(D);
    // lattice mast with a team sleeve, red light, small dish and yagi
    const M=[],top=RD+MAST; for(let k=0;k<5;k++) lattice(M,[-.6,RD+k*MAST/5,-.6],[-.6,RD+(k+1)*MAST/5,-.6],[1,0,0],[0,0,1],.4,k%2?[224,224,216]:[186,54,40],.08); bb(M,-1.1,-.1,RD,RD+.2,-1.1,-.1,[90,96,100]); [-1,1].forEach(o=>M.push([bg([-.6+o*.32,top-1.6,-.6],[-.6+o*1.5,top-1.6,-.6],.04,.04,4),DK])); M.push([bg([-.6,top,-.6],[-.6,top+1.4,-.6],.05,.03,4),[210,214,214]]); for(let k=0;k<5;k++) M.push([bg([-.6+(k-2)*.35,top-.9,-1.0],[-.6+(k-2)*.35,top-.9,-.2],.03,.03,4),DK]); M.push([bg([-.6,top-.9,-1.0],[-.6,top-.9,-.2],.04,.04,4),DK]); mesh(M);
    add(cy(.42,.42,.86,12),m.team,-.6,top-3.0,-.6); { const b=H.group(0,0,0); b.name='beacon'; b.add(mesh([[at(new THREE.SphereGeometry(.18,8,6),-.6,top+1.45,-.6),[240,60,40]]],m.sign)); }
    dishAt(-.6+.35,top-3.6,-.6+.35,.62,PI/4,1.2);
    // radome on the shaded side, weather mast, hatch
    { const Rd=[]; const r=.95,x=-1.35,z=1.3; Rd.push([at(cy(.7,.8,.5,12),x,RD+.25,z),[150,156,160]]); for(let j=0;j<4;j++) for(let i=0;i<12;i++) Rd.push([at(new THREE.SphereGeometry(r,2,2,i/12*2*PI,2*PI/12*.94,j/4*PI*.55+.02,PI*.55/4*.92),x,RD+.85,z),shade([222,224,222],.12)]); mesh(Rd,m.dishV); add(new THREE.SphereGeometry(r*.97,16,8),m.black,x,RD+.85,z); }
    { const Wm=[]; Wm.push([bg([1.7,RD,-1.5],[1.7,RD+2.6,-1.5],.05,.05,5),[200,206,208]],[bg([1.7,RD+2.4,-1.5],[2.35,RD+2.4,-1.5],.03,.03,4),DK]); Wm.push([at(new THREE.ConeGeometry(.12,.3,8),2.4,RD+2.4,-1.5,0,0,PI/2),[230,230,226]]); [0,2.1,4.2].forEach(a=>Wm.push([at(GEO(.5,.04,.04),1.7+Math.cos(a)*.25,RD+2.65,-1.5+Math.sin(a)*.25,0,-a,0),DK],[at(new THREE.SphereGeometry(.09,6,4),1.7+Math.cos(a)*.5,RD+2.65,-1.5+Math.sin(a)*.5),DK])); bb(Wm,.7,1.5,RD,RD+.45,.6,1.5,[150,158,164]); bb(Wm,.65,1.55,RD+.45,RD+.55,.55,1.55,DK); mesh(Wm); } }
  // ---------- balcony optics: stabilised camera ball on the sunny corner, big binoculars on the shaded face ----------
  { const L=[],Gp=[]; const p=OV(7.5,BR-.45,CY); bb(L,p[0]-.3,p[0]+.3,CY,CY+.9,p[2]-.3,p[2]+.3,[150,158,164]); L.push([at(cy(.14,.14,.5,8),p[0],CY+1.15,p[2]),DK]); bb(L,p[0]-.42,p[0]+.42,CY+1.35,CY+1.5,p[2]-.3,p[2]+.3,DK); [-.38,.38].forEach(o=>bb(L,p[0]-.08,p[0]+.08,CY+1.35,CY+2.05,p[2]+o-.05,p[2]+o+.05,DK)); L.push([at(new THREE.SphereGeometry(.46,12,10),p[0],CY+1.9,p[2]),[204,208,204]]); Gp.push([at(cy(.2,.2,.12,10),p[0]+.4,CY+1.9,p[2],0,0,PI/2),[40,70,80]],[at(cy(.1,.1,.12,8),p[0]+.36,CY+2.15,p[2]+.18,0,0,PI/2),[40,70,80]]);
    const q=OV(1.5,BR-.5,CY); L.push([at(cy(.1,.16,1.05,8),q[0],CY+.52,q[2]),[150,158,164]]); [-.17,.17].forEach(o=>{ L.push([at(cy(.13,.13,1.1,10),q[0]+o*.7,CY+1.25,q[2]+.1+o*.7,PI/2,0,0),DK],[at(cy(.17,.17,.16,10),q[0]+o*.7,CY+1.25,q[2]+.62+o*.7,PI/2,0,0),[30,32,34]]); });
    // floodlights on the roof edge
    [OV(7.5,RR-.1,RY),OV(1.5,RR-.1,RY),OV(.5,RR-.1,RY)].forEach(p=>{ bb(L,p[0]-.22,p[0]+.22,RY-.35,RY+.35,p[2]-.22,p[2]+.22,DK); Gp.push([at(GEO(.36,.12,.36),p[0],RY-.4,p[2]),[255,236,190]]); });
    mesh(L); mesh(Gp,m.sign); }
  tufts([[-PL+.6,-PL+.3,.6],[-1.6,PL-.2,.6],[PL-.2,-2.6,.6]]);
},

// 1: plinth poured, first shaft lifts cast, rebar and climbing form on top, materials stacked
build1(H){
  const C=CN(H), {m,bx,bb,bg,mesh,at,cy,GEO,shade,pick,PRIMER,YEL,siteboard,add,steelframe,PI}=H;
  bx(-PL,PL,0,.35,-PL,PL,m.slab); shaft(H,.35,3.35); const L=[],Q=[];
  // starter rebar poking out of the shaft wall
  for(let i=0;i<20;i++){ const t=i/20*2*PI,r=shaftR(3.3)-.15; L.push([bg([Math.sin(t)*r,3.2,Math.cos(t)*r],[Math.sin(t)*r,4.9+(i%3)*.15,Math.cos(t)*r],.035,.035,4),[150,84,52]]); }
  // climbing form: yellow work deck ring with rails, hung off the cast lift
  for(let i=0;i<16;i++){ const t=i/16*2*PI,u=(i+1)/16*2*PI,r0=shaftR(3)+.25,r1=r0+1.0; L.push([bg([Math.sin(t)*r1,3.4,Math.cos(t)*r1],[Math.sin(u)*r1,3.4,Math.cos(u)*r1],.06,.06,4),YEL],[bg([Math.sin(t)*r1,4.4,Math.cos(t)*r1],[Math.sin(u)*r1,4.4,Math.cos(u)*r1],.04,.04,4),YEL],[bg([Math.sin(t)*r1,3.4,Math.cos(t)*r1],[Math.sin(t)*r1,4.4,Math.cos(t)*r1],.04,.04,4),YEL]); Q.push([at(GEO(1.0,.1,(r0+r1)*Math.PI/8),Math.sin(t+PI/16)*(r0+r1)/2,3.3,Math.cos(t+PI/16)*(r0+r1)/2,0,t+PI/16,0),shade([196,150,92],.25)]); L.push([bg([Math.sin(t)*(r0-.1),2.4,Math.cos(t)*(r0-.1)],[Math.sin(t)*r1,3.3,Math.cos(t)*r1],.05,.05,4),[176,182,186]]); }
  // plant room footing and first columns
  // pavilion footing and its first steel
  bb(L,-PV,PV,.35,.6,-PV,PV,[170,168,162]); [-PV+.15,0,PV-.15].forEach(x=>[-PV+.15,0,PV-.15].forEach(z=>{ if(Math.abs(x)+Math.abs(z)<.2||(Math.abs(x)<.2||Math.abs(z)<.2)) return; bb(L,x-.13,x+.13,.6,2.6,z-.13,z+.13,shade(PRIMER[0],.2)); }));
  // rebar bundles, form panels, cement bags on pallets
  for(let k=0;k<6;k++) L.push([bg([-3.3,.45+(k>>1)*.12,-2.8+(k%2)*.12+k*.05],[-.6,.45+(k>>1)*.12,-3.4+(k%2)*.12+k*.05],.05,.05,4),[150,84,52]]);
  for(let k=0;k<5;k++) bb(L,-3.4,-1.8,.4+k*.16,.53+k*.16,1.6,3.3,shade([214,170,46],.15)); bb(L,1.0,2.4,.35,.5,-3.5,-2.3,[150,120,80]); for(let k=0;k<6;k++) bb(L,1.05+(k%3)*.45,1.45+(k%3)*.45,.5+(k>>1&1)*.3,.78+(k>>1&1)*.3,-3.4+(k>>2)*.5,-2.95+(k>>2)*.5,shade([200,196,180],.1));
  // roof tiles on a pallet
  bb(L,1.9,3.3,.35,.5,-1.6,-.2,[150,116,74]); for(let i=0;i<3;i++) for(let j=0;j<3;j++) bb(L,1.95+i*.45,2.35+i*.45,.5+j*.3,.77+j*.3,-1.55,-.25,shade(pick(C.GREEN_TILE),.25));
  mesh(L); mesh(Q); siteboard(PL-.9,2.6,.35);
},

// 2: shaft topped out with the climbing form still on it, ladder fitted, corbel shuttering, plant room framed
build2(H){
  const CK=CN(H), {m,bx,bb,bg,mesh,at,GEO,shade,pick,PRIMER,YEL,siteboard,steelframe,PI,frustum,face,scaffold,skin,CONC}=H;
  bx(-PL,PL,0,.35,-PL,PL,m.slab); shaft(H,.35,SH); const L=[],Q=[]; ladder(H,L,LA,PE+.15,SH-.4);
  // corbel shuttering: timber forms on a steel cone of props
  { const k0=SR1+.05,k1=CR0+.2; for(let i=0;i<8;i++){ const A=OV(i,k0,SH),B=OV(i,k1,KY); L.push([bg(A,B,.1,.1,4),shade(PRIMER[0],.2)],[bg(OV(i,k1,KY),OV(i+1,k1,KY),.1,.1,4),shade(PRIMER[0],.2)]); const C=[OV(i,k0,SH),OV(i+1,k0,SH),OV(i+1,k1,KY),OV(i,k1,KY)], mid=OV(i+.5,1,0); if(i%2===0) grid(H,Q,C,2,2,[mid[0],0,mid[2]],[[196,150,92],[180,134,80]],{off:.08,stag:0}); }
    // climbing form deck around the head, yellow guard rails
    for(let i=0;i<16;i++){ const t=i/16*2*PI,u=(i+1)/16*2*PI,r1=CR0+.6,y=KY+.1; L.push([bg([Math.sin(t)*r1,y,Math.cos(t)*r1],[Math.sin(u)*r1,y,Math.cos(u)*r1],.06,.06,4),YEL],[bg([Math.sin(t)*r1,y+1.1,Math.cos(t)*r1],[Math.sin(u)*r1,y+1.1,Math.cos(u)*r1],.04,.04,4),YEL],[bg([Math.sin(t)*r1,y,Math.cos(t)*r1],[Math.sin(t)*r1,y+1.1,Math.cos(t)*r1],.04,.04,4),YEL]); Q.push([at(GEO(1.2,.1,r1*.38),Math.sin(t+PI/16)*(r1-.6),y,Math.cos(t+PI/16)*(r1-.6),0,t+PI/16,0),shade([196,150,92],.25)]); }
    // first cab columns
    for(let i=0;i<8;i+=2) L.push([bg(OV(i,CR0,KY+.1),OV(i,CR0+.2,KY+2.2),.1,.1,4),shade(PRIMER[0],.2)]);
    // small derrick hoist on the deck
    L.push([bg([-1.4,KY+.1,-1.4],[-1.4,KY+4.2,-1.4],.12,.12,4),YEL],[bg([-1.4,KY+4,-1.4],[1.4,KY+3.0,1.4],.1,.1,4),YEL],[bg([1.4,KY+3.0,1.4],[1.4,KY+1.5,1.4],.02,.02,4),[40,40,40]]); bb(L,1.1,1.7,KY+.9,KY+1.5,1.1,1.7,shade([150,84,52],.2)); }
  // plant room steel and first sheets
  bx(-PV,PV,.35,.6,-PV,PV,m.slab); steelframe(-PV+.1,PV-.1,-PV+.1,PV-.1,PE,{nx:2,nz:2,floors:2}); bx(-PV+.2,PV-.2,PE-.25,PE,-PV+.2,PV-.2,m.deck); CK.wall(face('z',PV),-PV+.05,PV-.05,.62,1.75,'greybrick',{len:.9,h:.34}); CK.wall(face('x',PV),-PV+.05,PV-.05,.62,1.75,'greybrick',{len:.9,h:.34,holes:[[-1,1,0,3]]}); CK.roofframe({...ROOF(CK),deck:0});
  mesh(L); mesh(Q); siteboard(PL-.6,2.8,.35);
  { const P=[]; for(let k=0;k<4;k++) bb(P,-3.4,-1.6,.4+k*.16,.53+k*.16,1.6,3.3,shade([214,170,46],.15)); mesh(P); }
},

// 3: cab framed and half glazed, roof slab on, mast missing, scaffold tower on the shaded side
build3(H){
  const CK=CN(H), {m,bx,bb,bg,mesh,at,cy,GEO,add,shade,pick,PRIMER,YEL,siteboard,face,skin,flat,frustum,CLAD,CONC,GLASS,R,scaffold,glaze,trim}=H;
  bx(-PL,PL,0,.35,-PL,PL,m.slab); shaft(H,.35,SH); const L=[],G=[],S=[],D=[]; ladder(H,L,LA,PE+.15,SH-.4);
  const k0=SR1+.05,k1=CR0+.2; frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,k0,0)[0],OV(i,k0,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,k1,0)[0],OV(i,k1,0)[2]]),SH,KY,m.black);
  for(let i=0;i<8;i++){ const C=[OV(i,k0,SH),OV(i+1,k0,SH),OV(i+1,k1,KY),OV(i,k1,KY)], mid=OV(i+.5,1,0); grid(H,D,C,2,2,[mid[0],0,mid[2]],CK.CREAM,{off:.1}); }
  frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),KY,CY,m.slab);
  // cab: dark core, steel posts all round, sill sheets and glass only on the shaded half
  const core=k=>[0,1,2,3,4,5,6,7].map(i=>[OV(i,k,0)[0],OV(i,k,0)[2]]); frustum(core(CR0-.12),core(CR1-.12),CY,RY,m.black);
  const v=(i,f)=>OV(i,CR0+(CR1-CR0)*f,CY+CH*f), lerp=(A,B,t)=>A.map((e,k)=>e+(B[k]-e)*t), f0=.8/CH;
  for(let i=0;i<8;i++){ L.push([bg(v(i,0),v(i,1),.11,.11,4),shade(PRIMER[0],.15)]); const mid=OV(i+.5,1,0),out=[mid[0],0,mid[2]]; if(i>=1&&i<=4){ grid(H,S,[v(i,0),v(i+1,0),v(i+1,f0),v(i,f0)],2,1,out,CK.RENDER,{off:.1,stag:0}); if(i>=2) for(let a=0;a<3;a++) for(let b=0;b<3;b++){ const u0=a/3+.01,u1=(a+1)/3-.01,w0=f0+(1-f0)*b/3+.015,w1=f0+(1-f0)*(b+1)/3-.015; pan(H,G,[lerp(v(i,w0),v(i+1,w0),u0),lerp(v(i,w0),v(i+1,w0),u1),lerp(v(i,w1),v(i+1,w1),u1),lerp(v(i,w1),v(i+1,w1),u0)],out,.05,shade(pick(GLASS),.35),.06); } } L.push([bg(v(i,1),v(i+1,1),.12,.12,4),shade(PRIMER[0],.15)]); }
  // roof deck cast, rafters of the tiled eave all round, tiles on the shaded half; no mast yet; glass crates on the balcony
  frustum(o8(CR1-.05),o8(EI),RY,RD,m.slab); eave(H,CK,{...CAB,P0:o8(EO),P1:o8(EI),mode:'frame',cover:i=>i>=1&&i<=4});
  { const p=OV(7.5,BR-.7,CY); bb(L,p[0]-.5,p[0]+.5,CY,CY+1.3,p[2]-.25,p[2]+.25,[196,150,92]); const q=OV(0.5,BR-.6,CY); bb(L,q[0]-.4,q[0]+.4,CY,CY+.8,q[2]-.4,q[2]+.4,[150,158,164]); }
  // balcony rails only on half
  for(let i=4;i<8;i++){ const A=OV(i,BR-.12,CY),B=OV(i+1,BR-.12,CY); [0,.5].forEach(f=>{ const p=[A[0]+(B[0]-A[0])*f,CY,A[2]+(B[2]-A[2])*f]; L.push([bg(p,[p[0],CY+1.15,p[2]],.04,.04,4),YEL]); }); L.push([bg([A[0],CY+1.15,A[2]],[B[0],CY+1.15,B[2]],.04,.04,4),YEL]); }
  // scaffold tower hung on the shaded side of the cab
  { const Z=face('z',SR0-.25),Zs={ax:'z',p:Z.p,bb:(L,a,b,c,d,e,f,q)=>Z.bb(L,a,b,c+PE+.12,d+PE+.12,e,f,q)}; scaffold(Zs,-1.5,1.5,SH-PE-2.6,.3); }
  // plant room closed in, door opening still dark
  { const X=face('x',PV),Z=face('z',PV),DH=[-1.0,1.0,.35,3.1],WX=[1.45,2.75,2.3,4.1],WY=[-2.75,-1.45,2.3,4.1],WZ=[-2.7,2.7,2.3,4.1],TP=PE-.45; bx(-PV,PV,.35,PE,-PV,PV,m.slab);
    [[X,[DH,WX,WY]],[Z,[WZ]],[CK.flip(face('x',-PV)),[]],[CK.flip(face('z',-PV)),[]]].forEach(([F,holes])=>{ CK.wall(F,-PV+.05,PV-.05,.38,1.75,'greybrick',{len:.9,h:.34,holes}); CK.wall(F,-PV+.05,F===Z?1.0:PV-.05,1.93,TP,'render',{tw:1.2,th:1.0,holes}); });
    X.bx(-.95,.95,.35,3.0,0,.08,m.black); CK.latwin(X,...WX,{nx:2,ny:2,warm:0}); X.bx(...WY,0,.08,m.black); Z.bx(...WZ,0,.08,m.black); CK.latwin(Z,-2.7,.9,2.3,4.1,{nx:4,ny:2,warm:0}); CK.roofframe({...ROOF(CK),part:sd=>sd===1||sd===3}); }
  mesh(L); mesh(G,m.pane); mesh(S,m.any); mesh(D,SHM(H)); siteboard(PL-.6,2.8,.35);
},

// 1: hit: cab blown out and roof gone, mast hanging over the edge, shaft scorched and chipped, plant room wrecked
destroyed1(H){
  const CK=CN(H), {m,bx,bb,bg,mesh,at,cy,GEO,add,shade,pick,BURNT,face,broken,rubble,scorch,frustum,R,J,PI,lattice}=H;
  const BK=(F,a,b,h)=>broken(F,a,b,h,{cols:[[122,118,112],[104,100,94],[138,134,126],[82,78,74]]}); scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark); const SCM=CK.CREAM.map(q=>q.map(v=>v*.82)), SC=[...SCM,...SCM,...BURNT]; shaft(H,.35,16.5,{cols:SC}); shaft(H,16.5,SH,{cols:[...BURNT,...SCM],ragged:t=>{ const d=Math.atan2(Math.sin(t-1.2),Math.cos(t-1.2)); return Math.abs(d)<.9?16.5+Math.abs(d)*2.6:SH; }}); const L=[],D=[];
  ladder(H,L,LA,PE+.15,13.5,1,[40,38,36]); // ladder torn off above the second landing
  const k0=SR1+.05,k1=CR0+.2; frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,k0,0)[0],OV(i,k0,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,k1,0)[0],OV(i,k1,0)[2]]),SH,KY,m.rub);
  for(let i=0;i<8;i++){ if(i===0) continue; const C=[OV(i,k0,SH),OV(i+1,k0,SH),OV(i+1,k1,KY),OV(i,k1,KY)], mid=OV(i+.5,1,0); grid(H,D,C,2,2,[mid[0],0,mid[2]],BURNT,{off:.1}); }
  // floor slab cracked: the sunny-side third has dropped away
  { const P=[0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]); frustum(P.slice(1,7),P.slice(1,7),KY,CY,m.rub); }
  // stumps of the cab posts and sill, ragged, no glass
  const v=(i,f)=>OV(i,CR0+(CR1-CR0)*f,CY+CH*f);
  for(let i=1;i<7;i++){ const h=[.35,.9,.55,.95,.7,.25][i-1]; L.push([bg(v(i,0),v(i,h),.11,.11,4),[46,42,40]]); const mid=OV(i+.5,1,0),fH=Math.min(.95,.4+R()*.5)/CH; if(i<6) grid(H,D,[v(i,0),v(i+1,0),v(i+1,fH),v(i,fH)],2,1,[mid[0],0,mid[2]],BURNT,{off:.1,stag:0}); }
  // a slab of the roof tipped onto the balcony; the mast bent over the shaded edge
  // the shaded half of the tiled eave hangs from the wrecked cab, tiles on the balcony and round the foot
  eave(H,CK,{...CAB,y:CY+1.25,h:.9,P0:o8(4.15),P1:o8(EI),mode:'burnt',keep:.62,sag:.45,skip:i=>i<2||i>4});
  { const g=frustum([[-.5,-1.2],[2.0,-1.6],[2.4,1.4],[-.2,1.6]],[[-.5,-1.2],[2.0,-1.6],[2.4,1.4],[-.2,1.6]],0,.5,m.rub); g.rotation.z=.32; g.position.set(-2.0,CY+.85,.5); }
  { const M=[]; lattice(M,[-2.2,CY+1.5,-1.2],[-3.6,CY+3.6,-3.4],[0,1,0],[1,0,-1].map(e=>e*.7),.3,[90,86,82],.07); mesh(M); }
  // shards and twisted rail on the balcony, team scrap still on one fascia piece
  for(let i=0;i<40;i++){ const t=R()*2*PI,r=CR0+R()*(BR-CR0-.3); D.push([at(GEO(.3+R()*.6,.06,.2+R()*.4),Math.cos(t)*r,CY+.1,Math.sin(t)*r,J(.6),R()*3,J(.6)),shade(pick([[60,90,100],[70,66,62]]),.3)]); }
  for(let i=3;i<6;i++){ const A=OV(i,BR-.12,CY),B=OV(i+1,BR-.12,CY); L.push([bg([A[0],CY+1.1,A[2]],[B[0],CY+.5+R()*.4,B[2]],.04,.04,4),[150,120,60]],[bg([A[0],CY,A[2]],[A[0],CY+1.1,A[2]],.04,.04,4),[150,120,60]]); }
  CK.brokenroof({...ROOF(CK),y:4.5,h:.9,sag:.5,keep:.5,drop:4.2}); CK.tilefall(-PL+.2,PL,PV-.2,PL+.3,30,CK.GREEN_TILE); CK.tilefall(PV-.2,PL+.3,-PL+.3,PL-.3,30,CK.GREEN_TILE);
  { const A=OV(4,RR,CY+.6),B=OV(4.6,RR,CY+.3); bb(L,Math.min(A[0],B[0])-.1,Math.max(A[0],B[0])+.1,CY+.1,CY+.45,Math.min(A[2],B[2])-.1,Math.max(A[2],B[2])+.1,[30,28,26]); add(at(GEO(1.4,.3,.12),(A[0]+B[0])/2,CY+.3,(A[2]+B[2])/2+.15,0,.3,0),m.team); }
  // plant room: walls burnt down to ragged stubs
  { const X=face('x',PV),Z=face('z',PV),B=face('x',-PV+.4),N=face('z',-PV+.4); BK(X,-PV,PV,s=>Math.abs(s)<.9?0:4.6-Math.abs(s+1)*.7); BK(Z,-PV,PV,s=>5.2-Math.abs(s-1)*.9); BK(B,-PV,PV,s=>4.4); BK(N,-PV,PV,s=>4.8-Math.max(0,s)*.6); }
  // debris fallen from the cab around the foot
  rubble(-PL+.3,PL-.3,-PL+.3,PL-.3,1.6,110,{ember:.08}); mesh(L); mesh(D);
},

// 2: shaft snapped near the base, the cab ring lying crushed on the heap, no team color
destroyed2(H){
  const CK=CN(H), {m,bx,bb,bg,mesh,at,GEO,shade,pick,BURNT,rubble,scorch,R,J,PI,lattice}=H;
  scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark);
  const rag=t=>2.9+Math.sin(t*3)*1.0+Math.cos(t*5)*.55+(Math.cos(t-.8)>.6?1.2:0); shaft(H,.35,5.6,{cols:[...BURNT,...CK.CREAM.map(q=>q.map(v=>v*.8))],core:m.rub,ragged:rag,coreTop:1.6});
  rubble(-PL+.2,PL-.2,-PL+.2,PL-.2,2.6,230,{ember:.05});
  // stubs of the pavilion walls
  { const {face,broken}=H, BK=(F,a,b,h)=>broken(F,a,b,h,{cols:[[122,118,112],[104,100,94],[138,134,126],[82,78,74]]}); BK(face('x',PV),-PV,PV,s=>1.4+Math.abs(s)*.25); BK(face('z',PV),-PV,PV,s=>.9+Math.max(0,-s)*.4); BK(face('x',-PV+.4),-PV,PV,s=>2.0); }
  CK.tilefall(-PL+.2,PL-.2,-PL+.2,PL-.2,90,CK.GREEN_TILE,2.2);
  // crushed octagonal cab frame lying tilted on the heap
  const L=[], tilt=.28, O=[.6,1.6,.4]; const P=i=>{ const p=OV(i,2.9,0),y=p[0]*Math.sin(tilt); return [p[0]*Math.cos(tilt)+O[0],O[1]+y+.9,p[2]+O[2]]; };
  for(let i=0;i<8;i++){ const a=P(i),b=P(i+1); L.push([bg(a,b,.12,.12,4),[52,48,46]]); if(i%2) L.push([bg(a,[a[0]+J(.6),a[1]+.9+R()*.5,a[2]+J(.6)],.09,.09,4),[60,56,52]]); }
  { const M=[]; lattice(M,[-3.2,.5,2.6],[2.6,.9,3.3],[0,1,0],[0,0,1],.28,[88,84,80],.07); mesh(M); }
  mesh(L);
}});
}
