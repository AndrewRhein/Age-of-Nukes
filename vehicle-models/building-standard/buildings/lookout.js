// Observation tower (game id `lookout`), 1 × 1 tile. Unarmed long-range spotting post.
// Shape comes from the job: a slender slip-formed concrete shaft carries an octagonal cab whose glass leans out,
// so the spotters look down as well as out. Balcony with optics, a lattice antenna mast with radome and dish on the roof,
// caged ladder and cable riser up the shaft, a small plant room with the door at its foot.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const SR0=1.95, SR1=1.55, SH=21;                 // shaft: radius at foot and head, top of shaft
const KY=23.0;                                   // corbel top = cab floor slab underside
const CY=23.35, CH=4.2, CR0=2.95, CR1=3.5;       // cab: floor, wall height, radius at sill and head (glass leans out)
const RY=CY+CH, RR=3.85, BR=4.15;                 // roof slab underside, roof radius, balcony radius
const PV=3.35, PE=5.8;                           // base pavilion (guard room and plant): half size, roof height
const PL=3.75;                                   // plinth half size
const LA=Math.PI/4;                              // ladder side: straight at the camera
const RISER=1.95;                                // cable riser angle (shaded side)
const MAST=7.2;                                  // antenna mast height above the roof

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
const shaftR=y=>SR0+(SR1-SR0)*Math.min(1,Math.max(0,y/SH));
// slip-formed shaft: rings of concrete panels, each ring a touch narrower
// the cab overhang would black the shaft out in the kit's contact shade, so its panels take a softer one
const SHM=H=>H.m._shaft||(H.m._shaft=H.m.W(0xffffff,{vc:1,gain:1.35,amt:.45,occ:.3}));
function shaft(H,y0,y1,{cols=H.CONC,core=H.m.black,ragged=null,coreTop=null}={}){ const {mesh,at,GEO,shade,pick,cy,add,PI,R}=H, L=[], n=14, e=1.5, rows=Math.ceil((y1-y0)/e-.01);
  for(let j=0;j<rows;j++){ const a=y0+j*e, b=Math.min(y1,a+e), r=shaftR((a+b)/2); for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; let top=b; if(ragged){ top=Math.min(b,ragged(t)); if(top-a<.15) continue; } L.push([at(GEO(2*r*Math.tan(PI/n)-.07,top-a-.08,.22),Math.sin(t)*r,(a+top)/2,Math.cos(t)*r,0,t,0),shade(pick(cols),.22)]); } }
  mesh(L,SHM(H)); const top=coreTop??(ragged?y0+(y1-y0)*.98:y1); add(cy(shaftR(top)-.04,SR0-.04,top-y0-.05,n),core,0,(y0+top)/2,0); }
// caged ladder up the shaft at angle a, from y0 to y1
function ladder(H,L,a,y0,y1,cage=1,q=[52,60,66]){ const {bg,at,GEO}=H, s=Math.sin(a),c=Math.cos(a), P=(y,o,side)=>{ const r=shaftR(y)+o; return [s*r+c*side,y,c*r-s*side]; };
  [-.3,.3].forEach(sd=>L.push([bg(P(y0,.32,sd),P(y1,.32,sd),.045,.045,4),q])); for(let y=y0+.35;y<y1;y+=.42) L.push([bg(P(y,.32,-.3),P(y,.32,.3),.03,.03,4),q]);
  if(cage) for(let y=y0+2.4;y<y1-.2;y+=1.05){ const pts=[-.42,-.36,0,.36,.42].map((sd,k)=>P(y,[.32,.72,1.0,.72,.32][k],sd)); for(let k=0;k<4;k++) L.push([bg(pts[k],pts[k+1],.035,.035,4),q]); }
  if(cage) [[.72,-.36],[1.0,0],[.72,.36]].forEach(([o,sd])=>L.push([bg(P(y0+2.4,o,sd),P(y1-.3,o,sd),.03,.03,4),q])); }

