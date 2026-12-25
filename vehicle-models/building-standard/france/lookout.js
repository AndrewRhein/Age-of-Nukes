// French observation tower (fr-lookout), 1 × 1 tile: the same plan as `lookout`. Kept: the small guard house at the foot, the slender round shaft with
// its caged ladder, the octagonal glazed cab with balcony and optics, the mast with the flashing red light (`beacon`), the same height and lot.
// French: a stone belfry. Round limestone shaft with cream string courses, guard house in cut stone under a slate skirt with zinc-capped dormers,
// oak struts under the balcony, half-timbering below the cab windows, and a bell-shaped slate cap with zinc hips.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const SR0=1.9, SR1=1.6, SH=21;                   // shaft: radius at foot and head, top of the stone
const KY=23.0;                                   // cab floor underside
const CY=23.35, CH=4.2, CR0=2.95, CR1=3.3;       // cab: floor, wall height, radius at sill and head
const RY=CY+CH, BR=4.15;                         // eave of the slate cap, balcony radius
const BELL=[[4.32,0],[3.5,.42],[2.95,1.2],[2.45,2.15],[1.85,3.05],[1.05,3.85],[.32,4.35]];   // slate cap: corner radius, height above the eave
const RH=4.35, TOP=RY+.6+7.2;                    // height of the cap, mast top
const PV=3.1, PE=4.9;                            // guard house: half size, eave
const PL=3.75;                                   // plinth half size
const LA=Math.PI/4;                              // ladder side: straight at the camera
const RF={x0:-PV,x1:PV,z0:-PV,z1:PV,y:PE,h:1.95,over:.4,run:.95,kind:'skirt',mat:'slate',fine:.62,s:.6};   // slate skirt of the guard house
const WX=[-1.95,1.95].map(s=>[s,2.95]), WZ=[-1.3,1.3].map(s=>[s,2.95]), WW=.95, WHT=1.9, DR=[-.75,.75];
const CHAR=[[44,38,34],[58,48,42],[36,32,30],[70,56,46]];
const kit=H=>H.frKit||(H.frKit=FR(H));
// the cab overhang would black the shaft out in the kit's contact shade, so its stones take a softer one
const SHM=H=>H.m._fshaft||(H.m._fshaft=H.m.W(0xffffff,{vc:1,gain:1.2,amt:.45,occ:.3}));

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
const shaftR=y=>SR0+(SR1-SR0)*Math.min(1,Math.max(0,y/SH));

// ---------- parts ----------
// round shaft in stone courses from y0 to y1, cream string courses, stair windows in stone frames. hf(t) = ragged top for the wreck
const BELTS=[7.6,13.0,18.4], WINS=[[-.42,10.3],[-.42,15.7],[-1.15+Math.PI,12.4]];
function shaft(H,y0,y1,{burnt=0,hf=null,core=null,open=0}={}){ const {mesh,at,GEO,shade,pick,add,cy,m,PI}=H, C=kit(H), L=[], G=[], cols=burnt?C.burn(C.LIME).concat(C.LIME.map(q=>q.map(v=>v*.7))):C.LIME, n=9, rows=Math.round((y1-y0)/.74), e=(y1-y0)/rows;
  for(let j=0;j<rows;j++){ const a=y0+j*e,r=shaftR(a+e/2); for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI, b=hf?Math.min(a+e,hf(t)):a+e; if(b-a<.15) continue; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,b-a-.055,.24+H.R()*.05),Math.sin(t)*(r-.03),(a+b)/2,Math.cos(t)*(r-.03),0,t,0),shade(pick(cols),.17)]); } }
  const top=core??(hf?y1-1.5:y1); add(cy(shaftR(top)-.04,shaftR(y0)-.04,top-y0-.04,n*2),m.black,0,(y0+top)/2,0);
  BELTS.forEach(y=>{ if(y>top-.3) return; const r=shaftR(y)+.18; for(let i=0;i<12;i++){ const t=(i+.5)/12*2*PI; L.push([at(GEO(2*r*Math.tan(PI/12)+.02,.42,.4),Math.sin(t)*r,y,Math.cos(t)*r,0,t,0),shade(burnt?[120,110,96]:C.CREAM[2],.07)]); } });
  if(!burnt) WINS.forEach(([t,y])=>{ if(y>top-1) return; const r=shaftR(y)+.1,P=(o,yy,d)=>[Math.sin(t)*(r+d)+Math.cos(t)*o,yy,Math.cos(t)*(r+d)-Math.sin(t)*o], B=(o,yy,d,w,h,dp,q,T=L)=>T.push([at(GEO(w,h,dp),...P(o,yy,d),0,t,0),q]), S=()=>shade(C.CREAM[2],.06);
    B(-.42,y,.02,.2,1.5,.3,S()); B(.42,y,.02,.2,1.5,.3,S()); B(0,y+.85,.04,1.15,.22,.36,S()); B(0,y+1.05,.04,.6,.2,.34,S()); B(0,y-.82,.06,1.2,.18,.42,S()); if(!open){ [-.19,.19].forEach(o=>[-.38,.04,.46].forEach(v=>B(o,y+v-.04,.04,.31,.36,.12,shade(pick(H.GLASS),.3),G))); } else B(0,y,0,.66,1.4,.1,[14,14,14]); });
  mesh(L,SHM(H)); if(G.length) mesh(G,m.pane); }
