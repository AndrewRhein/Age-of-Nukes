// Chinese machine gun bunker (cn-bunker), 2 × 2 tiles: the same plan as `bunker`. Kept: low battered concrete casemate with chamfered cheeks, grass
// mound behind it, long embrasure under a concrete visor with the machine gun, side entrance with trench, steps and retaining walls, periscope,
// vents, camouflage net, sandbags. Chinese: a narrow green tiled drip edge round the chamfered concrete roof slab, cream
// concrete on a dark granite foot, a small tiled hood over red doors, grey brick trench walls with tiled copings, the board 三号 (number three).
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const CB=[[6.6,-2.9],[6.6,2.9],[4.0,5.2],[-3.6,5.2],[-3.6,-5.2],[4.0,-5.2]];   // casemate foot (plan x,z); edges 0 front, 1 front +Z cheek, 2 +Z side, 3 back, 4 -Z side, 5 front -Z cheek
const CH=3.6, BAT=.85, CAPH=.95;                                               // wall height, batter (inset at the top), roof cap height
const SL=[1.65,2.3], SLU=[.12,.88];                                           // embrasure: height band and span along the front face
const MB=[[-8.4,-8.3],[-1.5,-8.3],[-1.5,8.3],[-8.4,8.3]], MT=[[-5.4,-4.4],[-2.7,-4.4],[-2.7,4.4],[-5.4,4.4]], MH=5.0;   // earth mound behind
const DX=[-.6,1.4], DZ=[4.35,5.7], DH=3.3, SILL=.9;                           // door portal on the +Z side, raised sill
const TR=[-1.25,1.95], TZ1=8.2;                                                // trench between retaining walls (x), out to z
const WING=[[1.95,4.9],[5.0,8.0],1.35];                                         // low earth wing beyond the trench: x, z, height

// ---------- geometry helpers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function pan(H,L,C,r,off,q,k=.04){ const {THREE}=H; const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),Fr=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.02)),p=[];
  quad(p,Fr[0],Fr[1],Fr[2],Fr[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],Fr[j],Fr[i],[0,1,2].map(e=>(Fr[i][e]+Fr[j][e])/2-c[e])); } L.push([geo(THREE,p),q]); }
function grid(H,L,C,nu,nv,r,cols,{off=.12,stag=1,skip=null,k=.035,sh=.2}={}){ const P=(u,v)=>[0,1,2].map(i=>(C[0][i]*(1-u)+C[1][i]*u)*(1-v)+(C[3][i]*(1-u)+C[2][i]*u)*v);
  for(let j=0;j<nv;j++){ const s=stag&&j%2?.5:0,v0=j/nv,v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const u0=Math.max(0,(i+s)/nu),u1=Math.min(1,(i+1+s)/nu); if(u1-u0<.2/nu) continue; if(skip&&skip((u0+u1)/2,(v0+v1)/2)) continue; pan(H,L,[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],r,off+H.R()*.04,H.shade(H.pick(cols),sh),k); } } }
// bilinear sub-quad of a face
const sub=(C,u0,u1,v0,v1)=>{ const P=(u,v)=>[0,1,2].map(i=>(C[0][i]*(1-u)+C[1][i]*u)*(1-v)+(C[3][i]*(1-u)+C[2][i]*u)*v); return [P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)]; };
// move every vertex of a convex polygon outward by d
function offsetPoly(P,d){ const n=P.length, cx=P.reduce((a,p)=>a+p[0],0)/n, cz=P.reduce((a,p)=>a+p[1],0)/n; return P.map((p,i)=>{ const a=P[(i+n-1)%n],b=P[(i+1)%n], e1=[p[0]-a[0],p[1]-a[1]],e2=[b[0]-p[0],b[1]-p[1]], N=e=>{ const l=Math.hypot(...e); let q=[e[1]/l,-e[0]/l]; const m=[(p[0]-cx),(p[1]-cz)]; if(q[0]*m[0]+q[1]*m[1]<0) q=[-q[0],-q[1]]; return q; }, n1=N(e1),n2=N(e2), s=[n1[0]+n2[0],n1[1]+n2[1]], k=d/(1+n1[0]*n2[0]+n1[1]*n2[1]); return [p[0]+s[0]*k,p[1]+s[1]*k]; }); }
const CT=offsetPoly(CB,-BAT), CR0=offsetPoly(CT,.3), CR1=offsetPoly(CT,-.75);
// a face of the casemate as four corners (foot to head)
const wallC=(i,y0=0,y1=CH)=>{ const j=(i+1)%6, f0=y0/CH, f1=y1/CH, L=(A,B,f)=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f]; const a0=L(CB[i],CT[i],f0),b0=L(CB[j],CT[j],f0),a1=L(CB[i],CT[i],f1),b1=L(CB[j],CT[j],f1); return [[a0[0],y0,a0[1]],[b0[0],y0,b0[1]],[b1[0],y1,b1[1]],[a1[0],y1,a1[1]]]; };
const outN=i=>{ const j=(i+1)%6, e=[CB[j][0]-CB[i][0],CB[j][1]-CB[i][1]], l=Math.hypot(...e); let n=[e[1]/l,-e[0]/l]; const mx=(CB[i][0]+CB[j][0])/2-1.0, mz=(CB[i][1]+CB[j][1])/2; if(n[0]*mx+n[1]*mz<0) n=[-n[0],-n[1]]; return [n[0],.24,n[1]]; };
// tiled edge of the roof slab, shared by all states
const LID=()=>({P0:offsetPoly(CT,.42),P1:offsetPoly(CT,-.16),y:CH-.02,h:.4,lift:.1,tw:.56,th:.6,rs:.5,wt:.6,tip:0});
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
const front=x=>6.6-BAT*(x/CH);   // front face x at height y
// height of the earth mound's surface at (x,z): the layer it lies on, back through the slope profile
const moundY=(x,z)=>{ const f=Math.max(0,Math.min(1,(x+8.4)/3.0,(8.3-Math.abs(z))/3.9,(-1.5-x)/1.2)), P=[[0,0],[.24,.15],[.5,.34],[.72,.56],[.88,.78],[1,1]]; for(let k=0;k<5;k++) if(f<=P[k+1][1]) return MH*(P[k][0]+(P[k+1][0]-P[k][0])*(f-P[k][1])/(P[k+1][1]-P[k][1])); return MH; };