registerBuilding({ id:'lookout', name:'Observation tower', role:'Long-range spotting · 1 × 1 tile', dist:66, ty:16.5, seed:361,
// the red obstruction light on top of the mast flashes: on for half a second in every two
anim:{ frames:8, fps:4, run(root,t){ const b=root.getObjectByName('beacon'); if(b) b.visible=t<.25; } },

build(H){
  const {THREE,m,add,mesh,bx,bb,bg,at,cy,GEO,face,skin,flat,trim,glaze,pdoor,unit,lattice,pipe,shade,pick,PI,R,J,CLAD,CONC,STEEL,GLASS,WARM,YEL,frustum,tufts,dishAt}=H;
  const W=[214,220,222], DK=[52,60,66];
  // ---------- plinth and plant room ----------
  bx(-PL,PL,0,.35,-PL,PL,m.slab); { const L=[]; for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(L,-PL+i*PL/2+.05,-PL+(i+1)*PL/2-.05,.3,.4,-PL+j*PL/2+.05,-PL+(j+1)*PL/2-.05,shade([176,174,168],.12)); mesh(L); }
  shaft(H,.35,SH);
  { const X=face('x',PV),Z=face('z',PV), bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), DH=[-.8,.8,.35,3.05], WX=[1.35,2.95,2.7,4.5], WZ=[-2.9,2.9,2.7,4.5];
    bx(-PV,PV,.35,PE,-PV,PV,m.slab);
    skin(X,-PV+.1,PV-.1,1.7,PE-.1,{holes:[DH,WX,[-2.95,-1.35,2.7,4.5]]}); skin(X,-PV+.1,PV-.1,.38,1.65,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:[DH]});
    skin(Z,-PV+.1,PV-.1,1.7,PE-.1,{holes:[WZ]}); skin(Z,-PV+.1,PV-.1,.38,1.65,{tw:2.3,th:1.5,cols:CONC,mt:m.any});
    skin(bk(face('x',-PV)),-PV+.1,PV-.1,.38,PE-.1,{}); skin(bk(face('z',-PV)),-PV+.1,PV-.1,.38,PE-.1,{});
    pdoor(X,0,[70,84,92],{w:1.3,h:2.65,can:0}); glaze(X,WX[0],WX[1],WX[2],WX[3],2,2,{warm:.25}); glaze(X,-2.95,-1.35,2.7,4.5,2,2,{warm:.1}); glaze(Z,WZ[0],WZ[1],WZ[2],WZ[3],6,2,{warm:.15});
    const y=flat(-PV,PV,-PV,PV,PE,{p:.6,o:.18}); trim(X,-PV,PV+.18,PE-.42,.4); trim(Z,-PV,PV+.18,PE-.42,.4);
    unit(-2.2,y,-2.2,1.5,1.0,1.6,1); unit(2.35,y,-2.1,1.1,.8,1.3,1);
    const L=[],Q=[],S=[]; X.bb(L,-1.25,1.25,3.15,3.35,0,.85,DK); X.bb(Q,-.9,.9,3.02,3.15,.15,.8,[255,222,150]); [[PV,PV],[PV,-PV],[-PV,PV]].forEach(([x,z])=>bb(L,x-.18,x+.18,.35,PE+.6,z-.18,z+.18,W));
    pipe(L,[[PV+.25,PE-.2,-PV+.6],[PV+.25,.45,-PV+.6]],.1,W); pipe(L,[[-PV+.6,PE-.2,PV+.25],[-PV+.6,.45,PV+.25]],.1,W);
    X.bb(L,-2.6,-1.7,1.4,2.3,0,.22,[44,98,150]); X.bb(L,-2.5,-1.8,1.55,2.15,.22,.27,[240,244,244]); [WX,[-2.95,-1.35,2.7,4.5]].forEach(w=>X.bb(L,w[0]-.15,w[1]+.15,w[2]-.25,w[2],0,.45,W)); Z.bb(L,WZ[0]-.15,WZ[1]+.15,WZ[2]-.25,WZ[2],0,.45,W);
    Z.bb(L,-3.0,-2.2,.6,1.5,0,.45,[96,108,112]); for(let k=0;k<4;k++) Z.bb(L,-2.95,-2.25,.7+k*.2,.78+k*.2,.45,.5,[60,66,70]);
    // solar strip on the sunny half of the roof, hatch beside the shaft
    for(let i=0;i<2;i++) for(let j=0;j<4;j++) S.push([at(GEO(.86,.12,.66),2.35+(i-.5)*.92,y+.55+i*.18,.2+j*.72,0,0,.32),shade([34,50,76],.6)]); [-.3,.75].forEach(z=>bb(L,1.5,3.2,y,y+.5,z+.8,z+.95,[170,176,180])); bb(L,-2.9,-1.9,y,y+.5,.8,1.8,[150,158,164]); bb(L,-2.95,-1.85,y+.5,y+.6,.75,1.85,DK);
    mesh(L); mesh(Q,m.sign); mesh(S,m.pane); }
  // ---------- shaft furniture: landings, ladder, riser, aircraft lights ----------
  { const L=[],Q=[]; ladder(H,L,LA,PE+.15,SH-.4); [10.6,16.0].forEach(y=>{ const r=shaftR(y),s=Math.sin(LA),c=Math.cos(LA); for(let k=0;k<5;k++) L.push([at(GEO(1.3,.1,.2),s*(r+.65),y,c*(r+.65)+(-.4+k*.2)*0+0,0,LA,0),[150,158,164]]); bb(L,s*(r+.65)-.7,s*(r+.65)+.7,y-.05,y+.06,c*(r+.65)-.7,c*(r+.65)+.7,[132,140,146]);
      [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]].forEach(([a,b])=>L.push([bg([s*(r+.65)+a,y,c*(r+.65)+b],[s*(r+.65)+a,y+1.1,c*(r+.65)+b],.035,.035,4),YEL])); L.push([bg([s*(r+.65)+.7,y+1.1,c*(r+.65)-.7],[s*(r+.65)+.7,y+1.1,c*(r+.65)+.7],.04,.04,4),YEL],[bg([s*(r+.65)-.7,y+1.1,c*(r+.65)+.7],[s*(r+.65)+.7,y+1.1,c*(r+.65)+.7],.04,.04,4),YEL]);
      L.push([bg([s*r,y-.5,c*r],[s*(r+.65)-.4,y,c*(r+.65)-.4],.06,.06,4),DK]); });
    const s=Math.sin(RISER),c=Math.cos(RISER); for(let y=PE+.3;y<SH-.3;y+=1.5){ const r=shaftR(y); bb(L,s*(r+.12)-.12,s*(r+.12)+.12,y,y+.12,c*(r+.12)-.12,c*(r+.12)+.12,DK); } L.push([bg([s*(shaftR(PE)+.28),PE,c*(shaftR(PE)+.28)],[s*(SR1+.28),SH,c*(SR1+.28)],.13,.13,6),W],[bg([s*(shaftR(PE)+.28)+.28,PE,c*(shaftR(PE)+.28)],[s*(SR1+.28)+.28,SH,c*(SR1+.28)],.09,.09,6),[180,186,188]]);
    [12,SH-1].forEach(y=>[0,PI].forEach(t=>{ const r=shaftR(y); Q.push([at(GEO(.32,.32,.32),Math.sin(t+.6)*(r+.2),y,Math.cos(t+.6)*(r+.2)),[230,60,40]]); }));
    // narrow stair windows up the shaded side
    for(let y=PE+2.2;y<SH-2;y+=3.2){ const t=-.42,r=shaftR(y)+.12; L.push([at(GEO(.7,1.25,.1),Math.sin(t)*r,y,Math.cos(t)*r,0,t,0),W]); Q.push([at(GEO(.46,1.0,.1),Math.sin(t)*(r+.05),y,Math.cos(t)*(r+.05),0,t,0),shade(pick(R()<.3?WARM:GLASS),.2)]); }
    // stair hatch box where the ladder meets the corbel
    { const r=shaftR(SH-.3)+.6,s2=Math.sin(LA),c2=Math.cos(LA); bb(L,s2*r-.55,s2*r+.55,SH-.4,SH+.5,c2*r-.55,c2*r+.55,[150,158,164]); }
    mesh(L); mesh(Q,m.sign); }
  // team band just under the corbel: the tallest feature carries it
  { const y=SH-4.6,r=shaftR(y)+.12; add(cy(r,r,1.0,18),m.team,0,y,0); add(cy(r+.02,r+.02,.28,18),m.signW,0,y+.66,0); add(cy(r+.02,r+.02,.28,18),m.signW,0,y-.66,0); }
  // ---------- corbel: octagonal concrete funnel, panelled ----------
  { const k0=SR1+.05,k1=CR0+.2,L=[]; frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,k0,0)[0],OV(i,k0,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,k1,0)[0],OV(i,k1,0)[2]]),SH,KY,m.black);
    for(let i=0;i<8;i++){ const C=[OV(i,k0,SH),OV(i+1,k0,SH),OV(i+1,k1,KY),OV(i,k1,KY)], mid=OV(i+.5,1,0); grid(H,L,C,2,2,[mid[0],0,mid[2]],CONC,{off:.1}); } mesh(L,SHM(H)); }
  // floor slab and balcony
  { frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),KY,CY,m.slab); const L=[]; ring8(H,L,BR+.06,KY+.17,.34,.16,1.1,W);
    for(let i=0;i<8;i++){ const a=OV(i,CR0+.05,CY),b=OV(i+1,CR0+.05,CY),c2=OV(i+1,BR-.05,CY),d=OV(i,BR-.05,CY),mid=OV(i+.5,1,0); grid(H,L,[a,b,c2,d],4,1,[0,1,0],[[150,156,160],[136,142,146],[160,166,168]],{off:.06,stag:0,k:.06}); } mesh(L);
    const RL=[]; for(let i=0;i<8;i++){ const A=OV(i,BR-.12,CY),B=OV(i+1,BR-.12,CY); for(let k=0;k<3;k++){ const f=k/3,p=[A[0]+(B[0]-A[0])*f,CY,A[2]+(B[2]-A[2])*f]; RL.push([bg(p,[p[0],CY+1.15,p[2]],.04,.04,4),YEL]); } [.6,1.15].forEach(h=>RL.push([bg([A[0],CY+h,A[2]],[B[0],CY+h,B[2]],.04,.04,4),YEL])); } mesh(RL); }
  // ---------- the cab: eight leaning glass faces over a dark core ----------
  { const core=k=>[0,1,2,3,4,5,6,7].map(i=>[OV(i,k,0)[0],OV(i,k,0)[2]]); frustum(core(CR0-.12),core(CR1-.12),CY,RY,m.black);
    const G=[],S=[],F=[], sill=.8, v=(i,f)=>{ const r=CR0+(CR1-CR0)*f; return OV(i,r,CY+CH*f); };
    for(let i=0;i<8;i++){ const mid=OV(i+.5,1,0),out=[mid[0],0,mid[2]],f0=sill/CH; grid(H,S,[v(i,0),v(i+1,0),v(i+1,f0),v(i,f0)],2,1,out,CLAD,{off:.1,stag:0});
      const lerp=(A,B,t)=>A.map((e,k)=>e+(B[k]-e)*t); for(let a=0;a<3;a++) for(let b=0;b<3;b++){ const u0=a/3+.01,u1=(a+1)/3-.01,w0=f0+(1-f0)*b/3+.015,w1=f0+(1-f0)*(b+1)/3-.015; const C=[lerp(v(i,w0),v(i+1,w0),u0),lerp(v(i,w0),v(i+1,w0),u1),lerp(v(i,w1),v(i+1,w1),u1),lerp(v(i,w1),v(i+1,w1),u0)]; pan(H,G,C,out,.05,shade(pick(R()<.08?WARM:GLASS),.35),.06); }
      F.push([bg(v(i,0),v(i,1),.13,.13,4),DK]); [1/3,2/3].forEach(t=>{ const mA=lerp(v(i,f0),v(i+1,f0),t),mB=lerp(v(i,1),v(i+1,1),t); F.push([bg(mA,mB,.05,.05,4),DK]); }); F.push([bg(v(i,1-.01),v(i+1,1-.01),.1,.1,4),DK]); F.push([bg(lerp(v(i,f0),v(i,f0),0),v(i+1,f0),.08,.08,4),W]); }
    mesh(S,m.sheetW); mesh(G,m.pane); mesh(F); }
  // ---------- roof: overhanging slab, team fascia, mast, radome, dish ----------
  { const rr=[0,1,2,3,4,5,6,7].map(i=>[OV(i,RR,0)[0],OV(i,RR,0)[2]]); frustum(rr,rr,RY,RY+.55,m.dark); const L=[],T=[]; ring8(H,L,RR+.03,RY+.27,.6,.12,9,[20,22,24],{gap:0}); ring8(H,T,RR+.1,RY+.27,.4,.1,1.0,[255,255,255]); mesh(L); add(H.merge(T.map(e=>e[0])),m.team);
    const D=[]; for(let i=0;i<8;i++){ const a=OV(i,.3,RY+.56),b=OV(i+1,.3,RY+.56),c2=OV(i+1,RR-.25,RY+.56),d=OV(i,RR-.25,RY+.56); grid(H,D,[a,b,c2,d],3,2,[0,1,0],[[118,122,124],[106,110,112],[128,132,134]],{off:.06,k:.05}); } mesh(D); { const L2=[]; ring8(H,L2,RR-.12,RY+.8,.5,.22,9,W); mesh(L2); }
    // lattice mast with a team sleeve, red light, small dish and yagi
    const M=[],top=RY+.6+MAST; lattice(M,[-.6,RY+.6,-.6],[-.6,top,-.6],[1,0,0],[0,0,1],.4,[206,212,214],.08); bb(M,-1.1,-.1,RY+.55,RY+.75,-1.1,-.1,[90,96,100]); [-1,1].forEach(o=>M.push([bg([-.6+o*.32,top-1.6,-.6],[-.6+o*1.5,top-1.6,-.6],.04,.04,4),DK])); M.push([bg([-.6,top,-.6],[-.6,top+1.4,-.6],.05,.03,4),[210,214,214]]); for(let k=0;k<5;k++) M.push([bg([-.6+(k-2)*.35,top-.9,-1.0],[-.6+(k-2)*.35,top-.9,-.2],.03,.03,4),DK]); M.push([bg([-.6,top-.9,-1.0],[-.6,top-.9,-.2],.04,.04,4),DK]); mesh(M);
    add(cy(.42,.42,.86,12),m.team,-.6,top-3.0,-.6); { const b=H.group(0,0,0); b.name='beacon'; b.add(mesh([[at(new THREE.SphereGeometry(.18,8,6),-.6,top+1.45,-.6),[240,60,40]]],m.sign)); }
    dishAt(-.6+.35,top-3.6,-.6+.35,.62,PI/4,1.2);
    // radome on the shaded side, weather mast, hatch
    { const Rd=[]; const r=1.0,x=-1.8,z=1.5; Rd.push([at(cy(.7,.8,.5,12),x,RY+.8,z),[150,156,160]]); for(let j=0;j<4;j++) for(let i=0;i<12;i++) Rd.push([at(new THREE.SphereGeometry(r,2,2,i/12*2*PI,2*PI/12*.94,j/4*PI*.55+.02,PI*.55/4*.92),x,RY+1.4,z),shade([222,224,222],.12)]); mesh(Rd,m.dishV); add(new THREE.SphereGeometry(r*.97,16,8),m.black,x,RY+1.4,z); }
    { const Wm=[]; Wm.push([bg([1.9,RY+.55,-1.5],[1.9,RY+3.2,-1.5],.05,.05,5),[200,206,208]],[bg([1.9,RY+3.0,-1.5],[2.6,RY+3.0,-1.5],.03,.03,4),DK]); Wm.push([at(new THREE.ConeGeometry(.12,.3,8),2.65,RY+3.0,-1.5,0,0,PI/2),[230,230,226]]); [0,2.1,4.2].forEach(a=>Wm.push([at(GEO(.5,.04,.04),1.9+Math.cos(a)*.25,RY+3.25,-1.5+Math.sin(a)*.25,0,-a,0),DK],[at(new THREE.SphereGeometry(.09,6,4),1.9+Math.cos(a)*.5,RY+3.25,-1.5+Math.sin(a)*.5),DK])); bb(Wm,.8,1.9,RY+.55,RY+1.05,.9,2.1,[150,158,164]); bb(Wm,.75,1.95,RY+1.05,RY+1.15,.85,2.15,DK); mesh(Wm); } }
  // ---------- balcony optics: stabilised camera ball on the sunny corner, big binoculars on the shaded face ----------
  { const L=[],Gp=[]; const p=OV(7.5,BR-.45,CY); bb(L,p[0]-.3,p[0]+.3,CY,CY+.9,p[2]-.3,p[2]+.3,[150,158,164]); L.push([at(cy(.14,.14,.5,8),p[0],CY+1.15,p[2]),DK]); bb(L,p[0]-.42,p[0]+.42,CY+1.35,CY+1.5,p[2]-.3,p[2]+.3,DK); [-.38,.38].forEach(o=>bb(L,p[0]-.08,p[0]+.08,CY+1.35,CY+2.05,p[2]+o-.05,p[2]+o+.05,DK)); L.push([at(new THREE.SphereGeometry(.46,12,10),p[0],CY+1.9,p[2]),[204,208,204]]); Gp.push([at(cy(.2,.2,.12,10),p[0]+.4,CY+1.9,p[2],0,0,PI/2),[40,70,80]],[at(cy(.1,.1,.12,8),p[0]+.36,CY+2.15,p[2]+.18,0,0,PI/2),[40,70,80]]);
    const q=OV(1.5,BR-.5,CY); L.push([at(cy(.1,.16,1.05,8),q[0],CY+.52,q[2]),[150,158,164]]); [-.17,.17].forEach(o=>{ L.push([at(cy(.13,.13,1.1,10),q[0]+o*.7,CY+1.25,q[2]+.1+o*.7,PI/2,0,0),DK],[at(cy(.17,.17,.16,10),q[0]+o*.7,CY+1.25,q[2]+.62+o*.7,PI/2,0,0),[30,32,34]]); });
    // floodlights on the roof edge
    [OV(7.5,RR-.2,RY),OV(1.5,RR-.2,RY),OV(.5,RR-.2,RY)].forEach(p=>{ bb(L,p[0]-.22,p[0]+.22,RY-.35,RY,p[2]-.22,p[2]+.22,DK); Gp.push([at(GEO(.36,.12,.36),p[0],RY-.4,p[2]),[255,236,190]]); });
    mesh(L); mesh(Gp,m.sign); }
  tufts([[-PL+.6,-PL+.3,.6],[-1.6,PL-.2,.6],[PL-.2,-2.6,.6]]);
},