// caged ladder up the shaft at angle a
function ladder(H,y0,y1){ const {bg,mesh}=H, L=[], a=LA, s=Math.sin(a),c=Math.cos(a), q=[46,52,54], P=(y,o,sd)=>{ const r=shaftR(y)+o; return [s*r+c*sd,y,c*r-s*sd]; };
  [-.3,.3].forEach(sd=>L.push([bg(P(y0,.36,sd),P(y1,.36,sd),.045,.045,4),q])); for(let y=y0+.35;y<y1;y+=.45) L.push([bg(P(y,.36,-.3),P(y,.36,.3),.03,.03,4),q]);
  for(let y=y0+2.4;y<y1-.2;y+=1.1){ const pts=[-.42,-.36,0,.36,.42].map((sd,k)=>P(y,[.36,.76,1.0,.76,.36][k],sd)); for(let k=0;k<4;k++) L.push([bg(pts[k],pts[k+1],.035,.035,4),q]); } [[.76,-.36],[1.0,0],[.76,.36]].forEach(([o,sd])=>L.push([bg(P(y0+2.4,o,sd),P(y1-.3,o,sd),.03,.03,4),q])); mesh(L); }
function plinth(H){ const {m,bx,bb,mesh,shade}=H, C=kit(H), L=[]; bx(-PL,PL,0,.35,-PL,PL,m.slab); for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,-PL+i*PL*.4+.04,-PL+(i+1)*PL*.4-.04,.3,.4,-PL+j*PL*.4+.04,-PL+(j+1)*PL*.4-.04,shade(H.pick(C.GRANIT),.12)); mesh(L); }
// guard house in cut stone up to height h
function house(H,h,{fit=1}={}){ const {m,bx,face}=H, C=kit(H), X=face('x',PV),Z=face('z',PV),bk=[C.flip(face('x',-PV)),C.flip(face('z',-PV))], hx=[...C.holes(WX,WW,WHT),[DR[0],DR[1],.35,3.2]], hz=C.holes(WZ,WW,WHT), as={len:1.3,h:.52,gap:.035}, y1=Math.min(h,PE-.05);
  bx(-PV,PV,.35,h,-PV,PV,m.slab); [[X,hx],[Z,hz],[bk[0],[]],[bk[1],[]]].forEach(([F,holes])=>{ C.wall(F,-PV,PV,.36,Math.min(h,1.5),'refend',{h:.55,len:1.5,d1:.22,gap:.08,holes}); if(h>1.6) C.wall(F,-PV,PV,1.5,y1,'ashlar',{...as,holes}); });
  [[1,1],[1,-1],[-1,1]].forEach(([a,b])=>C.quoins(a*PV,b*PV,.36,y1,a,b));
  if(!fit){ if(h>4) [[X,WX],[Z,WZ]].forEach(([F,P])=>P.forEach(([s,y])=>F.bx(s-WW/2,s+WW/2,y-WHT/2,y+WHT/2,0,.05,m.black))); X.bx(DR[0],DR[1],.36,Math.min(h,3.2),0,.04,m.black); return; }
  C.fenetres(X,WX,WW,WHT,{k:.6}); C.fenetres(Z,WZ,WW,WHT,{k:.6,shut:C.SAGE}); C.doors(X,0,1.25,2.6,{y0:.4,q:C.BURG,n:1});
  const L=[]; X.bb(L,-1.1,1.1,3.35,3.55,0,.6,C.ST); X.bb(L,-.75,.75,3.55,3.75,0,.45,C.ST); X.bb(L,-.4,.4,3.75,3.92,0,.35,C.ST); H.mesh(L); }