registerBuilding({ id:'cn-bunker', name:'Chinese Machine Gun Bunker', role:'Suppresses infantry, holds four soldiers · 2 × 2 tiles', dist:44, ty:2.6, seed:521,
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

function draw(H,st){
  const mesh=(L,mt)=>L.length?H.mesh(L,mt):null;
  const {THREE,m,add,bx,bb,bg,at,cy,GEO,face,shade,pick,PI,R,J,CONC,YEL,frustum,tufts,sandbags,siteboard,scaffold,broken,rubble,scorch,BURNT,PRIMER,group,hazard,pipe}=H;
  const CK=CN(H), RD=CK.RED[0], ST=[206,198,176], W=[214,220,222], DK=[52,60,66], LT=[255,226,160], GB=CK.GREYBRICK;
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2;
  const BC=[[196,184,154],[206,194,164],[186,174,146],[212,201,172],[198,187,160]].map(q=>q.map(v=>v*(ruin?.8:.95))), CC=ruin?[...BC,...BC,...BURNT]:BC, GRASS=m._berm||(m._berm=m.W(0xffffff,{t:'grass',occ:.3,amb:.5,gain:1.02})), SOIL=m._soil||(m._soil=m.W(0x8c7458,{t:'stucco',occ:.3,amb:.6,gain:1.1,amt:.7})), EARTH=(done||d1||d2)?GRASS:SOIL, BSLAB=m._bslab||(m._bslab=m.W(0x8e8a84,{t:'slabM',gain:1.0}));
  if(ruin) scorch(-5,6.8,-6.5,6.5);

  // ---------- earth mound behind and the low wings at the sides ----------
  { const mh=b1||b2?0:b3?2.4:d2?.9:MH, lay=(f)=>MB.map((p,i)=>[p[0]+(MT[i][0]-p[0])*f,p[1]+(MT[i][1]-p[1])*f]); const prof=[[0,0],[.24,.15],[.5,.34],[.72,.56],[.88,.78],[1,1]]; for(let k=0;k<5;k++){ const ya=prof[k][0]*MH, yb=Math.min(mh,prof[k+1][0]*MH); if(yb<=ya) break; const fa=prof[k][1], fb=prof[k][1]+(prof[k+1][1]-prof[k][1])*(yb-ya)/(prof[k+1][0]*MH-ya); frustum(lay(fa),lay(fb),ya,yb,EARTH); }
    if(!b1&&!b2&&!b3){ const wh=d2?.7:WING[2]; frustum([[WING[0][0],WING[1][0]],[WING[0][1],WING[1][0]],[WING[0][1],WING[1][1]],[WING[0][0],WING[1][1]]],[[WING[0][0],WING[1][0]-.3],[WING[0][1]-1.4,WING[1][0]-.3],[WING[0][1]-1.4,WING[1][0]+.9],[WING[0][0],WING[1][0]+.9]],0,wh,EARTH);
      frustum([[-1.5,-8.0],[4.9,-8.0],[4.9,-5.0],[-1.5,-5.0]],[[-1.5,-5.9],[3.5,-5.9],[3.5,-4.7],[-1.5,-4.7]],0,wh,EARTH); }
    if(done||d1){ // turf: tufts scattered over the mound and wings, following its surface
      const T=[]; for(let k=0;k<46;k++){ const u=R(),v=R(); const x=-8.0+u*6.2, z=-7.8+v*15.6, edge=Math.min((x+8.4)/3.0,(8.3-Math.abs(z))/3.9,1); const yy=Math.max(0,Math.min(1,edge))*MH*.92; T.push([x,z,.7,yy]); }
      [[2.4,-7.0],[3.6,-6.4],[3.2,6.6],[4.2,7.2],[1.0,-7.4]].forEach(([x,z])=>T.push([x,z,.6,.2])); T.forEach(([x,z,sc,y])=>{ const L=[]; for(let j=0;j<7;j++){ const b=R()*6.28; L.push([bg([x+Math.cos(b)*.2,y-.05,z+Math.sin(b)*.2],[x+Math.cos(b)*(.35+R()*.35)*sc,y+(.35+R()*.5)*sc,z+Math.sin(b)*(.35+R()*.35)*sc],.11,.02,4),shade([64,112,36],.6)]); } add(H.merge(L),m.leaf); }); }
    // earth is only backfilled once the casemate is cast: a spoil heap of clods waits behind the slab, then the mound rises in loose soil
    const SOILC=[[122,98,72],[110,88,64],[132,108,80],[100,80,60]];
    if(b1||b2){ const C=[]; for(let k=0;k<150;k++){ const u=R(),v=R(),x=-8.2+u*4.2,z=-6.4+v*12.8,f=Math.sin(PI*u)*Math.sin(PI*v); C.push([at(GEO(.4+R()*.5,.25+R()*.25,.4+R()*.5),x,.12+f*(b2?1.9:1.3)*(.55+R()*.45),z,J(.6),R()*3,J(.6)),shade(pick(SOILC),.2)]); } mesh(C); }
    if(b3){ const C=[]; for(let k=0;k<230;k++){ const x=-8.3+R()*6.6, z=-8.1+R()*16.2, y=Math.min(mh,moundY(x,z)); C.push([at(GEO(.45+R()*.5,.22+R()*.2,.45+R()*.5),x,Math.max(.1,y-.05),z,J(.5),R()*3,J(.5)),shade(pick(SOILC),.2)]); }
      for(let k=0;k<50;k++){ const w=k%2, x=w?WING[0][0]+R()*(WING[0][1]-WING[0][0]-1):-1.3+R()*6, z=w?WING[1][0]+R()*(WING[1][1]-WING[1][0]):-7.8+R()*2.8; C.push([at(GEO(.4+R()*.4,.22+R()*.2,.4+R()*.4),x,.12+R()*.45,z,J(.5),R()*3,J(.5)),shade(pick(SOILC),.2)]); } mesh(C); }
    if(d2){ // the blast threw the mound's crest over the wreck: torn turf and scorched clods over the slumped earth
      const C=[]; for(let k=0;k<170;k++){ const x=-8.2+R()*6.8, z=-8+R()*16, y=Math.min(mh,moundY(x,z)); C.push([at(GEO(.4+R()*.6,.18+R()*.18,.4+R()*.6),x,Math.max(.24,y-.12),z,J(.4),R()*3,J(.4)),shade(pick(R()<.45?[[86,104,52],[96,116,58],[74,92,46]]:[[98,80,60],[84,68,52],[70,60,50]]),.2)]); } mesh(C); } }

  // ---------- casemate: battered concrete walls, panelled ----------
  const wallH=b1?.55:d2?1.5:CH;
  if(b1){ frustum(offsetPoly(CB,.4),offsetPoly(CB,.4),0,.45,m.slab); }
  else {
    const top=d2?.5:CH, f=top/CH, mid=CB.map((p,i)=>[p[0]+(CT[i][0]-p[0])*f,p[1]+(CT[i][1]-p[1])*f]); frustum(CB,mid,0,top,b2?m.slab:ruin?m.rub:m.black);
    const L=[], Fm=[];
    for(let i=0;i<6;i++){ const out=outN(i); if(b2){ if(i===3) continue; // timber formwork boards still on, braced with raking props
        const C=wallC(i); grid(H,Fm,C,Math.max(1,Math.round(Math.hypot(C[1][0]-C[0][0],C[1][2]-C[0][2])/1.2)),3,out,[[196,150,92],[180,134,80],[208,164,106]],{off:.12,stag:0,skip:i===2?(u,v)=>v<.45&&u>.55&&u<.85:null}); continue; }
      const hh=d1?[2.6,3.4,CH,CH,CH,2.2][i]:d2?[.8,1.0,1.1,1.15,1.05,.7][i]:CH, C=wallC(i,0,hh), len=Math.hypot(C[1][0]-C[0][0],C[1][2]-C[0][2]), nv=Math.max(1,Math.round(hh/1.5));
      if(i===0&&!d2){ // front: panels around the embrasure band, rows below, beside and above it
        const vb=SL[0]/hh, vt=SL[1]/hh; grid(H,L,sub(C,0,1,0,vb),4,1,out,CC,{stag:0}); [[0,SLU[0]],[SLU[1],1]].forEach(([a,b])=>grid(H,L,sub(C,a,b,vb,Math.min(1,vt)),1,1,out,CC,{stag:0})); if(vt<1) grid(H,L,sub(C,0,1,vt,1),4,1,out,CC,{stag:0});
        continue; }
      if((i===1||i===5)&&!d2){ const vb=(SL[0]+.05)/hh, vt=(SL[1]-.05)/hh; grid(H,L,sub(C,0,1,0,vb),1,1,out,CC); [[0,.28],[.72,1]].forEach(([a,b])=>grid(H,L,sub(C,a,b,vb,Math.min(1,vt)),1,1,out,CC,{stag:0})); if(vt<1) grid(H,L,sub(C,0,1,vt,1),2,1,out,CC); continue; }
      grid(H,L,C,Math.max(1,Math.round(len/1.6)),nv,out,CC,{skip:i===2?(u,v)=>{ const x=C[0][0]+(C[1][0]-C[0][0])*u; return x>DX[0]-.3&&x<DX[1]+.3&&v*hh<DH-.4; }:null}); }
    // dark granite foot course all round
    if(!b2&&!d2){ const Ft=[]; for(let i=0;i<6;i++){ if(i===3) continue; const Cq=wallC(i,0,.62), len=Math.hypot(Cq[1][0]-Cq[0][0],Cq[1][2]-Cq[0][2]); grid(H,Ft,Cq,Math.max(1,Math.round(len/1.1)),1,outN(i),ruin?[...CK.GRANITE.map(q=>q.map(v=>v*.7)),...BURNT]:CK.GRANITE,{off:.22,stag:0,skip:i===2?(u,v)=>{ const x=Cq[0][0]+(Cq[1][0]-Cq[0][0])*u; return x>DX[0]-.3&&x<DX[1]+.3; }:null}); } mesh(Ft); }
    if(d2){ const In=[],hh=[.8,1.0,1.1,1.15,1.05,.7]; for(let i=0;i<6;i++){ const C=wallC(i,0,hh[i]),o=outN(i),a=C[0],b=C[1],t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[2]-a[2]); In.push([at(GEO(len,hh[i]-.15,.5),(a[0]+b[0])/2-o[0]*.35,(hh[i]-.15)/2,(a[2]+b[2])/2-o[2]*.35,0,t,0),shade(pick(BURNT),.2)]); } mesh(In); }
    mesh(L); if(Fm.length){ mesh(Fm); const P=[]; [0,1,2,5].forEach(i=>{ const C=wallC(i),o=outN(i); for(let k=1;k<4;k++){ const a=sub(C,(k-.5)/3.5,(k-.5)/3.5,0,0)[0], b=sub(C,(k-.5)/3.5,(k-.5)/3.5,.85,.85)[0]; P.push([bg([a[0]+o[0]*1.3,0,a[2]+o[2]*1.3],[b[0]+o[0]*.2,b[1],b[2]+o[2]*.2],.09,.09,4),[176,182,186]]); } }); mesh(P); }
  }
  // ---------- roof cap: chamfered concrete lid, panelled edge band ----------
  if(done||b3||d1){ const L=[]; if(d1){ // back half of the lid still on, front half fallen in
      const back=CR0.map(p=>[Math.min(p[0],.6),p[1]]), backT=CR1.map(p=>[Math.min(p[0],.2),p[1]]); frustum([back[2],back[3],back[4],back[5]].map((p,k)=>k===0||k===3?[.6,p[1]]:p),[backT[2],backT[3],backT[4],backT[5]].map((p,k)=>k===0||k===3?[.2,p[1]]:p),CH,CH+CAPH,BSLAB);
      eave(H,CK,{...LID(),y:CH-.1,mode:'burnt',keep:.72,sag:.3,skip:i=>i===0||i===5||i===1}); CK.tilefall(-3.4,4.6,4.4,6.0,30,CK.GREEN_TILE); CK.tilefall(5.8,7.6,-3.4,3.4,45,CK.GREEN_TILE); const g=group(3.0,CH-.6,0); g.rotation.z=-.42; g.rotation.x=.08; frustum([[-2.4,-3.6],[2.4,-2.6],[2.4,2.6],[-2.4,3.6]],[[-2.2,-3.3],[2.0,-2.4],[2.0,2.4],[-2.2,3.3]],0,CAPH*.8,BSLAB,g); const Ch=[]; for(let i=0;i<70;i++){ const x=-2.6+R()*7.6,z=-3.8+R()*7.6; Ch.push([at(GEO(.4+R()*1.1,.2+R()*.35,.4+R()*.9),x,CH+.1+R()*.5,z,J(.8),R()*3,J(.8)),shade(pick([...BURNT,[140,138,132],[120,118,112]]),.3)]); if(R()<.25) Ch.push([bg([x,CH+.2,z],[x+J(2.2),CH+.4+R()*1.2,z+J(2.2)],.05,.05,4),[112,70,50]]); } mesh(Ch); }
    else { const CA=offsetPoly(CT,-.12); frustum(CA,CR1,CH-.05,CH+CAPH,m.slab); eave(H,CK,b3?{...LID(),mode:'frame',cover:i=>i===1||i===2||i===3}:LID()); for(let i=0;i<6;i++){ const j=(i+1)%6, Cq=[[CA[i][0],CH+.2,CA[i][1]],[CA[j][0],CH+.2,CA[j][1]],[CR1[j][0],CH+CAPH,CR1[j][1]],[CR1[i][0],CH+CAPH,CR1[i][1]]], len=Math.hypot(CR0[j][0]-CR0[i][0],CR0[j][1]-CR0[i][1]); grid(H,L,Cq,Math.max(1,Math.round(len/2.0)),1,[outN(i)[0],1,outN(i)[2]],CC,{off:.1,stag:0}); }
      const D=[]; for(let x=-3;x<5.2;x+=2.3) for(let z=-4;z<4.1;z+=2.3){ const pts=[[x+.1,z+.1],[x+2.2,z+.1],[x+2.2,z+2.2],[x+.1,z+2.2]]; const inside=pts.every(([px,pz])=>{ for(let i=0;i<6;i++){ const j=(i+1)%6, a=CR1[i],b=CR1[j],c=(b[0]-a[0])*(pz-a[1])-(b[1]-a[1])*(px-a[0]); const cc=(b[0]-a[0])*(0-a[1])-(b[1]-a[1])*(1-a[0]); if(c*cc<0) return false; } return true; }); if(inside) bb(D,x+.1,x+2.2,CH+CAPH-.02,CH+CAPH+.07,z+.1,z+2.2,shade(pick(CC),.12)); } mesh(D); }
    mesh(L);
  }
  if(b2){ // rebar mat and edge forms where the lid will be cast, props under it
    const L=[]; for(let x=-3;x<=5.6;x+=.6) L.push([bg([x,CH+.1,-4.2],[x,CH+.1,4.2],.03,.03,4),[150,84,52]]); for(let z=-4.2;z<=4.2;z+=.6) L.push([bg([-3.0,CH+.15,z],[5.4,CH+.15,z],.03,.03,4),[150,84,52]]); mesh(L); bx(-3.0,5.4,CH-.1,CH,-4.2,4.2,m.deck); eave(H,CK,{...LID(),mode:'frame'}); }
  // ---------- the embrasure: dark slot, splayed cheeks, concrete visor, machine gun ----------
  if(!b1&&!b2&&!d2){ const L=[],Bk=[],y=(SL[0]+SL[1])/2, xs=front(y), z0=-2.9+5.8*SLU[0]+.05, z1=-2.9+5.8*SLU[1]-.05, hood=done||b3;
    Bk.push([at(GEO(.3,SL[1]-SL[0],z1-z0),xs-.05,y,(z0+z1)/2),[12,12,14]]); [z0,z1].forEach((z,k)=>L.push([at(GEO(.7,SL[1]-SL[0]+.1,.18),xs+.12,y,z+(k?-.25:.25),0,k?-.6:.6,0),shade([186,184,178],.08)]));
    L.push([at(GEO(.75,.22,z1-z0+.3),xs+.2,SL[0]-.11,(z0+z1)/2,0,0,-.35),shade([188,186,180],.06)]);
    { const F=[]; F.push([at(GEO(.16,.14,z1-z0+.3),xs+.18,SL[1]+.06,(z0+z1)/2),[70,76,80]],[at(GEO(.16,.14,z1-z0+.3),xs+.24,SL[0]-.06,(z0+z1)/2),[70,76,80]]); for(let k=0;k<=6;k++) F.push([at(GEO(.12,SL[1]-SL[0],.08),xs+.2,(SL[0]+SL[1])/2,z0+(z1-z0)*k/6),[64,70,74]]); mesh(F); }
    if(hood&&!d1){ L.push([at(GEO(.95,.38,z1-z0+1.2),xs+.3,SL[1]+.4,(z0+z1)/2,0,0,.12),shade(ST,.06)]); for(let k=0;k<5;k++){ const z=z0-.5+(z1-z0+1)*(k+.5)/5; L.push([at(GEO(.9,.06,(z1-z0+1)/5-.08),xs+.31,SL[1]+.62,z,0,0,.12),shade(pick(BC),.12)]); } }
    // vertical embrasures in the cheeks
    [1,5].forEach(i=>{ const C=wallC(i), c=sub(C,.28,.72,(SL[0]+.05)/CH,(SL[1]-.05)/CH), o=outN(i); pan(H,Bk,c,o,.03,[12,12,14],.0); const top=sub(C,.2,.8,SL[1]/CH,(SL[1]+.4)/CH); if(hood&&!d1) pan(H,L,top,o,.5,[194,192,186],.0); });
    mesh(L); mesh(Bk,m.black);
    // the gun: barrel through the slot, cooling jacket, muzzle; a steel mantlet behind it
    if(done){ const G=[]; G.push([at(GEO(.12,.7,1.2),xs-.2,y,0),[60,64,58]],[at(cy(.11,.11,1.3,10),xs+.35,y+.02,0,0,0,-PI/2),[52,56,50]],[at(cy(.07,.07,1.3,8),xs+1.55,y+.02,0,0,0,-PI/2),[34,36,34]],[at(cy(.11,.11,.24,8),xs+2.2,y+.02,0,0,0,-PI/2),[24,26,24]]); [-.07,.07].forEach(o=>G.push([at(GEO(.4,.04,.04),xs+.3,y+.12,o),[40,42,40]])); mesh(G); }
    if(d1){ const G=[]; G.push([bg([xs-.2,y,0],[xs+1.1,y-.6,.3],.07,.06,8),[40,42,40]]); mesh(G); } }
  // ---------- door portal with steps, retaining walls of the trench ----------
  if(!b1){ const ph=d2?1.0:d1?2.6:DH; bx(DX[0],DX[1],0,ph,DZ[0],DZ[1],b2?m.slab:ruin?m.rub:m.slab); const L=[], Z=face('z',DZ[1]);
    if(!b2) grid(H,L,[[DX[0],0,DZ[1]],[DX[1],0,DZ[1]],[DX[1],ph,DZ[1]],[DX[0],ph,DZ[1]]],1,Math.round(ph/1.5),[0,0,1],CC,{off:.1,skip:(u,v)=>!d2&&u>.15&&u<.85&&v*ph>SILL-.1&&v*ph<SILL+2.2});
    if(!b2&&!ruin){ CK.pent(face('z',DZ[0]+.25),DX[0]-.42,DX[1]+.42,3.2,1.62,{h:.66,tw:.52,th:.5,lift:.25,cols:CK.GREEN_TILE}); Z.bx(DX[0]+.3,DX[1]-.3,SILL,SILL+2.15,0,.04,m.black); if(done){ const Dd=[]; CK.reddoors(Z,(DX[0]+DX[1])/2,1.25,1.95,{y0:SILL}); Z.bb(Dd,DX[0]+.05,DX[1]-.05,SILL+2.15,SILL+2.32,0,.34,shade(RD,.1)); mesh(Dd); hazard(Z,DX[0]+.05,DX[0]+.3,SILL,SILL+2.15,0,.3,1); hazard(Z,DX[1]-.3,DX[1]-.05,SILL,SILL+2.15,0,.3,1); // number board on the wall beside the entrance
        { const F=face('z',4.86),Bk=[]; [2.25,3.55].forEach(x=>F.bb(Bk,x-.08,x+.08,2.2,2.9,-.5,.1,DK)); mesh(Bk); CK.hsign(F,2.9,2.55,'三号',{size:.86}); } } }
    mesh(L);
    // steps up to the raised sill, gravel floor down the trench
    if(done||b3||d1){ const S=[]; for(let k=0;k<3;k++) bb(S,DX[0]+.1,DX[1]-.1,0,SILL-k*.3,DZ[1]+k*.32,DZ[1]+(k+1)*.32,shade([176,172,164],.08)); bb(S,TR[0]+.2,TR[1]-.2,0,.06,DZ[1]+.96,TZ1,[132,128,118]); if(done) for(let k=0;k<6;k++) bb(S,TR[0]+.35,TR[1]-.35,.06,.12,DZ[1]+1.1+k*.36,DZ[1]+1.36+k*.36,shade([172,168,158],.15)); mesh(S);
      if(done){ const Rl=[]; [DX[0]+.12,DX[1]-.12].forEach(x=>{ Rl.push([bg([x,SILL+1.0,DZ[1]+.05],[x,1.0,DZ[1]+1.0],.04,.04,4),RD],[bg([x,1.0,DZ[1]+1.0],[x,0,DZ[1]+1.0],.04,.04,4),RD],[bg([x,SILL,DZ[1]+.05],[x,SILL+1.0,DZ[1]+.05],.04,.04,4),RD]); }); mesh(Rl); } }
    // retaining walls: concrete panels stepping down with the earth
    if(!b2){ const L2=[]; [[TR[0],3.4,.5],[TR[1],1.6,.45]].forEach(([x,h0,h1],k)=>{ const hs=d2?Math.min(h0,.9):d1&&k===1?h0*.6:h0; for(let z=DZ[1]-.1,q=0;z<TZ1-.1;z+=1.25,q++){ const hz=hs+(h1-hs)*Math.min(1,(z-DZ[1])/(TZ1-DZ[1]))+(d1?J(.6):0); if(hz<.2) continue; const nb=Math.max(1,Math.round(hz/.36)); for(let r=0;r<nb;r++) for(let e=0;e<2;e++) bb(L2,x-.2+(r%2)*.015,x+.2+(r%2)*.015,r*hz/nb+.015,(r+1)*hz/nb-.015,z+.03+e*.6,z+.61+e*.6,shade(ruin?pick(BURNT.concat(GB)):pick(GB),.2)); if(!ruin){ bb(L2,x-.28,x+.28,hz,hz+.1,z,z+1.25,[70,34,27]); for(let e=0;e<2;e++) [-1,1].forEach(o=>L2.push([at(GEO(.34,.1,.58),x+o*.15,hz+.17,z+.33+e*.6,0,0,-o*.45),shade(pick(CK.GREEN_TILE),.25)])); L2.push([at(GEO(.14,.14,1.24),x,hz+.3,z+.625),shade(CK.GREEN_TILE[1],.15)]); } } }); mesh(L2); } }
  // ---------- roof kit: periscope, vents, hatch, aerial; camouflage net over the shaded half ----------
  if(done){ const L=[],Q=[], ry=CH+CAPH; L.push([at(cy(.16,.18,1.2,10),3.4,ry+.6,-1.8),[70,76,62]],[at(GEO(.42,.36,.3),3.48,ry+1.3,-1.8),[60,66,54]]); Q.push([at(GEO(.04,.16,.24),3.7,ry+1.32,-1.8),[60,110,126]]);
    [[2.4,2.6],[3.6,2.0]].forEach(([x,z])=>{ L.push([at(cy(.18,.18,.9,10),x,ry+.45,z),[176,182,186]],[at(cy(.16,.44,.26,12),x,ry+1.02,z),[96,112,92]],[at(cy(.44,.44,.08,12),x,ry+.88,z),[80,94,78]]); });
    bb(L,1.5,2.7,ry,ry+.3,-3.3,-2.1,[150,158,164]); bb(L,1.45,2.75,ry+.3,ry+.38,-3.35,-2.05,DK); L.push([bg([1.9,ry,1.0],[1.9,ry+3.0,1.0],.035,.02,4),[60,60,60]]); bb(L,1.75,2.05,ry,ry+.25,.85,1.15,DK);
    sandbags(4.6,-1.2,1.9,2,PI/2,ry); mesh(L); mesh(Q,m.sign);
    // net: small garnish scraps over a sagging mesh, on four poles
    const N=[],P=[], x0=-4.4,x1=.9,z0=-3.6,z1=2.4, yA=MH+.15, yB=ry+1.05; [[x1,z0],[x1,z1]].forEach(([x,z])=>P.push([bg([x,ry,z],[x,yB+.05,z],.05,.05,4),[96,84,60]])); P.push([bg([x1,yB,z0],[x1,yB,z1],.03,.03,4),[70,64,50]]);
    const hy=(u,v)=>yA+(yB-yA)*u-.3*Math.sin(PI*u)*Math.sin(PI*v);
    for(let i=0;i<12;i++) for(let j=0;j<12;j++){ if(R()<.06) continue; const u=(i+.5)/12,v=(j+.5)/12, x=x0+(x1-x0)*u+J(.15), z=z0+(z1-z0)*v+J(.15); N.push([at(GEO(.52+R()*.25,.07,.52+R()*.25),x,hy(u,v),z,J(.3),R()*3,J(.3)),shade(pick([[70,86,56],[84,100,64],[112,104,70],[60,74,50]]),.12)]); }
    mesh(N); mesh(P);
    // ammunition boxes stacked in the trench mouth
    const A=[]; [[1.25,7.3,0],[1.25,7.8,0],[1.25,7.55,.42],[.6,7.75,0]].forEach(([x,z,y])=>{ bb(A,x-.3,x+.3,y,y+.4,z-.22,z+.22,shade([88,100,64],.12)); bb(A,x-.31,x+.31,y+.15,y+.24,z-.23,z+.23,[176,52,40]); }); mesh(A);
    sandbags(3.4,5.75,2.6,2,0,WING[2]-.15); }
  // ---------- construction extras ----------
  if(b1){ const L=[]; // rebar cage rising out of the base slab, form panels and props stacked, soil heap behind
    for(let i=0;i<6;i++){ const j=(i+1)%6, len=Math.hypot(CB[j][0]-CB[i][0],CB[j][1]-CB[i][1]), n=Math.round(len/.5); for(let k=0;k<n;k++){ const f=(k+.5)/n, x=CB[i][0]+(CB[j][0]-CB[i][0])*f, z=CB[i][1]+(CB[j][1]-CB[i][1])*f; L.push([bg([x*.97,.45,z*.97],[x*.97,1.25,z*.97],.03,.03,4),[150,84,52]]); } }
    [.75,1.15].forEach(y=>{ for(let i=0;i<6;i++){ const j=(i+1)%6; L.push([bg([CB[i][0]*.97,y,CB[i][1]*.97],[CB[j][0]*.97,y,CB[j][1]*.97],.03,.03,4),[150,84,52]]); } });
    for(let k=0;k<6;k++) bb(L,5.4,7.6,k*.14,k*.14+.12,5.0,6.4,shade([196,150,92],.2)); for(let k=0;k<5;k++) L.push([bg([5.2,.1+k*.06,-6.4+k*.2],[7.4,.1+k*.06,-6.0+k*.2],.06,.06,4),[176,182,186]]); mesh(L); siteboard(6.2,-3.8,0); }
  if(b2){ siteboard(6.4,-4.2,0); const Z=face('z',5.25); scaffold(Z,-3.4,-.4,2.6,.25); }
  if(b3){ siteboard(6.4,-4.2,0); const L=[]; for(let i=0;i<3;i++) for(let k=0;k<2;k++) bb(L,5.6+i*.5,6.05+i*.5,k*.3,.27+k*.3,-7.2,-6.0,shade(pick(CK.GREEN_TILE),.25)); for(let k=0;k<4;k++) bb(L,5.6,7.6,k*.14,k*.14+.12,4.6,6.2,shade([196,150,92],.2)); bb(L,4.6,5.4,0,.9,-6.2,-5.4,[196,150,92]); bb(L,4.65,5.35,.9,1.1,-6.15,-5.45,[196,150,92]); mesh(L); }
  // ---------- ruins ----------
  if(d1){ rubble(-1.0,6.6,-4.4,4.4,1.6,130,{ember:.1}); const N=[]; for(let i=0;i<14;i++) N.push([at(GEO(.5,.05,.5),-1+R()*5,CH+CAPH+.05,-4+R()*2.4,J(.5),R()*3,J(.5)),shade([46,44,36],.2)]); mesh(N);
    // scrap of team band left on the +Z edge
    const i=2,j=3, a=[CR0[i][0],CH+.2,CR0[i][1]], b=[CR0[j][0],CH+.2,CR0[j][1]]; add(at(GEO(1.6,.3,.5),a[0]+(b[0]-a[0])*.6,CH+.2,a[2]+(b[2]-a[2])*.6+.12),m.team); }
  if(d2){ // settled heap: every chunk lifted so nothing sinks below the grass, nothing higher than about 1.2 m
    const Hp=[],Em=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<0) g.translate(0,-g.boundingBox.min.y,0); return g; };
    for(let i=0;i<240;i++){ const u=R(),v=R(),x=-2.6+u*8.6,z=-4.2+v*8.6,f=Math.sin(PI*u)*Math.sin(PI*v),y=.7*f*(.3+R()*.7),k=R();
      const g=k<.55?GEO(.6+R()*1.3,.16+R()*.2,.5+R()*1.0):k<.85?GEO(.35+R()*.6,.25+R()*.35,.35+R()*.6):GEO(1.2+R()*1.6,.16,.16);
      Hp.push([up(at(g,x,Math.max(.1,y),z,J(.5),R()*3,J(.5))),k>=.85?shade([112,70,50],.4):shade(pick([...BURNT,[150,146,138],[132,120,106],[120,118,112]]),.35)]); if(R()<.03) Em.push([at(GEO(.4,.1,.3),x,Math.max(.1,y)+.25,z,0,R()*3,0),[255,122,32]]); }
    for(let i=0;i<12;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4, hh=.55*Math.sin(PI*u)*Math.sin(PI*v)+.15; Hp.push([at(GEO(2.4,hh,2.3),-2.6+8.6*u,hh/2,-4.2+8.6*v,0,J(.4),0),shade([70,66,62],.3)]); }
    // ragged wall tops: broken lumps of uneven height along each stump, gaps where pieces fell out
    const hw=[.8,1.0,1.1,1.15,1.05,.7]; for(let i=0;i<6;i++){ const C=wallC(i,0,hw[i]), a=C[3], b=C[2], o=outN(i), len=Math.hypot(b[0]-a[0],b[2]-a[2]), t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]); for(let q=.3;q<len-.3;q+=.55+R()*.5){ if(R()<.3) continue; const f=q/len, x=a[0]+(b[0]-a[0])*f-o[0]*.3, z=a[2]+(b[2]-a[2])*f-o[2]*.3, h=.08+R()*.2; Hp.push([at(GEO(.4+R()*.5,h,.45),x,hw[i]+h/2-.05,z,J(.3),t+J(.4),J(.3)),shade(pick(R()<.5?BURNT:BC),.25)]); } }
    // spill of broken panels against the front and the sunny cheeks
    for(let i=0;i<46;i++){ const z=-4.6+R()*9.2, x=6.3+R()*.9-Math.max(0,Math.abs(z)-2.6)*.9; Hp.push([up(at(GEO(.5+R()*.9,.14+R()*.16,.4+R()*.8),x,.12+R()*.35*(1-(x-6.4)/1.6),z,J(.6),R()*3,J(.6))),shade(pick([...BC,...BURNT]),.3)]); }
    mesh(Hp); mesh(Em,m.sign); CK.tilefall(-3.4,6.4,-4.9,5.2,80,CK.GREEN_TILE,.75); const G=[]; G.push([bg([4.2,.5,-.8],[6.4,.35,.4],.07,.06,8),[40,42,40]],[at(GEO(.9,.4,3.8),5.2,.62,1.6,.1,.5,.18),[132,130,124]]); mesh(G); }
}
}