// 1: plinth poured, first shaft lifts cast, rebar and climbing form on top, materials stacked
build1(H){
  const {m,bx,bb,bg,mesh,at,cy,GEO,shade,pick,PRIMER,YEL,siteboard,add,steelframe,PI}=H;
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
  mesh(L); mesh(Q); siteboard(PL-.9,2.6,.35);
},

// 2: shaft topped out with the climbing form still on it, ladder fitted, corbel shuttering, plant room framed
build2(H){
  const {m,bx,bb,bg,mesh,at,GEO,shade,pick,PRIMER,YEL,siteboard,steelframe,PI,frustum,face,scaffold,skin,CONC}=H;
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
  bx(-PV,PV,.35,.6,-PV,PV,m.slab); steelframe(-PV+.1,PV-.1,-PV+.1,PV-.1,PE,{nx:2,nz:2,floors:2}); bx(-PV+.2,PV-.2,PE-.25,PE,-PV+.2,PV-.2,m.deck); skin(face('z',PV),-PV+.1,PV-.1,.62,1.65,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(face('x',PV),-PV+.1,PV-.1,.62,1.65,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:[[-.8,.8,0,3]]});
  mesh(L); mesh(Q); siteboard(PL-.6,2.8,.35);
  { const P=[]; for(let k=0;k<4;k++) bb(P,-3.4,-1.6,.4+k*.16,.53+k*.16,1.6,3.3,shade([214,170,46],.15)); mesh(P); }
},