// oak struts from the stone to the balcony, joists and the boarded deck
function deck(H,{cols=null,boards=1,sides=[0,1,2,3,4,5,6,7]}={}){ const {m,mesh,shade,pick,frustum}=H, C=kit(H), L=[], q=()=>shade(pick(cols||C.OAK),.2);
  for(let i=0;i<8;i++){ if(!sides.includes(i)) continue; const a=Math.PI/8+i*Math.PI/4, u=[Math.cos(a),Math.sin(a)], r=shaftR(SH-2.6)+.12, p=OV(i,BR-.3,KY-.12), k=(f,y)=>[u[0]*f,y,u[1]*f];
    C.beam(L,k(r,SH-2.7),p,.32,.34,q()); C.beam(L,k(r+.02,SH-3.2),k(r+.02,KY-.1),.34,.3,q()); C.beam(L,k(1.4,KY-.2),k(BR-.2,KY-.2),.32,.3,q()); C.beam(L,k(r+.1,SH-.9),k(r+1.15,SH+.45),.24,.24,q()); C.beam(L,OV(i,BR-.28,KY-.12),OV((i+1)%8,BR-.28,KY-.12),.26,.26,q()); }
  frustum(o8(SR1-.1),o8(SR1-.1),SH-.1,KY,m.black);
  if(boards){ if(sides.length===8) frustum(o8(BR),o8(BR),KY,CY,m.dark); const D=[]; for(let i=0;i<8;i++){ if(!sides.includes(i)) continue; const j=i+1,mid=OV(i+.5,1,0); for(let k=0;k<3;k++){ const r0=CR0+.02+k*(BR-CR0)/3,r1=r0+(BR-CR0)/3; for(let u=0;u<2;u++) pan(H,D,[mix(OV(i,r0,CY),OV(j,r0,CY),u/2),mix(OV(i,r0,CY),OV(j,r0,CY),(u+1)/2),mix(OV(i,r1,CY),OV(j,r1,CY),(u+1)/2),mix(OV(i,r1,CY),OV(j,r1,CY),u/2)],[0,1,0],.06,shade(pick(cols||[[150,132,108],[138,120,97],[162,144,119]]),.16),.03); }
      for(let u=0;u<3;u++) pan(H,D,[mix(OV(i,BR,KY-.05),OV(j,BR,KY-.05),u/3),mix(OV(i,BR,KY-.05),OV(j,BR,KY-.05),(u+1)/3),mix(OV(i,BR,CY+.05),OV(j,BR,CY+.05),(u+1)/3),mix(OV(i,BR,CY+.05),OV(j,BR,CY+.05),u/3)],[mid[0],0,mid[2]],.08,shade(pick(cols||C.OAK),.15),.02); } mesh(D); }
  mesh(L,cols?m.any:SHM(H)); }