// 3: cab framed and half glazed, roof slab on, mast missing, scaffold tower on the shaded side
build3(H){
  const {m,bx,bb,bg,mesh,at,cy,GEO,add,shade,pick,PRIMER,YEL,siteboard,face,skin,flat,frustum,CLAD,CONC,GLASS,R,scaffold,glaze,trim}=H;
  bx(-PL,PL,0,.35,-PL,PL,m.slab); shaft(H,.35,SH); const L=[],G=[],S=[],D=[]; ladder(H,L,LA,PE+.15,SH-.4);
  const k0=SR1+.05,k1=CR0+.2; frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,k0,0)[0],OV(i,k0,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,k1,0)[0],OV(i,k1,0)[2]]),SH,KY,m.black);
  for(let i=0;i<8;i++){ const C=[OV(i,k0,SH),OV(i+1,k0,SH),OV(i+1,k1,KY),OV(i,k1,KY)], mid=OV(i+.5,1,0); grid(H,D,C,2,2,[mid[0],0,mid[2]],CONC,{off:.1}); }
  frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]),KY,CY,m.slab);
  // cab: dark core, steel posts all round, sill sheets and glass only on the shaded half
  const core=k=>[0,1,2,3,4,5,6,7].map(i=>[OV(i,k,0)[0],OV(i,k,0)[2]]); frustum(core(CR0-.12),core(CR1-.12),CY,RY,m.black);
  const v=(i,f)=>OV(i,CR0+(CR1-CR0)*f,CY+CH*f), lerp=(A,B,t)=>A.map((e,k)=>e+(B[k]-e)*t), f0=.8/CH;
  for(let i=0;i<8;i++){ L.push([bg(v(i,0),v(i,1),.11,.11,4),shade(PRIMER[0],.15)]); const mid=OV(i+.5,1,0),out=[mid[0],0,mid[2]]; if(i>=1&&i<=4){ grid(H,S,[v(i,0),v(i+1,0),v(i+1,f0),v(i,f0)],2,1,out,CLAD,{off:.1,stag:0}); if(i>=2) for(let a=0;a<3;a++) for(let b=0;b<3;b++){ const u0=a/3+.01,u1=(a+1)/3-.01,w0=f0+(1-f0)*b/3+.015,w1=f0+(1-f0)*(b+1)/3-.015; pan(H,G,[lerp(v(i,w0),v(i+1,w0),u0),lerp(v(i,w0),v(i+1,w0),u1),lerp(v(i,w1),v(i+1,w1),u1),lerp(v(i,w1),v(i+1,w1),u0)],out,.05,shade(pick(GLASS),.35),.06); } } L.push([bg(v(i,1),v(i+1,1),.12,.12,4),shade(PRIMER[0],.15)]); }
  // roof slab cast, no fascia or mast yet; glass crates on the balcony
  const rr=[0,1,2,3,4,5,6,7].map(i=>[OV(i,RR,0)[0],OV(i,RR,0)[2]]); frustum(rr,rr,RY,RY+.55,m.slab);
  { const p=OV(7.5,BR-.7,CY); bb(L,p[0]-.5,p[0]+.5,CY,CY+1.3,p[2]-.25,p[2]+.25,[196,150,92]); [[0,1.0],[0,1.2]].forEach(()=>{}); const q=OV(0.5,BR-.6,CY); bb(L,q[0]-.4,q[0]+.4,CY,CY+.8,q[2]-.4,q[2]+.4,[150,158,164]); }
  // balcony rails only on half
  for(let i=4;i<8;i++){ const A=OV(i,BR-.12,CY),B=OV(i+1,BR-.12,CY); [0,.5].forEach(f=>{ const p=[A[0]+(B[0]-A[0])*f,CY,A[2]+(B[2]-A[2])*f]; L.push([bg(p,[p[0],CY+1.15,p[2]],.04,.04,4),YEL]); }); L.push([bg([A[0],CY+1.15,A[2]],[B[0],CY+1.15,B[2]],.04,.04,4),YEL]); }
  // scaffold tower hung on the shaded side of the cab
  { const Z=face('z',SR0-.25),Zs={ax:'z',p:Z.p,bb:(L,a,b,c,d,e,f,q)=>Z.bb(L,a,b,c+PE+.12,d+PE+.12,e,f,q)}; scaffold(Zs,-1.5,1.5,SH-PE-2.6,.3); }
  // plant room closed in, door opening still dark
  { const X=face('x',PV),Z=face('z',PV); bx(-PV,PV,.35,PE,-PV,PV,m.slab); skin(X,-PV+.1,PV-.1,.38,PE-.1,{holes:[[-.8,.8,.35,3.05],[1.35,2.95,2.7,4.5],[-2.95,-1.35,2.7,4.5]]}); X.bx(-.75,.75,.35,3.0,0,.08,m.black); glaze(X,1.35,2.95,2.7,4.5,2,2,{warm:0}); X.bx(-2.95,-1.35,2.7,4.5,0,.08,m.black); skin(Z,-PV+.1,1.2,.38,PE-.1,{holes:[[-2.9,2.9,2.7,4.5]]}); glaze(Z,-2.9,1.1,2.7,4.5,4,2,{warm:0}); Z.bx(1.2,PV,.38,PE-.1,-.3,0,m.slab); flat(-PV,PV,-PV,PV,PE,{p:.6,o:.18}); }
  mesh(L); mesh(G,m.pane); mesh(S,m.sheetW); mesh(D); siteboard(PL-.6,2.8,.35);
},

// 1: hit: cab blown out and roof gone, mast hanging over the edge, shaft scorched and chipped, plant room wrecked
destroyed1(H){
  const {m,bx,bb,bg,mesh,at,cy,GEO,add,shade,pick,BURNT,face,broken,rubble,scorch,frustum,R,J,PI,lattice}=H;
  scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark); const SC=[...H.CONC,...H.CONC,...BURNT]; shaft(H,.35,16.5,{cols:SC}); shaft(H,16.5,SH,{cols:[...BURNT,...H.CONC],ragged:t=>{ const d=Math.atan2(Math.sin(t-1.2),Math.cos(t-1.2)); return Math.abs(d)<.9?16.5+Math.abs(d)*2.6:SH; }}); const L=[],D=[];
  ladder(H,L,LA,PE+.15,13.5,1,[40,38,36]); // ladder torn off above the second landing
  const k0=SR1+.05,k1=CR0+.2; frustum([0,1,2,3,4,5,6,7].map(i=>[OV(i,k0,0)[0],OV(i,k0,0)[2]]),[0,1,2,3,4,5,6,7].map(i=>[OV(i,k1,0)[0],OV(i,k1,0)[2]]),SH,KY,m.rub);
  for(let i=0;i<8;i++){ if(i===0) continue; const C=[OV(i,k0,SH),OV(i+1,k0,SH),OV(i+1,k1,KY),OV(i,k1,KY)], mid=OV(i+.5,1,0); grid(H,D,C,2,2,[mid[0],0,mid[2]],BURNT,{off:.1}); }
  // floor slab cracked: the sunny-side third has dropped away
  { const P=[0,1,2,3,4,5,6,7].map(i=>[OV(i,BR,0)[0],OV(i,BR,0)[2]]); frustum(P.slice(1,7),P.slice(1,7),KY,CY,m.rub); }
  // stumps of the cab posts and sill, ragged, no glass
  const v=(i,f)=>OV(i,CR0+(CR1-CR0)*f,CY+CH*f);
  for(let i=1;i<7;i++){ const h=[.35,.9,.55,.95,.7,.25][i-1]; L.push([bg(v(i,0),v(i,h),.11,.11,4),[46,42,40]]); const mid=OV(i+.5,1,0),fH=Math.min(.95,.4+R()*.5)/CH; if(i<6) grid(H,D,[v(i,0),v(i+1,0),v(i+1,fH),v(i,fH)],2,1,[mid[0],0,mid[2]],BURNT,{off:.1,stag:0}); }
  // a slab of the roof tipped onto the balcony; the mast bent over the shaded edge
  { const g=frustum([[-.5,-1.2],[2.0,-1.6],[2.4,1.4],[-.2,1.6]],[[-.5,-1.2],[2.0,-1.6],[2.4,1.4],[-.2,1.6]],0,.5,m.rub); g.rotation.z=.32; g.position.set(-2.0,CY+.85,.5); }
  { const M=[]; lattice(M,[-2.2,CY+1.5,-1.2],[-3.6,CY+3.6,-3.4],[0,1,0],[1,0,-1].map(e=>e*.7),.3,[90,86,82],.07); mesh(M); }
  // shards and twisted rail on the balcony, team scrap still on one fascia piece
  for(let i=0;i<40;i++){ const t=R()*2*PI,r=CR0+R()*(BR-CR0-.3); D.push([at(GEO(.3+R()*.6,.06,.2+R()*.4),Math.cos(t)*r,CY+.1,Math.sin(t)*r,J(.6),R()*3,J(.6)),shade(pick([[60,90,100],[70,66,62]]),.3)]); }
  for(let i=3;i<6;i++){ const A=OV(i,BR-.12,CY),B=OV(i+1,BR-.12,CY); L.push([bg([A[0],CY+1.1,A[2]],[B[0],CY+.5+R()*.4,B[2]],.04,.04,4),[150,120,60]],[bg([A[0],CY,A[2]],[A[0],CY+1.1,A[2]],.04,.04,4),[150,120,60]]); }
  { const A=OV(4,RR,CY+.6),B=OV(4.6,RR,CY+.3); bb(L,Math.min(A[0],B[0])-.1,Math.max(A[0],B[0])+.1,CY+.1,CY+.45,Math.min(A[2],B[2])-.1,Math.max(A[2],B[2])+.1,[30,28,26]); add(at(GEO(1.4,.3,.12),(A[0]+B[0])/2,CY+.3,(A[2]+B[2])/2+.15,0,.3,0),m.team); }
  // plant room: walls burnt down to ragged stubs
  { const X=face('x',PV),Z=face('z',PV),B=face('x',-PV+.4),N=face('z',-PV+.4); broken(X,-PV,PV,s=>Math.abs(s)<.9?0:4.6-Math.abs(s+1)*.7); broken(Z,-PV,PV,s=>5.2-Math.abs(s-1)*.9); broken(B,-PV,PV,s=>4.4); broken(N,-PV,PV,s=>4.8-Math.max(0,s)*.6); }
  // debris fallen from the cab around the foot
  rubble(-PL+.3,PL-.3,-PL+.3,PL-.3,1.6,110,{ember:.08}); mesh(L); mesh(D);
},