// wrought-iron rail
function rails(H,sides){ const {bg,mesh}=H, q=kit(H).RAIL, L=[]; sides.forEach(i=>{ const A=OV(i,BR-.12,CY),B=OV(i+1,BR-.12,CY),up=(p,h)=>[p[0],p[1]+h,p[2]]; for(let k=0;k<8;k++){ const p=mix(A,B,k/8); L.push([bg(p,up(p,1.1),k?.03:.06,k?.03:.06,4),q]); } [.18,.85,1.12].forEach(h=>L.push([bg(up(A,h),up(B,h),.045,.045,4),q])); }); mesh(L); }
// the cab: oak posts, half-timbering below, white-framed glass above
const cv=(i,f)=>OV(i,CR0+(CR1-CR0)*f,CY+CH*f), F0=1.2/CH, F1=.9;
function cab(H,{glass=[0,1,2,3,4,5,6,7],sill=[0,1,2,3,4,5,6,7]}={}){ const {m,bg,mesh,shade,pick,frustum,R}=H, C=kit(H), S=[],G=[],L=[],W=[236,233,224], q=()=>shade(pick(C.OAK),.14); frustum(o8(CR0-.12),o8(CR1-.12),CY,RY,m.black);
  for(let i=0;i<8;i++){ const j=i+1,mid=OV(i+.5,1,0),out=[mid[0],0,mid[2]],e=(u,f,d=.12)=>{ const p=mix(cv(i,f),cv(j,f),u); return [p[0]+mid[0]*d,p[1],p[2]+mid[2]*d]; }; L.push([bg(cv(i,0),cv(i,1),.2,.19,6),q()]);
    if(sill.includes(i)){ for(let u=0;u<2;u++) pan(H,S,[mix(cv(i,0),cv(j,0),u/2),mix(cv(i,0),cv(j,0),(u+1)/2),mix(cv(i,F0),cv(j,F0),(u+1)/2),mix(cv(i,F0),cv(j,F0),u/2)],out,.09,shade(pick(C.PLASTER),.08),.03);
      [[0,.02,1,.02],[0,F0,1,F0],[.5,0,.5,F0],[.04,.03,.46,F0-.02],[.46,.03,.04,F0-.02],[.54,.03,.96,F0-.02],[.96,.03,.54,F0-.02]].forEach(([a,b,c,d],k)=>L.push([bg(e(a,b),e(c,d),k<3?.1:.075,k<3?.1:.075,4),q()]));
      for(let u=0;u<3;u++) pan(H,S,[mix(cv(i,F1),cv(j,F1),u/3),mix(cv(i,F1),cv(j,F1),(u+1)/3),mix(cv(i,1),cv(j,1),(u+1)/3),mix(cv(i,1),cv(j,1),u/3)],out,.12,shade(pick(C.OAK),.15),.03); }
    if(glass.includes(i)){ for(let a=0;a<2;a++) for(let b=0;b<2;b++){ const g=(u,v)=>mix(cv(i,F0+(F1-F0)*v),cv(j,F0+(F1-F0)*v),u), u0=.1+a*.42,u1=u0+.38,w0=.06+b*.46,w1=w0+.42; pan(H,G,[g(u0,w0),g(u1,w0),g(u1,w1),g(u0,w1)],out,.05,shade(pick(R()<.12?H.WARM:H.GLASS),.35),.03); }
      const f=v=>F0+(F1-F0)*v; [[.08,0,.08,1],[.92,0,.92,1],[.5,0,.5,1],[.06,.98,.94,.98],[.08,.5,.92,.5]].forEach(([a,b,c,d],k)=>L.push([bg(e(a,f(b),.1),e(c,f(d),.1),k===2||k===4?.05:.08,k===2||k===4?.05:.08,4),W])); }
    L.push([bg(cv(i,1),cv(j,1),.17,.17,6),q()]); }
  mesh(S); mesh(G,m.pane); mesh(L); }