// 2: shaft snapped near the base, the cab ring lying crushed on the heap, no team color
destroyed2(H){
  const {m,bx,bb,bg,mesh,at,GEO,shade,pick,BURNT,rubble,scorch,R,J,PI,lattice}=H;
  scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark);
  const rag=t=>2.9+Math.sin(t*3)*1.0+Math.cos(t*5)*.55+(Math.cos(t-.8)>.6?1.2:0); shaft(H,.35,5.6,{cols:[...BURNT,...H.CONC],core:m.rub,ragged:rag,coreTop:1.6});
  rubble(-PL+.2,PL-.2,-PL+.2,PL-.2,2.6,230,{ember:.05});
  // stubs of the pavilion walls
  { const {face,broken}=H; broken(face('x',PV),-PV,PV,s=>1.4+Math.abs(s)*.25); broken(face('z',PV),-PV,PV,s=>.9+Math.max(0,-s)*.4); broken(face('x',-PV+.4),-PV,PV,s=>2.0); }
  // crushed octagonal cab frame lying tilted on the heap
  const L=[], tilt=.28, O=[.6,1.6,.4]; const P=i=>{ const p=OV(i,2.9,0),y=p[0]*Math.sin(tilt); return [p[0]*Math.cos(tilt)+O[0],O[1]+y+.9,p[2]+O[2]]; };
  for(let i=0;i<8;i++){ const a=P(i),b=P(i+1); L.push([bg(a,b,.12,.12,4),[52,48,46]]); if(i%2) L.push([bg(a,[a[0]+J(.6),a[1]+.9+R()*.5,a[2]+J(.6)],.09,.09,4),[60,56,52]]); }
  { const M=[]; lattice(M,[-3.2,.5,2.6],[2.6,.9,3.3],[0,1,0],[0,0,1],.28,[88,84,80],.07); mesh(M); }
  mesh(L);
}});
}