// bell-shaped slate cap. on(i,j,v) = slates on side i, step j; frame = bare rafters; tf moves every point (for the wreck)
function cap(H,{on=()=>1,frame=0,core=1,cols=null,team=1,tf=p=>p,wood=null,skip=[]}={}){ const {m,mesh,shade,pick,frustum,at,GEO,add,bg}=H, C=kit(H), L=[], T=[], P=(i,k,d=0)=>tf(OV(i,BELL[k][0]+d,RY+BELL[k][1])), w=()=>shade(pick(wood||C.WOOD),.2);
  if(core) for(let k=0;k<BELL.length-1;k++) frustum(o8(BELL[k][0]*.98),o8(BELL[k+1][0]*.98),RY+BELL[k][1]-.03,RY+BELL[k+1][1]-.03,m.black);
  for(let k=0;k<BELL.length-1;k++) for(let i=0;i<8;i++){ const A=P(i,k),B=P(i+1,k),E=P(i+1,k+1),D=P(i,k+1), mid=mix(A,B,.5),mt=mix(D,E,.5), sl=Math.hypot(...mid.map((v,q)=>v-mt[q])), n=tf([0,RY,0]), out=[mid[0]-n[0],1.6,mid[2]-n[2]], nv=Math.max(1,Math.round(sl/.48)), len=Math.hypot(...A.map((v,q)=>v-B[q])), nu=Math.max(1,Math.round(len/.72));
      if(frame&&!skip.includes(i)){ L.push([bg(A,D,.1,.09,4),w()],[bg(A,B,k?.07:.11,k?.07:.11,4),w()]); if(k<4) L.push([bg(mid,mt,.07,.06,4),w()]); }
      for(let j=0;j<nv;j++){ const s=j%2?.5:0; for(let u=-1;u<nu;u++){ const u0=Math.max(0,(u+s)/nu),u1=Math.min(1,(u+1+s)/nu); if(u1-u0<.15/nu||!on(i,k+(j+.5)/nv,(u0+u1)/2)) continue; const pt=(a,v)=>mix(mix(A,B,a),mix(D,E,a),v); pan(H,L,[pt(u0,j/nv),pt(u1,j/nv),pt(u1,(j+1)/nv),pt(u0,(j+1)/nv)],out,.1+H.R()*.03,shade(pick(cols||C.SLATE),.26),.03); } }
      if(!frame&&core){ L.push([bg(mix(A,D,-.02),mix(A,D,1.02),.1,.1,5),shade(C.ZQ,.08)]); if(k===0) L.push([bg(A,B,.13,.13,5),shade(C.ZQ,.06)]); } }
  if(core&&!frame){ frustum(o8(BELL[0][0]*.97),o8(BELL[0][0]*.985),RY-.22,RY,m.dark); if(team) for(let i=0;i<8;i++){ const A=OV(i,BELL[0][0]+.04,RY-.24),B=OV(i+1,BELL[0][0]+.04,RY-.24),t=Math.atan2(-(B[2]-A[2]),B[0]-A[0]); for(let q=0;q<3;q++){ const p=mix(A,B,(q+.5)/3); T.push(at(GEO(1.0,.28,.12),p[0],p[1],p[2],0,t,0)); } } }
  mesh(L); if(T.length) add(H.merge(T),m.team); }
const debris=(H,n,x,y,z,sx,sz,h)=>{ const {mesh,at,GEO,shade,pick,R,J}=H,C=kit(H),L=[]; for(let i=0;i<n;i++) L.push([at(GEO(.8+R()*1.5,.1,.26+R()*.2),x+J(sx),y+R()*h,z+J(sz),J(.5),R()*3,J(.5)),shade(pick([...CHAR,...C.OAK]),.3)]); mesh(L); };

registerBuilding({ id:'fr-lookout', name:'French observation tower', role:'Long-range spotting · 1 × 1 tile', dist:66, ty:16.5, seed:361,
// the red obstruction light on top of the mast flashes: on for half a second in every two
anim:{ frames:8, fps:4, run(root,t){ const b=root.getObjectByName('beacon'); if(b) b.visible=t<.25; } },

build(H){
  const {THREE,m,add,mesh,bb,bg,at,cy,GEO,lattice,PI,tufts,dishAt}=H, C=kit(H), DK=[52,60,66];
  plinth(H); house(H,PE); C.seamroof({...RF}); C.lucarne(RF,'x+',0,{w:1.05,h:1.35,t:.12}); C.lucarne(RF,'z+',0,{w:1.05,h:1.35,t:.12});
  shaft(H,PE,SH); ladder(H,PE+1.9,SH-.4); deck(H); rails(H,[0,1,2,3,4,5,6,7]); cab(H); cap(H);
  // mast on the tip of the cap: zinc collar, lattice, team sleeve, red light, small dish and yagi
  { const M=[],b0=RY+RH; M.push([at(cy(.3,.55,.6,8),0,b0+.1,0),C.ZQ],[at(new THREE.SphereGeometry(.36,8,6),0,b0+.5,0),C.ZQ]); lattice(M,[0,b0+.5,0],[0,TOP,0],[1,0,0],[0,0,1],.24,[214,218,218],.07); M.push([bg([0,TOP,0],[0,TOP+1.4,0],.05,.03,4),[210,214,214]]); for(let k=0;k<5;k++) M.push([bg([(k-2)*.35,TOP-.4,-.4],[(k-2)*.35,TOP-.4,.4],.03,.03,4),DK]); M.push([bg([-.8,TOP-.4,0],[.8,TOP-.4,0],.04,.04,4),DK]); mesh(M);
    add(cy(.34,.34,.7,12),m.team,0,TOP-1.4,0); { const b=H.group(0,0,0); b.name='beacon'; b.add(mesh([[at(new THREE.SphereGeometry(.18,8,6),0,TOP+1.45,0),[240,60,40]]],m.sign)); }
    dishAt(.25,b0+1.3,.25,.5,PI/4,1.2); }
  // balcony optics: the stabilised camera ball on the sunny corner, the big binoculars on the shaded face
  { const L=[],Gp=[]; const p=OV(7.5,BR-.45,CY); bb(L,p[0]-.3,p[0]+.3,CY,CY+.9,p[2]-.3,p[2]+.3,[150,158,160]); L.push([at(cy(.14,.14,.5,8),p[0],CY+1.15,p[2]),DK]); bb(L,p[0]-.42,p[0]+.42,CY+1.35,CY+1.5,p[2]-.3,p[2]+.3,DK); [-.38,.38].forEach(o=>bb(L,p[0]-.08,p[0]+.08,CY+1.35,CY+2.05,p[2]+o-.05,p[2]+o+.05,DK)); L.push([at(new THREE.SphereGeometry(.46,12,10),p[0],CY+1.9,p[2]),[212,214,208]]); Gp.push([at(cy(.2,.2,.12,10),p[0]+.4,CY+1.9,p[2],0,0,PI/2),[40,70,80]]);
    const q=OV(1.5,BR-.5,CY); L.push([at(cy(.1,.16,1.05,8),q[0],CY+.52,q[2]),DK]); [-.17,.17].forEach(o=>{ L.push([at(cy(.15,.15,1.1,10),q[0]+o*.7,CY+1.35,q[2]+.1,PI/2,0,0),[96,106,104]],[at(cy(.2,.2,.16,10),q[0]+o*.7,CY+1.35,q[2]+.62,PI/2,0,0),[30,32,34]]); }); mesh(L); mesh(Gp,m.sign); }
  tufts([[-PL+.6,-PL+.3,.6],[-1.6,PL-.2,.6],[PL-.2,-2.6,.6]]);
},

// 1: plinth laid, first courses of the guard house and the shaft, cut stone and oak stacked
build1(H){ const {mesh,bb,at,GEO,bg,shade,pick,siteboard}=H, C=kit(H), L=[]; plinth(H); house(H,1.75,{fit:0}); shaft(H,1.7,4.4,{core:4.3});
  for(let k=0;k<5;k++) bb(L,-3.0,-1.95,1.8+(k>>1)*.42,2.18+(k>>1)*.42,-2.8+(k%2)*1.1,-1.8+(k%2)*1.1,shade(pick(C.LIME),.12)); for(let k=0;k<4;k++) bb(L,2.1,2.9,1.78+k*.15,1.9+k*.15,-2.9,-.4,shade(pick(C.OAK),.2));
  for(let i=0;i<3;i++){ const t=.5+i*2.1; L.push([bg([Math.sin(t)*2.35,1.7,Math.cos(t)*2.35],[Math.sin(t)*2.35,5.2,Math.cos(t)*2.35],.07,.07,5),shade(pick(C.WOOD),.2)]); } mesh(L); siteboard(PL-.03,2.3,.35); },

// 2: guard house up and raftered, the shaft topped out, struts and joists, cab posts and the bare rafters of the bell cap
build2(H){ const {siteboard,bg,mesh,shade,pick}=H, C=kit(H), L=[]; plinth(H); house(H,PE,{fit:0}); C.roofframe({...RF}); shaft(H,PE,SH,{open:1}); deck(H,{boards:0});
  for(let i=0;i<8;i++) L.push([bg(OV(i,CR0,KY),cv(i,1),.17,.17,6),shade(pick(C.OAK),.2)],[bg(cv(i,F0),cv(i+1,F0),.09,.09,4),shade(pick(C.OAK),.2)],[bg(cv(i,1),cv(i+1,1),.13,.13,5),shade(pick(C.OAK),.2)]); mesh(L); cap(H,{on:()=>0,frame:1,core:0}); siteboard(PL-.03,2.3,.35); },

// 3: guard house roofed, cab half glazed, slates laid on the far half of the cap, no mast
build3(H){ const {siteboard}=H, C=kit(H); plinth(H); house(H,PE); C.seamroof({...RF,band:0}); shaft(H,PE,SH); ladder(H,PE+1.9,SH-.4); deck(H); rails(H,[3,4,5,6]); cab(H,{glass:[2,3,4,5],sill:[1,2,3,4,5,6]});
  cap(H,{frame:1,core:0,on:(i,v)=>v<({0:.6,1:2.0,7:0}[i]??9)}); siteboard(PL-.03,2.3,.35); },

// 1: hit: the slate cap burnt to its rafters and slumped, cab gutted, the shaft shot away on one side, guard house walls ragged
destroyed1(H){ const {m,bx,bg,mesh,at,GEO,add,shade,pick,scorch,rubble,face,R,cy}=H, C=kit(H); scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark);
  const X=face('x',PV-.1),Z=face('z',PV-.1),hx=[...C.holes(WX,WW,WHT),[DR[0],DR[1],.35,3.2]],hz=C.holes(WZ,WW,WHT), o={kind:'ashlar',len:1.3,h:.52}; C.brokenwall(X,-PV,PV,s=>4.6-Math.abs(s+1)*.5,{...o,holes:hx}); C.brokenwall(Z,-PV,PV,s=>4.9-Math.abs(s-1)*.6,{...o,holes:hz}); C.brokenwall(C.flip(face('x',-PV+.1)),-PV,PV,s=>4.4,o); C.brokenwall(C.flip(face('z',-PV+.1)),-PV,PV,s=>4.6-Math.max(0,s)*.5,o);
  { const L=[]; [[X,WX],[Z,WZ]].forEach(([F,P])=>P.forEach(([s,y])=>[[s-WW/2-.16,s-WW/2,y-1,y+1],[s+WW/2,s+WW/2+.16,y-1,y+.6],[s-WW/2-.2,s+WW/2+.2,y-1.12,y-.96]].forEach(a=>F.bb(L,...a,0,.3,[150,144,130])))); mesh(L); }
  C.brokenroof({...RF,y:PE-1.0,keep:.5,drop:1.4}); 
  shaft(H,.5,SH,{burnt:1,core:16.6,hf:t=>{ const d=Math.atan2(Math.sin(t-1.2),Math.cos(t-1.2)); return Math.abs(d)<.95?16.2+Math.abs(d)*2.8:SH; }}); add(cy(SR1*.62,SR1*.62,4.6,9),m.rub,-.45,SH-2.2,-.3);
  deck(H,{cols:CHAR,sides:[2,3,4,5,6]});
  { const L=[],B=[]; for(let i=1;i<8;i++){ const h=[0,.4,1,1,.9,1,.6,.3][i]; if(i<2||i>6) continue; L.push([bg(cv(i,0),cv(i,h),.19,.16,6),shade(pick(CHAR),.2)]); const mid=OV(i+.5,1,0); if(i<6) for(let u=0;u<5;u++){ const f=F0*(.5+R()*.6); pan(H,B,[mix(cv(i,0),cv(i+1,0),u/5),mix(cv(i,0),cv(i+1,0),(u+1)/5),mix(cv(i,f),cv(i+1,f),(u+1)/5),mix(cv(i,f),cv(i+1,f),u/5)],[mid[0],0,mid[2]],.1,shade(pick([[128,118,102],[84,74,64],[108,98,84]]),.2),.05); } } mesh(L); mesh(B); }
  // the burnt cap has dropped onto the back posts
  cap(H,{frame:1,core:0,wood:CHAR,cols:C.burn(C.SLATE),skip:[0,1,7],tf:p=>[p[0]*.88-.35,p[1]-1.5-(p[0]+p[2])*.24-(p[1]-RY)*.22,p[2]*.88-.35],on:(i,v,u)=>i>=2&&i<=6&&v<[0,0,1.3,2.6,3.4,2.4,1.2][i]+Math.sin(u*9+i)*.5});
  { const a=OV(2,BR+.02,KY+.2),b=OV(3,BR+.02,KY+.2),p=mix(a,b,.35),t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]); add(at(GEO(1.3,.28,.12),p[0],p[1],p[2]+.08,0,t,0),m.team); }
  debris(H,14,-1,CY+.1,-.6,3.4,3.4,.4); rubble(-PL+.3,PL-.3,-PL+.3,PL-.3,1.6,70,{ember:.12,cols:C.burn(C.LIME)}); debris(H,14,0,.6,0,5.6,5.6,1.2); C.tilefall(-PL,PL,-PL,PL,30,'slate',1.4);
},

// 2: a low heap of cut stone, stubs of the guard house, the crushed bell cap on top, no team colour
destroyed2(H){ const {m,bx,scorch,rubble,face}=H, C=kit(H); scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); bx(-PL,PL,0,.35,-PL,PL,m.dark);
  [face('x',PV-.1),face('z',PV-.1),C.flip(face('x',-PV+.1)),C.flip(face('z',-PV+.1))].forEach((F,i)=>C.brokenwall(F,-PV,PV,s=>[1.5,1.8,2.6,2.4][i]+Math.sin(s*2+i)*.6,{kind:'ashlar',len:1.3,h:.52}));
  shaft(H,.4,3.4,{burnt:1,core:1.6,hf:t=>1.9+Math.sin(t*2+1)*.9}); rubble(-PL+.2,PL-.2,-PL+.2,PL-.2,2.2,150,{ember:.04,cols:C.burn(C.LIME).concat(C.LIME.map(q=>q.map(v=>v*.75)))});
  cap(H,{frame:1,core:0,wood:CHAR,cols:C.burn(C.SLATE).concat(C.SLATE),tf:p=>{ const x=p[0]*.62,y=p[1]-RY,z=p[2]*.62; return [x+.6+y*.18,2.0+y*.46+x*.2-z*.12,z+.4]; },on:(i,v,u)=>(i>=2&&i<=5?v<4.6:v<1.6)&&Math.sin(u*7+i*2+v*3)>-.6});
  debris(H,26,0,1.0,0,5.6,5.6,1.3); C.tilefall(-PL,PL,-PL,PL,46,'slate',1.9);
}});
}
